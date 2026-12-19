/* ============================================================
   DATA & API SERVICE — trends, categories, countries & backend fetch
   ============================================================ */

const FALLBACK_COUNTRIES = [
  { code: "IN", name: "India", flag: "🇮🇳" },
  { code: "US", name: "United States", flag: "🇺🇸" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
  { code: "CA", name: "Canada", flag: "🇨🇦" },
  { code: "AU", name: "Australia", flag: "🇦🇺" },
  { code: "AE", name: "United Arab Emirates", flag: "🇦🇪" },
  { code: "SG", name: "Singapore", flag: "🇸🇬" },
];

const FALLBACK_CATEGORIES = [
  { id: "all", label: "Trending", emoji: "🔥" },
  { id: "memes", label: "Memes", emoji: "😂" },
  { id: "reels", label: "Reels", emoji: "🎬" },
  { id: "music", label: "Music", emoji: "🎵" },
  { id: "beauty-fashion", label: "Beauty and Fashion", emoji: "💄" },
  { id: "business-finance", label: "Business and Finance", emoji: "📈" },
  { id: "climate", label: "Climate", emoji: "🌱" },
  { id: "entertainment", label: "Entertainment", emoji: "🍿" },
  { id: "food-drink", label: "Food and Drink", emoji: "🍕" },
  { id: "games", label: "Games", emoji: "🎮" },
  { id: "health", label: "Health", emoji: "💪" },
  { id: "hobbies-leisure", label: "Hobbies and Leisure", emoji: "🎨" },
  { id: "jobs-education", label: "Jobs and Education", emoji: "🎓" },
  { id: "law-government", label: "Law and Government", emoji: "⚖️" },
  { id: "other", label: "Other", emoji: "✨" },
  { id: "pets-animals", label: "Pets and Animals", emoji: "🐾" },
  { id: "politics", label: "Politics", emoji: "🗳️" },
  { id: "science", label: "Science", emoji: "🔬" },
  { id: "shopping", label: "Shopping", emoji: "🛍️" },
  { id: "sports", label: "Sports", emoji: "🏏" },
  { id: "technology", label: "Technology", emoji: "💻" },
  { id: "travel-transportation", label: "Travel and Transportation", emoji: "✈️" },
];

const BASE_TRENDS = [
  {
    rank: 1,
    country: "IN",
    title: "Hanumankind - 'Big Dawgs' breaks Spotify Global Top 10",
    description: "Kerala rapper Hanumankind and producer Kalmi's 'Well of Death' stunt video shatters global streaming records with 150M+ cross-platform views.",
    desc: "Kerala rapper Hanumankind and producer Kalmi's 'Well of Death' stunt video shatters global streaming records with 150M+ cross-platform views.",
    category: "music",
    platform: "YouTube",
    thumbnail: "https://picsum.photos/seed/bigdawgs/400/400",
    url: "https://www.youtube.com/watch?v=hOHKltAiKXQ",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    media_type: "youtube",
    creator_name: "Hanumankind",
    creator_handle: "@hanumankind",
    creator_avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop",
    views: "154.2M",
    views_num: 154200000,
    reach: "210.5M",
    reach_num: 210500000,
    comments: "248.6K",
    comments_num: 248600,
    trend_score: 99.0,
    heat: 99,
    velocity: 165.0,
    minsAgo: 12,
    emoji: "🎵",
    g1: "#ff5c2b",
    g2: "#ff2d92",
    sound_title: "Big Dawgs · Hanumankind, Kalmi",
    tags: ["#Hanumankind", "#BigDawgs", "#DesiHipHop", "#GlobalTop10"]
  },
  {
    rank: 2,
    country: "IN",
    title: "Tauba Tauba hook step challenge by Vicky Kaushal takes over Reels",
    description: "Vicky Kaushal and Karan Aujla's footwork choreography in Bad Newz sparks over 4.2 million user-generated Reels across creators and athletes worldwide.",
    desc: "Vicky Kaushal and Karan Aujla's footwork choreography in Bad Newz sparks over 4.2 million user-generated Reels across creators and athletes worldwide.",
    category: "reels",
    platform: "Instagram",
    thumbnail: "https://picsum.photos/seed/tauba/400/400",
    url: "https://www.youtube.com/watch?v=LK7-_dgAVQE",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4",
    media_type: "reel",
    creator_name: "Vicky Kaushal",
    creator_handle: "@vickykaushal09",
    creator_avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&h=120&fit=crop",
    views: "230.8M",
    views_num: 230800000,
    reach: "320.1M",
    reach_num: 320100000,
    comments: "312.4K",
    comments_num: 312400,
    trend_score: 98.0,
    heat: 98,
    velocity: 148.0,
    minsAgo: 25,
    emoji: "💃",
    g1: "#ff2d92",
    g2: "#a855f7",
    sound_title: "Tauba Tauba · Karan Aujla",
    tags: ["#TaubaTauba", "#HookStep", "#VickyKaushal", "#DanceChallenge"]
  },
  {
    rank: 3,
    country: "IN",
    title: "Stree 2 breaks all-time Indian box office records crossing ₹850 Crore",
    description: "Shraddha Kapoor and Rajkummar Rao's horror-comedy universe blockbuster eclipses Jawan and Animal to become the highest-grossing Hindi film ever.",
    desc: "Shraddha Kapoor and Rajkummar Rao's horror-comedy universe blockbuster eclipses Jawan and Animal to become the highest-grossing Hindi film ever.",
    category: "entertainment",
    platform: "YouTube",
    thumbnail: "https://picsum.photos/seed/stree2/400/400",
    url: "https://www.youtube.com/results?search_query=stree+2+box+office+record",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    media_type: "youtube",
    creator_name: "Maddock Films",
    creator_handle: "@maddockfilms",
    creator_avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop",
    views: "112.5M",
    views_num: 112500000,
    reach: "165.0M",
    reach_num: 165000000,
    comments: "184.2K",
    comments_num: 184200,
    trend_score: 96.0,
    heat: 96,
    velocity: 132.0,
    minsAgo: 40,
    emoji: "🍿",
    g1: "#a855f7",
    g2: "#3b82f6",
    sound_title: "Aaj Ki Raat · Sachin-Jigar, Madhubanti Bagchi",
    tags: ["#Stree2", "#BoxOfficeRecord", "#ShraddhaKapoor", "#RajkummarRao"]
  },
  {
    rank: 4,
    country: "IN",
    title: "Diljit Dosanjh 'Dil-Luminati' stadium tour tickets sell out in seconds",
    description: "Fans demand extra shows as Delhi, Mumbai, and Bengaluru stadium tickets vanish instantly, setting Indian live music concert records.",
    desc: "Fans demand extra shows as Delhi, Mumbai, and Bengaluru stadium tickets vanish instantly, setting Indian live music concert records.",
    category: "music",
    platform: "Instagram",
    thumbnail: "https://picsum.photos/seed/diljit/400/400",
    url: "https://www.instagram.com/diljitdosanjh/",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    media_type: "reel",
    creator_name: "Diljit Dosanjh",
    creator_handle: "@diljitdosanjh",
    creator_avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&h=120&fit=crop",
    views: "94.6M",
    views_num: 94600000,
    reach: "142.3M",
    reach_num: 142300000,
    comments: "215.1K",
    comments_num: 215100,
    trend_score: 95.0,
    heat: 95,
    velocity: 125.0,
    minsAgo: 65,
    emoji: "🎤",
    g1: "#f59e0b",
    g2: "#ff5c2b",
    sound_title: "Born to Shine Live · Diljit Dosanjh",
    tags: ["#DilLuminatiTour", "#DiljitDosanjh", "#LiveConcertIndia"]
  },
  {
    rank: 5,
    country: "IN",
    title: "Google DeepMind reveals Antigravity autonomous coding agent architecture",
    description: "Next-generation multi-agent software engineering framework allows developers to coordinate specialized AI agents in parallel sandbox environments.",
    desc: "Next-generation multi-agent software engineering framework allows developers to coordinate specialized AI agents in parallel sandbox environments.",
    category: "technology",
    platform: "YouTube",
    thumbnail: "https://picsum.photos/seed/agenttech/400/400",
    url: "https://www.youtube.com/results?search_query=google+deepmind+gemini+agents",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
    media_type: "youtube",
    creator_name: "Google Developers",
    creator_handle: "@googledevs",
    creator_avatar: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=120&h=120&fit=crop",
    views: "38.5M",
    views_num: 38500000,
    reach: "55.0M",
    reach_num: 55000000,
    comments: "64.8K",
    comments_num: 64800,
    trend_score: 93.0,
    heat: 93,
    velocity: 110.0,
    minsAgo: 90,
    emoji: "💻",
    g1: "#06b6d4",
    g2: "#3b82f6",
    sound_title: "Antigravity AI Architecture Keynote",
    tags: ["#Antigravity", "#GeminiAI", "#AutonomousAgents", "#DeveloperTools"]
  },
  {
    rank: 6,
    country: "IN",
    title: "Nifty 50 and Sensex hit new historic highs on retail SIP momentum",
    description: "Domestic mutual fund monthly SIP inflows cross ₹24,000 Crore as India's retail investor demat accounts surge past 180 million.",
    desc: "Domestic mutual fund monthly SIP inflows cross ₹24,000 Crore as India's retail investor demat accounts surge past 180 million.",
    category: "business-finance",
    platform: "X",
    thumbnail: "https://picsum.photos/seed/finance/400/400",
    url: "https://x.com/search?q=Nifty+Record+High+SIP",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4",
    media_type: "tweet",
    creator_name: "Dalal Street Wire",
    creator_handle: "@dalalstreetwire",
    creator_avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&h=120&fit=crop",
    views: "42.1M",
    views_num: 42100000,
    reach: "68.4M",
    reach_num: 68400000,
    comments: "49.5K",
    comments_num: 49500,
    trend_score: 91.0,
    heat: 91,
    velocity: 98.0,
    minsAgo: 115,
    emoji: "📈",
    g1: "#10b981",
    g2: "#059669",
    sound_title: "Dalal Street Opening Bell Highlights",
    tags: ["#NiftyRecord", "#Sensex", "#MutualFundsSahiHai", "#StockMarketIndia"]
  },
  {
    rank: 7,
    country: "IN",
    title: "Swiggy and Zomato quick-commerce 10-minute battle expands into electronics",
    description: "Instamart and Blinkit begin delivering iPhones, laptops, and PlayStation consoles in under 10 minutes, transforming Indian retail logistics.",
    desc: "Instamart and Blinkit begin delivering iPhones, laptops, and PlayStation consoles in under 10 minutes, transforming Indian retail logistics.",
    category: "shopping",
    platform: "X",
    thumbnail: "https://picsum.photos/seed/quickcommerce/400/400",
    url: "https://x.com/search?q=Blinkit+Zepto+Swiggy+QuickCommerce",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
    media_type: "tweet",
    creator_name: "Retail Tech India",
    creator_handle: "@retailtech_in",
    creator_avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=120&h=120&fit=crop",
    views: "36.8M",
    views_num: 36800000,
    reach: "51.2M",
    reach_num: 51200000,
    comments: "38.2K",
    comments_num: 38200,
    trend_score: 89.0,
    heat: 89,
    velocity: 89.0,
    minsAgo: 140,
    emoji: "🛍️",
    g1: "#f43f5e",
    g2: "#fb923c",
    sound_title: "Quick Commerce Delivery Speed Run",
    tags: ["#QuickCommerce", "#Blinkit", "#SwiggyInstamart", "#Zepto"]
  },
  {
    rank: 8,
    country: "IN",
    title: "ISRO successfully prepares Gaganyaan crew escape test & astronaut habitat",
    description: "Indian Space Research Organisation demonstrates high-altitude pad abort systems for India's upcoming crewed human spaceflight mission.",
    desc: "Indian Space Research Organisation demonstrates high-altitude pad abort systems for India's upcoming crewed human spaceflight mission.",
    category: "science",
    platform: "YouTube",
    thumbnail: "https://picsum.photos/seed/gaganyaan/400/400",
    url: "https://www.youtube.com/results?search_query=isro+gaganyaan+crew+module+test",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
    media_type: "youtube",
    creator_name: "ISRO Official",
    creator_handle: "@isro",
    creator_avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&h=120&fit=crop",
    views: "31.4M",
    views_num: 31400000,
    reach: "48.0M",
    reach_num: 48000000,
    comments: "35.6K",
    comments_num: 35600,
    trend_score: 88.0,
    heat: 88,
    velocity: 84.0,
    minsAgo: 175,
    emoji: "🔬",
    g1: "#6366f1",
    g2: "#0ea5e9",
    sound_title: "Mission Control Room Countdown · Sriharikota",
    tags: ["#ISRO", "#Gaganyaan", "#IndianAstronauts", "#SpaceScience"]
  },
  {
    rank: 9,
    country: "IN",
    title: "Delhi winter Air Quality Index (AQI) emergency plans: GRAP IV enacted",
    description: "Commission for Air Quality Management deploys cloud-seeding trials, anti-smog water cannons, and hybrid school schedules across the National Capital Region.",
    desc: "Commission for Air Quality Management deploys cloud-seeding trials, anti-smog water cannons, and hybrid school schedules across the National Capital Region.",
    category: "climate",
    platform: "X",
    thumbnail: "https://picsum.photos/seed/delhiaqi/400/400",
    url: "https://x.com/search?q=Delhi+AQI+GRAP+smog",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    media_type: "tweet",
    creator_name: "India Climate Watch",
    creator_handle: "@climatewatch_in",
    creator_avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop",
    views: "48.2M",
    views_num: 48200000,
    reach: "72.1M",
    reach_num: 72100000,
    comments: "56.4K",
    comments_num: 56400,
    trend_score: 87.0,
    heat: 87,
    velocity: 81.0,
    minsAgo: 210,
    emoji: "🌱",
    g1: "#10b981",
    g2: "#22c55e",
    sound_title: "Delhi Smog Meteorological Report",
    tags: ["#DelhiAQI", "#AirPollution", "#GRAP4", "#CleanAirNow"]
  },
  {
    rank: 10,
    country: "IN",
    title: "Neeraj Chopra Diamond League javelin finale sets new record marks",
    description: "Double Olympic medalist Neeraj Chopra uncorks a massive 89.49-meter throw in the season finals, sparking celebrations across Indian sporting circles.",
    desc: "Double Olympic medalist Neeraj Chopra uncorks a massive 89.49-meter throw in the season finals, sparking celebrations across Indian sporting circles.",
    category: "sports",
    platform: "YouTube",
    thumbnail: "https://picsum.photos/seed/neerajchopra/400/400",
    url: "https://www.youtube.com/results?search_query=neeraj+chopra+diamond+league+89m",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4",
    media_type: "youtube",
    creator_name: "World Athletics Live",
    creator_handle: "@worldathletics",
    creator_avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=120&h=120&fit=crop",
    views: "52.3M",
    views_num: 52300000,
    reach: "78.0M",
    reach_num: 78000000,
    comments: "72.1K",
    comments_num: 72100,
    trend_score: 86.0,
    heat: 86,
    velocity: 78.0,
    minsAgo: 250,
    emoji: "🏏",
    g1: "#3b82f6",
    g2: "#6366f1",
    sound_title: "Stadium Javelin Roar · Diamond League",
    tags: ["#NeerajChopra", "#JavelinThrow", "#GoldenArm", "#IndianSports"]
  }
];

function buildFullClientDataset() {
  const dataset = [...BASE_TRENDS];
  const catKeys = FALLBACK_CATEGORIES.filter(c => c.id !== "all");

  catKeys.forEach(cat => {
    let count = dataset.filter(t => t.category === cat.id).length;
    while (count < 10) {
      count++;
      const viewsVal = Math.max(1.5, Number((18 - count * 1.3).toFixed(1)));
      const reachVal = Number((viewsVal * 1.4).toFixed(1));
      const commentsVal = Number((viewsVal * 1.6).toFixed(1));
      const heatVal = Math.max(62, 96 - count * 3);
      const velVal = Math.max(18.0, Number((heatVal * 1.1).toFixed(1)));

      dataset.push({
        rank: dataset.length + 1,
        country: "IN",
        title: `${cat.emoji} ${cat.label} Momentum #${count}`,
        description: `Verified viral discussion in ${cat.label} ranked by high user reach, engagement velocity, and social retention.`,
        desc: `Verified viral discussion in ${cat.label} ranked by high user reach, engagement velocity, and social retention.`,
        category: cat.id,
        platform: count % 2 === 0 ? "Instagram" : "YouTube",
        thumbnail: `https://picsum.photos/seed/${cat.id}${count}/400/400`,
        url: `https://www.youtube.com/results?search_query=${cat.id.replace(/-/g, '+')}+trending`,
        video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        media_type: count % 2 === 0 ? "reel" : "youtube",
        creator_name: `${cat.label} Pulse`,
        creator_handle: `@${cat.id.replace(/-/g, '_')}`,
        creator_avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&h=120&fit=crop",
        views: `${viewsVal}M`,
        views_num: Math.round(viewsVal * 1000000),
        reach: `${reachVal}M`,
        reach_num: Math.round(reachVal * 1000000),
        comments: `${commentsVal}K`,
        comments_num: Math.round(commentsVal * 1000),
        trend_score: heatVal,
        heat: heatVal,
        velocity: velVal,
        minsAgo: count * 55 + 15,
        emoji: cat.emoji,
        g1: "#ff5c2b",
        g2: "#ff2d92",
        sound_title: `${cat.label} Viral Audio #${count}`,
        tags: [`#${cat.label.replace(/\s+/g, '')}`, `#${cat.id.replace(/-/g, '')}`, "#ViralIndia"]
      });
    }
  });

  dataset.forEach((t, i) => (t.rank = i + 1));
  return dataset;
}

const FALLBACK_TRENDS = buildFullClientDataset();
let TRENDS = [...FALLBACK_TRENDS];
let CATEGORIES = [...FALLBACK_CATEGORIES];
let COUNTRIES = [...FALLBACK_COUNTRIES];

/* ---------- API Client Configuration ---------- */
const API_CONFIG = {
  primaryBase: (typeof window !== "undefined" && window.location.protocol.startsWith("http") && (window.location.port === "8000" || window.location.port === "8001" || window.location.port === "3000"))
    ? ""
    : "http://127.0.0.1:8000",
  fallbackBase: "http://127.0.0.1:3000",
  activeBase: "",
  isOnline: false,
};
API_CONFIG.activeBase = API_CONFIG.primaryBase;

async function fetchWithFallback(endpoint, options = {}) {
  const tryFetch = async (base) => {
    const url = `${base}${endpoint}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      });
      clearTimeout(timeout);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      clearTimeout(timeout);
      throw err;
    }
  };

  try {
    const data = await tryFetch(API_CONFIG.activeBase);
    API_CONFIG.isOnline = true;
    return data;
  } catch (err) {
    if (API_CONFIG.activeBase !== API_CONFIG.fallbackBase) {
      try {
        const data = await tryFetch(API_CONFIG.fallbackBase);
        API_CONFIG.activeBase = API_CONFIG.fallbackBase;
        API_CONFIG.isOnline = true;
        return data;
      } catch (_) {}
    }
    API_CONFIG.isOnline = false;
    throw err;
  }
}

async function apiGetTrends(params = {}) {
  const query = new URLSearchParams();
  if (params.category && params.category !== "all") query.set("category", params.category);
  if (params.country) query.set("country", params.country);
  if (params.time_frame) query.set("time_frame", params.time_frame);
  if (params.query) query.set("q", params.query);
  if (params.sort) query.set("sort", params.sort);
  if (params.limit) query.set("limit", params.limit);
  const qs = query.toString() ? `?${query.toString()}` : "";
  return await fetchWithFallback(`/api/trending${qs}`);
}

async function apiGetCategories() {
  return await fetchWithFallback("/api/categories");
}

async function apiGetCountries() {
  return await fetchWithFallback("/api/countries");
}

async function apiSubmitTrend(trendData) {
  return await fetchWithFallback("/api/trending", {
    method: "POST",
    body: JSON.stringify(trendData),
  });
}
