#!/usr/bin/env bash
#
# Container entrypoint for the Reloaded 3DGS pipeline.
# The worker (apps/worker) creates a RunPod pod with this image, sets the env
# vars below, waits for the pod to EXIT, then reads the deterministic output
# keys from R2.
#
# Required env:
#   JOB_TYPE              colmap | train | postprocess
#   TOUR_ID               UUID of the tour
#   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET
#
# Per-job env:
#   colmap:        INPUT_KEY (uploaded video/zip key on R2)
#   train:         COLMAP_KEY, IMAGES_KEY, TIER (XS|S|M|L|XL, default M)
#   postprocess:   PLY_KEY
#
# Output keys (deterministic, read by worker after exit):
#   colmap:        tours/<TOUR_ID>/colmap/colmap.tar.gz
#                  tours/<TOUR_ID>/colmap/images.tar.gz
#   train:         tours/<TOUR_ID>/train/output.ply
#   postprocess:   tours/<TOUR_ID>/viewer/manifest.json + chunks
#                  tours/<TOUR_ID>/viewer/thumbnail.webp
#                  tours/<TOUR_ID>/viewer/poster.webp

set -euo pipefail

log() { echo "[entrypoint] $*" >&2; }
fail() { log "FATAL: $*"; exit 1; }

: "${JOB_TYPE:?JOB_TYPE required}"
: "${TOUR_ID:?TOUR_ID required}"
: "${R2_ACCOUNT_ID:?R2_ACCOUNT_ID required}"
: "${R2_ACCESS_KEY_ID:?R2_ACCESS_KEY_ID required}"
: "${R2_SECRET_ACCESS_KEY:?R2_SECRET_ACCESS_KEY required}"
: "${R2_BUCKET:?R2_BUCKET required}"

export AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID"
export AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY"
export AWS_DEFAULT_REGION="auto"
R2_ENDPOINT="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
S3="aws s3 --endpoint-url=${R2_ENDPOINT}"

WORK="/work"
mkdir -p "$WORK"
cd "$WORK"

case "$JOB_TYPE" in

  colmap)
    : "${INPUT_KEY:?INPUT_KEY required for colmap job}"
    OUT_PREFIX="tours/${TOUR_ID}/colmap"

    log "downloading source from s3://${R2_BUCKET}/${INPUT_KEY}"
    SOURCE_FILE="$WORK/source/$(basename "$INPUT_KEY")"
    mkdir -p "$WORK/source"
    $S3 cp "s3://${R2_BUCKET}/${INPUT_KEY}" "$SOURCE_FILE"

    case "$SOURCE_FILE" in
      *.mp4|*.MP4|*.mov|*.MOV|*.mkv|*.MKV)
        log "extracting frames from video"
        python /scripts/python/extract_frames.py \
          --video "$SOURCE_FILE" \
          --output-dir "$WORK/frames" \
          --fps "${EXTRACT_FPS:-3.0}"
        IMAGES_DIR="$WORK/frames"
        MATCHER="sequential"
        ;;
      *.zip|*.ZIP)
        log "unzipping photo bundle"
        mkdir -p "$WORK/frames"
        unzip -q "$SOURCE_FILE" -d "$WORK/frames"
        IMAGES_DIR="$WORK/frames"
        MATCHER="exhaustive"
        ;;
      *)
        fail "unsupported source extension: $SOURCE_FILE"
        ;;
    esac

    log "running colmap (matcher=${MATCHER})"
    python /scripts/python/colmap.py \
      --source-dir "$IMAGES_DIR" \
      --output-dir "$WORK/colmap" \
      --matcher "$MATCHER"

    log "packing colmap output"
    tar czf "$WORK/colmap.tar.gz" -C "$WORK/colmap" .
    tar czf "$WORK/images.tar.gz" -C "$IMAGES_DIR" .

    log "uploading to s3://${R2_BUCKET}/${OUT_PREFIX}/"
    $S3 cp "$WORK/colmap.tar.gz" "s3://${R2_BUCKET}/${OUT_PREFIX}/colmap.tar.gz"
    $S3 cp "$WORK/images.tar.gz" "s3://${R2_BUCKET}/${OUT_PREFIX}/images.tar.gz"

    IMAGE_COUNT=$(find "$IMAGES_DIR" -maxdepth 1 -type f | wc -l)
    log "colmap done — image_count=${IMAGE_COUNT}"
    ;;

  train)
    : "${COLMAP_KEY:?COLMAP_KEY required for train job}"
    : "${IMAGES_KEY:?IMAGES_KEY required for train job}"
    OUT_PREFIX="tours/${TOUR_ID}/train"
    TIER="${TIER:-M}"

    mkdir -p "$WORK/colmap" "$WORK/images" "$WORK/output"
    log "downloading colmap bundle s3://${R2_BUCKET}/${COLMAP_KEY}"
    $S3 cp "s3://${R2_BUCKET}/${COLMAP_KEY}" "$WORK/colmap.tar.gz"
    tar xzf "$WORK/colmap.tar.gz" -C "$WORK/colmap"

    log "downloading images bundle s3://${R2_BUCKET}/${IMAGES_KEY}"
    $S3 cp "s3://${R2_BUCKET}/${IMAGES_KEY}" "$WORK/images.tar.gz"
    tar xzf "$WORK/images.tar.gz" -C "$WORK/images"

    log "running gsplat training (tier=${TIER})"
    python /scripts/python/train.py \
      --colmap-dir "$WORK/colmap/sparse/0" \
      --images-dir "$WORK/images" \
      --output-ply "$WORK/output/output.ply" \
      --tier "$TIER"

    log "uploading .ply to s3://${R2_BUCKET}/${OUT_PREFIX}/output.ply"
    $S3 cp "$WORK/output/output.ply" "s3://${R2_BUCKET}/${OUT_PREFIX}/output.ply"
    log "train done"
    ;;

  postprocess)
    : "${PLY_KEY:?PLY_KEY required for postprocess job}"
    OUT_PREFIX="tours/${TOUR_ID}/viewer"

    mkdir -p "$WORK/viewer"
    log "downloading .ply s3://${R2_BUCKET}/${PLY_KEY}"
    $S3 cp "s3://${R2_BUCKET}/${PLY_KEY}" "$WORK/input.ply"

    log "running splat-transform"
    splat-transform "$WORK/input.ply" "$WORK/viewer/manifest.json"

    if command -v ffmpeg >/dev/null 2>&1; then
      log "extracting thumbnail/poster from middle frame of any video in colmap bundle (best-effort)"
      # If we have access to a still from colmap_images we could use it. For
      # now generate a placeholder grey image — this is good enough to avoid
      # 404s and the real thumbnail strategy is M2.5.
      ffmpeg -y -f lavfi -i color=c=0x222222:s=1280x720:d=0.1 -frames:v 1 \
        "$WORK/viewer/thumbnail.webp" 2>/dev/null || true
      ffmpeg -y -f lavfi -i color=c=0x222222:s=2560x1440:d=0.1 -frames:v 1 \
        "$WORK/viewer/poster.webp" 2>/dev/null || true
    fi

    log "uploading viewer assets to s3://${R2_BUCKET}/${OUT_PREFIX}/"
    $S3 cp --recursive "$WORK/viewer" "s3://${R2_BUCKET}/${OUT_PREFIX}"
    log "postprocess done"
    ;;

  *)
    fail "unknown JOB_TYPE: $JOB_TYPE"
    ;;
esac

log "exiting with code 0"
exit 0
