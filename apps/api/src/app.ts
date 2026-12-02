import { Hono } from "hono";
import { logger } from "hono/logger";
import { cors } from "hono/cors";
import { healthRoutes } from "./routes/health.js";
import { projectRoutes } from "./routes/projects.js";
import { runRoutes } from "./routes/runs.js";
import { errorResponse } from "./lib/errors.js";

export function createApp() {
  const app = new Hono();

  app.use("*", logger());
  app.use(
    "*",
    cors({
      origin: process.env["NEXT_PUBLIC_API_URL"] ?? "http://localhost:3000",
      credentials: true,
    }),
  );

  app.route("/health", healthRoutes);
  app.route("/api/projects", projectRoutes);
  app.route("/api", runRoutes);

  app.notFound((c) => errorResponse(c, 404, "RESOURCE_NOT_FOUND", "Route not found."));

  app.onError((err, c) => {
    console.error("Unhandled error:", err);
    return errorResponse(c, 500, "INTERNAL_ERROR", "An unexpected error occurred.");
  });

  return app;
}
