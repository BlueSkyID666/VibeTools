from __future__ import annotations

import json
import os
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import __version__
from .config import FRONTEND_DIR, REGISTRY_PATH

app = FastAPI(
    title="VibeTools Control Plane",
    version=__version__,
    description="清单校验、注册表生成与目录数据的控制面。公共站点不依赖此服务的请求路径。",
)

_allowed_origins = os.environ.get("VIBETOOLS_ALLOWED_ORIGINS", "").strip()
ALLOWED_ORIGINS = (
    [origin.strip() for origin in _allowed_origins.split(",") if origin.strip()]
    if _allowed_origins
    else ["http://localhost:3000", "http://127.0.0.1:3000"]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)


def load_registry() -> dict[str, Any]:
    if not REGISTRY_PATH.exists():
        raise HTTPException(
            status_code=503,
            detail="registry.json 尚未生成；先运行 pnpm gen。",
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


@app.api_route(
    "/api/{path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
)
def api_not_found(path: str) -> None:
    """未知 API 路径统一返回 JSON 404，避免落入前端静态托管。"""
    raise HTTPException(status_code=404, detail=f"接口不存在：/{path}")



def mount_frontend() -> bool:
    """桌面发行版：由同一进程托管 Next 静态导出。"""
    index = FRONTEND_DIR / "index.html"
    if not index.exists():
        return False
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
    return True


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request, exc: StarletteHTTPException):
    if exc.status_code == 404 and not request.url.path.startswith("/api"):
        not_found = FRONTEND_DIR / "404.html"
        if not_found.exists():
            return FileResponse(not_found, status_code=404)
    return JSONResponse({"detail": exc.detail}, status_code=exc.status_code)


mount_frontend()
