import { createMiddleware } from "hono/factory";
import { verifyToken } from "@clerk/backend";
import { unauthenticated } from "../lib/errors.js";

const clerkSecretKey = process.env["CLERK_SECRET_KEY"] ?? "";

export interface AuthContext {
  userId: string;
  orgId: string;
  orgRole: "org:admin" | "org:member";
}

declare module "hono" {
  interface ContextVariableMap {
    auth: AuthContext;
  }
}

export const requireAuth = createMiddleware(async (c, next) => {
  const authHeader = c.req.header("authorization");
  const token = authHeader?.replace("Bearer ", "");

  if (!token) {
    return unauthenticated(c);
  }

  try {
    const payload = await verifyToken(token, { secretKey: clerkSecretKey });

    const userId = payload.sub;
    // Clerk org claims on session tokens
    const orgId = (payload as Record<string, unknown>)["org_id"] as string | undefined;
    const orgRole = (payload as Record<string, unknown>)["org_role"] as string | undefined;

    if (!userId || !orgId || !orgRole) {
      return unauthenticated(c);
    }

    c.set("auth", {
      userId,
      orgId,
      orgRole: orgRole as AuthContext["orgRole"],
    });

    await next();
  } catch {
    return unauthenticated(c);
  }
});
