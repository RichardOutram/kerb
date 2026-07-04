# Agentic Cloudflare Starter

A TypeScript, Cloudflare-native full-stack starter. **This is a template with zero business
logic** — clone it, then start a fresh spec for whatever you're actually building.

- `apps/api` — a [Hono](https://hono.dev) API, deployed as a standalone Cloudflare Worker, with
  D1, KV, and R2 example routes and a real `/health` check.
- `apps/web` — a Next.js app, deployed to a Cloudflare Worker via the
  [OpenNext adapter](https://opennext.js.org/cloudflare). A minimal status page that calls
  `apps/api`'s `/health` route and shows whether D1, KV, and R2 are reachable.
- `packages/shared` — shared TypeScript types used by both apps.

## Prerequisites

- Node.js 20+
- [pnpm](https://pnpm.io) 10+ (`corepack enable` will pick up the version pinned in `package.json`)
- A [Cloudflare account](https://dash.cloudflare.com/sign-up) (free tier is enough) and the
  [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) logged in (`wrangler login`,
  run from `apps/api` or `apps/web` — see below)

## First-time setup

```bash
pnpm install
```

That's it for local development — see below. You only need Cloudflare account access once you
want to deploy or run against real D1/KV/R2 in the cloud.

## Local development

```bash
pnpm dev
```

This runs `apps/api` (`wrangler dev`, http://localhost:8787) and `apps/web` (`next dev`,
http://localhost:3000) in parallel. **Local dev works with zero Cloudflare account setup** —
`wrangler dev` simulates D1/KV/R2 locally regardless of the placeholder IDs committed in
`wrangler.jsonc`.

Copy `apps/web/.env.example` to `apps/web/.env.local` (already defaults to
`http://localhost:8787`) so the status page knows where to find the local API.

Run everything else from the repo root:

```bash
pnpm lint          # eslint across the whole workspace
pnpm typecheck     # tsc --noEmit in every package
pnpm test          # vitest in apps/api and apps/web
pnpm format        # prettier --write
```

## Environments: local vs preview vs production

Cloudflare treats these as **entirely independent** — this is the single most common gotcha with
Workers. A secret set for production is _not_ automatically available in preview, and preview
resources (D1/KV/R2) are separate from production ones by design in this template's
`wrangler.jsonc` (`env.preview` / `env.production` blocks). Local `wrangler dev` uses its own
locally-simulated storage and never touches real cloud resources unless you pass `--remote`.

|         | Local dev                                      | Preview                                       | Production                                    |
| ------- | ---------------------------------------------- | --------------------------------------------- | --------------------------------------------- |
| Storage | Simulated (Miniflare), on disk in `.wrangler/` | Real Cloudflare resources, separate from prod | Real Cloudflare resources                     |
| Secrets | `.dev.vars` (gitignored)                       | `wrangler secret put <NAME> --env preview`    | `wrangler secret put <NAME> --env production` |
| Deploy  | `wrangler dev`                                 | `wrangler deploy --env preview`               | `wrangler deploy --env production`            |

## Setting up real Cloudflare resources (D1 / KV / R2)

Wrangler can create a resource **and** patch `wrangler.jsonc` for you in one command, via
`--update-config` — no custom scripts needed. Run these from `apps/api` for each environment you
want to stand up (repeat with `--env preview` / `--env production`, or omit `--env` for the base
config used by `wrangler dev --remote`):

```bash
cd apps/api

wrangler login

# Production
wrangler d1 create agentic-cloudflare-starter-db-production --env production --binding DB --update-config
wrangler kv namespace create CACHE --env production --binding CACHE --update-config
wrangler r2 bucket create agentic-cloudflare-starter-uploads-production --binding UPLOADS --update-config

# Apply the D1 schema to the new remote database
wrangler d1 migrations apply agentic-cloudflare-starter-db-production --env production --remote
```

> **R2 gotcha**: if `r2 bucket create` fails with `Please enable R2 through the Cloudflare
Dashboard`, that's a one-time account-level opt-in (Dashboard → R2 → Enable R2, free tier is
> fine) — Wrangler can't do it via the API.

Repeat the same three commands with `--env preview` for a separate preview environment. Then set
`apps/web`'s `NEXT_PUBLIC_API_URL` (build-time) and `apps/api`'s `ALLOWED_ORIGIN` var (for CORS) to
match wherever each app ends up deployed.

Deploy each app:

```bash
cd apps/api  && wrangler deploy --env production
cd apps/web  && NEXT_PUBLIC_API_URL=https://your-api-url pnpm run deploy
```

(`apps/web`'s `deploy` script runs `opennextjs-cloudflare build && opennextjs-cloudflare deploy`
for you.)

## Custom domains

Every Worker gets a free `<name>.<your-subdomain>.workers.dev` URL with no setup. To use your own
domain:

1. **Point your domain's nameservers at Cloudflare** (Dashboard → Add a Site → Full setup). This
   is a one-time, free, account-level step at your registrar. (Cloudflare's Enterprise-only
   "subdomain NS delegation" feature is _not_ required or available on Free/Pro/Business — Full
   setup is the standard path everyone uses.)
2. Once the zone is active, uncomment the `routes` block in the relevant `env` in `wrangler.jsonc`
   for each app, e.g.:
   ```jsonc
   "routes": [{ "pattern": "api.yourdomain.dev", "custom_domain": true }]
   ```
3. Redeploy. Wrangler attaches the [Custom Domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
   automatically (DNS + SSL cert provisioning, usually seconds).

## Adding a new Cloudflare binding

`apps/api/wrangler.jsonc` has commented examples for Workers AI, Vectorize, Browser Rendering, and
Queues right where you'd add them. After adding a binding:

```bash
pnpm --filter @agentic-cloudflare-starter/api cf-typegen   # regenerates src/env.d.ts
```

(`apps/web` uses `pnpm --filter @agentic-cloudflare-starter/web cf-typegen` for its own
`cloudflare-env.d.ts`.)

## CI/CD

- **On every pull request** (`.github/workflows/ci.yml`): install, lint, typecheck, test, build,
  then `wrangler versions upload` for both apps — a real preview URL gets posted as a PR comment so
  you can click through and see the change running before merging. Skipped for PRs from forks
  (secrets aren't available to those, by GitHub design).
- **On merge to `main`** (`.github/workflows/deploy.yml`): `wrangler deploy --env production` for
  both apps.

Both workflows need these repo secrets and variables (Settings → Secrets and variables → Actions):

| Name                    | Type     | Where to get it                                                                           |
| ----------------------- | -------- | ----------------------------------------------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`  | Secret   | Dashboard → My Profile → API Tokens → "Edit Cloudflare Workers" template                  |
| `CLOUDFLARE_ACCOUNT_ID` | Secret   | Dashboard → Workers & Pages → Overview (right sidebar)                                    |
| `PRODUCTION_API_URL`    | Variable | The URL `apps/api` deploys to in production (its custom domain, or the `workers.dev` URL) |

**Both workflows require you to have already provisioned the corresponding preview/production
D1, KV, and R2 resources** (see "Setting up real Cloudflare resources" above) — until then,
`wrangler versions upload` / `wrangler deploy` will fail because the placeholder IDs in
`wrangler.jsonc` don't point at anything real. That's expected on a fresh clone.
