# Architettura Reloaded

## High-level

```
┌──────────────────────────────────────────────────────────────────┐
│  Capture layer (smartphone, browser-based capture, future apps) │
└──────────────────────┬───────────────────────────────────────────┘
                       │ video/photo upload via presigned URL
                       ▼
┌──────────────────────────────────────────────────────────────────┐
│                      apps/web (Next.js)                          │
│  - Dashboard agenzia (auth: Better Auth)                         │
│  - Marketing site                                                │
│  - Mobile-friendly upload UI                                     │
└────────┬─────────────────────────────────────────┬───────────────┘
         │ REST + SSE                              │ direct R2 upload
         ▼                                         ▼
┌──────────────────────────┐         ┌─────────────────────────────┐
│   apps/api (NestJS)      │         │  Cloudflare R2              │
│  - Auth, tenants, CRUD   │◄────────┤  - Sources (cold, 30d)      │
│  - R2 presign            │         │  - Splat LOD (hot, perm)    │
│  - Stripe billing        │         │  - Thumbnails               │
│  - Job triggers          │         └─────────────────────────────┘
└────────┬─────────────────┘                       ▲
         │ enqueue                                 │ download/upload
         ▼                                         │
┌──────────────────────────┐                       │
│  Redis + BullMQ          │                       │
└────────┬─────────────────┘                       │
         │ consume                                 │
         ▼                                         │
┌──────────────────────────┐         ┌─────────────────────────────┐
│  apps/worker (Node)      │────────►│  RunPod GPU (RTX 4090)      │
│  - Orchestrate jobs      │  spawn  │  - COLMAP + gsplat training │
│  - Webhook back to API   │         │  - splat-transform LOD      │
└──────────────────────────┘         └─────────────────────────────┘

                       ┌────────────────────────────┐
                       │  apps/viewer (Next.js)     │
                       │  Edge deploy (CF Pages)    │
                       │  - Public tour pages       │
                       │  - Embed iframe            │
                       │  - PlayCanvas Engine       │
                       └────────────────────────────┘
                                     ▲
                                     │ stream LOD chunks
                                     │
                       ┌────────────────────────────┐
                       │  Cloudflare CDN            │
                       └────────────────────────────┘
```

## Flow critici

### 1. Onboarding nuovo tenant

1. User visita `app.reloaded.it/signup`
2. Sceglie verticale (real estate / hospitality)
3. Compila form: nome agenzia, slug, email, password
4. POST `/api/v1/tenants` → crea Tenant + User OWNER
5. Better Auth invia email verification
6. Redirect a `/app` (trial 14 giorni)

### 2. Upload + training tour

1. User crea Property in dashboard (size m2 → tier pricing visible)
2. Click "Crea tour" → crea Tour DRAFT
3. Mobile flow: scan QR → apre upload UI su smartphone
4. UI chiede video o foto, mostra esempi/best practice
5. Upload a R2 via presigned URL (chunked, resumable)
6. Tour status: DRAFT → UPLOADING → QUEUED
7. API enqueue job COLMAP in BullMQ
8. Worker: consume → spawn pod → run COLMAP → upload sparse → webhook
9. Tour status: QUEUED → COLMAP → TRAINING
10. Worker: same pod → run gsplat 30k iter → upload .ply → webhook
11. Tour status: TRAINING → POSTPROCESS
12. Worker: spawn pod CPU → run splat-transform LOD → upload chunks + thumb → webhook
13. Tour status: POSTPROCESS → READY
14. Email user "il tuo tour è pronto" con link
15. Stripe invoice generated (PAY_PER_TOUR mode) o accumulato (SUBSCRIPTION)

### 3. Public tour view

1. Visitor apre `tour.reloaded.it/[publicSlug]`
2. apps/viewer SSR la page con metadata Open Graph
3. Client mounta `@reloaded/viewer-sdk` con manifest URL
4. SDK fetcha manifest.json (small, ~5KB)
5. SDK inizializza PlayCanvas Engine
6. Streamed LOD: chunks vicini al camera position scaricati prima
7. Mobile: chunk lighter; desktop: chunk full detail
8. POST `/api/v1/views` fire-and-forget per analytics

## Deploy targets

| Component | Target | Reason |
|-----------|--------|--------|
| apps/web | Coolify on Hetzner CCX | Auth + DB proximity |
| apps/viewer | Cloudflare Pages | Edge per latency low |
| apps/api | Coolify on Hetzner CCX | Persistent connections (DB, Redis) |
| apps/worker | Coolify on Hetzner | Long-running, near DB/Redis |
| Postgres | Hetzner managed o Supabase | Stato critico |
| Redis | Hetzner managed o Upstash | Queue stato |
| R2 | Cloudflare | Zero egress |
| CDN | Cloudflare | Bundled con R2 |

## Costi infra stimati (M3, ~50 tenant attivi)

- Hetzner CCX22 (web+api+worker, 4 vCPU 16GB): €40/mese
- Postgres managed: €25/mese
- Redis managed: €15/mese
- R2 storage (10GB tour + 50GB sources rotating): €1/mese
- R2 bandwidth: €0
- Cloudflare Pro: €20/mese
- RunPod GPU: pay-per-use, ~€0.50/tour × 200 tour/mese = €100/mese
- Better Stack + Sentry: €30/mese
- Resend: €20/mese

**Totale**: ~€250/mese fisso + €0.50/tour variabile.
