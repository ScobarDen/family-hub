import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";

import { launchChrome } from "./chrome.mjs";

// Many shots on one picture, for a quick look: columns of a fixed width, names above.
export async function sheet([dir, out], { screens, column, columns }) {
  const patterns = screens
    ?.split(",")
    .map((each) => new RegExp(`^${each.trim().replaceAll("*", ".*")}(__|$)`));
  const names = readdirSync(dir).filter(
    (name) =>
      name.endsWith(".png") &&
      (!patterns || patterns.some((pattern) => pattern.test(name.slice(0, -4)))),
  );
  const cells = names
    .map(
      (name) =>
        `<figure><figcaption>${name.slice(0, -4).replace("__", "<br>")}</figcaption><img src="/${encodeURIComponent(name)}"></figure>`,
    )
    .join("");
  const page = `<!doctype html><style>body{margin:8px;background:#777;font:11px sans-serif;color:#fff;display:grid;grid-template-columns:repeat(${columns},${column}px);gap:10px;align-items:start}figure{margin:0}img{width:100%;display:block}</style>${cells}`;
  const server = createServer((request, response) => {
    const name = decodeURIComponent(request.url.slice(1));
    response.writeHead(200, {
      "content-type": names.includes(name) ? "image/png" : "text/html; charset=utf-8",
    });
    response.end(names.includes(name) ? readFileSync(join(dir, name)) : page);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const chrome = await launchChrome();
  try {
    const tab = await chrome.openTab();
    const width = columns * (column + 10) + 16;
    await tab.call("Emulation.setDeviceMetricsOverride", {
      width,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const loaded = new Promise((resolve) => {
      tab.on("Page.loadEventFired", resolve);
    });
    await tab.call("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` });
    await loaded;
    const height = await tab.evaluate("document.documentElement.scrollHeight");
    await tab.call("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const { data } = await tab.call("Page.captureScreenshot", { format: "png" });
    writeFileSync(out, Buffer.from(data, "base64"));
    console.log(`${names.length} shots on ${out}, ${width}x${height}`);
  } finally {
    await chrome.close();
    server.closeAllConnections();
    server.close();
  }
}
