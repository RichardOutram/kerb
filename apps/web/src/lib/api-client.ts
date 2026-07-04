import type { HealthResponse } from "@agentic-cloudflare-starter/shared";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function fetchHealth(): Promise<HealthResponse> {
  if (!API_URL) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not set. Copy .env.example to .env.local and point it at your running apps/api instance.",
    );
  }

  const res = await fetch(`${API_URL}/health`);
  if (!res.ok && res.status !== 503) {
    throw new Error(
      `Unexpected response from ${API_URL}/health: ${res.status}`,
    );
  }

  return (await res.json()) as HealthResponse;
}
