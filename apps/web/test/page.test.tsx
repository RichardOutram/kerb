import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import type { HealthResponse } from "@agentic-cloudflare-starter/shared";
import Home from "../src/app/page";

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

function mockHealthResponse(overrides: Partial<HealthResponse["checks"]> = {}) {
  const ok = { status: "ok" as const, latencyMs: 1 };
  const body: HealthResponse = {
    status: "ok",
    timestamp: new Date().toISOString(),
    checks: { d1: ok, kv: ok, r2: ok, ...overrides },
  };
  return body;
}

describe("Home", () => {
  it("shows all bindings as reachable once the health check resolves", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockHealthResponse(),
      }),
    );

    render(<Home />);

    expect(screen.getByText(/checking bindings/i)).toBeInTheDocument();

    await waitFor(() =>
      expect(screen.getAllByText("Reachable")).toHaveLength(3),
    );
  });

  it("shows an error state when a binding is unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () =>
          mockHealthResponse({
            kv: { status: "error", latencyMs: 5, error: "boom" },
          }),
      }),
    );

    render(<Home />);

    await waitFor(() =>
      expect(screen.getAllByText("Reachable")).toHaveLength(2),
    );
    expect(screen.getByText("Unreachable")).toBeInTheDocument();
  });
});
