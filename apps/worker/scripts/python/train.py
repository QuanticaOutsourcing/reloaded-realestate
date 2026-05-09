"""3D Gaussian Splatting training using gsplat.

Inputs:
  --colmap-dir   : directory containing COLMAP sparse output (sparse/0/...)
  --images-dir   : directory containing the source images used by COLMAP
  --output-ply   : path where the trained .ply will be written
  --iterations   : training iterations (default 30000)
  --tier         : pricing tier override for densification budget (XS|S|M|L|XL)

Notes:
  - Designed to run inside a RunPod GPU container (RTX 4090 or similar).
  - Uses gsplat trainer with mostly default hyperparameters.
  - NOT optimized — first version is correctness over speed.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

# gsplat imports are heavy; do them lazily inside main() so that --help is fast
# even when torch / cuda libraries are not yet installed.

TIER_BUDGET = {
    "XS": {"iterations": 15000, "max_gaussians": 500_000},
    "S": {"iterations": 20000, "max_gaussians": 1_000_000},
    "M": {"iterations": 30000, "max_gaussians": 2_000_000},
    "L": {"iterations": 35000, "max_gaussians": 3_000_000},
    "XL": {"iterations": 40000, "max_gaussians": 5_000_000},
}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--colmap-dir", type=Path, required=True)
    parser.add_argument("--images-dir", type=Path, required=True)
    parser.add_argument("--output-ply", type=Path, required=True)
    parser.add_argument("--iterations", type=int, default=None)
    parser.add_argument("--tier", choices=list(TIER_BUDGET.keys()), default="M")
    parser.add_argument("--device", default="cuda")
    args = parser.parse_args()

    budget = TIER_BUDGET[args.tier]
    iterations = args.iterations or budget["iterations"]
    max_gaussians = budget["max_gaussians"]

    if not args.colmap_dir.is_dir():
        print(f"colmap-dir not found: {args.colmap_dir}", file=sys.stderr)
        return 1
    if not args.images_dir.is_dir():
        print(f"images-dir not found: {args.images_dir}", file=sys.stderr)
        return 1

    args.output_ply.parent.mkdir(parents=True, exist_ok=True)

    # Lazy imports — keep --help cheap.
    import torch  # noqa: F401  (validates CUDA)
    from gsplat.distributed import cli  # type: ignore[import-not-found]

    print(f"training tier={args.tier} iterations={iterations} max_gaussians={max_gaussians}",
          flush=True)

    # gsplat exposes a CLI runner; we delegate to it for now. As we mature this
    # script we can replace with direct trainer construction to thread tier
    # budgets and write structured progress events to stdout that the RunPod
    # SSH session captures and forwards to the worker process.
    cli.run([
        "default",
        "--data_dir", str(args.colmap_dir.parent),
        "--data_factor", "1",
        "--result_dir", str(args.output_ply.parent),
        "--max_steps", str(iterations),
        "--strategy.cap_max", str(max_gaussians),
    ])

    # gsplat writes ckpts/*.pt and ply/*.ply under --result_dir; rename last ply
    # to the path the worker expects.
    ply_candidates = sorted(args.output_ply.parent.glob("ply/*.ply"))
    if not ply_candidates:
        print("no .ply produced by gsplat", file=sys.stderr)
        return 2
    ply_candidates[-1].rename(args.output_ply)

    print(f"training done -> {args.output_ply}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
