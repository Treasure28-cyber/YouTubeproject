// Redirect to login if not logged in
if (!localStorage.getItem("loggedIn")) {
  window.location.href = "login.html";
}



const hamburger = document.getElementById("hamburger");
const sidebar = document.querySelector(".sidebar");
const content = document.querySelector(".content");

hamburger.addEventListener("click", () => {
  if (window.innerWidth > 900) {
    // Desktop → collapse/expand
    sidebar.classList.toggle("collapsed");
  } else {
    // Tablet/Mobile → open overlay
    sidebar.classList.toggle("open");
    content.classList.toggle("overlay");
  }
});



/* ---- config ---- */
const API_KEY = "AIzaSyBQG7hFbZO386PAqVfJQS0hrMVBG2FQCeo"; // <<--- replace with your API key (do NOT commit it publicly)
const API_URL = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&chart=mostPopular&maxResults=12&regionCode=US&key=${API_KEY}`;

/* ---- test shorts (local placeholder data) ---- */
const shorts = [
  { thumbnailImgShort: "Assets/YouTube-Shorts.png", title: "How to not have your idea stolen", views: "6.5M views" },
  { thumbnailImgShort: "Assets/YouTube-Shorts(2).png", title: "Don't waste your time Jack Ma", views: "1.2M views" },
  { thumbnailImgShort: "Assets/YouTube-Shorts(3).png", title: "Perky Blinders", views: "3.2M views" },
  { thumbnailImgShort: "Assets/YouTube-Shorts(4).png", title: "How to learn anything - Elon Musk", views: "874k views" },
  { thumbnailImgShort: "Assets/YouTube-Shorts(5).png", title: "Africa is the ultimate destination...", views: "1.5M views" }
];

/* ---- main feed logic ---- */
async function loadFeed() {
  const feed = document.querySelector(".feed");


  if (!feed) return console.error("No .feed element found in DOM");

  try {
    const res = await fetch(API_URL);
    const json = await res.json();

    if (json.error) {
      console.error("YouTube API error:", json.error);
      feed.innerHTML = "<p>Failed to load videos from YouTube API (check console)</p>";
      return;
    }

    const items = json.items || [];

    // Build a map of channelId -> channel thumbnail (one extra request)
    const channelIds = [...new Set(items.map(i => i.snippet.channelId))].join(",");
    const channelIconMap = {};
    if (channelIds) {
      // fetch channel snippets to get channel icons
      const chRes = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${channelIds}&key=${API_KEY}`);
      const chJson = await chRes.json();
      (chJson.items || []).forEach(ch => {
        channelIconMap[ch.id] = ch.snippet.thumbnails?.default?.url || "";
      });
    }

    // Start first video grid container
    let videoGrid = document.createElement("div");
    videoGrid.className = "video-grid";

    videoGrid.innerHTML =`
    <div class="video-card ad-card">
      <img src="Assets/Screenshot 2025-10-01 165334.png" class="thumbnail" alt="Ad Thumbnail">
      <div class="video-info">
        <img src="Assets/download (16).png" class="channel-icon" alt="Ad Channel">
        <div class="video-details">
          <h3 class="video-title">Sponsored: Amazing Product</h3>
          <p class="video-channel">Sponsored · Shopify</p>
        </div>
      </div>
      <div class="ad-buttons">
        <button class="btn-primary">Watch</button>
        <button class="btn-secondary">Sign up</button>
      </div>
    </div>
    `
    items.forEach((item, index) => {
      const sn = item.snippet;
      const stats = item.statistics || {};

      // choose a thumbnail (safe access)
      const thumb = (sn.thumbnails && (sn.thumbnails.high || sn.thumbnails.medium || sn.thumbnails.default)).url;
      const channelIcon = channelIconMap[sn.channelId] || "Assets/default-channel.png";

      const videoCardHtml = `
        <div class="video-card">
          <img src="${thumb}" class="thumbnail" alt="${escapeHtml(sn.title)}">
          <div class="video-info">
            <img src="${channelIcon}" class="channel-icon" alt="${escapeHtml(sn.channelTitle)}">
            <div class="video-details">
              <h3 class="video-title">${escapeHtml(sn.title)}</h3>
              <p class="video-channel">${escapeHtml(sn.channelTitle)}</p>
              <p class="video-meta">${formatViewCount(stats.viewCount)} • ${timeAgo(sn.publishedAt)}</p>
            </div>
          </div>
        </div>
      `;
      videoGrid.innerHTML += videoCardHtml;

      // After the 3rd video, insert the shorts section and start a new grid
      if (index === 1) {
        feed.appendChild(videoGrid);

        // build shorts section element (DOM, not innerHTML on feed)
        const shortsSection = document.createElement("div");
        shortsSection.className = "shorts-section";

        // header
        const header = document.createElement("div");
        header.className = "shorts-header";
        header.innerHTML = `<img src="Assets/Group 22.png" class="shorts-icon" alt="Shorts icon"><span class="shorts-title">Shorts</span>`;
        shortsSection.appendChild(header);

        // grid
        const sgrid = document.createElement("div");
        sgrid.className = "short-grid";
        shorts.forEach(s => {
          const sc = document.createElement("div");
          sc.className = "short-card";
          sc.innerHTML = `
            <img src="${s.thumbnailImgShort}" class="thumbnailImgShort" alt="${escapeHtml(s.title)}">
            <div class="short-info">
              <h3 class="short-title">${escapeHtml(s.title)}</h3>
              <p class="short-views">${escapeHtml(s.views)}</p>
            </div>
          `;
          sgrid.appendChild(sc);
        });
        shortsSection.appendChild(sgrid);

        feed.appendChild(shortsSection);

        // start new video grid to hold remaining videos
        videoGrid = document.createElement("div");
        videoGrid.className = "video-grid";
      }
    });

    // append any leftover videos (if any)
    if (videoGrid.innerHTML.trim() !== "") {
      feed.appendChild(videoGrid);
    }

  } catch (err) {
    console.error("Failed to load feed:", err);
    document.querySelector(".feed").innerHTML = "<p>Error loading videos. See console.</p>";
  }
}

/* ---- small helper functions ---- */
function formatViewCount(n) {
  if (!n) return "";
  n = Number(n);
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M views";
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K views";
  return n + " views";
}

function timeAgo(isoDate) {
  if (!isoDate) return "";
  const diff = Date.now() - new Date(isoDate).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return "today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} months ago`;
  return `${Math.floor(months / 12)} year(s) ago`;
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str).replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c]));
}

/* ---- run ---- */
loadFeed();
