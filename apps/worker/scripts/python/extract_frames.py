"""Extract frames from a source video, sampling at a target FPS.

Inputs:
  --video      : input video path (mp4/mov/mkv)
  --output-dir : where to write extracted frames as zero-padded PNGs
  --fps        : sample rate (default 3.0 — good balance for 3DGS training)

Wraps ffmpeg with sane defaults; assumes ffmpeg is in PATH.
"""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--video", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--fps", type=float, default=3.0)
    args = parser.parse_args()

    if not args.video.is_file():
        print(f"video not found: {args.video}", file=sys.stderr)
        return 1

    args.output_dir.mkdir(parents=True, exist_ok=True)
    out_pattern = args.output_dir / "frame_%05d.png"

    cmd = [
        "ffmpeg", "-y",
        "-i", str(args.video),
        "-vf", f"fps={args.fps}",
        "-q:v", "2",
        str(out_pattern),
    ]
    print("$", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True)

    frame_count = sum(1 for _ in args.output_dir.glob("frame_*.png"))
    if frame_count == 0:
        print("ffmpeg produced no frames", file=sys.stderr)
        return 2
    print(f"extracted {frame_count} frames -> {args.output_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
