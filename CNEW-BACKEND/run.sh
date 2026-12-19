#!/usr/bin/env bash
# ============================================================
# CNEW Backend Launcher
# Starts the FastAPI server on http://127.0.0.1:8000
# Serves both the REST API (/api/...) and the CNEW Frontend (/)
# ============================================================

cd "$(dirname "$0")"

# Prefer existing virtual environment
if [ -f "./venv/bin/uvicorn" ]; then
    echo "🚀 Starting CNEW Backend on http://127.0.0.1:8000"
    echo "📱 Frontend is unified at: http://127.0.0.1:8000"
    echo "📖 Interactive API docs at: http://127.0.0.1:8000/docs"
    exec ./venv/bin/uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
else
    echo "Creating virtual environment..."
    python3 -m venv venv
    ./venv/bin/pip install -r requirements.txt httpx
    exec ./venv/bin/uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
fi
