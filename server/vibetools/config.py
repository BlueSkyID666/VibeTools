from pathlib import Path

# server/vibetools/config.py -> repository root
REPO_ROOT = Path(__file__).resolve().parents[2]
REGISTRY_PATH = REPO_ROOT / "src" / "generated" / "registry.json"
