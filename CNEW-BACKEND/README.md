# CNEW Backend (FastAPI)

FastAPI REST API powering **CNEW — India's Trending Board**. It calculates viral momentum, category pulse, and rising trends, and serves both the API and unified frontend.

## Quick Start

### Option 1: One-Click Launcher (Recommended)
```bash
./run.sh
```
This automatically uses the local virtual environment and starts the server on `http://127.0.0.1:8000`.

### Option 2: Manual Start
```bash
# 1. Activate venv
source venv/bin/activate

# 2. Run with uvicorn
uvicorn app.main:app --reload --port 8000
```

## Available URLs
- **Web App**: [http://127.0.0.1:8000](http://127.0.0.1:8000) (Unified CNEW frontend)
- **Interactive Swagger Docs**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **Alternative ReDoc**: [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check & trend count |
| `GET` | `/api/trending` (or `/api/trends`) | List trending topics (supports `category`, `q`, `sort`, `limit`) |
| `GET` | `/api/categories` | Categories list with live counts |
| `GET` | `/api/rising` | Top 3 fastest accelerating trends |
| `GET` | `/api/pulse` | Category pulse average heat scores |
| `POST` | `/api/trending` | Submit a new trend to the board |
| `POST` | `/api/trends/reset` | Reset trends to sample data |

## Architecture
- `app/main.py`: FastAPI application, CORS configuration, static asset mounting, and routes.
- `app/sample_data.py`: Initial sample trends and category definitions.
- `requirements.txt`: Python package dependencies.
- `run.sh`: Automated start script.
