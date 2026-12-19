/* ============================================================
   UTILS — helpers shared across the app
   ============================================================ */

const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function escapeHTML(str) {
  if (str === null || str === undefined) return "";
  return String(str).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function timeAgo(mins) {
  if (mins === undefined || mins === null || isNaN(mins)) return "just now";
  const m = Math.max(0, parseInt(mins, 10));
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/* Applies category + country + time_frame + search + sort on top of TRENDS */
function getVisibleTrends(state) {
  let items = [...TRENDS];

  // 1. Country filter
  if (state.country && state.country !== "ALL") {
    const target = state.country.toUpperCase();
    const matching = items.filter(t => (t.country || "IN").toUpperCase() === target);
    if (matching.length > 0) {
      const remaining = items.filter(t => (t.country || "IN").toUpperCase() !== target);
      items = [...matching, ...remaining];
    }
  }

  // 2. Category filter
  if (state.category && state.category !== "all") {
    const cat = state.category.toLowerCase().trim();
    items = items.filter(t => (t.category || "").toLowerCase() === cat);
  }

  // 3. Time Frame filter
  if (state.timeFrame) {
    const tf = state.timeFrame.toLowerCase().trim();
    if (tf === "24h" || tf === "24") {
      items = items.filter(t => (t.minsAgo ?? 0) <= 1440);
    } else if (tf === "48h" || tf === "48") {
      items = items.filter(t => (t.minsAgo ?? 0) <= 2880);
    } else if (tf === "week" || tf === "7d") {
      items = items.filter(t => (t.minsAgo ?? 0) <= 10080);
    } else if (tf === "month" || tf === "30d") {
      items = items.filter(t => (t.minsAgo ?? 0) <= 43200);
    }
  }

  // 4. Search query
  const q = (state.query || "").trim().toLowerCase();
  if (q) {
    items = items.filter(t => {
      const title = (t.title || "").toLowerCase();
      const desc = (t.desc || t.description || "").toLowerCase();
      const platform = (t.platform || "").toLowerCase();
      const creator = (t.creator_name || "").toLowerCase();
      const tags = Array.isArray(t.tags) ? t.tags.map(tag => String(tag).toLowerCase()) : [];
      return (
        title.includes(q) ||
        desc.includes(q) ||
        platform.includes(q) ||
        creator.includes(q) ||
        tags.some(tag => tag.includes(q))
      );
    });
  }

  // 5. Sorting by views, comments, reach, velocity, fresh, heat
  if (state.sort === "views") {
    items.sort((a, b) => (b.views_num ?? 0) - (a.views_num ?? 0));
  } else if (state.sort === "comments") {
    items.sort((a, b) => (b.comments_num ?? 0) - (a.comments_num ?? 0));
  } else if (state.sort === "reach") {
    items.sort((a, b) => (b.reach_num ?? 0) - (a.reach_num ?? 0));
  } else if (state.sort === "velocity") {
    items.sort((a, b) => (b.velocity ?? 0) - (a.velocity ?? 0));
  } else if (state.sort === "fresh") {
    items.sort((a, b) => (a.minsAgo ?? 9999) - (b.minsAgo ?? 9999));
  } else {
    // Default heat
    items.sort((a, b) => (b.heat ?? b.trend_score ?? 0) - (a.heat ?? a.trend_score ?? 0));
  }

  // Re-index ranks for current view
  items.forEach((item, idx) => {
    item.rank = idx + 1;
  });

  // Limit to Top 10 when a specific category is chosen or by default
  if (state.category && state.category !== "all") {
    items = items.slice(0, 10);
  }

  return items;
}

function showToast(message, duration = 3000) {
  const existing = $(".toast-msg");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = "toast-msg";
  toast.innerHTML = `<span>✨</span><span>${escapeHTML(message)}</span>`;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, duration);
}
