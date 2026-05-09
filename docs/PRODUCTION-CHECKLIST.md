# Production checklist

Tutto il codice è scaffoldato. Prima di accettare il primo cliente reale,
serve completare i punti sotto. Sono raggruppati per categoria; le voci che
**richiedono credenziali tue / account esterni** sono marcate con 🔑.

## 1. Database (locale OK, prod TODO)

### Locale (✅ già fatto)

- [x] `docker compose up -d` — postgres su `:5433`, redis su `:6379`, minio `:9000/9001`
- [x] `pnpm --filter @reloaded/db exec prisma migrate dev --name init`
- [x] `docker exec -i reloaded_postgres psql -U reloaded -d reloaded < packages/db/prisma/sql/rls.sql`
- [x] `pnpm db:seed` — 10 tier in `pricing_tier_config`

### Produzione

- [ ] 🔑 **Aurora / RDS / Hetzner Postgres** dedicato (Postgres 16+)
- [ ] **Postgres role separation** — il `rls.sql` raccomanda due utenti:
  - `reloaded_app` (usato da api/web, RLS attivo)
  - `reloaded_admin` (usato da migrations/worker/viewer-public-fetch, `BYPASSRLS`)

  ```sql
  CREATE ROLE reloaded_app LOGIN PASSWORD '...';
  CREATE ROLE reloaded_admin LOGIN PASSWORD '...' BYPASSRLS;
  GRANT CONNECT ON DATABASE reloaded TO reloaded_app, reloaded_admin;
  GRANT USAGE ON SCHEMA public TO reloaded_app, reloaded_admin;
  GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO reloaded_app;
  GRANT ALL ON ALL TABLES IN SCHEMA public TO reloaded_admin;
  ```

- [ ] Backup automatici giornalieri (Aurora point-in-time recovery o `pg_dump` cron)
- [ ] Connection pool: PgBouncer in transaction mode (Prisma supporta solo session mode senza modifiche)

## 2. Storage R2

- [ ] 🔑 **Cloudflare R2 bucket** `reloaded-tours` (e/o `-staging`, `-dev`)
- [ ] R2 access keys → `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY`
- [ ] **CORS sul bucket** — il browser fa PUT diretti via presigned URL.

  ```json
  [
    {
      "AllowedOrigins": ["https://app.reloaded.example", "http://localhost:3000"],
      "AllowedMethods": ["PUT", "GET", "HEAD"],
      "AllowedHeaders": ["content-type", "x-amz-*"],
      "MaxAgeSeconds": 3600
    }
  ]
  ```

- [ ] **Public URL** `R2_PUBLIC_URL` — pubblico R2 dev URL o domain custom (`https://tours-cdn.reloaded.example`)
- [ ] Lifecycle: chunks 3DGS sono multi-MB, considera transition a R2 archive dopo 12 mesi se il tour non viene più visualizzato

## 3. Stripe

- [ ] 🔑 **Stripe account** in modalità test → poi production
- [ ] `STRIPE_SECRET_KEY` (sk_test... → sk_live...) e `STRIPE_PUBLISHABLE_KEY`
- [ ] **Webhook endpoint** registrato verso `https://api.reloaded.example/api/v1/billing/webhook`
- [ ] `STRIPE_WEBHOOK_SECRET` (whsec_...) — il signature check è già implementato
- [ ] Eventi da abbonarsi: `invoice.paid`, `invoice.payment_succeeded`, `invoice.payment_failed`
- [ ] **Tax**: per IT serve Stripe Tax o manual VAT — non è ancora wired
- [ ] **Auto-finalize invoices** — oggi creiamo `InvoiceItem` ma non finalizziamo l'Invoice. Decidere policy:
  - Finalize a fine mese (cron)
  - Finalize on demand (button "fatturami ora")
  - Subscription mensile con $`InvoiceItem` accumulati

## 4. RunPod GPU pipeline

- [ ] 🔑 **RunPod account** + API key in `RUNPOD_API_KEY`
- [ ] **Build immagine container**:

  ```bash
  cd apps/worker/scripts
  docker build -f Dockerfile.runpod -t YOUR_REGISTRY/reloaded-gsplat:0.1.0 .
  docker push YOUR_REGISTRY/reloaded-gsplat:0.1.0
  ```

  Build prima volta ~30 min (COLMAP from source + gsplat). Image finale ~6-8 GB.

- [ ] **RunPod template** che usa quell'immagine + `RUNPOD_TEMPLATE_ID` punta al tag
- [ ] Verificare `gpuTypeIds` — la API REST cambia tra versioni. Il default attuale è `process.env.RUNPOD_GPU_TYPE = "NVIDIA RTX 4090"`. Per CPU pod (postprocess) usiamo array vuoto: confermare che RunPod accetta o usare un GPU economico
- [ ] **Test end-to-end**: `pnpm --filter @reloaded/worker dev`, lancia un tour e verifica che la pipeline COLMAP→TRAIN→POSTPROCESS arrivi a `READY`

## 5. Email — Resend

- [ ] 🔑 **Resend account** → `RESEND_API_KEY`
- [ ] **Dominio verificato** + `RESEND_FROM_EMAIL=noreply@reloaded.example` (SPF/DKIM/DMARC)
- [ ] Senza chiave, il servizio logga gli email come no-op (visibile nei log api con prefisso `[email-mock]`)

## 6. Auth — Better Auth

- [ ] **`BETTER_AUTH_SECRET`** — random 32+ bytes (`openssl rand -base64 32`)
- [ ] **`BETTER_AUTH_URL`** = base URL di apps/web in produzione (`https://app.reloaded.example`)
- [ ] **Email verification** in Better Auth è disabilitato di default — abilitarlo per produzione (`emailAndPassword: { requireEmailVerification: true }`) e wirare con Resend
- [ ] **Rate limiting** sui signup/login — ThrottlerGuard è globale a `120 req/min`, considerare un bucket più stretto per auth endpoints

## 7. Domini & TLS

- [ ] 🔑 **Domini**:
  - `app.reloaded.example` → apps/web
  - `tour.reloaded.example` → apps/viewer
  - `api.reloaded.example` → apps/api
- [ ] **Wildcard custom domain** per tenant pro: `*.tour.reloaded.example` o `Tenant.customDomain` con SSL via Let's Encrypt automatico (Caddy / Traefik)
- [ ] **CORS apps/api** in `main.ts` legge `NEXT_PUBLIC_APP_URL` ma in produzione lascia che sia configurabile da una env var separata `CORS_ORIGINS=...,...` (TODO)

## 8. Deploy infrastruttura

CLAUDE.md indica **Hetzner + Coolify**. Alternativi: Fly.io, Railway, AWS ECS.

- [ ] 🔑 **Hetzner Cloud server** (CCX dedicated o CX standard) + Coolify installato
- [ ] **`apps/api`** dockerfile mancante — da scrivere: `node:20-alpine` + `pnpm build` + `node dist/main.js`
- [ ] **`apps/worker`** dockerfile mancante — stesso pattern, `node dist/index.js`
- [ ] **`apps/web`** + **`apps/viewer`** — Next.js può essere deployato su Vercel (raccomandato) o self-hosted con `next start`
- [ ] **CDN viewer**: Cloudflare in front di apps/viewer per cachare i chunks splat (`Cache-Control: public, max-age=31536000` su `tours/*/viewer/*`)

## 9. Monitoring & osservabilità

- [ ] 🔑 **Sentry DSN** — `SENTRY_DSN` non wireato in nessuna app, da fare per `apps/api`/`apps/worker`/`apps/web`
- [ ] **Uptime checks** su `/health` e `/health/ready` di apps/api
- [ ] **Postgres metrics**: lock contention, query slow log
- [ ] **BullMQ dashboard**: usare `bull-board` montato su un endpoint admin protetto
- [ ] **Costo RunPod** è già tracciato (`Job.costCents`/`costUsd`) — costruire un dashboard "GPU spend per tenant" per margin tracking

## 10. Sicurezza

- [ ] **Secrets in vault** — non committare `.env`, usare Coolify secrets o AWS Secrets Manager
- [ ] **`INTERNAL_API_TOKEN`** rotato regolarmente
- [ ] **Webhook idempotency** Stripe — già presente via upsert su `stripeInvoiceId`
- [ ] **Tour public slug** è UUID v4 unguessable — OK
- [ ] **R2 presigned PUT** durata 10 min (default) — OK
- [ ] **Pen test** su signup, multi-tenancy isolation, RLS bypass tentati
- [ ] **GDPR**: viewer non setta cookie persistenti, OK. Per dashboard, aggiungere cookie banner se metti analytics 3rd-party (oggi non ce ne sono)
- [ ] **DPO / Privacy policy / TOS** — pagine legali mancanti

## 11. Performance budget

- [ ] **apps/viewer first load JS**: budget < 150 KB gzipped (CLAUDE.md). Verificare con `next build` analyzer
- [ ] **viewer LCP < 2.5s su 4G** — splat manifest fetched ASAP, canvas mounted on click (già fatto)
- [ ] **apps/web TTFB < 500ms** dietro CDN
- [ ] **Lighthouse audit** su tutte le marketing pages

## 12. Validazione di prodotto

- [ ] **15 interviste con agenzie e B&B** — pricing in `pricing_tier_config` è ipotesi, va validato
- [ ] **5 clienti pilot** — CLAUDE.md M4: "primi 5 clienti pilot"
- [ ] **NPS / feedback loop** post primo tour pubblicato
- [ ] **Margin check**: usare `calculateUnitEconomics()` su prezzi reali e confrontare con `Job.costCents` aggregato per tour

## Avviare lo stack locale (riferimento veloce)

```bash
docker compose up -d
DATABASE_URL='postgresql://reloaded:reloaded@localhost:5433/reloaded?schema=public' pnpm --filter @reloaded/db exec prisma migrate dev
docker exec -i reloaded_postgres psql -U reloaded -d reloaded < packages/db/prisma/sql/rls.sql
pnpm db:seed

# 4 terminali
pnpm --filter @reloaded/api dev      # :4000   swagger /docs
pnpm --filter @reloaded/web dev      # :3000   dashboard + marketing
pnpm --filter @reloaded/viewer dev   # :3001   tour pubblici
pnpm --filter @reloaded/worker dev   # consuma jobs
```

## Comandi utili durante lo sviluppo

```bash
pnpm type-check          # turbo cache, full monorepo
pnpm lint                # ESLint flat config
pnpm test                # vitest workspace
pnpm format              # prettier write
pnpm db:studio           # Prisma Studio su :5555
```
