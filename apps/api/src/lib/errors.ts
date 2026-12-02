import type { Context } from "hono";
import type { ErrorCode } from "@agentsphere/shared";

export function errorResponse(
  c: Context,
  status: 400 | 401 | 403 | 404 | 409 | 429 | 500,
  code: ErrorCode,
  message: string,
  details?: Record<string, string[]>,
) {
  return c.json(
    {
      success: false as const,
      error: { code, message, ...(details && { details }) },
    },
    status,
  );
}

export function successResponse<T>(c: Context, data: T, status: 200 | 201 = 200): Response {
  // Cast to Response: Hono's c.json return type is too complex to infer across package boundaries.
  return c.json({ success: true as const, data }, status) as unknown as Response;
}

export function notFound(c: Context, resource = "Resource") {
  return errorResponse(c, 404, "RESOURCE_NOT_FOUND", `${resource} not found.`);
}

export function forbidden(c: Context) {
  return errorResponse(c, 403, "FORBIDDEN", "You do not have permission to perform this action.");
}

export function unauthenticated(c: Context) {
  return errorResponse(c, 401, "UNAUTHENTICATED", "Authentication required.");
}
