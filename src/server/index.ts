import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import api from "./api.js";

const app = new Hono();

app.route("/api", api);

if (process.env.NODE_ENV === "production") {
  app.use(
    "/*",
    serveStatic({ root: "./dist/client" })
  );

  app.get("*", serveStatic({ root: "./dist/client", path: "/index.html" }));
}

const port = parseInt(process.env.PORT || "3000", 10);

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Server running on http://localhost:${info.port}`);
});
