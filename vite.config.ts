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

// Relative base so the built bundle works both when hosted at a web root and
// when loaded from the `chrome-extension://<id>/` origin as an extension.
export default defineConfig({
  base: "./",
  plugins: [react(), copyExtensionArtifacts(), tradesCsvApi()],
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
