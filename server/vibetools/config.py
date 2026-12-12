from __future__ import annotations

import os
import sys
from pathlib import Path

FROZEN = hasattr(sys, "_MEIPASS")

if FROZEN:
    RESOURCE_ROOT = Path(sys._MEIPASS)  # type: ignore[attr-defined]
    DEFAULT_REGISTRY = RESOURCE_ROOT / "registry.json"
else:
    # server/vibetools/config.py -> repository root
    RESOURCE_ROOT = Path(__file__).resolve().parents[2]
    # 控制面服务打包目录：生成器会把注册表同步到 server/data/registry.json
    SERVICE_ROOT = Path(__file__).resolve().parents[1]
    BUNDLED_REGISTRY = SERVICE_ROOT / "data" / "registry.json"
    DEFAULT_REGISTRY = (
        BUNDLED_REGISTRY
        if BUNDLED_REGISTRY.exists()
        else RESOURCE_ROOT / "src" / "generated" / "registry.json"
    )

REGISTRY_PATH = Path(os.environ.get("VIBETOOLS_REGISTRY", DEFAULT_REGISTRY))

FRONTEND_DIR = Path(
    os.environ.get(
        "VIBETOOLS_FRONTEND",
        RESOURCE_ROOT / ("frontend" if FROZEN else "out"),
    )
)
