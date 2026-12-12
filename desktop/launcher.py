from __future__ import annotations

import logging
import os
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

HOST = "127.0.0.1"
APP_NAME = "VibeTools"


def _state_dir() -> Path:
    base = os.environ.get("LOCALAPPDATA") or tempfile.gettempdir()
    path = Path(base) / APP_NAME
    path.mkdir(parents=True, exist_ok=True)
    return path


def _setup_logging() -> logging.Logger:
    logging.basicConfig(
        filename=str(_state_dir() / "vibetools.log"),
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
        encoding="utf-8",
    )
    return logging.getLogger(APP_NAME)


logger = _setup_logging()

if sys.stdout is None:
    sys.stdout = open(os.devnull, "w", encoding="utf-8")  # noqa: SIM115
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w", encoding="utf-8")  # noqa: SIM115


def pick_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind((HOST, 0))
        return int(sock.getsockname()[1])


def wait_health(base: str, timeout: float = 30.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"{base}/health", timeout=0.6) as response:
                if response.status == 200:
                    return True
        except Exception:
            time.sleep(0.15)
    return False


def icon_path() -> Path | None:
    if hasattr(sys, "_MEIPASS"):
        candidate = Path(sys._MEIPASS) / "icon.ico"  # type: ignore[attr-defined]
    else:
        candidate = Path(__file__).resolve().parent / "icon.ico"
    return candidate if candidate.exists() else None


def find_edge() -> str | None:
    roots = [
        Path(os.environ.get("ProgramFiles(x86)", "")),
        Path(os.environ.get("ProgramFiles", "")),
        Path(os.environ.get("LocalAppData", "")),
    ]
    for root in roots:
        candidate = root / "Microsoft" / "Edge" / "Application" / "msedge.exe"
        if candidate.exists():
            return str(candidate)
    return None


def open_edge_app(url: str) -> None:
    """Fallback：用 Edge 的 --app 模式呈现无地址栏窗口。"""
    exe = find_edge()
    if not exe:
        logger.warning("Edge 未找到，改用默认浏览器")
        webbrowser.open(url)
        while True:
            time.sleep(3600)

    profile = Path(tempfile.mkdtemp(prefix="vibetools-edge-"))
    logger.info("starting Edge app window: %s", exe)
    process = subprocess.Popen(
        [
            exe,
            f"--app={url}",
            f"--user-data-dir={profile}",
            "--window-size=1360,900",
            "--no-first-run",
        ],
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )
    process.wait()


def main() -> int:
    port = pick_port()
    base = f"http://{HOST}:{port}"
    logger.info("starting VibeTools on %s (frozen=%s)", base, hasattr(sys, "_MEIPASS"))

    logger.info("importing uvicorn")
    import uvicorn

    logger.info("importing FastAPI app")
    from vibetools.api import app as fastapi_app

    logger.info("starting uvicorn server")
    server = uvicorn.Server(
        uvicorn.Config(
            fastapi_app,
            host=HOST,
            port=port,
            log_level="warning",
            access_log=False,
            log_config=None,
        )
    )
    thread = threading.Thread(target=server.run, name="vibetools-api", daemon=True)
    thread.start()
    logger.info("uvicorn thread started")

    if not wait_health(base):
        logger.error("control plane did not become healthy in time")
        return 1
    logger.info("control plane healthy")

    try:
        import webview

        logger.info("pywebview available, creating native window")
        webview.create_window(
            APP_NAME,
            f"{base}/",
            width=1360,
            height=900,
            min_size=(1080, 720),
        )
        icon = icon_path()
        webview.start(icon=str(icon) if icon else None)
    except Exception:
        logger.exception("pywebview failed; falling back to Edge app window")
        open_edge_app(f"{base}/")
    finally:
        server.should_exit = True
        thread.join(timeout=8)
        logger.info("VibeTools stopped")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except SystemExit:
        raise
    except BaseException:
        logger.exception("fatal error")
        raise
