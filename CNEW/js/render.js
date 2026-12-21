/* ============================================================
   RENDER — turns data into DOM & In-App Media Player
   ============================================================ */

/* ---------- Card templates ---------- */
function featuredCard(t) {
  const desc = t.desc || t.description || "";
  const tags = Array.isArray(t.tags) ? t.tags : [];
  const url = t.url || "#";
  const heat = t.heat ?? Math.round(t.trend_score ?? 80);
  const velocity = t.velocity ?? 0;
  const velocityDisplay = t.velocity_display ?? `${velocity}%`;
  const platform = t.platform || "Web";
  const views = t.views || "1.0M";
  const comments = t.comments || "12.4K";
  const reach = t.reach || "25.0M";
  const creator = t.creator_name || t.platform;

  return `
    <article class="featured reveal" data-rank="${t.rank}" style="--g1:${t.g1 || '#ff5c2b'};--g2:${t.g2 || '#ff2d92'}; cursor: pointer;">
      <div class="featured__media">
        ${t.thumbnail ? `<img src="${escapeHTML(t.thumbnail)}" alt="" loading="lazy" />` : `<span>${escapeHTML(t.emoji || '🔥')}</span>`}
        <button class="card-play-pill" title="Play inside CNEW">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
          <span>Watch in CNEW</span>
        </button>
      </div>

      <div class="featured__body">
        <div class="badges">
          <span class="badge-rank">#${t.rank || 1} TOP MOMENT</span>
          <span class="badge">${escapeHTML(platform)}</span>
          <span class="badge">by ${escapeHTML(creator)}</span>
          <span class="badge">${timeAgo(t.minsAgo)}</span>
          <a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" class="direct-enter-link external-link" title="Open external link">
            <span>↗ Open Link</span>
          </a>
        </div>

        <h2 class="featured__title">${escapeHTML(t.title)}</h2>
        <p class="featured__desc">${escapeHTML(desc)}</p>

        <div class="tags">
          ${tags.map(tag => `<span class="tag">${escapeHTML(tag)}</span>`).join("")}
        </div>

        <div class="stats">
          <div class="stat">
            <span class="stat__val">${escapeHTML(views)}</span>
            <span class="stat__lbl">👁️ Views</span>
          </div>
          <div class="stat">
            <span class="stat__val">${escapeHTML(comments)}</span>
            <span class="stat__lbl">💬 Comments</span>
          </div>
          <div class="stat">
            <span class="stat__val">${escapeHTML(reach)}</span>
            <span class="stat__lbl">📡 ${escapeHTML(t.reach_label || "Total Reach")}</span>
          </div>
          <div class="stat">
            <span class="stat__val up">▲ ${escapeHTML(velocityDisplay)}</span>
            <span class="stat__lbl">📈 ${escapeHTML(t.velocity_label || "Growth")}</span>
          </div>

          <div class="heat">
            <div class="heat__head">
              <span>Heat</span><span>${heat}/100</span>
            </div>
            <div class="heat__track">
              <div class="heat__fill" data-heat="${heat}"></div>
            </div>
          </div>
        </div>
      </div>
    </article>
  `;
}

function rowCard(t) {
  const tags = Array.isArray(t.tags) ? t.tags : [];
  const firstTag = tags[0] || (t.category ? `#${t.category}` : "#trending");
  const heat = t.heat ?? Math.round(t.trend_score ?? 80);
  const velocity = t.velocity ?? 0;
  const velocityDisplay = t.velocity_display ?? `${velocity}%`;
  const platform = t.platform || "Web";
  const views = t.views || "1.0M";
  const comments = t.comments || "10.5K";
  const url = t.url || "#";

  return `
    <article class="row reveal" data-rank="${t.rank}" style="--g1:${t.g1 || '#ff5c2b'};--g2:${t.g2 || '#ff2d92'}; cursor: pointer;">
      <div class="row__rank">${t.rank}</div>
      <div class="row__thumb">
        ${t.thumbnail ? `<img src="${escapeHTML(t.thumbnail)}" alt="" loading="lazy" />` : escapeHTML(t.emoji || '🔥')}
      </div>

      <div class="row__info">
        <h3 class="row__title">${escapeHTML(t.title)}</h3>
        <div class="row__meta">
          <span>${escapeHTML(platform)}</span>
          <span class="dot"></span>
          <span>${timeAgo(t.minsAgo)}</span>
          <span class="dot"></span>
          <span>${escapeHTML(firstTag)}</span>
          <span class="dot"></span>
          <a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" class="direct-enter-link external-link" title="Open source URL directly in new tab">
            <span>↗ Open Link</span>
          </a>
        </div>
      </div>

      <!-- Aligned Metric Columns (No Zigzag) -->
      <div class="col-metric">
        <span class="col-metric__val">${escapeHTML(views)}</span>
        <span class="col-metric__lbl">Views</span>
      </div>

      <div class="col-metric">
        <span class="col-metric__val">${escapeHTML(comments)}</span>
        <span class="col-metric__lbl">Comments</span>
      </div>

      <div class="col-metric">
        <span class="col-metric__val up">▲ ${escapeHTML(velocityDisplay)}</span>
        <span class="col-metric__lbl">${escapeHTML(t.velocity_label || "Growth")}</span>
      </div>

      <div class="col-heat-bar">
        <div class="col-heat-bar__head">
          <span>HEAT</span>
          <span>${heat}/100</span>
        </div>
        <div class="col-heat-bar__track">
          <div class="col-heat-bar__fill" data-heat="${heat}"></div>
        </div>
      </div>
    </article>
  `;
}

function emptyState() {
  return `
    <div class="empty reveal">
      <div class="empty__emoji">🕵️</div>
      <h3>No trends match those filters</h3>
      <p>Try switching timeframes, selecting another category, or resetting filters.</p>
      <button id="resetBtn">Reset all filters</button>
    </div>
  `;
}

/* ---------- Section renderers ---------- */
function renderChips(state, chipsEl) {
  chipsEl.innerHTML = CATEGORIES.map(c => {
    const isActive = state.category === c.id;
    const countBadge = (c.count !== undefined) ? `<span class="chip__count">${c.count}</span>` : "";
    return `
      <button
        class="chip ${isActive ? "is-active" : ""}"
        data-cat="${c.id}"
        role="tab"
        aria-selected="${isActive}"
      >${c.emoji} ${escapeHTML(c.label)}${countBadge}</button>
    `;
  }).join("");
}

function renderFeed(state, feedEl) {
  if (state.loading) {
    feedEl.innerHTML = `
      <div class="skel skel--featured"></div>
      ${Array.from({ length: 5 }, () => `<div class="skel skel--row"></div>`).join("")}
    `;
    return;
  }

  const items = getVisibleTrends(state);

  if (!items.length) {
    feedEl.innerHTML = emptyState();
    return;
  }

  const [first, ...rest] = items;

  let listHtml = "";
  if (rest.length > 0) {
    listHtml = `
      <div class="list">
        <div class="list-header">
          <span>Rank</span>
          <span>Media</span>
          <span>Trend Headline & Source</span>
          <span>Views</span>
          <span>Comments</span>
          <span>Growth</span>
          <span>Heat Momentum</span>
        </div>
        ${rest.map(rowCard).join("")}
      </div>
    `;
  }

  feedEl.innerHTML = featuredCard(first) + listHtml;

  feedEl.querySelectorAll(".reveal").forEach((el, i) => {
    el.style.animationDelay = `${Math.min(i * 35, 300)}ms`;
  });

  animateBars();
}

function renderRising(risingEl) {
  if (!risingEl) return;
  const top = [...TRENDS]
    .sort((a, b) => (b.velocity ?? 0) - (a.velocity ?? 0))
    .slice(0, 3);

  risingEl.innerHTML = top.map(t => {
    const views = t.views || "1.0M";
    const platform = t.platform || "Web";
    const velocity = t.velocity ?? 0;
    return `
      <div class="rising__item" data-rank="${t.rank}" style="cursor: pointer;">
        <div class="rising__thumb" style="--g1:${t.g1 || '#ff5c2b'};--g2:${t.g2 || '#ff2d92'}">${t.emoji || '🔥'}</div>
        <div class="rising__body">
          <div class="rising__title">${escapeHTML(t.title)}</div>
          <div class="rising__sub">${escapeHTML(platform)} · ${escapeHTML(views)}</div>
        </div>
        <div class="rising__pct">+${escapeHTML(t.velocity_display ?? `${velocity}%`)} ${escapeHTML(t.velocity_label || "")}</div>
      </div>
    `;
  }).join("");
}

function renderPulse(pulseEl) {
  if (!pulseEl) return;
  const cats = CATEGORIES.filter(c => c.id !== "all");

  const rows = cats.map(c => {
    const items = TRENDS.filter(t => (t.category || "").toLowerCase() === c.id.toLowerCase());
    if (!items.length) return null;
    const avg = Math.round(items.reduce((s, t) => s + (t.heat ?? t.trend_score ?? 0), 0) / items.length);
    return { ...c, avg };
  }).filter(Boolean).sort((a, b) => b.avg - a.avg);

  pulseEl.innerHTML = rows.slice(0, 7).map(r => `
    <div class="pulse__row">
      <div class="pulse__head">
        <span>${r.emoji} ${escapeHTML(r.label)}</span>
        <span>${r.avg}</span>
      </div>
      <div class="pulse__track">
        <div class="pulse__fill" data-heat="${r.avg}"></div>
      </div>
    </div>
  `).join("");
}

function animateBars() {
  requestAnimationFrame(() => {
    document.querySelectorAll("[data-heat]").forEach(el => {
      el.style.width = el.dataset.heat + "%";
    });
  });
}

/* ============================================================
   IN-APP MEDIA PLAYER RENDERER
   Displays the actual video with native platform overlay + CNEW touch
   ============================================================ */
// Updated like, comment, and mirror handling – full NetMirror‑style integration
function renderMediaPlayer(trend, stageEl) {
  // if (!trend || !stageEl) return; // removed stray return to allow rendering

  const mediaType = trend.media_type || "reel";
  const baseVideoUrl = trend.video_url;
  const avatar = trend.creator_avatar || "";
  const handle = trend.creator_handle || `@${(trend.creator_name || 'creator').toLowerCase().replace(/\\s+/g, '')}`;
  const caption = trend.desc || trend.description || trend.title;
  const soundTitle = trend.sound_title || `${trend.title} · Original Audio`;
  const trendId = trend.id || trend.rank;
  const platform = trend.platform || "Platform";
  const enterUrl = trend.url || "#";

  async function postLike() {
    return await apiToggleLike(trendId);
  }

  async function loadComments() {
    const data = await apiGetTrendComments(trendId);
    const list = stageEl.querySelector("#commentList");
    const count = stageEl.querySelector("#reelCommentCount");
    if (list) {
      list.innerHTML = data.comments.map(c =>
        `<div class="comment-item"><strong>${escapeHTML(c.user)}</strong>: ${escapeHTML(c.text)}</div>`
      ).join("");
    }
    if (count) count.textContent = String(data.comments.length);
  }

  async function postComment(e) {
    e.preventDefault();
    const user = stageEl.querySelector("#commentUser")?.value.trim();
    const text = stageEl.querySelector("#commentText")?.value.trim();
    if (!user || !text) return;
    try {
      await apiPostTrendComment(trendId, { user, text });
      stageEl.querySelector("#commentUser").value = "";
      stageEl.querySelector("#commentText").value = "";
      await loadComments();
      showToast("Comment saved");
    } catch (error) {
      console.error("Could not save comment:", error);
      showToast("Comment could not be saved");
    }
  }

  function communityPanel() {
    return `
      <div class="reel-actions-rail">
        <button class="reel-action-btn" id="reelLikeBtn" title="Like on CNEW">
          <div class="reel-action-icon">❤️</div>
          <span class="reel-action-label" id="reelLikeCount">${trend.cnew_likes || 0}</span>
        </button>
        <button class="reel-action-btn" id="reelCommentBtn" title="Comments">
          <div class="reel-action-icon">💬</div>
          <span class="reel-action-label" id="reelCommentCount">${trend.cnew_comments_count || 0}</span>
        </button>
        <button class="reel-action-btn" id="reelShareBtn" title="Copy source link">
          <div class="reel-action-icon">↗️</div>
          <span class="reel-action-label">Share</span>
        </button>
        <button class="reel-follow-btn" id="reelSaveBtn">Save video</button>
      </div>
      <div class="media-comments" style="padding:12px;">
        <h4>Comments</h4>
        <div id="commentList" class="comment-list" style="max-height:150px; overflow-y:auto; margin-bottom:8px;"></div>
        <form id="commentForm" style="display:flex; gap:4px;">
          <input type="text" id="commentUser" placeholder="Your name" maxlength="40" style="flex:0 0 30%;" required />
          <input type="text" id="commentText" placeholder="Add a comment..." maxlength="1000" style="flex:1;" required />
          <button type="submit" class="btn-primary">Post</button>
        </form>
      </div>
    `;
  }

  function wireCommunityActions() {
    const likeBtn = stageEl.querySelector("#reelLikeBtn");
    const likeCount = stageEl.querySelector("#reelLikeCount");
    const commentBtn = stageEl.querySelector("#reelCommentBtn");
    const commentForm = stageEl.querySelector("#commentForm");
    const saveBtn = stageEl.querySelector("#reelSaveBtn");
    const shareBtn = stageEl.querySelector("#reelShareBtn");
    likeBtn?.addEventListener("click", async () => {
      try {
        const result = await postLike();
        likeCount.textContent = String(result.likes);
        likeBtn.setAttribute("aria-pressed", String(result.liked));
      } catch (error) {
        console.error("Could not save like:", error);
        showToast("Like could not be saved");
      }
    });
    commentForm?.addEventListener("submit", postComment);
    saveBtn?.addEventListener("click", async () => {
      try {
        const result = await apiToggleSave(trendId);
        saveBtn.textContent = result.saved ? "Saved" : "Save video";
        showToast(result.saved ? "Video saved" : "Video removed from saved list");
      } catch (error) {
        console.error("Could not update saved videos:", error);
        showToast("Saved-video preference could not be updated");
      }
    });
    commentBtn?.addEventListener("click", () => {
      stageEl.querySelector("#commentList")?.scrollIntoView({ behavior: "smooth" });
    });
    shareBtn?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(enterUrl);
        showToast("Source link copied");
      } catch (error) {
        console.error("Could not copy source link:", error);
        showToast("Could not copy source link");
      }
    });

    Promise.all([
      apiGetLikeState(trendId),
      apiGetSaveState(trendId),
      loadComments(),
    ]).then(([likeState, saveState]) => {
      if (likeCount) {
        likeCount.textContent = String(likeState.likes);
        likeBtn?.setAttribute("aria-pressed", String(likeState.liked));
      }
      if (saveBtn) {
        saveBtn.textContent = saveState.saved ? "Saved" : "Save video";
      }
    }).catch(error => {
      console.error("Could not load community engagement:", error);
    });
  }

  // ------- UI Elements -------
  const videoUrl = baseVideoUrl || "";
  const mirrorOptions = trend.mirrors || [];

  // Helper to set video source (handles both video and audio)
  function setSource(url) {
    if (mediaType === "audio") {
      const audio = stageEl.querySelector("audio");
      if (audio) { audio.src = url; audio.load(); }
    } else {
      const vid = stageEl.querySelector("video");
      if (vid) { vid.src = url; vid.load(); }
    }
  }

  if (mediaType === "youtube" && baseVideoUrl?.includes("youtube-nocookie.com/embed/")) {
    stageEl.innerHTML = `
      <iframe src="${escapeHTML(baseVideoUrl)}" title="${escapeHTML(trend.title)}"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin" allowfullscreen
        style="display:block; width:100%; aspect-ratio:16/9; border:0;"></iframe>
      ${communityPanel()}
    `;
    wireCommunityActions();
    return;
  }

  if (mediaType === "external") {
    stageEl.innerHTML = `
      <div class="audio-player-panel">
        <div class="audio-disc-large">${escapeHTML(trend.emoji || "↗")}</div>
        <div class="audio-track-title">${escapeHTML(trend.title)}</div>
        <p>This platform does not allow in-app playback.</p>
        <a href="${escapeHTML(enterUrl)}" target="_blank" rel="noopener noreferrer" class="media-external-btn">Open source ↗</a>
      </div>
      ${communityPanel()}
    `;
    wireCommunityActions();
    return;
  }

  // ---------- Render based on media type ----------
  if (mediaType === "audio") {
    stageEl.innerHTML = `
      <div class="audio-player-panel">
        <div class="audio-disc-large">${escapeHTML(trend.emoji || '🎧')}</div>
        <div class="audio-track-title">${escapeHTML(trend.title)}</div>
        <div class="audio-track-sub">${escapeHTML(trend.creator_name || 'Spotify Viral')} · ${escapeHTML(soundTitle)}</div>
        <div class="waveform-bars">
          ${Array.from({ length: 28 }, (_, i) => `<div class="waveform-bar" style="animation-delay: ${i * 45}ms"></div>`).join("")}
        </div>
        <audio id="cnewAudio" src="${escapeHTML(videoUrl)}" controls></audio>
        <div class="audio-controls">
          <button class="audio-play-toggle" id="audioToggleBtn" title="Play/Pause">⏸</button>
          <a href="${escapeHTML(enterUrl)}" target="_blank" rel="noopener noreferrer" class="media-external-btn" style="margin-left: 14px;">
            <span>Listen on Spotify ↗</span>
          </a>
        </div>
      </div>
      ${communityPanel()}
    `;
    const audio = stageEl.querySelector("#cnewAudio");
    const toggle = stageEl.querySelector("#audioToggleBtn");
    toggle?.addEventListener("click", () => {
      if (audio.paused) { audio.play(); toggle.textContent = "⏸"; }
      else { audio.pause(); toggle.textContent = "▶"; }
    });
    wireCommunityActions();
    return;
  }

  // ---------- Video/Reel UI ----------
  stageEl.innerHTML = `
    <video id="cnewModalVideo" src="${escapeHTML(videoUrl)}" loop playsinline controls style="max-height: 520px; width: 100%; object-fit: contain;"></video>
        <button class="unmute-btn" id="unmuteBtn" title="Play with sound">▶️ Play with Sound</button>
    <div class="reel-overlay">
      <div class="reel-top-tags">
        <span class="reel-platform-tag"><span>${platform === 'YouTube' ? '▶️' : (platform === 'X' ? '𝕏' : '📸')}</span><span>${escapeHTML(platform)} Player</span></span>
        <a href="${escapeHTML(enterUrl)}" target="_blank" rel="noopener noreferrer" class="reel-platform-tag" style="text-decoration: underline;"><span>Open Link ↗</span></a>
        <select class="mirror-select" title="Switch streaming source">
          ${mirrorOptions.map(m=>`<option value="${escapeHTML(m.url)}">${escapeHTML(m.icon)} ${escapeHTML(m.name)} (${escapeHTML(m.quality)})</option>`).join('')}
        </select>
      </div>
      <div class="reel-bottom-meta">
        <div class="reel-creator-box">
          <div class="reel-creator-row">
            ${avatar ? `<img src="${escapeHTML(avatar)}" alt="${escapeHTML(handle)}" class="reel-avatar" />` : ""}
            <span class="reel-creator-handle">${escapeHTML(handle)}</span>
          </div>
          <div class="reel-caption">${escapeHTML(caption)}</div>
          <div class="reel-sound-track"><span>🎵</span><span>${escapeHTML(soundTitle)}</span></div>
        </div>
      </div>
    </div>
    ${communityPanel()}
  `;

  // ----- Hook up UI interactions -----
  const video = stageEl.querySelector("video");
if (video) {
  video.muted = false;
  video.volume = 1;
  video.play().catch(() => {});
}
  const mirrorSelect = stageEl.querySelector(".mirror-select");

  mirrorSelect?.addEventListener("change", e => {
    const url = e.target.value;
    setSource(url);
    showToast(`Switched stream source`);
  });
  wireCommunityActions();
}
