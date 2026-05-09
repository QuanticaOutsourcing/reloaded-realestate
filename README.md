# Reloaded Realestate

> Tour 3D fotorealistici da smartphone, per agenzie immobiliari e B&B.

## Stack

Turborepo + pnpm · Next.js 15 · NestJS 10 · Postgres 16 · Redis · Cloudflare R2 · Better Auth · Stripe · PlayCanvas Engine · RunPod GPU

## Quick start

```bash
pnpm install
cp .env.example .env  # poi compila i secret
docker compose up -d
pnpm db:generate && pnpm db:migrate dev
pnpm dev
```

## Struttura

| Path | Descrizione |
|------|-------------|
| `apps/web` | Dashboard agenzia + marketing site (Next.js) |
| `apps/viewer` | App pubblica tour 3DGS (Next.js, edge deploy) |
| `apps/api` | Backend NestJS (Fastify) |
| `apps/worker` | Orchestrator BullMQ → RunPod GPU |
| `packages/db` | Prisma schema + client |
| `packages/shared` | Zod schemas, pricing, types |
| `packages/viewer-sdk` | PlayCanvas Engine wrapper |
| `packages/ui` | shadcn/ui shared components |

## Documentazione

- `CLAUDE.md` — onboarding per Claude Code (start here)
- `docs/architecture.md` — architettura sistema
- `docs/pricing.md` — strategia pricing e unit economics

## Status

🚧 In active development — M0 Foundation phase.
