# @reloaded/api

Backend NestJS con Fastify adapter.

## Responsabilità

- Auth via Better Auth (delegato a apps/web ma sessioni condivise)
- CRUD: Tenants, Properties, Tours, Hotspots, Users, ApiKeys
- Upload presign per R2 (S3-compatible)
- Tour lifecycle: trigger jobs, webhook handler dal worker
- Billing: Stripe customer/subscription/invoice management + webhook
- Analytics: tour views aggregation
- Public API per integrazioni third-party (esposta via API keys)

## Modules NestJS

```
src/
├── main.ts                    # Fastify bootstrap
├── app.module.ts
├── common/
│   ├── auth/                  # Better Auth integration + guards
│   ├── tenancy/               # tenant resolver + RLS interceptor
│   ├── pipes/                 # ZodValidationPipe
│   └── filters/               # exception filters
├── modules/
│   ├── tenants/
│   ├── users/
│   ├── properties/
│   ├── tours/
│   ├── uploads/               # R2 presigning
│   ├── jobs/                  # webhook from worker
│   ├── billing/               # Stripe
│   ├── webhooks/              # Stripe webhook
│   ├── analytics/             # views, conversion stats
│   └── public-api/            # API-key authenticated endpoints
└── lib/
    ├── stripe.service.ts
    ├── r2.service.ts
    ├── queue.service.ts       # BullMQ producer
    └── runpod.service.ts
```

## Stack

- NestJS 10 + @nestjs/platform-fastify
- Prisma via @reloaded/db
- BullMQ per coda jobs
- @aws-sdk/client-s3 per R2
- Stripe SDK
- Better Auth

## Scaffold command

```bash
cd apps/api
pnpm dlx @nestjs/cli new . --package-manager pnpm --skip-git --strict
# rimuovi @nestjs/platform-express, sostituisci con fastify
pnpm remove @nestjs/platform-express
pnpm add @nestjs/platform-fastify @fastify/multipart
pnpm add @nestjs/config @nestjs/throttler @nestjs/swagger
pnpm add @reloaded/db @reloaded/shared
pnpm add zod @anatine/zod-nestjs
pnpm add bullmq ioredis
pnpm add @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
pnpm add stripe
pnpm add better-auth
```

## Endpoint chiave per M0/M1

```
POST   /api/v1/tenants              # signup + create tenant + owner
GET    /api/v1/tenants/me           # current user's tenant

POST   /api/v1/properties           # create property
GET    /api/v1/properties           # list (tenant-scoped)
GET    /api/v1/properties/:id

POST   /api/v1/tours                # create tour for property
GET    /api/v1/tours/:id
PATCH  /api/v1/tours/:id            # update hotspots, walkpoints, branding
POST   /api/v1/tours/:id/upload     # presign R2 upload
POST   /api/v1/tours/:id/process    # trigger training pipeline
GET    /api/v1/tours/:id/status     # SSE for real-time status

POST   /api/v1/internal/jobs/events # webhook from worker (signed)

POST   /api/v1/billing/checkout     # Stripe Checkout session
GET    /api/v1/billing/portal       # Stripe Customer Portal
POST   /api/v1/billing/webhook      # Stripe webhook (raw body)
```

## Multi-tenancy via RLS

Ogni request authenticated chiama all'inizio:
```sql
SET app.current_tenant_id = '<uuid>';
```

Le policy RLS sui table `properties`, `tours`, `jobs`, `invoices` filtrano automaticamente per `tenant_id = current_setting('app.current_tenant_id')`.

L'interceptor `TenancyInterceptor` setta la variabile a inizio request e la pulisce alla fine.
