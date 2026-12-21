# CNEW — What's Trending in India (Frontend)

Responsive dashboard for video trends, with an optional live India feed from the YouTube Data API and a clearly labeled sample mode.

## Running the App

### Unified with Backend (Recommended)
For live video trends, configure `YOUTUBE_API_KEY` as documented in `CNEW-BACKEND/README.md`, then start the backend:
```bash
cd ../CNEW-BACKEND
./run.sh
```
Open **[http://127.0.0.1:8000](http://127.0.0.1:8000)** in your browser. Without a YouTube API key, the app uses its small sample dataset and labels it as demo data.

### Option 2: Standalone / Live Server
You can open `index.html` directly or run a local server (e.g. VS Code Live Server on port 5500, or `python3 -m http.server 3000`).
The frontend connects to the backend API at `http://127.0.0.1:8000`. If the backend is temporarily offline, it uses the sample dataset and indicates that the API is unavailable.

## Key Features & Integration
- **Live India Video Trends**: Uses the YouTube most-popular chart and recent high-view videos for the selected existing category.
- **Honest Data Status**: Distinguishes live YouTube results, demo sample data, and API errors.
- **Real Video Playback**: Opens YouTube videos in an embedded player and links back to their original pages.
- **Live Badge & Refresh**: Displays the active data source and refreshes the selected feed.
- **Top Navigation Sync**: Clicking navbar links ("Memes", "Reels", etc.) updates the active category and filter chips seamlessly.
- **Card Links**: Titles and rows link directly to the source content (X, Instagram, YouTube, etc.) in a new tab.
- **Submit a Trend**: Footer modal allows submitting a new trend via `POST /api/trending`, updating the board in real time.
- **Persistent Local Data**: Trends, community submissions, comments, likes, and saved videos are stored in SQLite; browser preferences remain local.
- **Sidebar Metrics**: "Rising Fast" and "Category Pulse" compute live from the active trends dataset.
- **Theme Persistence**: Light and dark mode toggle saved in `localStorage`.
