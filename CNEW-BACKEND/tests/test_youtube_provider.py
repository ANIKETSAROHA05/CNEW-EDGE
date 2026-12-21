import unittest

import httpx

from app.youtube_provider import YouTubeDataProvider


class YouTubeProviderTests(unittest.IsolatedAsyncioTestCase):
    async def test_category_search_maps_real_video_details_and_caches(self):
        requests = []

        def handler(request):
            requests.append(request)
            if request.url.path.endswith("/search"):
                return httpx.Response(
                    200,
                    json={
                        "items": [
                            {"id": {"videoId": "video-1"}},
                            {"id": {"videoId": "video-2"}},
                        ]
                    },
                )
            return httpx.Response(
                200,
                json={
                    "items": [
                        {
                            "id": "video-1",
                            "snippet": {
                                "title": "India music video",
                                "description": "A current release",
                                "channelTitle": "Artist",
                                "publishedAt": "2026-12-21T04:00:00Z",
                                "thumbnails": {"high": {"url": "https://img.test/1.jpg"}},
                            },
                            "statistics": {
                                "viewCount": "12000",
                                "likeCount": "500",
                                "commentCount": "35",
                            },
                        }
                    ]
                },
            )

        provider = YouTubeDataProvider(
            api_key="test-key",
            transport=httpx.MockTransport(handler),
        )
        trends = await provider.get_trends("music", country="IN")
        cached = await provider.get_trends("music", country="IN")

        self.assertEqual(len(requests), 2)
        self.assertEqual(trends, cached)
        self.assertEqual(trends[0]["category"], "music")
        self.assertEqual(trends[0]["views_num"], 12000)
        self.assertEqual(trends[0]["comments_num"], 35)
        self.assertEqual(
            trends[0]["video_url"],
            "https://www.youtube-nocookie.com/embed/video-1?autoplay=1&rel=0",
        )
        self.assertEqual(requests[0].url.params["regionCode"], "IN")
        self.assertEqual(requests[0].url.params["key"], "test-key")

    async def test_most_popular_maps_youtube_category(self):
        def handler(request):
            return httpx.Response(
                200,
                json={
                    "items": [
                        {
                            "id": "music-video",
                            "snippet": {
                                "title": "Popular music video",
                                "categoryId": "10",
                                "publishedAt": "2026-12-21T04:00:00Z",
                                "thumbnails": {},
                            },
                            "statistics": {"viewCount": "9000"},
                        }
                    ]
                },
            )

        provider = YouTubeDataProvider(
            api_key="test-key",
            transport=httpx.MockTransport(handler),
        )
        trends = await provider.get_trends()

        self.assertEqual(trends[0]["category"], "music")
        self.assertEqual(trends[0]["country"], "IN")
        self.assertEqual(trends[0]["views"], "9.0K")
