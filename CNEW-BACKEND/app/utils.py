# utilities for CNEW backend

import time
import functools
from typing import Callable, Any
from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse

# Simple in‑memory rate limiter (per IP)
_RATE_LIMIT_WINDOW = 60  # seconds
_RATE_LIMIT_MAX = 100   # requests per window
_last_requests: dict[str, list[float]] = {}

def rate_limiter(request: Request):
    client_ip = request.client.host if request.client else "anonymous"
    now = time.time()
    timestamps = _last_requests.get(client_ip, [])
    # keep only recent timestamps
    timestamps = [t for t in timestamps if now - t < _RATE_LIMIT_WINDOW]
    if len(timestamps) >= _RATE_LIMIT_MAX:
        raise HTTPException(status_code=429, detail="Too Many Requests")
    timestamps.append(now)
    _last_requests[client_ip] = timestamps

# Cache categories and countries for fast response (immutable data)
def lru_cached(func: Callable) -> Callable:
    return functools.lru_cache(maxsize=None)(func)

# Helper to paginate a list
def paginate(data: list[Any], offset: int = 0, limit: int = 20) -> list[Any]:
    return data[offset: offset + limit]
