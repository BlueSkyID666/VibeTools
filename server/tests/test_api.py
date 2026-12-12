from fastapi.testclient import TestClient

from vibetools.api import app

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "vibetools-control-plane"


def test_registry_has_tools():
    response = client.get("/api/v1/registry")
    assert response.status_code == 200
    registry = response.json()
    assert registry["schemaVersion"] == 2
    assert isinstance(registry["tools"], list)
    assert registry["tools"], "registry 至少应包含一个工具"


def test_unknown_tool_returns_404():
    response = client.get("/api/v1/tools/does-not-exist")
    assert response.status_code == 404


def test_unknown_api_route_returns_json_404():
    response = client.get("/api/v1/nope")
    assert response.status_code == 404
    assert response.headers["content-type"].startswith("application/json")
