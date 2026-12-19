/* ============================================================
   APP — state, events, API integration, location, timeframe & media player
   ============================================================ */

/* ---------- State ---------- */
const state = {
  category: "all",
  country: "IN",
  timeFrame: "24h",
  query: "",
  sort: "heat",
  loading: true,
  isOnline: false,
};

/* ---------- DOM References ---------- */
const feedEl            = document.getElementById("feed");
const chipsEl           = document.getElementById("chips");
const risingEl          = document.getElementById("rising");
const pulseEl           = document.getElementById("pulse");
const searchEl          = document.getElementById("searchInput");
const sortEl            = document.getElementById("sortSelect");
const metricPills       = document.getElementById("metricPills");
const themeBtn          = document.getElementById("themeToggle");

const searchBtn         = document.getElementById("searchToggle");
const liveTextEl        = document.getElementById("liveText");
const liveDot           = document.getElementById("liveDot");
const liveBadge         = document.getElementById("liveBadge");
const refreshBtn        = document.getElementById("refreshBtn");
const brandLogo         = document.getElementById("brandLogo");
const topNav            = document.getElementById("topNav");

// Location Picker References
const locationBtn       = document.getElementById("locationBtn");
const locationDropdown  = document.getElementById("locationDropdown");
const currentFlagEl     = document.getElementById("currentFlag");
const currentCountryEl  = document.getElementById("currentCountry");
const heroCountryEl     = document.getElementById("heroCountry");

// Timeframe Picker References
const timeframeBtn      = document.getElementById("timeframeBtn");
const timeframeDropdown = document.getElementById("timeframeDropdown");
const timeframeLabel    = document.getElementById("timeframeLabel");

// Palette Picker References
const paletteBtn        = document.getElementById("paletteBtn");
const paletteDropdown   = document.getElementById("paletteDropdown");

// Media Player Modal References
const mediaModal        = document.getElementById("mediaPlayerModal");
const closeMediaBtn     = document.getElementById("closeMediaModal");
const mediaRankPill     = document.getElementById("mediaRankPill");
const mediaHeaderTitle  = document.getElementById("mediaHeaderTitle");
const mediaExternalBtn  = document.getElementById("mediaExternalBtn");
const mediaPlayerStage  = document.getElementById("mediaPlayerStage");

// Submit & Info Modal References
const submitModal       = document.getElementById("submitModal");
const closeSubmitBtn    = document.getElementById("closeSubmitModal");
const submitTrendForm   = document.getElementById("submitTrendForm");
const footerSubmit      = document.getElementById("footerSubmit");

const infoModal         = document.getElementById("infoModal");
const closeInfoBtn      = document.getElementById("closeInfoModal");
const infoModalTitle    = document.getElementById("infoModalTitle");
const infoModalBody     = document.getElementById("infoModalBody");
const footerAbout       = document.getElementById("footerAbout");
const footerMethod      = document.getElementById("footerMethodology");
const footerContact     = document.getElementById("footerContact");

/* ---------- Actions & Render Helpers ---------- */
function renderAll() {
  renderChips(state, chipsEl);
  renderFeed(state, feedEl);
}

function updateSidebar() {
  renderRising(risingEl);
  renderPulse(pulseEl);
  animateBars();
}

function setCategory(catId) {
  state.category = catId || "all";

  // Sync Topbar Navigation Active State
  if (topNav) {
    topNav.querySelectorAll("a").forEach(a => {
      const match = (a.dataset.cat || "").toLowerCase() === state.category.toLowerCase();
      a.classList.toggle("is-active", match);
      if (match) {
        a.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    });
  }

  // Sync Chip Active State & Re-render Feed
  renderAll();
}

function setCountry(code, name, flag) {
  state.country = code;
  if (currentFlagEl) currentFlagEl.textContent = flag;
  if (currentCountryEl) currentCountryEl.textContent = name;
  if (heroCountryEl) heroCountryEl.textContent = `in ${name} right now`;

  // Update active option in dropdown
  if (locationDropdown) {
    locationDropdown.querySelectorAll(".country-opt").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.code === code);
    });
  }

  try {
    localStorage.setItem("cnew-country", JSON.stringify({ code, name, flag }));
  } catch (_) {}

  showToast(`Region switched to ${flag} ${name}`);
  loadData();
}

function setTimeFrame(tfVal, label) {
  state.timeFrame = tfVal;
  if (timeframeLabel) timeframeLabel.textContent = label;

  if (timeframeDropdown) {
    timeframeDropdown.querySelectorAll(".timeframe-opt").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.val === tfVal);
    });
  }

  showToast(`Filtering momentum for: ${label}`);
  renderAll();
  updateSidebar();
}

function setPalette(paletteName) {
  document.documentElement.dataset.palette = paletteName;
  if (paletteDropdown) {
    paletteDropdown.querySelectorAll(".palette-opt").forEach(opt => {
      opt.classList.toggle("is-active", opt.dataset.palette === paletteName);
    });
  }
  try {
    localStorage.setItem("cnew-palette", paletteName);
  } catch (_) {}
  showToast(`Theme palette changed! 🎨`);
}

function resetFilters() {
  state.category = "all";
  state.timeFrame = "24h";
  state.query = "";
  state.sort = "heat";
  if (searchEl) searchEl.value = "";
  if (sortEl) sortEl.value = "heat";
  if (timeframeLabel) timeframeLabel.textContent = "Past 24 hours";
  setCategory("all");
}

function updateConnectionStatus(isOnline, customMsg = null) {
  state.isOnline = isOnline;
  if (liveDot) {
    liveDot.className = isOnline ? "live-dot is-online" : "live-dot is-offline";
  }
  if (liveTextEl) {
    if (customMsg) {
      liveTextEl.textContent = customMsg;
    } else {
      liveTextEl.textContent = isOnline
        ? "LIVE · Connected to API"
        : "OFFLINE · Cached sample data";
    }
  }
}

/* ---------- Data Loading from Backend API ---------- */
async function loadData(isUserRefresh = false) {
  if (isUserRefresh) {
    refreshBtn?.classList.add("spinning");
  }

  try {
    // 1. Fetch Categories
    try {
      const cats = await apiGetCategories();
      if (Array.isArray(cats) && cats.length > 0) {
        CATEGORIES = cats;
      }
    } catch (_) {}

    // 2. Fetch Countries
    try {
      const countries = await apiGetCountries();
      if (Array.isArray(countries) && countries.length > 0) {
        COUNTRIES = countries;
      }
    } catch (_) {}

    // 3. Fetch Trends with region filter
    const trends = await apiGetTrends({
      country: state.country,
      time_frame: state.timeFrame,
    });
    if (Array.isArray(trends) && trends.length > 0) {
      TRENDS = trends;
      updateConnectionStatus(true);
      if (isUserRefresh) showToast("Live trends refreshed from API! ⚡");
    } else {
      throw new Error("No trends received");
    }
  } catch (err) {
    console.warn("API unavailable, running with sample data:", err);
    updateConnectionStatus(false);
    TRENDS = [...FALLBACK_TRENDS];
    if (isUserRefresh) showToast("Offline mode: showing sample data");
  } finally {
    state.loading = false;
    refreshBtn?.classList.remove("spinning");
    renderAll();
    updateSidebar();
  }
}

/* ---------- In-App Media Player Modal ---------- */
function openMediaPlayer(trend) {
  if (!trend) return;

  if (mediaRankPill) {
    mediaRankPill.textContent = `#${trend.rank} TRENDING · 🔥 ${trend.heat || 90} HEAT`;
  }
  if (mediaHeaderTitle) {
    mediaHeaderTitle.textContent = trend.title;
  }
  if (mediaExternalBtn) {
    mediaExternalBtn.href = trend.url || "#";
    mediaExternalBtn.querySelector("span").textContent = `Open on ${trend.platform || 'Platform'}`;
  }

  renderMediaPlayer(trend, mediaPlayerStage);
  openModal(mediaModal);
}

function closeMediaPlayer() {
  // Pause any video or audio playing inside stage
  const video = mediaPlayerStage?.querySelector("video");
  if (video) video.pause();
  const audio = mediaPlayerStage?.querySelector("audio");
  if (audio) audio.pause();

  closeModal(mediaModal);
  if (mediaPlayerStage) mediaPlayerStage.innerHTML = "";
}

/* ---------- Generic Modal Helpers ---------- */
function openModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.add("is-open");
  modalEl.setAttribute("aria-hidden", "false");
}

function closeModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.remove("is-open");
  modalEl.setAttribute("aria-hidden", "true");
}

function showInfoModal(title, htmlContent) {
  if (infoModalTitle) infoModalTitle.textContent = title;
  if (infoModalBody) infoModalBody.innerHTML = htmlContent;
  openModal(infoModal);
}

/* ---------- Event Listeners ---------- */

// 1. Category Chips
chipsEl.addEventListener("click", e => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  setCategory(chip.dataset.cat);
});

// 2. Topbar Navigation (All categories in single horizontal scroll bar)
if (topNav) {
  topNav.addEventListener("click", e => {
    const link = e.target.closest("a[data-cat]");
    if (!link) return;
    e.preventDefault();
    setCategory(link.dataset.cat);
  });
}

// 3. Location Picker Dropdown Toggle
if (locationBtn) {
  locationBtn.addEventListener("click", e => {
    e.stopPropagation();
    const isOpen = locationDropdown?.classList.toggle("is-open");
    locationBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    // Close other dropdowns
    timeframeDropdown?.classList.remove("is-open");
    paletteDropdown?.classList.remove("is-open");
  });
}

if (locationDropdown) {
  locationDropdown.addEventListener("click", e => {
    const opt = e.target.closest(".country-opt");
    if (!opt) return;
    const code = opt.dataset.code;
    const name = opt.querySelector("strong")?.textContent.trim();
    const flag = opt.querySelector("span")?.textContent.trim();
    setCountry(code, name, flag);
    locationDropdown.classList.remove("is-open");
    locationBtn?.setAttribute("aria-expanded", "false");
  });
}

// 4. Timeframe Picker Dropdown Toggle
if (timeframeBtn) {
  timeframeBtn.addEventListener("click", e => {
    e.stopPropagation();
    const isOpen = timeframeDropdown?.classList.toggle("is-open");
    timeframeBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    // Close other dropdowns
    locationDropdown?.classList.remove("is-open");
    paletteDropdown?.classList.remove("is-open");
  });
}

if (timeframeDropdown) {
  timeframeDropdown.addEventListener("click", e => {
    const opt = e.target.closest(".timeframe-opt");
    if (!opt) return;
    const val = opt.dataset.val;
    const label = opt.textContent.trim().replace(/^[^\w]+/, '');
    setTimeFrame(val, label);
    timeframeDropdown.classList.remove("is-open");
    timeframeBtn?.setAttribute("aria-expanded", "false");
  });
}

// 5. Palette Picker Dropdown Toggle
if (paletteBtn) {
  paletteBtn.addEventListener("click", e => {
    e.stopPropagation();
    const isOpen = paletteDropdown?.classList.toggle("is-open");
    // Close other dropdowns
    locationDropdown?.classList.remove("is-open");
    timeframeDropdown?.classList.remove("is-open");
  });
}

if (paletteDropdown) {
  paletteDropdown.addEventListener("click", e => {
    const opt = e.target.closest(".palette-opt");
    if (!opt) return;
    const palette = opt.dataset.palette;
    setPalette(palette);
    paletteDropdown.classList.remove("is-open");
  });
}

// Close dropdowns on outside click
document.addEventListener("click", () => {
  locationDropdown?.classList.remove("is-open");
  locationBtn?.setAttribute("aria-expanded", "false");
  timeframeDropdown?.classList.remove("is-open");
  timeframeBtn?.setAttribute("aria-expanded", "false");
  paletteDropdown?.classList.remove("is-open");
});

// 6. Brand Logo (Click to reset and scroll top)
if (brandLogo) {
  brandLogo.addEventListener("click", e => {
    e.preventDefault();
    resetFilters();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// 7. Refresh Button
if (refreshBtn) {
  refreshBtn.addEventListener("click", e => {
    e.stopPropagation();
    loadData(true);
  });
}

// 8. Search input
let searchTimer;
searchEl.addEventListener("input", e => {
  clearTimeout(searchTimer);
  const val = e.target.value;
  searchTimer = setTimeout(() => {
    state.query = val;
    renderFeed(state, feedEl);
  }, 180);
});

// 9. Metric Pills & Sort selector
if (metricPills) {
  metricPills.addEventListener("click", e => {
    const pill = e.target.closest(".metric-pill");
    if (!pill) return;
    const sortVal = pill.dataset.sort;
    state.sort = sortVal;
    metricPills.querySelectorAll(".metric-pill").forEach(p => {
      p.classList.toggle("is-active", p.dataset.sort === sortVal);
    });
    if (sortEl) sortEl.value = sortVal;
    showToast(`Sorted by ${pill.textContent.trim()} 📊`);
    renderFeed(state, feedEl);
  });
}

sortEl.addEventListener("change", e => {
  state.sort = e.target.value;
  if (metricPills) {
    metricPills.querySelectorAll(".metric-pill").forEach(p => {
      p.classList.toggle("is-active", p.dataset.sort === state.sort);
    });
  }
  showToast(`Sorting updated 📈`);
  renderFeed(state, feedEl);
});

// 10. Reset button inside empty state
feedEl.addEventListener("click", e => {
  if (e.target.id === "resetBtn") resetFilters();
});

// 11. Feed Card Click -> Opens IN-APP Media Player (Unless direct link clicked)
feedEl.addEventListener("click", e => {
  // If clicked directly on an external or enterable <a> link, let natural browser navigation occur!
  if (e.target.closest("a.external-link") || e.target.closest(".direct-enter-link")) {
    return;
  }

  const card = e.target.closest(".featured[data-rank], .row[data-rank]");
  if (!card) return;

  const rank = parseInt(card.dataset.rank, 10);
  const visible = getVisibleTrends(state);
  const trend = visible.find(t => t.rank === rank) || TRENDS.find(t => t.rank === rank);
  if (trend) {
    openMediaPlayer(trend);
  }
});

// 12. Rising sidebar item click -> Opens In-App Media Player
if (risingEl) {
  risingEl.addEventListener("click", e => {
    const item = e.target.closest(".rising__item[data-rank]");
    if (!item) return;
    const rank = parseInt(item.dataset.rank, 10);
    const trend = TRENDS.find(t => t.rank === rank);
    if (trend) {
      openMediaPlayer(trend);
    }
  });
}

// 13. Media Player Modal Close
if (closeMediaBtn) {
  closeMediaBtn.addEventListener("click", closeMediaPlayer);
}
if (mediaModal) {
  mediaModal.addEventListener("click", e => {
    if (e.target === mediaModal) closeMediaPlayer();
  });
}

// 14. Theme dark/light toggle
themeBtn.addEventListener("click", () => {
  const currentTheme = document.documentElement.dataset.theme;
  const nextTheme = currentTheme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = nextTheme;
  try {
    localStorage.setItem("cnew-theme", nextTheme);
  } catch (_) {}
});

// 15. Search toggle button in header
searchBtn.addEventListener("click", () => {
  searchEl.focus();
  searchEl.scrollIntoView({ behavior: "smooth", block: "center" });
});

// 16. Keyboard shortcuts
document.addEventListener("keydown", e => {
  if (e.key === "/" && document.activeElement !== searchEl) {
    e.preventDefault();
    searchEl.focus();
  }
  if (e.key === "Escape") {
    if (document.activeElement === searchEl) searchEl.blur();
    closeMediaPlayer();
    closeModal(submitModal);
    closeModal(infoModal);
    locationDropdown?.classList.remove("is-open");
    timeframeDropdown?.classList.remove("is-open");
    paletteDropdown?.classList.remove("is-open");
  }
});

// 17. Submit Trend Modal handlers
if (footerSubmit) {
  footerSubmit.addEventListener("click", e => {
    e.preventDefault();
    openModal(submitModal);
  });
}
if (closeSubmitBtn) {
  closeSubmitBtn.addEventListener("click", () => closeModal(submitModal));
}
if (submitModal) {
  submitModal.addEventListener("click", e => {
    if (e.target === submitModal) closeModal(submitModal);
  });
}

if (submitTrendForm) {
  submitTrendForm.addEventListener("submit", async e => {
    e.preventDefault();
    const titleVal = document.getElementById("trendTitle")?.value.trim();
    const catVal = document.getElementById("trendCategory")?.value;
    const platVal = document.getElementById("trendPlatform")?.value;
    const urlVal = document.getElementById("trendUrl")?.value.trim() || "#";
    const descVal = document.getElementById("trendDesc")?.value.trim();
    const emojiVal = document.getElementById("trendEmoji")?.value.trim() || "🔥";
    const tagsVal = document.getElementById("trendTags")?.value.trim();

    if (!titleVal) return;

    const tagsArray = tagsVal
      ? tagsVal.split(",").map(t => t.trim()).filter(Boolean)
      : [`#${catVal.charAt(0).toUpperCase() + catVal.slice(1)}`];

    const newTrendPayload = {
      title: titleVal,
      category: catVal,
      platform: platVal,
      country: state.country,
      url: urlVal,
      video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      media_type: platVal === "Spotify" ? "audio" : "reel",
      creator_name: "Community Contributor",
      creator_handle: "@contributor",
      desc: descVal || titleVal,
      description: descVal || titleVal,
      emoji: emojiVal,
      tags: tagsArray,
      heat: 92,
      velocity: 78,
      views: "1.2M",
      minsAgo: 1,
    };

    const submitBtn = document.getElementById("submitTrendBtn");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = "<span>Submitting…</span>";
    }

    try {
      if (state.isOnline) {
        const created = await apiSubmitTrend(newTrendPayload);
        TRENDS.unshift(created);
      } else {
        const offlineItem = {
          rank: TRENDS.length + 1,
          ...newTrendPayload,
          g1: "#ff5c2b",
          g2: "#ff2d92",
        };
        TRENDS.unshift(offlineItem);
      }

      TRENDS.forEach((t, i) => (t.rank = i + 1));

      showToast("Trend published to CNEW! 🎉");
      closeModal(submitModal);
      submitTrendForm.reset();
      renderAll();
      updateSidebar();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error("Submission error:", err);
      showToast("Failed to submit trend. Please try again.");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = "<span>Submit to CNEW</span>";
      }
    }
  });
}

// 18. Footer Info Modal handlers
if (closeInfoBtn) {
  closeInfoBtn.addEventListener("click", () => closeModal(infoModal));
}
if (infoModal) {
  infoModal.addEventListener("click", e => {
    if (e.target === infoModal) closeModal(infoModal);
  });
}

if (footerAbout) {
  footerAbout.addEventListener("click", e => {
    e.preventDefault();
    showInfoModal(
      "About CNEW",
      `<p style="margin-bottom: 12px;"><strong>CNEW</strong> is India's and the world's real-time viral velocity board, curating the fastest rising internet moments across X, Instagram, YouTube, and music streaming.</p>
       <p style="margin-bottom: 12px;">Powered by an ultra-fast FastAPI backend and in-app media player, CNEW lets you experience trending videos directly inside a unified, platform-styled interface without getting lost in full creator channels.</p>
       <p>©️ 2026 CNEW · Built for viral discovery.</p>`
    );
  });
}

if (footerMethod) {
  footerMethod.addEventListener("click", e => {
    e.preventDefault();
    showInfoModal(
      "Methodology & Scoring",
      `<p style="margin-bottom: 12px;">Every trend on CNEW is scored dynamically across three algorithmic dimensions:</p>
       <ul style="list-style: disc; padding-left: 20px; margin-bottom: 14px; display: flex; flex-direction: column; gap: 8px;">
         <li><strong>Velocity:</strong> Rate of change in user engagements and searches over the selected timeframe.</li>
         <li><strong>Volume:</strong> Total estimated mentions, audio saves, and video views across supported platforms.</li>
         <li><strong>Cross-Platform Spread:</strong> Multiplier applied when a topic leaps across different platforms.</li>
       </ul>
       <p>Scores are normalized from 0 to 100 and updated continuously via our FastAPI streaming endpoints.</p>`
    );
  });
}

if (footerContact) {
  footerContact.addEventListener("click", e => {
    e.preventDefault();
    showInfoModal(
      "Contact & Submissions",
      `<p style="margin-bottom: 12px;">Have feedback or want to partner with CNEW? Reach out to our community editors:</p>
       <p style="margin-bottom: 8px;">📧 Email: <a href="mailto:trends@cnew.in" style="color: var(--accent); text-decoration: underline;">trends@cnew.in</a></p>
       <p style="margin-bottom: 8px;">⚡ Twitter: <a href="https://x.com" target="_blank" style="color: var(--accent); text-decoration: underline;">@CNEWIndia</a></p>
       <p>You can also use the <strong>Submit a Trend</strong> button in the footer anytime!</p>`
    );
  });
}

/* ---------- Bootstrap Application ---------- */
function init() {
  // 1. Restore theme & palette
  try {
    const savedTheme = localStorage.getItem("cnew-theme");
    if (savedTheme) document.documentElement.dataset.theme = savedTheme;

    const savedPalette = localStorage.getItem("cnew-palette");
    if (savedPalette) {
      document.documentElement.dataset.palette = savedPalette;
      if (paletteDropdown) {
        paletteDropdown.querySelectorAll(".palette-opt").forEach(opt => {
          opt.classList.toggle("is-active", opt.dataset.palette === savedPalette);
        });
      }
    }

    const savedCountry = localStorage.getItem("cnew-country");
    if (savedCountry) {
      const c = JSON.parse(savedCountry);
      state.country = c.code;
      if (currentFlagEl) currentFlagEl.textContent = c.flag;
      if (currentCountryEl) currentCountryEl.textContent = c.name;
      if (heroCountryEl) heroCountryEl.textContent = `in ${c.name} right now`;
    }
  } catch (_) {}

  // 2. Initial static sections & skeletons
  renderChips(state, chipsEl);
  renderFeed(state, feedEl);
  renderRising(risingEl);
  renderPulse(pulseEl);
  animateBars();

  // 3. Fetch live data from backend
  loadData();

  // 4. "Updated X ago" live counter
  let mins = 0;
  setInterval(() => {
    mins += 1;
    if (liveTextEl) {
      const statusPrefix = state.isOnline ? "LIVE · Connected to API" : "OFFLINE · Cached data";
      liveTextEl.textContent = `${statusPrefix} · ${mins}m ago`;
    }
  }, 60000);
}

// Start the app
init();
