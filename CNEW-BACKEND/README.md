# CNEW Backend (FastAPI)

FastAPI REST API powering **CNEW — India's Trending Board**. It calculates viral momentum, category pulse, and rising trends, and serves both the API and unified frontend.

## Quick Start

### Live India video trends
To load current videos instead of the clearly labeled sample feed, create a
YouTube Data API v3 key in Google Cloud, enable the YouTube Data API, and set
the key in the server environment before starting:
```bash
export YOUTUBE_API_KEY="your-key"
./run.sh
```

The app uses YouTube's India most-popular chart for the main feed and searches
recent, high-view videos for the selected existing category. Results are cached
for 15 minutes. Keep the key on the backend; do not put it in frontend files.
Without a key, the app displays a small sample dataset and marks it as demo
data rather than presenting generated duplicates as live trends.

## Local database
The backend creates `CNEW-BACKEND/cnew.sqlite3` automatically. It persists the
sample/live trend records, community submissions, comments, likes, and saved videos.
Set `CNEW_DB_PATH` before starting to store the database elsewhere. SQLite is
intended for this single-instance local app; production multi-instance hosting
needs a shared database and authenticated user accounts. Likes/saves here are
per-browser anonymous preferences, not secure accounts.

## Deploy to Render
The repository includes `render.yaml` for a FastAPI web service with a 1 GB
persistent disk mounted at `/var/data`, a health check, and an optional YouTube
API key. In Render, choose **New → Blueprint**, connect this repository, and
review the service and disk plan before applying it. Render's persistent disk
requires a paid service plan. Add the YouTube API key in the service's
environment settings to enable live trend results.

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
| `GET` | `/api/health` | Health check, trend count, and active data source |
| `GET` | `/api/trending` (or `/api/trends`) | List trending topics (supports `category`, `q`, `sort`, `limit`) |
| `GET` | `/api/categories` | Categories list with live counts |
| `GET` | `/api/rising` | Top 3 fastest accelerating trends |
| `GET` | `/api/pulse` | Category pulse average heat scores |
| `POST` | `/api/trending` | Submit a new trend to the board |
| `POST` | `/api/trends/reset` | Reset trends to sample data |
| `GET/POST` | `/api/trend/{id}/like` | Read or toggle this browser's persistent like |
| `GET/POST` | `/api/trend/{id}/save` | Read or toggle this browser's saved-video state |
| `GET/POST` | `/api/trend/{id}/comments` | Read or add persistent community comments |
| `GET` | `/api/saved?user_id=...` | List this browser's saved videos |

## Architecture
- `app/main.py`: FastAPI application, CORS configuration, static asset mounting, and routes.
- `app/database.py`: SQLite schema and persistence for feeds and community activity.
- `app/sample_data.py`: Offline sample trends and existing category definitions.
- `app/youtube_provider.py`: Cached YouTube Data API integration for live video trends.
- `requirements.txt`: Python package dependencies.
- `run.sh`: Automated start script.
