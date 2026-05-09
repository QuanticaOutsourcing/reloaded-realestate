# @reloaded/web

Dashboard agenzia + sito marketing pubblico.

## Cosa fa

Questa è l'app principale che vede l'utente loggato (proprietario B&B, agente immobiliare, admin agenzia).

## Pages chiave

### Pubbliche (marketing)
- `/` — landing page (hero con tour demo, pricing, CTA "Inizia gratis")
- `/per-agenzie` — pagina marketing real estate
- `/per-bnb` — pagina marketing hospitality
- `/prezzi` — pagina pricing con calculator per metratura
- `/login`, `/signup`, `/forgot-password`

### Authenticated (dashboard)
- `/app` — overview tenant (stats, ultimi tour, attività)
- `/app/properties` — lista properties
- `/app/properties/new` — wizard creazione property
- `/app/properties/[id]` — dettaglio + tour history
- `/app/tours/[id]` — editor tour (hotspots, walkpoints, branding)
- `/app/tours/[id]/upload` — upload wizard mobile-friendly
- `/app/billing` — invoices, payment methods, plan
- `/app/settings` — tenant settings, brand, custom domain
- `/app/team` — utenti tenant + ruoli
- `/app/api-keys` — gestione API keys

## Stack

- Next.js 15 App Router + RSC
- Better Auth (database adapter Prisma)
- Tailwind 4 + shadcn/ui (via @reloaded/ui)
- TanStack Query per client state
- Zod + react-hook-form per form
- Stripe Checkout/Portal embed

## Scaffold command

```bash
cd apps/web
pnpm create next-app@latest . --typescript --tailwind --app --no-src-dir --import-alias "@/*"
pnpm add @reloaded/db @reloaded/shared @reloaded/ui @reloaded/viewer-sdk
pnpm add better-auth @tanstack/react-query @tanstack/react-query-devtools
pnpm add zod react-hook-form @hookform/resolvers
pnpm add stripe @stripe/stripe-js
pnpm add lucide-react sonner date-fns
pnpm add -D @types/node
```

## Variabili env richieste

Vedi `.env.example` root per la lista completa. Critiche per questa app:
- `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`
- `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_VIEWER_URL`
- `STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`

## Multi-tenancy

Il subdomain o path encode il tenant slug:
- Default: `app.reloaded.it/[tenantSlug]/...`
- Custom domain (premium): `tour.agenziaXXX.it/...`

Il middleware Next.js estrae il tenantSlug dalla request, valida che l'utente loggato abbia accesso, e setta il contesto per RSC.
