# CNEW — What's Trending in India (Frontend)

Fast, responsive dashboard ranking the top trending memes, reels, music, sports, and moments across Indian social media.

## Running the App

### Option 1: Unified with Backend (Recommended)
Start the backend from `CNEW-BACKEND`:
```bash
cd ../CNEW-BACKEND
./run.sh
```
Open **[http://127.0.0.1:8000](http://127.0.0.1:8000)** in your browser. The backend automatically serves the frontend with live API synchronization.

### Option 2: Standalone / Live Server
You can open `index.html` directly or run a local server (e.g. VS Code Live Server on port 5500, or `python3 -m http.server 3000`).
The frontend automatically detects the environment and connects to the backend API at `http://127.0.0.1:8000`. If the backend is temporarily offline, it gracefully uses cached fallback data so the dashboard never breaks.

## Key Features & Integration
- **Live Backend Sync**: Pulls real-time trends and category counts from `/api/trending` and `/api/categories`.
- **Live Badge & Refresh**: Displays connection status (`LIVE · Connected to API` or `OFFLINE · Cached data`) with a one-click refresh button.
- **Top Navigation Sync**: Clicking navbar links ("Memes", "Reels", etc.) updates the active category and filter chips seamlessly.
- **Card Links**: Titles and rows link directly to the source content (X, Instagram, YouTube, etc.) in a new tab.
- **Submit a Trend**: Footer modal allows submitting a new trend via `POST /api/trending`, updating the board in real time.
- **Sidebar Metrics**: "Rising Fast" and "Category Pulse" compute live from the active trends dataset.
- **Theme Persistence**: Light and dark mode toggle saved in `localStorage`.
