"use client";

import { useCallback, useEffect, useState } from "react";
import type { HealthResponse } from "@agentic-cloudflare-starter/shared";
import { fetchHealth } from "@/lib/api-client";

type LoadState =
  | { phase: "loading" }
  | { phase: "loaded"; health: HealthResponse }
  | { phase: "error"; message: string };

function StatusDot({ status }: { status: "ok" | "error" }) {
  return (
    <span
      className={`inline-block h-2.5 w-2.5 rounded-full ${
        status === "ok" ? "bg-[--color-status-ok]" : "bg-[--color-status-error]"
      }`}
      aria-hidden
    />
  );
}

function BindingRow({
  name,
  check,
}: {
  name: string;
  check: { status: "ok" | "error" };
}) {
  return (
    <li className="flex items-center justify-between border-b border-black/5 py-3 last:border-0 dark:border-white/10">
      <span className="font-medium">{name}</span>
      <span className="flex items-center gap-2 text-sm">
        <StatusDot status={check.status} />
        {check.status === "ok" ? "Reachable" : "Unreachable"}
      </span>
    </li>
  );
}

export default function Home() {
  const [state, setState] = useState<LoadState>({ phase: "loading" });

  const runCheck = useCallback(() => {
    fetchHealth()
      .then((health) => setState({ phase: "loaded", health }))
      .catch((error: unknown) =>
        setState({
          phase: "error",
          message: error instanceof Error ? error.message : String(error),
        }),
      );
  }, []);

  // Initial state is already "loading", so the effect only needs to kick off the fetch.
  useEffect(() => {
    runCheck();
  }, [runCheck]);

  const refresh = useCallback(() => {
    setState({ phase: "loading" });
    runCheck();
  }, [runCheck]);

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-6 px-6 py-12">
      <div>
        <h1 className="text-2xl font-semibold">Agentic Cloudflare Starter</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Live status of the D1, KV, and R2 bindings behind{" "}
          <code className="rounded bg-black/5 px-1 py-0.5 dark:bg-white/10">
            apps/api
          </code>
          .
        </p>
      </div>

      <div className="rounded-lg border border-black/10 bg-[--color-surface] p-5 shadow-sm dark:border-white/10 dark:bg-[--color-surface-dark]">
        {state.phase === "loading" && (
          <p className="text-sm">Checking bindings…</p>
        )}

        {state.phase === "error" && (
          <p className="text-sm text-[--color-status-error]">
            Failed to load status: {state.message}
          </p>
        )}

        {state.phase === "loaded" && (
          <ul>
            <BindingRow name="D1" check={state.health.checks.d1} />
            <BindingRow name="KV" check={state.health.checks.kv} />
            <BindingRow name="R2" check={state.health.checks.r2} />
          </ul>
        )}
      </div>

      <button
        type="button"
        onClick={refresh}
        className="self-start rounded-md bg-[--color-brand-600] px-4 py-2 text-sm font-medium text-white hover:bg-[--color-brand-900]"
      >
        Refresh
      </button>
    </main>
  );
}
