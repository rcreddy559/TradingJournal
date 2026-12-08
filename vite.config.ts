import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react";

import {
  IMAGE_MAX_BYTES,
  IMAGE_MIME_BY_EXTENSION,
  IMAGE_UPLOAD_ENDPOINT,
  IMAGE_URL_PREFIX,
  generateUniqueImageName,
  isSafeImageName,
  validateImageFile,
} from "./src/features/journal/lib/imageUpload";

const rootDir = dirname(fileURLToPath(import.meta.url));

/**
 * Copies the MV3 extension artifacts into the build output.
 *
 * These deliberately live in `extension/` rather than `public/`: keeping
 * `manifest.json` out of `public/` means that folder can never be mistaken for
 * a loadable unpacked extension. Chrome rejects it outright instead of
 * installing a manifest whose `index.html` only exists in `dist/`.
 */
const copyExtensionArtifacts = (): Plugin => ({
  name: "copy-extension-artifacts",
  apply: "build",
  closeBundle() {
    const from = resolve(rootDir, "extension");
    if (!existsSync(from)) return;
    cpSync(from, resolve(rootDir, "dist"), { recursive: true });
  },
});

/**
 * Dev/preview endpoint that persists trades to `assets/trades.csv`, the single
 * store for trades (browsers cannot write into the project folder directly).
 */
const tradesCsvApi = (): Plugin => {
  const file = resolve(rootDir, "assets", "trades.csv");
  const middleware = (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ) => {
    if (req.url?.split("?")[0] !== "/api/trades") return next();
    if (req.method === "GET") {
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.end(existsSync(file) ? readFileSync(file, "utf8") : "");
      return;
    }
    if (req.method === "PUT") {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => {
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, Buffer.concat(chunks));
        res.statusCode = 204;
        res.end();
      });
      return;
    }
    res.statusCode = 405;
    res.end();
  };
  return {
    name: "trades-csv-api",
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
};

/**
 * Dev/preview endpoints for trade images: POST /api/trade-images stores the raw
 * body in `assets/images/` under a unique name; GET /assets/images/<name>
 * serves it back.
 */
const tradeImagesApi = (): Plugin => {
  const dir = resolve(rootDir, "assets", "images");
  const middleware = (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ) => {
    const path = (req.url ?? "").split("?")[0];

    if (path === IMAGE_UPLOAD_ENDPOINT) {
      if (req.method !== "POST") {
        res.statusCode = 405;
        res.end();
        return;
      }
      const mime = String(req.headers["content-type"] ?? "").split(";")[0];
      const query = new URL(req.url ?? "", "http://x").searchParams;
      const chunks: Buffer[] = [];
      let size = 0;
      let rejected = false;
      const fail = (status: number, message: string) => {
        if (rejected) return;
        rejected = true;
        res.statusCode = status;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: message }));
      };
      const invalid = validateImageFile(mime, 0);
      if (invalid) return fail(415, invalid);
      req.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > IMAGE_MAX_BYTES) {
          fail(413, "Image too large");
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on("end", () => {
        if (rejected) return;
        const name = generateUniqueImageName(query.get("name") ?? "", mime);
        mkdirSync(dir, { recursive: true });
        writeFileSync(resolve(dir, name), Buffer.concat(chunks), { flag: "wx" });
        res.statusCode = 201;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ url: IMAGE_URL_PREFIX + name }));
      });
      return;
    }

    if (path.startsWith(IMAGE_URL_PREFIX) && req.method === "GET") {
      const name = decodeURIComponent(path.slice(IMAGE_URL_PREFIX.length));
      const file = resolve(dir, name);
      if (!isSafeImageName(name) || !existsSync(file)) {
        res.statusCode = 404;
        res.end();
        return;
      }
      const ext = name.split(".").pop() ?? "";
      res.setHeader("Content-Type", IMAGE_MIME_BY_EXTENSION[ext]);
      res.end(readFileSync(file));
      return;
    }
    next();
  };
  return {
    name: "trade-images-api",
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
};

// Relative base so the built bundle works both when hosted at a web root and
// when loaded from the `chrome-extension://<id>/` origin as an extension.
export default defineConfig({
  base: "./",
  plugins: [react(), copyExtensionArtifacts(), tradesCsvApi(), tradeImagesApi()],
  server: {
    // Vite's default host (`localhost`) resolves to `::1` on Windows and binds
    // IPv6 only, so anything reaching 127.0.0.1 gets ERR_CONNECTION_REFUSED.
    // Bind the IPv4 loopback explicitly instead.
    host: "127.0.0.1",
    port: 5173,
    // Fail loudly instead of silently drifting to 5174 when a stale dev server
    // still holds the port.
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
    strictPort: true,
  },
});
