from __future__ import annotations

import json
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from . import __version__
from .config import REGISTRY_PATH

app = FastAPI(
    title="VibeTools Control Plane",
    version=__version__,
    description="清单校验、注册表生成与目录数据的控制面。公共站点不依赖此服务的请求路径。",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)


def load_registry() -> dict[str, Any]:
    if not REGISTRY_PATH.exists():
        raise HTTPException(
            status_code=503,
            detail="registry.json 尚未生成；先运行 pnpm --dir web build 或注册表生成器。",
        )
    return json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "vibetools-control-plane", "version": __version__}


@app.get("/api/v1/registry")
def registry() -> dict[str, Any]:
    return load_registry()


@app.get("/api/v1/tools")
def list_tools() -> list[dict[str, Any]]:
    return load_registry()["tools"]


@app.get("/api/v1/tools/{tool_id}")
def get_tool(tool_id: str) -> dict[str, Any]:
    for tool in load_registry()["tools"]:
        if tool["id"] == tool_id:
            return tool
    raise HTTPException(status_code=404, detail="工具不存在")
