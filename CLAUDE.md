# Reloaded Realestate — Claude Code Onboarding

Questo è il documento principale che Claude Code deve leggere prima di iniziare qualsiasi task.

## Cos'è Reloaded

Piattaforma SaaS che genera tour 3D fotorealistici (3D Gaussian Splatting) da video catturati con smartphone. Due verticali: real estate (agenzie immobiliari) e hospitality (B&B, vacation rentals, hotel boutique).

## Stato attuale del progetto

**FASE: M0 — Foundation (settimana 1-2)**

Lo scaffolding del monorepo è stato fatto. I package `@reloaded/db` e `@reloaded/shared` sono completi e funzionanti. Le 4 apps (web, viewer, api, worker) hanno README ma vanno scaffoldate.

## Decisioni di prodotto già lockate

1. **Stack**: Turborepo + pnpm, Next.js 15, NestJS 10 (Fastify), Postgres 16 + Prisma + RLS, Redis + BullMQ, Cloudflare R2, Better Auth, Stripe, Resend, RunPod GPU on-demand, PlayCanvas Engine + SuperSplat
2. **Multi-tenancy**: single-schema Postgres con `tenant_id` colonna + RLS policy, NON schema-per-tenant
3. **Pricing**: tier-based su m2 (XS/S/M/L/XL), valori in `packages/shared/src/pricing.ts` — sono **ipotesi da validare**, non definitivi
4. **Verticals**: REAL_ESTATE e HOSPITALITY sotto stesso prodotto, dashboard differenziato ma backend unificato
5. **Auth**: Better Auth self-host, sessione condivisa fra apps/web (dashboard) e apps/api
6. **Tour pubblici**: zero auth, accesso via slug uuidv4 unguessable
7. **Training**: self-host gsplat su RunPod GPU pods on-demand, NON Polycam/Luma API

## Roadmap milestone

- **M0** (week 1-2): Monorepo, DB schema, auth scaffold, infra Docker locale, CI/CD
- **M1** (week 3-5): Upload pipeline, RunPod orchestration, gsplat training, splat-transform LOD
- **M2** (week 6-7): PlayCanvas viewer custom, hotspot, walk mode, branding agenzia, embed iframe
- **M3** (week 8-9): Dashboard, listing CRUD, Stripe subscription, analytics tour, white-label
- **M4** (week 10-12): Onboarding tutorial, capture-app guide, marketing site, primi 5 clienti pilot

## Convenzioni codice

### TypeScript
- `strict: true` ovunque
- `noUncheckedIndexedAccess: true` (no `arr[0]` senza check)
- Path imports via package name (`@reloaded/shared`), mai relativi cross-package
- Zero `any`, usare `unknown` se proprio necessario

### Naming
- File: kebab-case (`tour-status.ts`)
- Component React: PascalCase (`TourCard.tsx`)
- Funzioni/variabili: camelCase
- Costanti globali: SCREAMING_SNAKE_CASE
- DB tables: snake_case_plural (`properties`, `tour_views`)
- Enum values: SCREAMING_SNAKE_CASE

### Errori
- Usare classi errore tipate, mai `throw new Error(string)` per errori business
- API: ritornare HTTP appropriato (400/403/404/409/422/500), MAI 200 con `{ error }`

### Database
- Prisma schema è in `packages/db/prisma/schema.prisma`
- Tutte le query passano per il singleton `prisma` di `@reloaded/db`
- Mai accedere a Prisma da apps/web RSC senza prima settare il tenant context
- Soft delete preferito a hard delete dove sensato (audit trail)

### Multi-tenancy (CRITICO)
- Ogni query DB deve essere scoped al tenant
- Non fidarsi del `tenantId` dal client — sempre derivarlo dalla session/auth
- L'RLS Postgres è il safety net, NON l'unico controllo
- Test: ogni endpoint deve avere un test "user X cannot access tenant Y data"

## Layout monorepo

```
reloaded-realestate/
├── apps/
│   ├── web/          # Next.js — dashboard + marketing
│   ├── viewer/       # Next.js — tour pubblici (edge)
│   ├── api/          # NestJS — backend
│   └── worker/       # Node — orchestra training
├── packages/
│   ├── db/           # Prisma client + schema (PRONTO)
│   ├── shared/       # Zod schemas, pricing, types (PRONTO)
│   ├── viewer-sdk/   # PlayCanvas wrapper (placeholder)
│   └── ui/           # shadcn shared (placeholder)
├── infra/            # IaC (futuro)
├── docs/             # ADR, specs
├── docker-compose.yml
├── turbo.json
├── pnpm-workspace.yaml
└── package.json
```

## Setup locale (prima volta)

```bash
# 1. Install
pnpm install

# 2. Copy env
cp .env.example .env
# Edit .env con i tuoi secret

# 3. Start infra locale
docker compose up -d

# 4. Generate Prisma client + migrate
pnpm db:generate
pnpm db:migrate dev

# 5. Run all in dev
pnpm dev
```

## Per Claude Code: come procedere

Quando ricevi un task, **sempre**:

1. Leggi questo file (`CLAUDE.md`)
2. Leggi il `README.md` dell'app/package coinvolta
3. Controlla lo schema Prisma se tocchi DB
4. Controlla `packages/shared/src/schemas.ts` se l'API riceve input
5. Per ogni nuova feature: scrivi prima test, poi implementazione
6. Non scaffoldare prima di aver letto i README delle apps target

### Ordine consigliato dei task M0

1. Scaffold `apps/api` (NestJS + Fastify) — vedi `apps/api/README.md`
2. Implementa Better Auth in `apps/api` con tabelle Prisma già pronte
3. Scaffold `apps/web` (Next.js) — vedi `apps/web/README.md`
4. Connetti web → api con auth condiviso
5. Implementa tenant signup flow end-to-end
6. CI GitHub Actions (lint + type-check + test)
7. Deploy staging su Hetzner (Coolify) — apps separate

### Ordine consigliato dei task M1

1. Scaffold `apps/worker`
2. R2 service + presigned upload in api
3. Property CRUD + Tour creation in api
4. Upload UI mobile-friendly in web
5. Integrazione RunPod + script Python per gsplat (in `apps/worker/scripts/python/`)
6. Webhook worker → api per stato job
7. Test end-to-end: video upload → tour READY in 60min

## Risorse esterne chiave

- PlayCanvas docs: https://developer.playcanvas.com/user-manual/gaussian-splatting/
- SuperSplat: https://superspl.at/editor
- gsplat: https://github.com/nerfstudio-project/gsplat
- splat-transform: `npm install -g @playcanvas/splat-transform`
- Better Auth: https://better-auth.com
- RunPod API: https://docs.runpod.io/api-reference/

## Cose da NON fare

- Non aggiungere dipendenze pesanti senza giustificazione (ogni 100KB conta sul viewer)
- Non bypass-are RLS con `prisma.$queryRaw` senza ottimo motivo
- Non hardcodare prezzi nei componenti — sempre via `@reloaded/shared/pricing`
- Non creare `lib/utils.ts` global — usare il package giusto
- Non auto-deploy in produzione finché M3 non completo
- Non committare `.env` reale (usa `.env.example`)
