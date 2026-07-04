# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A **zero-business-logic** Cloudflare starter template (pnpm workspace monorepo). It gets cloned as
the starting point for other projects — do not add product/business logic here. Changes to this
repo itself should stay infrastructure/tooling-level (bindings, CI, config, generic example
routes), matching the pattern already in `apps/api/src/routes/*`.

## Commands

Run from the repo root unless noted:

```bash
pnpm install                # install everything (pnpm workspace: apps/*, packages/*)
pnpm dev                    # runs apps/api (wrangler dev) + apps/web (next dev) in parallel
pnpm lint                   # eslint across the whole workspace
pnpm typecheck              # tsc --noEmit in every package (pnpm -r run typecheck)
pnpm test                   # vitest run in apps/api and apps/web (pnpm -r run test)
pnpm build                  # tsc --noEmit (api) + next build (web)
pnpm format / format:check  # prettier --write / --check
```

Single test file, from inside `apps/api` or `apps/web`:

```bash
pnpm exec vitest run test/health.test.ts
pnpm exec vitest          # watch mode
```

Per-app, scriptable via `pnpm --filter <name> run <script>` (names are
`@agentic-cloudflare-starter/api`, `@agentic-cloudflare-starter/web`,
`@agentic-cloudflare-starter/shared`), or `cd` into the app directory directly.

Regenerating Cloudflare runtime types after editing a `wrangler.jsonc` binding:

```bash
pnpm --filter @agentic-cloudflare-starter/api cf-typegen   # writes apps/api/src/env.d.ts
pnpm --filter @agentic-cloudflare-starter/web cf-typegen   # writes apps/web/cloudflare-env.d.ts
```

Deploy (see README's "Setting up real Cloudflare resources" section — this fails until real
D1/KV/R2 resources exist and replace the `REPLACE_WITH_*` placeholders in `wrangler.jsonc`):

```bash
cd apps/api && wrangler deploy --env production
cd apps/web && NEXT_PUBLIC_API_URL=<api-url> pnpm run deploy
```

## Architecture

**Three packages, two independently deployable Workers:**

- `apps/api` — Hono app (`src/index.ts`) exporting a `fetch` handler, deployed as a standalone
  Cloudflare Worker. Routes live in `src/routes/*.ts` and are mounted in `index.ts` (`/health`,
  `/notes`, `/cache`, `/uploads` — D1, D1, KV, R2 examples respectively). `/health` is the one
  route that matters most: it does real reachability checks (D1 `SELECT 1`, KV put/get, R2
  `head()`), not a hardcoded "ok".
- `apps/web` — Next.js (App Router), but deployed to a Cloudflare **Worker** via the OpenNext
  adapter (`@opennextjs/cloudflare`), **not Cloudflare Pages**. `next dev` is used for local
  dev; `opennextjs-cloudflare build`/`deploy` is the real deploy path (wrapped by the `deploy`/
  `preview` npm scripts). The home page (`src/app/page.tsx`) is a client component that fetches
  `apps/api`'s `/health` and renders D1/KV/R2 status — this is the template's own integration
  test as much as a demo page.
- `packages/shared` — just the `HealthResponse`/`BindingCheck` types, imported by both apps as
  `@agentic-cloudflare-starter/shared`. Keep this package minimal; it's not meant to become a
  general utility dumping ground.

**Cross-app coupling**: `apps/web` calls `apps/api` over HTTP using `NEXT_PUBLIC_API_URL` (a
Next.js build-time env var, set in `.env.local` for dev, passed at build time in CI/deploy).
`apps/api`'s CORS middleware (`src/index.ts`) only allows the origin in its `ALLOWED_ORIGIN` var.
These two must point at each other correctly per environment or the status page will show a CORS/
fetch error, not a binding error.

**Environments**: each `wrangler.jsonc` has three tiers that are _not_ interchangeable —
default/base (used by local `wrangler dev`, simulated storage, safe with placeholder IDs),
`env.preview`, and `env.production` (each with their own D1 database, KV namespace, R2 bucket,
and `ALLOWED_ORIGIN`/vars). Preview and production secrets are set independently via
`wrangler secret put <NAME> --env <env>`.

**ESLint** (`eslint.config.js`, root) is one flat config for the whole workspace: base
TS rules apply everywhere, and `eslint-config-next`'s rules (React hooks, a11y, Core Web Vitals)
are re-scoped via a `files: apps/web/**/...` mapping so they only apply to `apps/web` — don't
lint apps/api against React rules or vice versa. **Root `eslint` is pinned to `9.x`, not `10.x`**:
`eslint-config-next` currently pulls in `eslint-plugin-react`, which doesn't support ESLint 10 yet
(crashes on `react/display-name`). Check upstream compatibility before bumping.

**Testing**: `apps/api` uses `@cloudflare/vitest-pool-workers` (real D1/KV/R2 bindings running in
workerd via Miniflare, configured through a `cloudflareTest(...)` Vite plugin in
`vitest.config.ts`, not the older `defineWorkersConfig` API). `apps/web` uses jsdom +
`@testing-library/react`; RTL doesn't auto-cleanup under Vitest without `test.globals: true`, so
tests explicitly call `cleanup()` in `afterEach`.

**Generated files** (gitignored, regenerate via `cf-typegen` above): `apps/api/src/env.d.ts`,
`apps/web/cloudflare-env.d.ts`, `apps/web/next-env.d.ts`. Don't hand-edit these; don't lint or
prettier-format them (they're excluded in both configs).

**`wrangler.jsonc` placeholder convention**: committed configs use `REPLACE_WITH_*` for resource
IDs and `yourdomain.dev` for custom domain routes — this repo is a public template and must never
have real account-specific IDs/domains committed. `wrangler <resource> create ... --update-config`
is the supported way to provision + patch config in one step (see README).
