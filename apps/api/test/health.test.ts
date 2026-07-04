import { describe, expect, it } from "vitest";
import { env } from "cloudflare:test";
import app from "../src/index.js";

describe("GET /health", () => {
  it("reports ok when D1, KV, and R2 are all reachable", async () => {
    const res = await app.request("/health", {}, env);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({
      status: "ok",
      checks: {
        d1: { status: "ok" },
        kv: { status: "ok" },
        r2: { status: "ok" },
      },
    });
  });
});
