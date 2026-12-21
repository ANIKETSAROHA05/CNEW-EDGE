import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app import database


class DatabaseTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "cnew.sqlite3"
        self.path_patch = patch.object(database, "DATABASE_PATH", self.db_path)
        self.path_patch.start()
        database.initialize()

    def tearDown(self):
        self.path_patch.stop()
        self.temp_dir.cleanup()

    def test_trend_engagement_and_comments_survive_reinitialization(self):
        trend = database.upsert_trends(
            "youtube",
            [
                {
                    "id": "youtube-video-1",
                    "country": "IN",
                    "category": "music",
                    "title": "Live video",
                }
            ],
        )[0]
        self.assertEqual(database.toggle_like(trend["id"], "browser-user-123")["likes"], 1)
        self.assertTrue(database.toggle_save(trend["id"], "browser-user-123"))
        self.assertEqual(
            database.add_comment(trend["id"], "viewer", "Nice track", 123),
            {"user": "viewer", "text": "Nice track", "timestamp": 123},
        )

        database.initialize()

        saved = database.find_trend(trend["id"])
        self.assertEqual(saved["title"], "Live video")
        self.assertEqual(saved["cnew_likes"], 1)
        self.assertEqual(saved["cnew_comments_count"], 1)
        self.assertTrue(database.is_saved(trend["id"], "browser-user-123"))
        self.assertEqual(
            database.get_saved_trends("browser-user-123")[0]["id"], trend["id"]
        )
        self.assertEqual(database.list_comments(trend["id"])[0]["text"], "Nice track")

    def test_like_toggle_is_idempotent_per_browser_and_trend(self):
        trend = database.upsert_trends(
            "community",
            [{"country": "IN", "category": "memes", "title": "Submitted trend"}],
        )[0]

        self.assertEqual(database.toggle_like(trend["id"], "browser-user-123"), {
            "likes": 1,
            "liked": True,
        })
        self.assertEqual(database.toggle_like(trend["id"], "browser-user-123"), {
            "likes": 0,
            "liked": False,
        })
