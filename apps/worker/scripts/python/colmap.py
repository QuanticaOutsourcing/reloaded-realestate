"""COLMAP sparse reconstruction.

Inputs:
  --source-dir   : directory with extracted frames or photos
  --output-dir   : where to write COLMAP database + sparse model

Pipeline:
  1. feature extraction (SIFT)
  2. feature matching (sequential for video frames, exhaustive for unordered photos)
  3. mapper for sparse reconstruction

Run inside the RunPod container.
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path


def run(cmd: list[str]) -> None:
    print("$", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source-dir", type=Path, required=True, help="frames/photos dir")
    parser.add_argument("--output-dir", type=Path, required=True, help="output dir")
    parser.add_argument(
        "--matcher",
        choices=["sequential", "exhaustive"],
        default="sequential",
        help="sequential for video, exhaustive for unordered photos",
    )
    args = parser.parse_args()

    if not args.source_dir.is_dir():
        print(f"source-dir not found: {args.source_dir}", file=sys.stderr)
        return 1

    args.output_dir.mkdir(parents=True, exist_ok=True)
    db_path = args.output_dir / "database.db"
    sparse_dir = args.output_dir / "sparse"
    sparse_dir.mkdir(exist_ok=True)

    if db_path.exists():
        db_path.unlink()

    run([
        "colmap", "feature_extractor",
        "--database_path", str(db_path),
        "--image_path", str(args.source_dir),
        "--ImageReader.single_camera", "1",
        "--SiftExtraction.use_gpu", "1",
    ])

    matcher_cmd = "sequential_matcher" if args.matcher == "sequential" else "exhaustive_matcher"
    run([
        "colmap", matcher_cmd,
        "--database_path", str(db_path),
        "--SiftMatching.use_gpu", "1",
    ])

    run([
        "colmap", "mapper",
        "--database_path", str(db_path),
        "--image_path", str(args.source_dir),
        "--output_path", str(sparse_dir),
    ])

    if not any(sparse_dir.iterdir()):
        print("colmap mapper produced no sparse model", file=sys.stderr)
        return 2

    print(f"colmap done -> {sparse_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
