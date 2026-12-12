import fs from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { nodePolyfills } from "vite-plugin-node-polyfills";

// Dev only: serve api/*.js the way Vercel does, with .env loaded into process.env.
function apiRoutes(): Plugin {
  return {
    name: "ballast-api",
    configureServer(server) {
      if (fs.existsSync(".env")) {
        for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
          const m = line.match(/^([A-Z_]+)=(.*)$/);
          if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
        }
      }
      server.middlewares.use(async (req, res, next) => {
        const m = req.url?.match(/^\/api\/([a-z-]+)/);
        if (!m) return next();
        try {
          const mod = await server.ssrLoadModule(`/api/${m[1]}.js`);
          await mod.default(req, res);
        } catch (e) {
          res.statusCode = 500;
          res.end(String(e));
        }
      });
    },
  };
}

// The browser needs Buffer and friends for @solana/web3.js. The API routes run in Node, so the
// polyfills (which also shim `process`) stay out of the server environment.
const clientOnly = (p: Plugin | Plugin[]): Plugin[] =>
  (Array.isArray(p) ? p : [p]).map((x) => ({ ...x, applyToEnvironment: (env) => env.name === "client" }));

export default defineConfig({
  plugins: [react(), ...clientOnly(nodePolyfills({ include: ["buffer", "crypto", "stream", "util"] })), apiRoutes()],
  build: { chunkSizeWarningLimit: 1500 },
});
