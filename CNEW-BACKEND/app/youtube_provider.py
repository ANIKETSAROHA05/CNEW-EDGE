"""Fetch current India-focused video trends from the YouTube Data API."""

import os
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

import httpx


YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3"
CATEGORY_QUERIES = {
    "memes": "India viral memes comedy",
    "reels": "India viral short video",
    "music": "India viral music song",
    "beauty-fashion": "India beauty fashion",
    "business-finance": "India business finance",
    "climate": "India climate environment",
    "entertainment": "India film entertainment",
    "food-drink": "India street food recipe",
    "games": "India gaming",
    "health": "India health fitness",
    "hobbies-leisure": "India hobbies crafts",
    "jobs-education": "India education careers",
    "law-government": "India government public policy",
    "other": "India viral video",
    "pets-animals": "India pets animals",
    "politics": "India politics news",
    "science": "India science research",
    "shopping": "India shopping products",
    "sports": "India sports highlights",
    "technology": "India technology",
    "travel-transportation": "India travel transport",
}

YOUTUBE_CATEGORY_MAP = {
    "1": "entertainment",
    "2": "travel-transportation",
    "10": "music",
    "15": "pets-animals",
    "17": "sports",
    "19": "travel-transportation",
    "20": "games",
    "22": "other",
    "23": "memes",
    "24": "entertainment",
    "25": "politics",
    "26": "beauty-fashion",
    "27": "jobs-education",
    "28": "technology",
    "29": "politics",
}


def _format_count(value: int) -> str:
    if value >= 1_000_000:
        return f"{value / 1_000_000:.1f}M"
    if value >= 1_000:
        return f"{value / 1_000:.1f}K"
    return str(value)


class YouTubeDataProvider:
    def __init__(
        self,
        api_key: Optional[str] = None,
        cache_seconds: int = 900,
        transport: Optional[httpx.AsyncBaseTransport] = None,
    ):
        self.api_key = api_key if api_key is not None else os.getenv("YOUTUBE_API_KEY")
        self.cache_seconds = cache_seconds
        self.transport = transport
        self._cache: Dict[str, tuple[float, List[Dict[str, Any]]]] = {}
        self.last_updated: Optional[str] = None

    @property
    def configured(self) -> bool:
        return bool(self.api_key)

    def clear_cache(
        self, category: Optional[str] = None, country: Optional[str] = None
    ) -> None:
        if category is None and country is None:
            self._cache.clear()
            return
        country_code = (country or "IN").upper()
        self._cache.pop(f"{country_code}:{category or 'all'}", None)

    async def get_trends(
        self, category: Optional[str] = None, limit: int = 50, country: str = "IN"
    ) -> List[Dict[str, Any]]:
        country = country.upper()
        cache_key = f"{country}:{category or 'all'}"
        cached = self._cache.get(cache_key)
        if cached and cached[0] > time.monotonic():
            return cached[1][:limit]

        if not self.api_key:
            raise RuntimeError("YOUTUBE_API_KEY is not configured")

        async with httpx.AsyncClient(
            timeout=10.0, transport=self.transport
        ) as client:
            if category and category != "all":
                items = await self._search_category(client, category, country)
            else:
                items = await self._most_popular(client, country)

        self.last_updated = datetime.now(timezone.utc).isoformat()
        self._cache[cache_key] = (
            time.monotonic() + self.cache_seconds,
            items,
        )
        return items[:limit]

    async def _request(
        self, client: httpx.AsyncClient, endpoint: str, **params: Any
    ) -> Dict[str, Any]:
        response = await client.get(
            f"{YOUTUBE_API_BASE}/{endpoint}",
            params={"key": self.api_key, **params},
        )
        response.raise_for_status()
        data = response.json()
        if "error" in data:
            raise RuntimeError(data["error"].get("message", "YouTube API error"))
        return data

    async def _most_popular(
        self, client: httpx.AsyncClient, country: str
    ) -> List[Dict[str, Any]]:
        result = await self._request(
            client,
            "videos",
            part="snippet,statistics",
            chart="mostPopular",
            regionCode=country,
            maxResults=50,
        )
        return [
            trend
            for item in result.get("items", [])
            if (trend := self._map_video(item, None, country)) is not None
        ]

    async def _search_category(
        self, client: httpx.AsyncClient, category: str, country: str
    ) -> List[Dict[str, Any]]:
        query = CATEGORY_QUERIES.get(category)
        if not query:
            return []

        published_after = (
            datetime.now(timezone.utc) - timedelta(days=30)
        ).isoformat().replace("+00:00", "Z")
        search = await self._request(
            client,
            "search",
            part="snippet",
            type="video",
            regionCode=country,
            relevanceLanguage="hi",
            order="viewCount",
            publishedAfter=published_after,
            maxResults=20,
            q=query,
        )
        video_ids = [
            item.get("id", {}).get("videoId")
            for item in search.get("items", [])
            if item.get("id", {}).get("videoId")
        ]
        if not video_ids:
            return []

        details = await self._request(
            client,
            "videos",
            part="snippet,statistics",
            id=",".join(video_ids),
            maxResults=20,
        )
        return [
            trend
            for item in details.get("items", [])
            if (trend := self._map_video(item, category, country)) is not None
        ]

    @staticmethod
    def _map_video(
        item: Dict[str, Any], category: Optional[str], country: str = "IN"
    ) -> Optional[Dict[str, Any]]:
        video_id = item.get("id")
        if isinstance(video_id, dict):
            video_id = video_id.get("videoId")
        snippet = item.get("snippet", {})
        if not video_id or not snippet.get("title"):
            return None

        stats = item.get("statistics", {})
        views = int(stats.get("viewCount", 0))
        comments = int(stats.get("commentCount", 0))
        published_at = snippet.get("publishedAt")
        mins_ago = 0
        if published_at:
            try:
                published = datetime.fromisoformat(
                    published_at.replace("Z", "+00:00")
                )
                mins_ago = max(
                    0, int((datetime.now(timezone.utc) - published).total_seconds() / 60)
                )
            except ValueError:
                pass

        elapsed_hours = max(mins_ago / 60, 1)
        views_per_hour = int(views / elapsed_hours)
        mapped_category = category or YOUTUBE_CATEGORY_MAP.get(
            str(snippet.get("categoryId", "")), "other"
        )
        return {
            "id": f"youtube-{video_id}",
            "rank": 0,
            "country": country,
            "title": snippet["title"],
            "description": snippet.get("description", ""),
            "desc": snippet.get("description", ""),
            "category": mapped_category,
            "platform": "YouTube",
            "thumbnail": snippet.get("thumbnails", {})
            .get("high", snippet.get("thumbnails", {}).get("medium", {}))
            .get("url", ""),
            "url": f"https://www.youtube.com/watch?v={video_id}",
            "video_url": f"https://www.youtube-nocookie.com/embed/{video_id}?autoplay=1&rel=0",
            "media_type": "youtube",
            "creator_name": snippet.get("channelTitle", "YouTube creator"),
            "creator_handle": "",
            "views": _format_count(views),
            "views_num": views,
            "reach": _format_count(views),
            "reach_num": views,
            "reach_label": "YouTube views",
            "comments": _format_count(comments),
            "comments_num": comments,
            "likes": _format_count(int(stats.get("likeCount", 0))),
            "trend_score": 0,
            "heat": 0,
            "velocity": views_per_hour,
            "velocity_display": _format_count(views_per_hour),
            "velocity_label": "views/hr",
            "minsAgo": mins_ago,
            "emoji": "▶️",
            "tags": [f"#{country}", "#YouTubeTrending"],
            "source": "YouTube Data API",
        }


youtube_provider = YouTubeDataProvider()
