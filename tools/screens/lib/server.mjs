import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

import { createApi, photoSvg } from "./api.mjs";

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
};
const base = "/family-hub/";

async function bodyOf(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// External scripts are cut: telegram-web-app.js is replaced by the stub of lib/preload.mjs.
const withoutTelegram = (html) =>
  html.replace(/<script src="https:\/\/telegram\.org[^>]*><\/script>/, "");

export async function startServer({ worktree, dist }) {
  const api = await createApi(worktree);

  async function file(path) {
    const content = await readFile(join(dist, normalize(path)));
    return extname(path) === ".html" ? withoutTelegram(content.toString("utf8")) : content;
  }

  async function respond(request, response) {
    const url = new URL(request.url, "http://127.0.0.1");
    const send = (status, type, body) => {
      response.writeHead(status, {
        "content-type": type,
        "cache-control": type.startsWith("text/html") ? "no-store" : "max-age=3600",
      });
      response.end(body);
    };
    const picture = /^\/api\/photo\/([^/]+)\/([^/]+)$/.exec(url.pathname);
    if (picture) {
      const words = decodeURIComponent(
        /scenario=([^;]*)/.exec(request.headers.cookie ?? "")?.[1] ?? "",
      ).split(" ");
      if (words.includes("photos-expired")) {
        response.writeHead(403, { "cache-control": "no-store" });
        return response.end();
      }
      const flat = words.includes("photos-bright")
        ? "#ffffff"
        : words.includes("photos-dark")
          ? "#000000"
          : undefined;
      if (flat) {
        response.writeHead(200, { "content-type": "image/svg+xml", "cache-control": "no-store" });
        return response.end(
          `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><rect width="320" height="320" fill="${flat}"/></svg>`,
        );
      }
      response.writeHead(200, { "content-type": "image/svg+xml", "cache-control": "no-store" });
      return response.end(photoSvg(picture[1], picture[2]));
    }
    if (url.pathname.startsWith("/api/")) {
      const cookie = /scenario=([^;]*)/.exec(request.headers.cookie ?? "")?.[1] ?? "";
      const scenario = new Set(decodeURIComponent(cookie).split(" ").filter(Boolean));
      const answer = api.answer({
        method: request.method,
        url,
        body: await bodyOf(request),
        scenario,
      });
      if (answer === "hang") return undefined;
      response.writeHead(answer.status, {
        "content-type": "application/json",
        "cache-control": "no-store",
      });
      return response.end(JSON.stringify(answer.body));
    }
    if (!url.pathname.startsWith(base)) return send(404, "text/plain", "outside the base");
    const path = url.pathname.slice(base.length);
    if (extname(path) === "") return send(200, types[".html"], await file("index.html"));
    try {
      return send(200, types[extname(path)] ?? "application/octet-stream", await file(path));
    } catch {
      return send(404, "text/plain", path);
    }
  }

  const server = createServer((request, response) => {
    respond(request, response).catch((error) => {
      response.writeHead(500);
      response.end(String(error));
      console.error(error);
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    base,
    problems: api.problems,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
