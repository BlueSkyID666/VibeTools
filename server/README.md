# VibeTools Control Plane

FastAPI 控制面：清单校验、注册表生成（下一阶段）、目录数据与 GitHub 集成。

公共站点（`web/`）是静态生成的，正常访问不经过这里；控制面只服务构建、管理、巡检与 webhook。

## 本地运行

需要 Python 3.13。

```powershell
cd S:\AI\VibeTools

py -3.13 -m venv server\.venv
server\.venv\Scripts\python -m pip install -U pip
server\.venv\Scripts\python -m pip install fastapi "uvicorn[standard]" pydantic jsonschema httpx

server\.venv\Scripts\python -m uvicorn vibetools.api:app --app-dir server --reload --port 8000
```

打开 <http://127.0.0.1:8000/docs> 查看接口。

当前接口：

- `GET /health`
- `GET /api/v1/registry`
- `GET /api/v1/tools`
- `GET /api/v1/tools/{id}`
