# @reloaded/viewer

App pubblica per visualizzare i tour 3DGS.

## Cosa fa

Questa è l'app **leggerissima** che ospita le pagine pubbliche dei tour. Ottimizzata per:
- Edge deploy (Cloudflare Pages)
- First contentful paint < 1.5s su 4G
- Caricamento progressivo dello splat (streamed LOD)
- Zero auth (tour pubblici via slug uuid)
- Embed in iframe per portali immobiliari (Idealista, Casa.it, sito agenzia)

## Pages

- `/[publicSlug]` — pagina tour completo (full-screen viewer + UI overlay branded)
- `/embed/[publicSlug]` — versione embed-friendly (no header/footer, ottimizzata per iframe)
- `/og/[publicSlug]` — Open Graph image generator (SSR with Satori) per social share

## Stack

- Next.js 15 App Router + minimal RSC
- @reloaded/viewer-sdk (PlayCanvas Engine wrapper)
- Tailwind 4 + minimal shadcn (no full UI library)
- Zero client state libraries oltre Query

## Scaffold command

```bash
cd apps/viewer
pnpm create next-app@latest . --typescript --tailwind --app --no-src-dir --import-alias "@/*"
pnpm add @reloaded/db @reloaded/shared @reloaded/viewer-sdk
pnpm add playcanvas
pnpm add lucide-react
```

## Performance budget

- Bundle JS first load: < 150KB gzipped
- LCP: < 2.5s su 4G
- Splat manifest fetched ASAP, chunks streamed in background
- Viewer canvas mounted only after first user interaction (avoid blocking LCP)

## Configurazione embed

Header da settare per iframe-friendly:
```
X-Frame-Options: SAMEORIGIN  →  remove on /embed/* routes
Content-Security-Policy: frame-ancestors *  →  for /embed/* routes
```

Tracking views: ogni request a `/[publicSlug]` o `/embed/[publicSlug]` chiama API `POST /api/views` (fire-and-forget) per analytics.
