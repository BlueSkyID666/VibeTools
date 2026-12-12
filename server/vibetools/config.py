from __future__ import annotations

import os
import sys
from pathlib import Path

FROZEN = hasattr(sys, "_MEIPASS")

if FROZEN:
    RESOURCE_ROOT = Path(sys._MEIPASS)  # type: ignore[attr-defined]
else:
    # server/vibetools/config.py -> repository root
    RESOURCE_ROOT = Path(__file__).resolve().parents[2]

REGISTRY_PATH = Path(
    os.environ.get(
        "VIBETOOLS_REGISTRY",
        RESOURCE_ROOT / ("registry.json" if FROZEN else "src/generated/registry.json"),
    )
)

FRONTEND_DIR = Path(
    os.environ.get(
        "VIBETOOLS_FRONTEND",
        RESOURCE_ROOT / ("frontend" if FROZEN else "out"),
    )
)
