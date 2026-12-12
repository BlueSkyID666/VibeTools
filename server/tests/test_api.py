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


def test_get_tool():
    response = client.get("/api/v1/tools/hello-world")
    assert response.status_code == 200
    assert response.json()["id"] == "hello-world"


def test_filter_tools_by_category_and_kind():
    response = client.get("/api/v1/tools", params={"category": "developer"})
    assert response.status_code == 200
    assert response.json()
    assert all(tool["category"] == "developer" for tool in response.json())

    empty = client.get("/api/v1/tools", params={"category": "does-not-exist"})
    assert empty.json() == []


def test_search_and_featured():
    searched = client.get("/api/v1/tools", params={"q": "pdf"}).json()
    assert searched
    assert any("pdf" in tool["id"] for tool in searched)

    featured = client.get("/api/v1/tools", params={"featured": "true"}).json()
    assert featured
    assert all(tool["featured"] for tool in featured)


def test_categories_and_stats():
    tools = client.get("/api/v1/tools").json()
    categories = client.get("/api/v1/categories").json()
    assert sum(item["count"] for item in categories) == len(tools)

    stats = client.get("/api/v1/stats").json()
    assert stats["total"] == len(tools)
    assert sum(stats["byKind"].values()) == len(tools)


def test_api_docs_and_openapi():
    assert client.get("/api/docs").status_code == 200
    spec = client.get("/api/openapi.json").json()
    assert "/api/v1/tools" in spec["paths"]
    assert "/api/v1/stats" in spec["paths"]


def test_unknown_tool_returns_404():
    response = client.get("/api/v1/tools/does-not-exist")
    assert response.status_code == 404


def test_unknown_api_route_returns_json_404():
    response = client.get("/api/v1/nope")
    assert response.status_code == 404
    assert response.headers["content-type"].startswith("application/json")
