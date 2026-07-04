import { Hono } from "hono";
import type {
  BindingCheck,
  HealthResponse,
} from "@agentic-cloudflare-starter/shared";

export const health = new Hono<{ Bindings: Env }>();

async function timed(fn: () => Promise<void>): Promise<BindingCheck> {
  const start = Date.now();
  try {
    await fn();
    return { status: "ok", latencyMs: Date.now() - start };
  } catch (error) {
    return {
      status: "error",
      latencyMs: Date.now() - start,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

health.get("/", async (c) => {
  const [d1, kv, r2] = await Promise.all([
    timed(async () => {
      await c.env.DB.prepare("SELECT 1").first();
    }),
    timed(async () => {
      const key = "health-check";
      await c.env.CACHE.put(key, Date.now().toString(), { expirationTtl: 60 });
      await c.env.CACHE.get(key);
    }),
    timed(async () => {
      await c.env.UPLOADS.head("health-check");
    }),
  ]);

  const status: HealthResponse["status"] =
    d1.status === "ok" && kv.status === "ok" && r2.status === "ok"
      ? "ok"
      : "error";

  const body: HealthResponse = {
    status,
    timestamp: new Date().toISOString(),
    checks: { d1, kv, r2 },
  };

  return c.json(body, status === "ok" ? 200 : 503);
});
