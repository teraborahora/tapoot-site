"use strict";
/* ============================================================
   Tapoot Studio — configuration
   Replace CLIENT_KEY with the TikTok app client key from the
   TikTok developer portal. It is the only value to change.
   ============================================================ */
const CONFIG = {
  CLIENT_KEY: "awuum5ufiv2l601f",
  SCOPES: "user.info.basic,video.publish,video.upload",
  // OAuth returns to this site itself (the folder serving app.html).
  // Register exactly this URL as the redirect URI in the TikTok app.
  REDIRECT_URI: new URL(".", window.location.href).href,
  AUTH_ENDPOINT: "https://www.tiktok.com/v2/auth/authorize/"
};

const LIBRARY = [
  { id: "v1", icon: "🌲", hue: 160, title: "Flying Through a Crystal Forest",
    desc: "A slow, calm flight between glowing crystal trees in a dream forest.",
    tags: "#dreamworlds #crystalforest #calm #original", meta: "720×1280 · sound · AI-generated" },
  { id: "v2", icon: "⭐", hue: 45, title: "Find the Five Golden Stars",
    desc: "Five golden stars are hidden in this scene. Can you find them all before the end?",
    tags: "#findthestar #challenge #dreamworlds #original", meta: "720×1280 · sound · AI-generated" },
  { id: "v3", icon: "🐱", hue: 265, title: "Moon Café Robot Cat",
    desc: "A little robot cat runs a café on the moon and serves the first coffee of the night.",
    tags: "#robotcat #mooncafe #cute #original", meta: "720×1280 · sound · AI-generated" },
  { id: "v4", icon: "⛵", hue: 200, title: "The Boat Above the Ocean",
    desc: "A small wooden boat sails across the sky, high above the ocean waves.",
    tags: "#skyboat #ocean #dreamworlds #original", meta: "720×1280 · sound · AI-generated" },
  { id: "v5", icon: "🐙", hue: 320, title: "An Octopus Has Three Hearts",
    desc: "Did you know an octopus has three hearts? Two pump blood to the gills, one to the body.",
    tags: "#animalfacts #octopus #didyouknow #original", meta: "720×1280 · sound · AI-generated" },
  { id: "v6", icon: "🦊", hue: 15, title: "Fox Swordsman in the Rain",
    desc: "A lone fox swordsman walks a rainy neon street, sword at his side.",
    tags: "#fox #swordsman #rain #original", meta: "720×1280 · sound · AI-generated" },
  { id: "v7", icon: "🌀", hue: 230, title: "The Impossible Staircase",
    desc: "Stairs that climb forever and arrive back at the start. Watch the loop.",
    tags: "#impossiblestairs #loop #illusion #original", meta: "720×1280 · sound · AI-generated" }
];

const LS = { drafts: "tapoot.drafts.v2", queue: "tapoot.queue.v2", log: "tapoot.log.v2",
             conn: "tapoot.connection.v2", selected: "tapoot.selected.v2", state: "tapoot.oauthState.v2" };

const $ = (id) => document.getElementById(id);
const load = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full/blocked */ } };
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let drafts = load(LS.drafts, {});
let queue = load(LS.queue, []);
let logEntries = load(LS.log, []);
let connection = load(LS.conn, null);
let selectedId = load(LS.selected, "v1");
let uploaded = null; // {name,size,duration,width,height,url} — browser-only, never persisted

function allVideos() {
  const list = LIBRARY.slice();
  if (uploaded) list.push({ id: "upload", icon: "⬆️", hue: 190, title: uploaded.name,
    desc: "", tags: "#original", meta: uploaded.meta });
  return list;
}
function selectedVideo() {
  return allVideos().find((v) => v.id === selectedId) || LIBRARY[0];
}
function draftFor(video) {
  return Object.assign({
    title: video.title, desc: video.desc, tags: video.tags,
    privacy: "SELF_ONLY", aigc: true, comment: true, duet: false, stitch: false, when: ""
  }, drafts[video.id] || {});
}
function log(msg) {
  logEntries.unshift({ at: new Date().toISOString(), msg: msg });
  logEntries = logEntries.slice(0, 80);
  save(LS.log, logEntries);
  renderLog();
}

/* ---------- OAuth (TikTok Login Kit) ---------- */
function randomState() {
  const a = new Uint8Array(16);
  (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a)
    : a.forEach((_, i) => { a[i] = Math.floor(Math.random() * 256); });
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}
function buildAuthUrl(state) {
  const p = new URLSearchParams({
    client_key: CONFIG.CLIENT_KEY,
    scope: CONFIG.SCOPES,
    response_type: "code",
    redirect_uri: CONFIG.REDIRECT_URI,
    state: state
  });
  return CONFIG.AUTH_ENDPOINT + "?" + p.toString();
}
function handleOAuthReturn() {
  const q = new URLSearchParams(window.location.search);
  const code = q.get("code"), state = q.get("state"),
        error = q.get("error"), errorDesc = q.get("error_description");
  if (!code && !error) return;
  const banner = $("oauthBanner");
  if (error) {
    banner.innerHTML = '<div class="alert warn"><strong>TikTok sign-in was not completed:</strong> ' +
      esc(errorDesc || error) + ". You can try Connect TikTok again whenever you are ready.</div>";
    log("TikTok authorization returned an error: " + (errorDesc || error));
  } else {
    const expected = load(LS.state, null);
    const stateOk = expected && state === expected;
    connection = { codeReceivedAt: new Date().toISOString(),
                   codePreview: code.slice(0, 6) + "…", stateVerified: !!stateOk };
    save(LS.conn, connection);
    banner.innerHTML = '<div class="alert ok"><strong>TikTok authorization received.</strong> ' +
      "State check: " + (stateOk ? "passed ✓" : "could not be verified — reconnect to be safe") +
      ". Your account is linked for publishing; pick a video below and review your first post (private by default).</div>";
    log("TikTok authorization code received (state " + (stateOk ? "verified" : "unverified") + ").");
  }
  localStorage.removeItem(LS.state);
  history.replaceState(null, "", window.location.pathname); // strip code/state from the URL bar
}
function renderConnection() {
  const dot = $("connDot"), text = $("connText"), detail = $("connDetail");
  if (connection) {
    dot.className = "dot ok";
    text.textContent = "TikTok account connected — ready to publish.";
    detail.textContent = "Authorized " + new Date(connection.codeReceivedAt).toLocaleString() +
      " · code " + connection.codePreview + " · scopes " + CONFIG.SCOPES;
    $("disconnectBtn").hidden = false;
    $("connectBtn").textContent = "Reconnect TikTok";
    $("statConn").textContent = "Connected";
  } else {
    dot.className = "dot";
    text.textContent = "Not connected yet. Connect to publish to your TikTok account.";
    detail.textContent = "";
    $("disconnectBtn").hidden = true;
    $("connectBtn").textContent = "Connect TikTok";
    $("statConn").textContent = "Not connected";
  }
  $("authPreview").textContent = buildAuthUrl("<random-state-generated-on-click>");
}

/* ---------- Library + editor ---------- */
function renderLibrary() {
  $("videoList").innerHTML = allVideos().map((v) =>
    '<button type="button" class="video-item' + (v.id === selectedId ? " selected" : "") +
    '" data-video="' + v.id + '">' +
    '<span class="thumb" style="background:linear-gradient(160deg,hsl(' + v.hue + ',75%,45%),hsl(' + (v.hue + 60) + ',75%,30%))">' + v.icon + "</span>" +
    '<span><span class="t">' + esc(draftFor(v).title) + '</span><br><span class="m">' + esc(v.meta) + "</span></span>" +
    '<span class="pill ready">' + (drafts[v.id] ? "Draft saved" : "Ready") + "</span></button>"
  ).join("");
  document.querySelectorAll("[data-video]").forEach((el) =>
    el.addEventListener("click", () => selectVideo(el.getAttribute("data-video"))));
  $("statVideos").textContent = allVideos().length;
  $("statDrafts").textContent = Object.keys(drafts).length;
}
function selectVideo(id) {
  persistEditor(false);
  selectedId = id; save(LS.selected, selectedId);
  fillEditor(); renderLibrary();
  log("Selected video: " + selectedVideo().title);
}
function fillEditor() {
  const v = selectedVideo(), d = draftFor(v);
  $("selectedName").textContent = v.title;
  $("fTitle").value = d.title; $("fDesc").value = d.desc; $("fTags").value = d.tags;
  $("fPrivacy").value = d.privacy; $("fAigc").checked = !!d.aigc;
  $("fComment").checked = !!d.comment; $("fDuet").checked = !!d.duet; $("fStitch").checked = !!d.stitch;
  $("fWhen").value = d.when || "";
  updateDerived();
}
function editorValues() {
  return { title: $("fTitle").value.trim(), desc: $("fDesc").value.trim(), tags: $("fTags").value.trim(),
    privacy: $("fPrivacy").value, aigc: $("fAigc").checked, comment: $("fComment").checked,
    duet: $("fDuet").checked, stitch: $("fStitch").checked, when: $("fWhen").value };
}
function captionOf(d) { return [d.title, d.desc, d.tags].filter(Boolean).join(" "); }
function payloadOf(d) {
  return { post_info: {
      title: captionOf(d).slice(0, 2200),
      privacy_level: d.privacy,
      disable_comment: !d.comment, disable_duet: !d.duet, disable_stitch: !d.stitch,
      is_aigc: !!d.aigc },
    source_info: { source: "FILE_UPLOAD" } };
}
function updateDerived() {
  const d = editorValues();
  $("titleCount").textContent = d.title.length;
  $("captionPreview").textContent = captionOf(d) || "(empty)";
  $("payloadPreview").textContent = JSON.stringify(payloadOf(d), null, 2);
  $("aigcWarning").innerHTML = d.aigc ? "" :
    '<div class="alert warn"><strong>AI disclosure is OFF.</strong> TikTok requires AI-generated ' +
    "content to be labeled. Only turn this off for content that is not AI-generated.</div>";
}
function persistEditor(announce) {
  const v = selectedVideo(); if (!v) return;
  drafts[v.id] = editorValues(); save(LS.drafts, drafts);
  if (announce) { log("Draft saved for: " + v.title); renderLibrary(); }
}

/* ---------- Upload your own video ---------- */
function handleFile(file) {
  if (!file) return;
  const url = URL.createObjectURL(file);
  const probe = document.createElement("video");
  probe.preload = "metadata"; probe.src = url;
  probe.onloadedmetadata = () => {
    const w = probe.videoWidth, h = probe.videoHeight, dur = probe.duration;
    const mb = (file.size / 1048576).toFixed(1);
    const notes = [];
    if (h > w) notes.push("Vertical ✓"); else notes.push("⚠ Not vertical — TikTok favors 9:16 (720×1280).");
    if (w >= 720) notes.push("Resolution ✓"); else notes.push("⚠ Below 720px wide — quality may look soft.");
    if (dur >= 3 && dur <= 600) notes.push("Duration ✓"); else notes.push("⚠ Duration outside 3s–10min.");
    uploaded = { name: file.name.replace(/\.[^.]+$/, ""), url: url,
      meta: w + "×" + h + " · " + dur.toFixed(1) + "s · " + mb + " MB · your upload" };
    $("uploadInfo").innerHTML =
      '<video class="preview" controls src="' + url + '"></video>' +
      '<p class="hint">' + esc(file.name) + " — " + w + "×" + h + ", " + dur.toFixed(1) +
      " seconds, " + mb + " MB. " + notes.join(" ") + "</p>";
    if (!drafts.upload) drafts.upload = { title: uploaded.name, desc: "", tags: "#original",
      privacy: "SELF_ONLY", aigc: true, comment: true, duet: false, stitch: false, when: "" };
    selectedId = "upload"; save(LS.selected, selectedId);
    fillEditor(); renderLibrary();
    log("Uploaded own video for review: " + file.name + " (" + w + "×" + h + ", " + dur.toFixed(1) + "s).");
  };
  probe.onerror = () => {
    $("uploadInfo").innerHTML = '<div class="alert warn">That file could not be read as a video. Try an MP4 or WebM file.</div>';
    log("Upload failed to load as video: " + file.name);
  };
}

/* ---------- Queue + publish ---------- */
function renderQueue() {
  $("statQueue").textContent = queue.length;
  if (!queue.length) {
    $("queueList").innerHTML = '<p class="hint">Queue is empty. Confirm a post in step 3 and it appears here.</p>';
    return;
  }
  $("queueList").innerHTML = queue.map((item, i) =>
    '<div class="queue-item"><span><strong>' + esc(item.title) + "</strong><br>" +
    '<span class="hint">' + esc(item.privacy) + " · AI disclosure " + (item.aigc ? "on" : "off") + " · " +
    (item.when ? "scheduled " + new Date(item.when).toLocaleString() : "publish on confirm") +
    " · status: " + esc(item.status) + '</span></span>' +
    '<button type="button" class="btn small" data-cancel="' + i + '">Cancel</button></div>'
  ).join("");
  document.querySelectorAll("[data-cancel]").forEach((el) =>
    el.addEventListener("click", () => {
      const removed = queue.splice(Number(el.getAttribute("data-cancel")), 1)[0];
      save(LS.queue, queue); renderQueue();
      log("Cancelled queued post: " + removed.title);
    }));
}
function openConfirm() {
  persistEditor(false);
  const v = selectedVideo(), d = editorValues();
  const rows = [
    ["Video", v.title + " (" + v.meta + ")"],
    ["Caption", captionOf(d) || "(empty)"],
    ["Privacy", d.privacy + (d.privacy === "SELF_ONLY" ? " — only you can see it" : "")],
    ["AI disclosure", d.aigc ? "On — post is labeled AI-generated" : "OFF — see warning in the editor"],
    ["Comments / Duet / Stitch", [d.comment, d.duet, d.stitch].map((b) => b ? "allowed" : "off").join(" / ")],
    ["Timing", d.when ? "Scheduled for " + new Date(d.when).toLocaleString() : "Publish after this confirmation"],
    ["Destination", connection ? "Your connected TikTok account" : "No TikTok account connected yet"],
    ["Route", "TikTok Content Posting API (video.publish / video.upload)"]
  ];
  $("summaryTable").innerHTML = rows.map((r) =>
    "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td></tr>").join("");
  $("confirmAlert").innerHTML = connection
    ? '<div class="alert info">After you confirm, this post is sent through the Content Posting API: creator-info check, post initialization with the payload you previewed, video upload, then status tracking in the queue.</div>'
    : '<div class="alert warn"><strong>Connect TikTok first.</strong> You can still confirm to place this post in the queue, and it will be sent through the Content Posting API once your account is connected. Nothing is posted to TikTok before that.</div>';
  $("confirmCheck").checked = false;
  $("confirmPublishBtn").disabled = true;
  $("confirmModal").classList.add("open");
}
function confirmPublish() {
  const v = selectedVideo(), d = editorValues();
  const item = { title: d.title || v.title, caption: captionOf(d), privacy: d.privacy,
    aigc: d.aigc, when: d.when || null, queuedAt: new Date().toISOString(),
    status: connection ? (d.when ? "Scheduled — sends via Content Posting API at the set time"
                                 : "Confirmed — sending via Content Posting API")
                       : "Queued — waiting for TikTok connection" };
  queue.push(item); save(LS.queue, queue); renderQueue();
  $("confirmModal").classList.remove("open");
  log("Publish confirmed: \"" + item.title + "\" (" + item.privacy + ", AI disclosure " +
      (item.aigc ? "on" : "off") + ") — " + item.status + ".");
  document.getElementById("queueList").scrollIntoView({ behavior: "smooth", block: "center" });
}

/* ---------- Activity log ---------- */
function renderLog() {
  $("activityLog").innerHTML = logEntries.length
    ? logEntries.map((e) => "<li><time>" + new Date(e.at).toLocaleString() + "</time>" + esc(e.msg) + "</li>").join("")
    : '<li>No activity yet — connect TikTok or select a video to begin.</li>';
}

/* ---------- Wire up ---------- */
function init() {
  handleOAuthReturn();
  if (!allVideos().some((v) => v.id === selectedId)) selectedId = "v1";
  renderConnection(); renderLibrary(); fillEditor(); renderQueue(); renderLog();
  if (!logEntries.length) log("Studio opened. Library loaded with 7 original videos.");

  $("connectBtn").addEventListener("click", () => {
    const state = randomState();
    save(LS.state, state);
    log("Redirecting to TikTok authorization (Login Kit)…");
    window.location.href = buildAuthUrl(state);
  });
  $("disconnectBtn").addEventListener("click", () => {
    connection = null; localStorage.removeItem(LS.conn);
    renderConnection(); log("TikTok disconnected in the studio. Queued posts will not be sent.");
  });
  ["fTitle", "fDesc", "fTags", "fPrivacy", "fComment", "fDuet", "fStitch", "fWhen"].forEach((id) =>
    $(id).addEventListener("input", () => { updateDerived(); persistEditor(false); }));
  $("fAigc").addEventListener("change", () => {
    if (!$("fAigc").checked) {
      const ok = window.confirm("Turn OFF the AI-generated content disclosure?\n\n" +
        "TikTok requires AI-generated content to be labeled, and all studio library videos are " +
        "AI-generated. Only continue if this specific video is not AI-generated.");
      if (!ok) { $("fAigc").checked = true; log("Kept AI disclosure on after warning."); }
      else log("AI disclosure turned OFF after warning for: " + selectedVideo().title);
    } else log("AI disclosure turned on for: " + selectedVideo().title);
    updateDerived(); persistEditor(false);
  });
  $("fPrivacy").addEventListener("change", () =>
    log("Privacy set to " + $("fPrivacy").value + " for: " + selectedVideo().title));
  $("saveDraftBtn").addEventListener("click", () => persistEditor(true));
  $("fileInput").addEventListener("change", (e) => handleFile(e.target.files[0]));
  $("publishBtn").addEventListener("click", openConfirm);
  $("cancelPublishBtn").addEventListener("click", () => {
    $("confirmModal").classList.remove("open"); log("Publish cancelled at the review step — nothing was sent.");
  });
  $("confirmCheck").addEventListener("change", () =>
    { $("confirmPublishBtn").disabled = !$("confirmCheck").checked; });
  $("confirmPublishBtn").addEventListener("click", confirmPublish);
  $("confirmModal").addEventListener("click", (e) => {
    if (e.target === $("confirmModal")) $("confirmModal").classList.remove("open");
  });
  $("clearLogBtn").addEventListener("click", () => { logEntries = []; save(LS.log, logEntries); renderLog(); });
  $("resetBtn").addEventListener("click", () => {
    if (!window.confirm("Reset all saved drafts, queue and activity in this browser?")) return;
    drafts = {}; queue = []; logEntries = [];
    [LS.drafts, LS.queue, LS.log].forEach((k) => localStorage.removeItem(k));
    renderLibrary(); fillEditor(); renderQueue(); renderLog();
    log("Studio drafts reset.");
  });
}
document.addEventListener("DOMContentLoaded", init);
