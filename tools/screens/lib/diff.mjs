import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";

import { launchChrome } from "./chrome.mjs";
import { versionIn } from "./version.mjs";

const shotsIn = (dir) => readdirSync(dir).filter((name) => name.endsWith(".png"));

// In the page: decodes both files, compares every pixel and paints the differing ones red.
async function compare(name, tolerance) {
  const [a, b] = await Promise.all(
    ["a", "b"].map(async (side) =>
      createImageBitmap(await (await fetch(`/${side}/${encodeURIComponent(name)}`)).blob()),
    ),
  );
  if (a.width !== b.width || a.height !== b.height)
    return { size: `${a.width}x${a.height} -> ${b.width}x${b.height}` };
  const [left, right] = [a, b].map((bitmap) => {
    const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d", {
      willReadFrequently: true,
    });
    context.drawImage(bitmap, 0, 0);
    return context.getImageData(0, 0, bitmap.width, bitmap.height);
  });
  let count = 0,
    most = 0,
    x0 = Infinity,
    y0 = Infinity,
    x1 = -1,
    y1 = -1;
  const paint = new ImageData(a.width, a.height);
  for (let i = 0; i < left.data.length; i += 4) {
    const delta = Math.max(
      Math.abs(left.data[i] - right.data[i]),
      Math.abs(left.data[i + 1] - right.data[i + 1]),
      Math.abs(left.data[i + 2] - right.data[i + 2]),
      Math.abs(left.data[i + 3] - right.data[i + 3]),
    );
    if (delta > tolerance) {
      const x = (i / 4) % a.width,
        y = Math.floor(i / 4 / a.width);
      count += 1;
      most = Math.max(most, delta);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      paint.data.set([255, 0, 60, 255], i);
    } else {
      for (let c = 0; c < 3; c += 1) paint.data[i + c] = 255 - (255 - right.data[i + c]) / 4;
      paint.data[i + 3] = 255;
    }
  }
  if (count === 0) return undefined;
  const canvas = new OffscreenCanvas(a.width, a.height);
  canvas.getContext("2d").putImageData(paint, 0, 0);
  const bytes = new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768)
    binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return { count, most, box: [x0, y0, x1, y1], image: btoa(binary) };
}

export async function diff([before, after, out], { tolerance }) {
  if (versionIn(before) !== versionIn(after))
    console.log(
      "WARNING the two folders were shot by different versions of the harness: shoot both again before believing a difference",
    );
  const [left, right] = [shotsIn(before), shotsIn(after)];
  const onlyLeft = left.filter((name) => !right.includes(name));
  const onlyRight = right.filter((name) => !left.includes(name));
  const both = left.filter((name) => right.includes(name));
  const suspects = both.filter(
    (name) => !readFileSync(join(before, name)).equals(readFileSync(join(after, name))),
  );
  const lines = [];

  if (suspects.length > 0) {
    const server = createServer((request, response) => {
      const [, side, name] = request.url.split("/");
      const dir = { a: before, b: after }[side];
      response.writeHead(200, { "content-type": dir ? "image/png" : "text/html" });
      response.end(dir ? readFileSync(join(dir, decodeURIComponent(name))) : "<!doctype html>");
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const chrome = await launchChrome();
    try {
      const tab = await chrome.openTab();
      const loaded = new Promise((resolve) => {
        tab.on("Page.loadEventFired", resolve);
      });
      await tab.call("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` });
      await loaded;
      for (const name of suspects) {
        const found = await tab.evaluate(`(${compare})(${JSON.stringify(name)}, ${tolerance})`);
        if (found?.size) lines.push(`DIFFERS ${name}  size ${found.size}`);
        else if (found) {
          lines.push(
            `DIFFERS ${name}  ${found.count} px, max delta ${found.most}, box ${found.box.join(",")}`,
          );
          if (out) {
            mkdirSync(out, { recursive: true });
            writeFileSync(join(out, name), Buffer.from(found.image, "base64"));
          }
        }
      }
    } finally {
      await chrome.close();
      server.closeAllConnections();
      server.close();
    }
  }
  for (const line of lines) console.log(line);
  for (const name of onlyLeft) console.log(`ONLY IN ${before}: ${name}`);
  for (const name of onlyRight) console.log(`ONLY IN ${after}: ${name}`);
  console.log(
    `${both.length} compared, ${lines.length} differ, ${onlyLeft.length + onlyRight.length} unpaired`,
  );
  if (both.length === 0 || lines.length + onlyLeft.length + onlyRight.length > 0)
    process.exitCode = 1;
}
