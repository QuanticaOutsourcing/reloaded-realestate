# @reloaded/worker

Worker Node.js che consuma jobs BullMQ e orchestra training su RunPod GPU pods.

## Cosa fa

**NON gira il training direttamente.** Provisiona pod GPU on-demand su RunPod, fa scaricare i source files dal R2 al pod, fa girare lo script Python (gsplat + COLMAP), riceve i risultati, post-processa con `splat-transform` per generare lo streamed LOD, carica su R2, notifica l'API.

## Pipeline

```
QUEUED  →  COLMAP  →  TRAINING  →  POSTPROCESS  →  READY
            ↓             ↓              ↓
          FAILED       FAILED        FAILED
```

### Step 1: COLMAP (sparse reconstruction)
- Pod GPU spot (RTX 4090) provisionato via RunPod API
- Script Python:
  - Scarica source video/photos da R2
  - Estrae frame se video (ffmpeg)
  - Lancia COLMAP per camera pose estimation
  - Upload sparse point cloud a R2
- Tempo medio: 5-15 min
- Costo medio: €0.05-0.15

### Step 2: TRAINING (3DGS)
- Stesso pod del COLMAP (riuso per evitare cold start)
- Script Python con gsplat:
  - Carica sparse + immagini
  - Training 30k iterations (configurabile per tier)
  - Salva .ply finale
- Tempo medio: 20-40 min
- Costo medio: €0.20-0.40

### Step 3: POSTPROCESS (LOD + thumbnail)
- Pod CPU economico (no GPU needed)
- Node script con `@playcanvas/splat-transform`:
  - Genera streamed LOD chunks (SOG)
  - Genera collision mesh (opzionale)
  - Estrae thumbnail e poster image
  - Upload tutto a R2
- Tempo medio: 2-5 min
- Costo medio: €0.05

## Stack

- Node.js + TypeScript
- BullMQ consumer
- RunPod SDK (`runpod-sdk` o REST API direct)
- @aws-sdk/client-s3 per R2
- @playcanvas/splat-transform CLI

## Scaffold command

```bash
cd apps/worker
pnpm init
# package.json già preconfigurato sotto
pnpm add bullmq ioredis
pnpm add axios zod
pnpm add @aws-sdk/client-s3
pnpm add @reloaded/db @reloaded/shared
pnpm add -D @types/node tsx typescript
```

## Webhook back to API

A ogni state change il worker chiama:
```
POST {API_URL}/api/v1/internal/jobs/events
Header: X-Internal-Token: {INTERNAL_API_TOKEN}
Body: { event, jobId, ... }
```

L'API valida il token, aggiorna il record `Job` in DB, e propaga lo status al `Tour` parent.

## Failure handling

- 3 retry automatici con backoff esponenziale
- Failure persistente: mark Tour FAILED, notifica utente via email, salva logs su R2 per debugging
- Pod sempre cleanati anche on failure (no leak GPU)

## Cost tracking

Ogni Job salva `costCents` calcolato su `(podDurationMin × gpuRatePerMin)`. L'API aggrega per dashboard interno (margin tracking) — NON fatturato all'utente.
