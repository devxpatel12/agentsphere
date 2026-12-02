import "dotenv/config";
import { serve } from "@hono/node-server";
import { createApp } from "./app.js";

const port = parseInt(process.env["PORT"] ?? "3001", 10);
const app = createApp();

serve({ fetch: app.fetch, port }, (info: { port: number }) => {
  console.log(`API server running at http://localhost:${info.port}`);
});
