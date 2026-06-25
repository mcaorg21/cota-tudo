import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import api from "./api.js";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = new Hono();

app.route("/api", api);

if (process.env.NODE_ENV === "production") {
  const clientDir = path.resolve(__dirname, "../client");

  app.use(
    "/*",
    serveStatic({
      root: clientDir,
      rewriteRequestPath: (p) => p,
    })
  );

  app.get("*", serveStatic({ root: clientDir, path: "/index.html" }));
}

const port = parseInt(process.env.PORT || "3000", 10);

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Server running on http://localhost:${info.port}`);
});
