"""
CNEW API — Main FastAPI Application
Connects the backend and serves API endpoints for trends, categories, metrics, and countries.
Also automatically serves the CNEW frontend if running as a unified server.

Run backend:
    uvicorn app.main:app --reload --port 8000
"""

import copy
import os
import time
import urllib.parse
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx
from fastapi import Body, FastAPI, HTTPException, Query, Request, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse

# Local utilities
from .utils import rate_limiter, paginate, lru_cached
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app.sample_data import CATEGORIES, COUNTRIES, TRENDS, BASE_TRENDS

# ─── 1. Create FastAPI Application ─────────────────────────────
app = FastAPI(
    title="CNEW API",
    version="1.1.0",
    description="Backend for CNEW — India & Global Viral Velocity Trending Board.",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ─── 2. CORS Middleware ────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── 3. In-Memory Trend Store ──────────────────────────────────
def generate_full_dataset() -> List[Dict[str, Any]]:
    """Generate a full dataset with 10 videos per category per country.

    Uses the base sample trends (BASE_TRENDS) and expands them by creating
    multiple variants with different *video_url* values. The function returns
    a list of trend dictionaries ready for the in‑memory store.
    """
    import copy
    import random
    # Simple list of public sample video URLs to rotate through
    sample_videos = [
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMinds.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerSurprises.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerVibes.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerHearts.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerDreams.mp4",
    ]
    full_dataset: List[Dict[str, Any]] = []
    # Ensure deterministic order for reproducibility
    random.seed(42)
    for base in BASE_TRENDS:
        # Create 10 variants for each base trend (different video URLs & ids)
        for i in range(10):
            variant = copy.deepcopy(base)
            variant["rank"] = 0
            variant["video_url"] = sample_videos[i % len(sample_videos)]
            variant["title"] = f"{base.get('title', 'Trend')} #{i + 1}"
            variant["description"] = f"{base.get('description', '')} (variant {i + 1})"
            full_dataset.append(variant)
    random.shuffle(full_dataset)
    return full_dataset

trends_db: List[Dict[str, Any]] = generate_full_dataset()


class TrendCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200, example="Viral street dance trend")
    desc: Optional[str] = Field(None, max_length=500, example="Dancers across India recreating the hook step.")
    description: Optional[str] = Field(None, max_length=500)
    category: str = Field("memes", example="reels")
    country: Optional[str] = Field("IN", example="IN")
    platform: str = Field("Instagram", example="Instagram")
    emoji: Optional[str] = Field("🔥", example="⚡")
    url: Optional[str] = Field("https://instagram.com", example="https://instagram.com")
    video_url: Optional[str] = Field(None, example="https://sample.mp4")
    media_type: Optional[str] = Field("reel", example="reel")
    creator_name: Optional[str] = Field("Creator", example="Creator")
    creator_handle: Optional[str] = Field("@creator", example="@creator")
    heat: Optional[int] = Field(85, ge=0, le=100)
    velocity: Optional[float] = Field(50.0, ge=0.0)
    views: Optional[str] = Field("1.2M")
    minsAgo: Optional[int] = Field(5, ge=0)
    g1: Optional[str] = Field("#ff5c2b")
    g2: Optional[str] = Field("#ff2d92")
    tags: Optional[List[str]] = Field(default_factory=list)



@app.get("/api/refresh", tags=["Maintenance"])
def refresh_data(_: None = Depends(rate_limiter)):
    """Regenerate the in‑memory trends dataset.
    Returns the new count of trends.
    """
    global trends_db
    trends_db = generate_full_dataset()
    return {"status": "refreshed", "trends_count": len(trends_db)}


# In‑memory comment storage (simple placeholder for demo)
from collections import defaultdict

_COMMENT_STORE: defaultdict[int, list[dict]] = defaultdict(list)

# Helper to fetch a trend by ID (fast lookup)
def _get_trend_by_id(trend_id: int):
    for t in trends_db:
        if t.get("rank") == trend_id:
            return t
    raise HTTPException(status_code=404, detail="Trend not found")

# Like endpoint (increments like count)
@app.post("/api/trend/{trend_id}/like", tags=["Engagement"])
def like_trend(trend_id: int, _: None = Depends(rate_limiter)):
    trend = _get_trend_by_id(trend_id)
    # simplistic increment – treat likes as string like "1.4M"
    try:
        cur = float(trend.get("likes", "0").replace("M", ""))
        cur += 0.1  # add 0.1M (~100k) per click for demo
        trend["likes"] = f"{cur:.1f}M"
    except Exception:
        trend["likes"] = "1"
    return {"likes": trend["likes"]}

# Get comments for a trend
@app.get("/api/trend/{trend_id}/comments", tags=["Engagement"])
def get_comments(trend_id: int, _: None = Depends(rate_limiter)):
    return {"trend_id": trend_id, "comments": _COMMENT_STORE[trend_id]}

# Post a comment
class CommentIn(BaseModel):
    user: str = Field(..., example="alice")
    text: str = Field(..., example="Great video!")

@app.post("/api/trend/{trend_id}/comment", tags=["Engagement"])
def post_comment(trend_id: int, comment: CommentIn, _: None = Depends(rate_limiter)):
    _COMMENT_STORE[trend_id].append({
        "user": comment.user,
        "text": comment.text,
        "timestamp": int(time.time())
    })
    # also update comment count displayed on trend card
    trend = _get_trend_by_id(trend_id)
    try:
        cur = int(trend.get("comments", "0").replace("K", ""))
        cur += 1
        trend["comments"] = f"{cur}K"
    except Exception:
        trend["comments"] = "1K"
    return {"status": "added", "trend_id": trend_id}

# Mirrors endpoint – returns the list of mirrors for a trend
@app.get("/api/trend/{trend_id}/mirrors", tags=["Streaming"])
def get_mirrors(trend_id: int, _: None = Depends(rate_limiter)):
    trend = _get_trend_by_id(trend_id)
    return {"mirrors": trend.get("mirrors", [])}



@app.get("/health", tags=["Health"])
@app.get("/api/health", tags=["Health"])
def health_check():
    """Health check endpoint confirming API is alive and reports DB count."""
    return {
        "status": "ok",
        "app": "CNEW API",
        "version": "1.1.0",
        "trends_count": len(trends_db),
        "frontend_available": FRONTEND_DIR.exists() if 'FRONTEND_DIR' in globals() else False,
    }


@app.get("/api", tags=["API Info"])
def api_root():
    """Returns metadata about available API endpoints."""
    return {
        "name": "CNEW Trending API",
        "version": "1.1.0",
        "documentation": "/docs",
        "endpoints": {
            "trends": "/api/trending (or /api/trends)",
            "categories": "/api/categories",
            "countries": "/api/countries",
            "rising": "/api/rising",
            "pulse": "/api/pulse",
            "health": "/api/health",
        },
    }


@app.get("/api/countries", tags=["Locations"])
def get_countries():
    """Returns the 7 supported country locations for CNEW."""
    return COUNTRIES


@app.get("/api/trending", tags=["Trends"])
@app.get("/api/trends", tags=["Trends"])
def get_trends(
    category: Optional[str] = Query(None, description="Filter by category (memes, reels, technology, etc.)"),
    country: Optional[str] = Query(None, description="Filter by country code (IN, US, GB, etc.)"),
    time_frame: Optional[str] = Query(None, description="Filter by timeframe: 24h, 48h, week, month"),
    q: Optional[str] = Query(None, description="Search keyword in title, description, platform, or tags"),
    sort: Optional[str] = Query(None, description="Sort by 'heat', 'velocity', or 'fresh'"),
    limit: Optional[int] = Query(None, ge=1, le=100, description="Limit number of trends returned"),
):
    """
    Returns trending topics.
    Supports filtering by category, country, timeframe, search query, sorting, and pagination limit.
    """
    items = copy.deepcopy(trends_db)

    # 1. Country filter
    if country and country.upper() != "ALL":
        target = country.upper()
        country_items = [t for t in items if t.get("country", "IN").upper() == target]
        if country_items:
            # If matching items found, prioritize them
            other_items = [t for t in items if t.get("country", "IN").upper() != target]
            items = country_items + other_items

    # 2. Category filter
    if category and category.lower() != "all":
        cat_clean = category.lower().strip()
        items = [t for t in items if t.get("category", "").lower() == cat_clean]

    # 3. Time Frame filter
    if time_frame:
        tf = time_frame.lower().strip()
        if tf in ["24h", "past 24 hours", "24"]:
            items = [t for t in items if t.get("minsAgo", 0) <= 1440]
        elif tf in ["48h", "past 48 hours", "48"]:
            items = [t for t in items if t.get("minsAgo", 0) <= 2880]
        elif tf in ["week", "past week", "7d"]:
            items = [t for t in items if t.get("minsAgo", 0) <= 10080]
        elif tf in ["month", "past month", "30d"]:
            items = [t for t in items if t.get("minsAgo", 0) <= 43200]

    # 4. Search filter
    if q:
        query_str = q.strip().lower()
        def matches(t: Dict[str, Any]) -> bool:
            title = str(t.get("title", "")).lower()
            desc = str(t.get("desc") or t.get("description") or "").lower()
            plat = str(t.get("platform", "")).lower()
            creator = str(t.get("creator_name", "")).lower()
            tags = " ".join([str(tag).lower() for tag in t.get("tags", [])])
            return (query_str in title or query_str in desc or query_str in plat or
                    query_str in creator or query_str in tags)

        items = [t for t in items if matches(t)]

    # 5. Sorting
    if sort == "views":
        items.sort(key=lambda x: x.get("views_num", 0), reverse=True)
    elif sort == "comments":
        items.sort(key=lambda x: x.get("comments_num", 0), reverse=True)
    elif sort == "reach":
        items.sort(key=lambda x: x.get("reach_num", 0), reverse=True)
    elif sort == "velocity":
        items.sort(key=lambda x: x.get("velocity", 0.0), reverse=True)
    elif sort == "fresh":
        items.sort(key=lambda x: x.get("minsAgo", 9999))
    else:  # default heat
        items.sort(key=lambda x: x.get("heat", x.get("trend_score", 0)), reverse=True)

    # Re-index ranks for the filtered view
    for idx, item in enumerate(items, start=1):
        item["rank"] = idx

    # If specific category filtered and no explicit limit given, return top 10
    if category and category.lower() != "all" and not limit:
        items = items[:10]
    elif limit:
        items = items[:limit]

    return items



@app.get("/api/categories", tags=["Categories"])
def get_categories():
    """
    Returns category list enriched with trend counts.
    """
    cats = []
    for c in CATEGORIES:
        cat_id = c["id"]
        if cat_id == "all":
            count = len(trends_db)
        else:
            count = sum(1 for t in trends_db if t.get("category") == cat_id)
        cats.append({**c, "count": count})
    return cats


@app.get("/api/rising", tags=["Metrics"])
def get_rising(limit: int = Query(3, ge=1, le=10)):
    """Returns top rising trends sorted by growth velocity."""
    sorted_items = sorted(trends_db, key=lambda x: x.get("velocity", 0.0), reverse=True)
    return sorted_items[:limit]


@app.get("/api/pulse", tags=["Metrics"])
def get_category_pulse():
    """Calculates average heat score per category for the pulse chart."""
    results = []
    for c in CATEGORIES:
        if c["id"] == "all":
            continue
        matching = [t for t in trends_db if t.get("category") == c["id"]]
        if not matching:
            continue
        avg_heat = round(sum(t.get("heat", 0) for t in matching) / len(matching))
        results.append({
            "id": c["id"],
            "label": c["label"],
            "emoji": c["emoji"],
            "avg": avg_heat,
            "count": len(matching)
        })
    results.sort(key=lambda x: x["avg"], reverse=True)
    return results


@app.post("/api/trending", status_code=status.HTTP_201_CREATED, tags=["Trends"])
@app.post("/api/trends", status_code=status.HTTP_201_CREATED, tags=["Trends"])
def create_trend(trend: TrendCreate):
    """
    Submit / create a new trend to add to the trending board.
    """
    description = trend.desc or trend.description or ""
    new_rank = 1

    item = {
        "rank": new_rank,
        "country": (trend.country or "IN").upper(),
        "title": trend.title,
        "description": description,
        "desc": description,
        "category": trend.category.lower(),
        "platform": trend.platform,
        "thumbnail": f"https://picsum.photos/seed/{abs(hash(trend.title)) % 1000}/400/400",
        "url": trend.url or "#",
        "video_url": trend.video_url or "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        "media_type": trend.media_type or "reel",
        "creator_name": trend.creator_name or "Community Contributor",
        "creator_handle": trend.creator_handle or "@creator",
        "creator_avatar": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop",
        "likes": "1.2K",
        "comments": "84",
        "shares": "320",
        "sound_title": f"{trend.title} · Original Audio",
        "trend_score": float(trend.heat or 85),
        "heat": trend.heat or 85,
        "velocity": float(trend.velocity or 45.0),
        "views": trend.views or "1.0M",
        "minsAgo": trend.minsAgo if trend.minsAgo is not None else 1,
        "emoji": trend.emoji or "🔥",
        "g1": trend.g1 or "#ff5c2b",
        "g2": trend.g2 or "#ff2d92",
        "tags": trend.tags or [f"#{trend.category.capitalize()}"],
    }

    # Prepend
    trends_db.insert(0, item)
    # Re-index ranks
    for idx, t in enumerate(trends_db, start=1):
        t["rank"] = idx

    return item


@app.post("/api/trends/reset", tags=["Admin"])
def reset_trends():
    """Reset trends back to default sample data."""
    global trends_db
    trends_db = copy.deepcopy(TRENDS)
    return {"message": "Trends reset to sample data successfully.", "count": len(trends_db)}


# ─── 5. Unified Frontend Serving ───────────────────────────────
FRONTEND_DIR = Path(__file__).resolve().parent.parent.parent / "CNEW"

if FRONTEND_DIR.exists() and (FRONTEND_DIR / "index.html").exists():
    css_path = FRONTEND_DIR / "css"
    js_path = FRONTEND_DIR / "js"

    if css_path.exists():
        app.mount("/css", StaticFiles(directory=str(css_path)), name="css")
    if js_path.exists():
        app.mount("/js", StaticFiles(directory=str(js_path)), name="js")

    @app.get("/", include_in_schema=False)
    @app.get("/index.html", include_in_schema=False)
    async def serve_index():
        return FileResponse(str(FRONTEND_DIR / "index.html"))
else:
    @app.get("/", include_in_schema=False)
    async def serve_welcome():
        return {
            "message": "CNEW API is running. Frontend folder not found at expected location.",
            "docs": "/docs",
        }

# ─── 6. Stream Proxy Endpoint (NetMirror‑style multi‑host) ──────────────────────
@app.get("/api/stream/proxy", tags=["Streaming"])
async def stream_proxy(url: str, request: Request):
    """Proxy a remote video/audio URL, preserving Range headers for efficient streaming.
    Mirrors generated in sample_data point to this endpoint for the third server.
    """
    # Validate URL (basic safety – only allow http/https)
    if not (url.startswith("http://") or url.startswith("https://")):
        raise HTTPException(status_code=400, detail="Invalid URL scheme")

    # Forward client Range header if present
    client_headers = {"User-Agent": "CNEW-Proxy/1.0"}
    if "range" in request.headers:
        client_headers["Range"] = request.headers["range"]

    async with httpx.AsyncClient(follow_redirects=True) as client:
        upstream = await client.get(url, headers=client_headers, timeout=10.0, stream=True)
        # Prepare response headers – propagate key streaming headers
        resp_headers = {
            "Accept-Ranges": "bytes",
            "Content-Type": upstream.headers.get("content-type", "application/octet-stream"),
        }
        if "content-range" in upstream.headers:
            resp_headers["Content-Range"] = upstream.headers["content-range"]
        if "content-length" in upstream.headers:
            resp_headers["Content-Length"] = upstream.headers["content-length"]

        async def iter_file():
            try:
                async for chunk in upstream.aiter_bytes(chunk_size=8192):
                    yield chunk
            finally:
                await upstream.aclose()
                await client.aclose()

        return StreamingResponse(iter_file(), status_code=upstream.status_code, headers=resp_headers)
