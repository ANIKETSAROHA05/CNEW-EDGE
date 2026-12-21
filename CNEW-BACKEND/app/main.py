"""
CNEW API — Main FastAPI Application
Connects the backend and serves API endpoints for trends, categories, metrics, and countries.
Also automatically serves the CNEW frontend if running as a unified server.

Run backend:
    uvicorn app.main:app --reload --port 8000
"""

import copy
import re
import time
import urllib.parse
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx
from fastapi import FastAPI, HTTPException, Query, Request, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response, StreamingResponse

# Local utilities
from .utils import rate_limiter
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app.sample_data import CATEGORIES, COUNTRIES, BASE_TRENDS
from . import database
from .youtube_provider import youtube_provider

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

def generate_full_dataset() -> List[Dict[str, Any]]:
    """Return sample entries for offline demo mode without synthetic copies."""
    return [{**trend, "thumbnail": ""} for trend in copy.deepcopy(BASE_TRENDS)]

database.initialize()
if database.trend_count("sample") == 0:
    database.upsert_trends("sample", generate_full_dataset())


class TrendCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200, example="Viral street dance trend")
    desc: Optional[str] = Field(None, max_length=500, example="Dancers across India recreating the hook step.")
    description: Optional[str] = Field(None, max_length=500)
    category: str = Field("memes", example="reels")
    country: Optional[str] = Field("IN", example="IN")
    platform: str = Field("YouTube", example="YouTube")
    emoji: Optional[str] = Field("🔥", max_length=4, example="⚡")
    url: str = Field(..., min_length=8, max_length=2000, example="https://youtube.com/watch?v=...")
    tags: List[str] = Field(default_factory=list, max_length=20)



@app.get("/api/refresh", tags=["Maintenance"])
async def refresh_data(_: None = Depends(rate_limiter)):
    """Refresh the current live source, or report the available sample count."""
    if not youtube_provider.configured:
        return {
            "status": "sample",
            "trends_count": database.trend_count("sample"),
        }
    youtube_provider.clear_cache()
    try:
        items = await youtube_provider.get_trends()
    except (httpx.HTTPError, RuntimeError) as err:
        raise HTTPException(
            status_code=502,
            detail=f"Could not refresh current trends from YouTube: {err}",
        ) from err
    database.upsert_trends("youtube", items)
    return {"status": "refreshed", "trends_count": len(items)}


def _get_trend_by_id(trend_id: str) -> Dict[str, Any]:
    trend = database.find_trend(trend_id)
    if not trend:
        raise HTTPException(status_code=404, detail="Trend not found")
    return trend


class UserActionIn(BaseModel):
    user_id: str = Field(..., min_length=8, max_length=80)


@app.post("/api/trend/{trend_id}/like", tags=["Engagement"])
def like_trend(
    trend_id: str, action: UserActionIn, _: None = Depends(rate_limiter)
):
    result = database.toggle_like(trend_id, action.user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Trend not found")
    return result

@app.get("/api/trend/{trend_id}/comments", tags=["Engagement"])
def get_comments(trend_id: str, _: None = Depends(rate_limiter)):
    comments = database.list_comments(trend_id)
    if comments is None:
        raise HTTPException(status_code=404, detail="Trend not found")
    return {"trend_id": trend_id, "comments": comments}

class CommentIn(BaseModel):
    user: str = Field(..., min_length=1, max_length=40, example="alice")
    text: str = Field(..., min_length=1, max_length=1000, example="Great video!")

@app.post("/api/trend/{trend_id}/comment", tags=["Engagement"])
def post_comment(
    trend_id: str, comment: CommentIn, _: None = Depends(rate_limiter)
):
    user = comment.user.strip()
    text = comment.text.strip()
    if not user or not text:
        raise HTTPException(status_code=422, detail="User and comment text are required")
    created = database.add_comment(trend_id, user, text, int(time.time()))
    if created is None:
        raise HTTPException(status_code=404, detail="Trend not found")
    return {"status": "added", "trend_id": trend_id, "comment": created}


@app.get("/api/trend/{trend_id}/like", tags=["Engagement"])
def get_like_state(
    trend_id: str,
    user_id: str = Query(..., min_length=8, max_length=80),
    _: None = Depends(rate_limiter),
):
    _get_trend_by_id(trend_id)
    result = database.like_state(trend_id, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Trend not found")
    return result


@app.post("/api/trend/{trend_id}/save", tags=["Engagement"])
def toggle_save(
    trend_id: str, action: UserActionIn, _: None = Depends(rate_limiter)
):
    saved = database.toggle_save(trend_id, action.user_id)
    if saved is None:
        raise HTTPException(status_code=404, detail="Trend not found")
    return {"saved": saved}


@app.get("/api/trend/{trend_id}/save", tags=["Engagement"])
def get_save_state(
    trend_id: str,
    user_id: str = Query(..., min_length=8, max_length=80),
    _: None = Depends(rate_limiter),
):
    saved = database.is_saved(trend_id, user_id)
    if saved is None:
        raise HTTPException(status_code=404, detail="Trend not found")
    return {"saved": saved}


@app.get("/api/saved", tags=["Engagement"])
def get_saved_trends(
    user_id: str = Query(..., min_length=8, max_length=80),
    _: None = Depends(rate_limiter),
):
    return {"trends": database.get_saved_trends(user_id)}


# Mirrors endpoint – returns the list of mirrors for a trend
@app.get("/api/trend/{trend_id}/mirrors", tags=["Streaming"])
def get_mirrors(trend_id: str, _: None = Depends(rate_limiter)):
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
        "trends_count": database.trend_count(),
        "database": "sqlite",
        "data_source": "youtube" if youtube_provider.configured else "sample",
        "data_updated_at": youtube_provider.last_updated,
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
async def get_trends(
    category: Optional[str] = Query(None, description="Filter by category (memes, reels, technology, etc.)"),
    country: Optional[str] = Query(None, description="Filter by country code (IN, US, GB, etc.)"),
    time_frame: Optional[str] = Query(None, description="Filter by timeframe: 24h, 48h, week, month"),
    q: Optional[str] = Query(None, description="Search keyword in title, description, platform, or tags"),
    sort: Optional[str] = Query(None, description="Sort by 'heat', 'velocity', or 'fresh'"),
    refresh: bool = Query(False, description="Bypass the live-source cache"),
    limit: Optional[int] = Query(None, ge=1, le=100, description="Limit number of trends returned"),
):
    """
    Returns trending topics.
    Supports filtering by category, country, timeframe, search query, sorting, and pagination limit.
    """
    source = "youtube" if youtube_provider.configured else "sample"
    if youtube_provider.configured:
        if refresh:
            youtube_provider.clear_cache(category, country or "IN")
        try:
            items = await youtube_provider.get_trends(
                category=category,
                limit=limit or 50,
                country=country or "IN",
            )
        except (httpx.HTTPError, RuntimeError) as err:
            raise HTTPException(
                status_code=502,
                detail=f"Could not load current India trends from YouTube: {err}",
            ) from err
        max_velocity = max((item["velocity"] for item in items), default=0)
        for item in items:
            item["heat"] = (
                round(item["velocity"] / max_velocity * 100)
                if max_velocity
                else 0
            )
            item["trend_score"] = item["heat"]
        persisted = database.upsert_trends("youtube", items)
        items = database.get_trends(
            source="youtube",
            country=country or "IN",
            trend_ids=[item["id"] for item in persisted],
        )
    else:
        items = database.get_trends(
            source="sample", country=country or "IN"
        )
    items.extend(
        database.get_trends(source="community", country=country or "IN")
    )

    # 1. Country filter
    if country and country.upper() != "ALL":
        target = country.upper()
        items = [t for t in items if t.get("country", "IN").upper() == target]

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
    items = database.get_trends(
        source="youtube" if youtube_provider.configured else "sample"
    )
    items.extend(database.get_trends(source="community"))
    cats = []
    for c in CATEGORIES:
        cat_id = c["id"]
        if cat_id == "all":
            count = len(items)
        else:
            count = sum(1 for t in items if t.get("category") == cat_id)
        cats.append({**c, "count": count})
    return cats


@app.get("/api/rising", tags=["Metrics"])
def get_rising(limit: int = Query(3, ge=1, le=10)):
    """Returns top rising trends sorted by growth velocity."""
    items = database.get_trends(
        source="youtube" if youtube_provider.configured else "sample",
        country="IN",
    )
    items.extend(database.get_trends(source="community", country="IN"))
    sorted_items = sorted(items, key=lambda x: x.get("velocity", 0.0), reverse=True)
    return sorted_items[:limit]


@app.get("/api/pulse", tags=["Metrics"])
def get_category_pulse():
    """Calculates average heat score per category for the pulse chart."""
    items = database.get_trends(
        source="youtube" if youtube_provider.configured else "sample",
        country="IN",
    )
    items.extend(database.get_trends(source="community", country="IN"))
    results = []
    for c in CATEGORIES:
        if c["id"] == "all":
            continue
        matching = [t for t in items if t.get("category") == c["id"]]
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
def create_trend(
    trend: TrendCreate, _: None = Depends(rate_limiter)
):
    """
    Submit / create a new trend to add to the trending board.
    """
    description = trend.desc or trend.description or ""
    category = trend.category.lower().strip()
    if category not in {item["id"] for item in CATEGORIES if item["id"] != "all"}:
        raise HTTPException(status_code=422, detail="Choose one of the existing categories")

    country = (trend.country or "IN").upper()
    if country not in {item["code"] for item in COUNTRIES}:
        raise HTTPException(status_code=422, detail="Choose a supported country")
    if trend.platform not in {"Instagram", "YouTube", "X", "Spotify", "WhatsApp", "Netflix"}:
        raise HTTPException(status_code=422, detail="Choose a supported platform")
    parsed_url = urllib.parse.urlparse(trend.url)
    if parsed_url.scheme not in {"http", "https"} or not parsed_url.hostname:
        raise HTTPException(status_code=422, detail="Source link must be a valid HTTP(S) URL")
    hostname = parsed_url.hostname.lower()
    video_id = None
    if hostname == "youtu.be":
        video_id = parsed_url.path.strip("/").split("/")[0]
    elif hostname == "youtube.com" or hostname.endswith(".youtube.com"):
        video_id = urllib.parse.parse_qs(parsed_url.query).get("v", [None])[0]
        if not video_id:
            parts = parsed_url.path.strip("/").split("/")
            if len(parts) > 1 and parts[0] in {"embed", "shorts", "live"}:
                video_id = parts[1]
    if video_id and not re.fullmatch(r"[A-Za-z0-9_-]{11}", video_id):
        raise HTTPException(status_code=422, detail="Invalid YouTube video link")

    media_type = "youtube" if video_id else "external"
    video_url = (
        f"https://www.youtube-nocookie.com/embed/{video_id}?rel=0"
        if video_id
        else ""
    )

    item = {
        "rank": 0,
        "country": country,
        "title": trend.title,
        "description": description,
        "desc": description,
        "category": category,
        "platform": trend.platform,
        "thumbnail": "",
        "url": trend.url,
        "video_url": video_url,
        "media_type": media_type,
        "creator_name": "Community Contributor",
        "creator_handle": "@contributor",
        "creator_avatar": "",
        "likes": "0",
        "comments": "0",
        "shares": "0",
        "sound_title": f"{trend.title} · Original Audio",
        "trend_score": 0,
        "heat": 0,
        "velocity": 0,
        "velocity_display": "0",
        "velocity_label": "views/hr",
        "views": "—",
        "views_num": 0,
        "reach": "—",
        "reach_num": 0,
        "reach_label": "YouTube views",
        "comments_num": 0,
        "minsAgo": 0,
        "emoji": trend.emoji or "🔥",
        "g1": "#ff5c2b",
        "g2": "#ff2d92",
        "tags": trend.tags or [f"#{category.capitalize()}"],
        "source": "Community submission",
    }
    return database.create_community_trend(item)


@app.post("/api/trends/reset", tags=["Admin"])
def reset_trends():
    """Reset trends back to default sample data."""
    database.delete_sources("sample", "youtube")
    sample_data = database.upsert_trends("sample", generate_full_dataset())
    return {"message": "Sample data reset successfully.", "count": len(sample_data)}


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

    @app.get("/favicon.ico", include_in_schema=False)
    async def serve_favicon():
        return Response(status_code=204)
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
