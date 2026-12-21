"""SQLite persistence for trend feeds and community engagement."""

import hashlib
import json
import os
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional


DATABASE_PATH = Path(
    os.getenv("CNEW_DB_PATH", Path(__file__).resolve().parent.parent / "cnew.sqlite3")
)


@contextmanager
def _connection() -> Iterator[sqlite3.Connection]:
    path = Path(DATABASE_PATH)
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA busy_timeout = 10000")
    try:
        yield connection
    finally:
        connection.close()


def initialize() -> None:
    with _connection() as connection:
        connection.execute("PRAGMA journal_mode = WAL")
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS trends (
                id TEXT PRIMARY KEY,
                source TEXT NOT NULL,
                country TEXT NOT NULL,
                category TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_trends_source_region_category
                ON trends(source, country, category);
            CREATE TABLE IF NOT EXISTS comments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                trend_id TEXT NOT NULL REFERENCES trends(id) ON DELETE CASCADE,
                user TEXT NOT NULL,
                text TEXT NOT NULL,
                created_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_comments_trend_created
                ON comments(trend_id, created_at);
            CREATE TABLE IF NOT EXISTS likes (
                trend_id TEXT NOT NULL REFERENCES trends(id) ON DELETE CASCADE,
                user_id TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                PRIMARY KEY (trend_id, user_id)
            );
            CREATE TABLE IF NOT EXISTS saves (
                trend_id TEXT NOT NULL REFERENCES trends(id) ON DELETE CASCADE,
                user_id TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                PRIMARY KEY (trend_id, user_id)
            );
            """
        )


def _stable_id(source: str, item: Dict[str, Any]) -> str:
    identity = item.get("url") or item.get("title", "")
    digest = hashlib.sha256(str(identity).encode("utf-8")).hexdigest()[:20]
    return f"{source}-{digest}"


def upsert_trends(
    source: str, items: List[Dict[str, Any]]
) -> List[Dict[str, Any]]:
    now = datetime.now(timezone.utc).isoformat()
    persisted: List[Dict[str, Any]] = []
    with _connection() as connection:
        with connection:
            for item in items:
                stored = dict(item)
                stored["id"] = str(stored.get("id") or _stable_id(source, stored))
                stored["source"] = source
                connection.execute(
                    """
                    INSERT INTO trends(id, source, country, category, payload_json, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT(id) DO UPDATE SET
                        source = excluded.source,
                        country = excluded.country,
                        category = excluded.category,
                        payload_json = excluded.payload_json,
                        updated_at = excluded.updated_at
                    """,
                    (
                        stored["id"],
                        source,
                        str(stored.get("country") or "IN").upper(),
                        str(stored.get("category") or "other").lower(),
                        json.dumps(stored, ensure_ascii=False),
                        now,
                    ),
                )
                persisted.append(stored)
    return persisted


def create_community_trend(item: Dict[str, Any]) -> Dict[str, Any]:
    stored = dict(item)
    stored["id"] = f"community-{uuid.uuid4().hex}"
    return upsert_trends("community", [stored])[0]


def get_trends(
    source: Optional[str] = None,
    country: Optional[str] = None,
    category: Optional[str] = None,
    trend_ids: Optional[List[str]] = None,
) -> List[Dict[str, Any]]:
    clauses: List[str] = []
    values: List[Any] = []
    if source:
        clauses.append("source = ?")
        values.append(source)
    if country and country.upper() != "ALL":
        clauses.append("country = ?")
        values.append(country.upper())
    if category and category.lower() != "all":
        clauses.append("category = ?")
        values.append(category.lower())
    if trend_ids is not None:
        if not trend_ids:
            return []
        clauses.append(f"id IN ({','.join('?' for _ in trend_ids)})")
        values.extend(trend_ids)
    where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    with _connection() as connection:
        rows = connection.execute(
            f"""
            SELECT payload_json,
                (SELECT COUNT(*) FROM likes WHERE likes.trend_id = trends.id) AS cnew_likes,
                (SELECT COUNT(*) FROM comments WHERE comments.trend_id = trends.id)
                    AS cnew_comments_count
            FROM trends {where} ORDER BY updated_at DESC
            """,
            values,
        ).fetchall()
    return [
        {
            **json.loads(row["payload_json"]),
            "cnew_likes": int(row["cnew_likes"]),
            "cnew_comments_count": int(row["cnew_comments_count"]),
        }
        for row in rows
    ]


def find_trend(trend_id: str) -> Optional[Dict[str, Any]]:
    with _connection() as connection:
        row = connection.execute(
            """
            SELECT payload_json,
                (SELECT COUNT(*) FROM likes WHERE likes.trend_id = trends.id) AS cnew_likes,
                (SELECT COUNT(*) FROM comments WHERE comments.trend_id = trends.id)
                    AS cnew_comments_count
            FROM trends WHERE id = ?
            """,
            (trend_id,),
        ).fetchone()
    if row:
        return {
            **json.loads(row["payload_json"]),
            "cnew_likes": int(row["cnew_likes"]),
            "cnew_comments_count": int(row["cnew_comments_count"]),
        }
    if trend_id.isdigit():
        return next(
            (trend for trend in get_trends() if trend.get("rank") == int(trend_id)),
            None,
        )
    return None


def trend_count(source: Optional[str] = None) -> int:
    with _connection() as connection:
        if source:
            row = connection.execute(
                "SELECT COUNT(*) AS count FROM trends WHERE source = ?", (source,)
            ).fetchone()
        else:
            row = connection.execute("SELECT COUNT(*) AS count FROM trends").fetchone()
    return int(row["count"])


def delete_sources(*sources: str) -> None:
    if not sources:
        return
    placeholders = ",".join("?" for _ in sources)
    with _connection() as connection:
        with connection:
            connection.execute(
                f"DELETE FROM trends WHERE source IN ({placeholders})", sources
            )


def toggle_like(trend_id: str, user_id: str) -> Optional[Dict[str, Any]]:
    with _connection() as connection:
        with connection:
            exists = connection.execute(
                "SELECT 1 FROM trends WHERE id = ?", (trend_id,)
            ).fetchone()
            if not exists:
                return None
            current = connection.execute(
                "SELECT 1 FROM likes WHERE trend_id = ? AND user_id = ?",
                (trend_id, user_id),
            ).fetchone()
            if current:
                connection.execute(
                    "DELETE FROM likes WHERE trend_id = ? AND user_id = ?",
                    (trend_id, user_id),
                )
                liked = False
            else:
                connection.execute(
                    "INSERT INTO likes(trend_id, user_id, created_at) VALUES (?, ?, ?)",
                    (trend_id, user_id, int(datetime.now(timezone.utc).timestamp())),
                )
                liked = True
            count = connection.execute(
                "SELECT COUNT(*) AS count FROM likes WHERE trend_id = ?",
                (trend_id,),
            ).fetchone()["count"]
    return {"likes": int(count), "liked": liked}


def like_state(trend_id: str, user_id: str) -> Optional[Dict[str, Any]]:
    with _connection() as connection:
        exists = connection.execute(
            "SELECT 1 FROM trends WHERE id = ?", (trend_id,)
        ).fetchone()
        if not exists:
            return None
        likes = connection.execute(
            "SELECT COUNT(*) AS count FROM likes WHERE trend_id = ?", (trend_id,)
        ).fetchone()["count"]
        liked = connection.execute(
            "SELECT 1 FROM likes WHERE trend_id = ? AND user_id = ?",
            (trend_id, user_id),
        ).fetchone() is not None
    return {"likes": int(likes), "liked": liked}


def toggle_save(trend_id: str, user_id: str) -> Optional[bool]:
    with _connection() as connection:
        with connection:
            exists = connection.execute(
                "SELECT 1 FROM trends WHERE id = ?", (trend_id,)
            ).fetchone()
            if not exists:
                return None
            current = connection.execute(
                "SELECT 1 FROM saves WHERE trend_id = ? AND user_id = ?",
                (trend_id, user_id),
            ).fetchone()
            if current:
                connection.execute(
                    "DELETE FROM saves WHERE trend_id = ? AND user_id = ?",
                    (trend_id, user_id),
                )
                return False
            connection.execute(
                "INSERT INTO saves(trend_id, user_id, created_at) VALUES (?, ?, ?)",
                (trend_id, user_id, int(datetime.now(timezone.utc).timestamp())),
            )
    return True


def is_saved(trend_id: str, user_id: str) -> Optional[bool]:
    with _connection() as connection:
        exists = connection.execute(
            "SELECT 1 FROM trends WHERE id = ?", (trend_id,)
        ).fetchone()
        if not exists:
            return None
        saved = connection.execute(
            "SELECT 1 FROM saves WHERE trend_id = ? AND user_id = ?",
            (trend_id, user_id),
        ).fetchone()
    return saved is not None


def get_saved_trends(user_id: str) -> List[Dict[str, Any]]:
    with _connection() as connection:
        rows = connection.execute(
            """
            SELECT trends.payload_json,
                (SELECT COUNT(*) FROM likes WHERE likes.trend_id = trends.id) AS cnew_likes,
                (SELECT COUNT(*) FROM comments WHERE comments.trend_id = trends.id)
                    AS cnew_comments_count
            FROM saves
            JOIN trends ON trends.id = saves.trend_id
            WHERE saves.user_id = ?
            ORDER BY saves.created_at DESC
            """,
            (user_id,),
        ).fetchall()
    return [
        {
            **json.loads(row["payload_json"]),
            "cnew_likes": int(row["cnew_likes"]),
            "cnew_comments_count": int(row["cnew_comments_count"]),
        }
        for row in rows
    ]


def list_comments(trend_id: str) -> Optional[List[Dict[str, Any]]]:
    with _connection() as connection:
        exists = connection.execute(
            "SELECT 1 FROM trends WHERE id = ?", (trend_id,)
        ).fetchone()
        if not exists:
            return None
        rows = connection.execute(
            """
            SELECT user, text, created_at AS timestamp
            FROM comments WHERE trend_id = ?
            ORDER BY id ASC LIMIT 100
            """,
            (trend_id,),
        ).fetchall()
    return [dict(row) for row in rows]


def add_comment(
    trend_id: str, user: str, text: str, created_at: int
) -> Optional[Dict[str, Any]]:
    with _connection() as connection:
        with connection:
            exists = connection.execute(
                "SELECT 1 FROM trends WHERE id = ?", (trend_id,)
            ).fetchone()
            if not exists:
                return None
            connection.execute(
                """
                INSERT INTO comments(trend_id, user, text, created_at)
                VALUES (?, ?, ?, ?)
                """,
                (trend_id, user, text, created_at),
            )
    return {"user": user, "text": text, "timestamp": created_at}
