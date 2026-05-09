# Python scripts for 3DGS pipeline

These scripts run **inside the RunPod GPU container**, not on the developer machine.

## Pipeline order

1. `extract_frames.py` (only if source is video) — ffmpeg sampling at 2-4 fps
2. `colmap.py` — sparse reconstruction (camera poses + sparse cloud)
3. `train.py` — gsplat training, outputs `.ply`

Post-processing (`splat-transform` for streamed LOD chunks) is not Python — it
runs as a Node CLI on a CPU-only pod, see `apps/worker/src/processors/postprocess.processor.ts`.

## Container expectations

- CUDA 12.1+
- Python 3.11
- COLMAP 3.10 with CUDA support (`colmap` binary in PATH)
- ffmpeg in PATH
- requirements installed from `requirements.txt`

## Local testing

You don't normally run these locally. If you need to:

```bash
python -m venv .venv
source .venv/bin/activate         # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
```

CUDA is required for `gsplat` — CPU-only training is not supported.

## RunPod template

The RunPod pod template (`RUNPOD_TEMPLATE_ID`) must:

- mount this scripts directory at `/scripts`
- expose SSH so the worker can run commands remotely
- have ffmpeg, colmap, and the contents of `requirements.txt` preinstalled

A reference Dockerfile lives at `apps/worker/scripts/Dockerfile.runpod`.
