import { Hono } from "hono";

const COUNTER_KEY = "demo-counter";

export const cache = new Hono<{ Bindings: Env }>();

// Simple KV demo: every request increments and returns a counter,
// showing a KV read-modify-write round trip.
cache.post("/counter", async (c) => {
  const current = await c.env.CACHE.get(COUNTER_KEY);
  const next = (current ? parseInt(current, 10) : 0) + 1;
  await c.env.CACHE.put(COUNTER_KEY, next.toString());
  return c.json({ counter: next });
});

cache.get("/counter", async (c) => {
  const current = await c.env.CACHE.get(COUNTER_KEY);
  return c.json({ counter: current ? parseInt(current, 10) : 0 });
});
