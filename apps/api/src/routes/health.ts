import { Hono } from "hono";
import { successResponse } from "../lib/errors.js";

export const healthRoutes = new Hono();

healthRoutes.get("/", (c) => {
  return successResponse(c, {
    status: "ok",
    version: process.env["npm_package_version"] ?? "unknown",
    timestamp: new Date().toISOString(),
  });
});
