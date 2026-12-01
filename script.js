/* RV_BUILD 38 */
/* REAL VOICE \u2014 v38 (Firebase + Agora + Lucky Gifts Atomic Engine + Auto-Room) */
(function (global) {
  "use strict";

  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyDyx4MBxvRM0L5FrrjVOfVePlKRSxGpMg4",
    authDomain: "real-voice-aec71.firebaseapp.com",
    databaseURL: "https://real-voice-aec71-default-rtdb.firebaseio.com",
    projectId: "real-voice-aec71",
    storageBucket: "real-voice-aec71.firebasestorage.app",
    messagingSenderId: "1051527775983",
    appId: "1:1051527775983:web:ae3794c162184fd56b7d1a"
  };

  var RTC_TOKEN_ENDPOINT = "https://realvoice-server-production.up.railway.app/rtc-token";
  var FALLBACK_TOKEN_URL = "https://realvoice-server-production.up.railway.app/rtc-token";
  var ECONOMY_API_BASE = "https://realvoice-server-production.up.railway.app";
  var FUNCTIONS_BASE = "https://us-central1-real-voice-aec71.cloudfunctions.net";

  var CONFIG = {
    storageKeyPrefix: "rv_state_v27_",
    guestStorageKey: "rv_guest_state_v27",
    guestSessionIdKey: "rv_guest_uid_v27",
    guestModeKey: "rv_guest_mode_v27",
    onboardDoneKeyPrefix: "rv_onboard_done_v27_",
    maxLevel: 100,
    xpPerLevel: 100,
    initialSpecialIdNumber: 1000001,
    maxSpecialIdNumber: 9999999,
    dmInitialLimit: 25,
    dmPageStep: 20,
    socialPageSize: 15,
    rateLimitWindowMs: 10000,
    rateLimitMaxActions: 15,
    badWords: ["\u0634\u062a\u064a\u0645\u0629", "\u0642\u0630\u0631", "\u062d\u0642\u064a\u0631", "\u063a\u0628\u064a", "\u0643\u0644\u0628", "\u062d\u0645\u0627\u0631"]
  };

  var VOICE_STATES = {
    DISCONNECTED: "DISCONNECTED",
    CONNECTING: "CONNECTING",
    CONNECTED: "CONNECTED",
    RECONNECTING: "RECONNECTING",
    FAILED: "FAILED"
  };

  var GIFT_COIN_PRICES = { heart: 10, rose: 25, crown: 150, car: 300, rocket: 500, diamond: 800, vip: 1500, castle: 3000 };
  var DEFAULT_GIFTS = [];
  /* تنسيق العملات: 1500 -> 1.5k ، 10000 -> 10k ، 1000000 -> 1m */
  function fmtCoins(n) {
    n = Number(n) || 0; var a = Math.abs(n), sign = n < 0 ? "-" : "";
    function t(x) { return String(Math.floor(x * 10) / 10); }
    if (a >= 1e9) return sign + t(a / 1e9) + "b";
    if (a >= 1e6) return sign + t(a / 1e6) + "m";
    if (a >= 1e3) return sign + t(a / 1e3) + "k";
    return sign + String(Math.floor(a));
  }

  /* \u0643\u062a\u0627\u0644\u0648\u062c \u0647\u062f\u0627\u064a\u0627 \u0627\u0644\u062d\u0638 \u0627\u0644\u0640 10 \u0627\u0644\u062b\u0627\u0628\u062a\u0629 \u0628\u0627\u0644\u062a\u0631\u062a\u064a\u0628 \u0627\u0644\u0645\u0639\u062a\u0645\u062f \u0648\u0623\u0635\u0648\u0644 SVG \u0645\u062d\u0644\u064a\u0629 \u0642\u0627\u0628\u0644\u0629 \u0644\u0644\u0627\u0633\u062a\u0628\u062f\u0627\u0644 */
  var LUCKY_GIFT_ASSETS = {
    lucky_star: '<svg viewBox="0 0 64 64" width="38" height="38"><defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs><polygon points="32,6 39,23 58,24 43,36 48,55 32,45 16,55 21,36 6,24 25,23" fill="url(#lg1)" stroke="#fff7ed" stroke-width="2"/></svg>',
    lucky_rose: '<svg viewBox="0 0 64 64" width="38" height="38"><circle cx="32" cy="26" r="16" fill="#e11d48"/><circle cx="32" cy="24" r="10" fill="#fb7185"/><path d="M32 42 V58 M32 50 C22 46 18 40 24 38 M32 48 C42 44 46 38 40 36" stroke="#22c55e" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
    lucky_gem: '<svg viewBox="0 0 64 64" width="38" height="38"><polygon points="20,10 44,10 56,26 32,56 8,26" fill="#06b6d4" stroke="#cffafe" stroke-width="2"/><polygon points="20,10 32,26 44,10" fill="#67e8f9"/><polygon points="8,26 32,26 32,56" fill="#0891b2"/></svg>',
    lucky_crown: '<svg viewBox="0 0 64 64" width="38" height="38"><path d="M10 46 L14 20 L26 32 L32 14 L38 32 L50 20 L54 46 Z" fill="#f59e0b" stroke="#fef3c7" stroke-width="2"/><rect x="10" y="46" width="44" height="8" rx="3" fill="#d97706"/></svg>',
    lucky_chest: '<svg viewBox="0 0 64 64" width="38" height="38"><rect x="10" y="24" width="44" height="28" rx="6" fill="#92400e" stroke="#fbbf24" stroke-width="2"/><path d="M10 26 C10 14 54 14 54 26 Z" fill="#b45309" stroke="#fbbf24" stroke-width="2"/><rect x="28" y="22" width="8" height="14" rx="2" fill="#fde047"/></svg>',
    lucky_rocket: '<svg viewBox="0 0 64 64" width="38" height="38"><path d="M32 8 C42 18 44 34 40 46 L24 46 C20 34 22 18 32 8 Z" fill="#f43f5e"/><circle cx="32" cy="26" r="5" fill="#e0f2fe"/><path d="M24 40 L14 50 L24 46 Z M40 40 L50 50 L40 46 Z" fill="#f59e0b"/></svg>',
    lucky_planet: '<svg viewBox="0 0 64 64" width="38" height="38"><circle cx="32" cy="32" r="16" fill="#8b5cf6"/><ellipse cx="32" cy="32" rx="28" ry="8" transform="rotate(-22 32 32)" fill="none" stroke="#38bdf8" stroke-width="4"/></svg>',
    lucky_palace: '<svg viewBox="0 0 64 64" width="38" height="38"><path d="M16 28 C16 16 48 16 48 28 Z" fill="#f59e0b"/><rect x="12" y="28" width="40" height="26" rx="3" fill="#7c3aed" stroke="#fde68a" stroke-width="2"/><rect x="27" y="38" width="10" height="16" rx="5" fill="#fde047"/></svg>',
    lucky_galaxy: '<svg viewBox="0 0 64 64" width="38" height="38"><circle cx="32" cy="32" r="22" fill="#1e1b4b"/><path d="M32 14 C46 14 50 32 38 42 C26 52 14 40 20 26 C24 18 36 20 36 30" fill="none" stroke="#e879f9" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="32" r="4" fill="#fef08a"/></svg>',
    lucky_diamond: '<svg viewBox="0 0 64 64" width="38" height="38"><polygon points="18,8 46,8 58,24 32,58 6,24" fill="#38bdf8" stroke="#ffffff" stroke-width="2"/><polygon points="18,8 32,24 46,8" fill="#bae6fd"/><polygon points="32,24 58,24 32,58" fill="#0284c7"/></svg>'
  };

  var DEFAULT_LUCKY_CATALOG = [
    { id: "lucky_star", nameAr: "\u0646\u062c\u0645\u0629 \u0627\u0644\u062d\u0638", price: 100, recipientReward: 10, maxSenderReward: 1000, sortOrder: 1, active: true },
    { id: "lucky_rose", nameAr: "\u0648\u0631\u062f\u0629 \u0627\u0644\u062d\u0638", price: 200, recipientReward: 20, maxSenderReward: 2000, sortOrder: 2, active: true },
    { id: "lucky_gem", nameAr: "\u062c\u0648\u0647\u0631\u0629 \u0627\u0644\u062d\u0638", price: 300, recipientReward: 30, maxSenderReward: 3000, sortOrder: 3, active: true },
    { id: "lucky_crown", nameAr: "\u062a\u0627\u062c \u0627\u0644\u062d\u0638", price: 500, recipientReward: 50, maxSenderReward: 5000, sortOrder: 4, active: true },
    { id: "lucky_chest", nameAr: "\u0635\u0646\u062f\u0648\u0642 \u0627\u0644\u062d\u0638", price: 1000, recipientReward: 100, maxSenderReward: 10000, sortOrder: 5, active: true },
    { id: "lucky_rocket", nameAr: "\u0635\u0627\u0631\u0648\u062e \u0627\u0644\u062d\u0638", price: 2000, recipientReward: 200, maxSenderReward: 20000, sortOrder: 6, active: true },
    { id: "lucky_planet", nameAr: "\u0643\u0648\u0643\u0628 \u0627\u0644\u062d\u0638", price: 3000, recipientReward: 300, maxSenderReward: 30000, sortOrder: 7, active: true },
    { id: "lucky_palace", nameAr: "\u0642\u0635\u0631 \u0627\u0644\u062d\u0638", price: 5000, recipientReward: 500, maxSenderReward: 50000, sortOrder: 8, active: true },
    { id: "lucky_galaxy", nameAr: "\u0645\u062c\u0631\u0629 \u0627\u0644\u062d\u0638", price: 7500, recipientReward: 750, maxSenderReward: 75000, sortOrder: 9, active: true },
    { id: "lucky_diamond", nameAr: "\u0623\u0644\u0645\u0627\u0633\u0629 \u0627\u0644\u062d\u0638", price: 10000, recipientReward: 1000, maxSenderReward: 100000, sortOrder: 10, active: true }
  ];

  var DEFAULT_LUCKY_ODDS = [
    { label: "0\u00d7", multiplierBps: 0, weight: 4500, pct: "45%" },
    { label: "0.5\u00d7", multiplierBps: 5000, weight: 2000, pct: "20%" },
    { label: "1\u00d7", multiplierBps: 10000, weight: 2000, pct: "20%" },
    { label: "2\u00d7", multiplierBps: 20000, weight: 1000, pct: "10%" },
    { label: "5\u00d7", multiplierBps: 50000, weight: 400, pct: "4%" },
    { label: "10\u00d7", multiplierBps: 100000, weight: 100, pct: "1%" }
  ];

  var VIP_TIERS = [
    { level: 1, name: "VIP \u0641\u0636\u064a", badge: "\ud83e\udd48 VIP 1", perks: ["\u0634\u0627\u0631\u0629 VIP 1", "\u0625\u0637\u0627\u0631 \u0645\u0645\u064a\u0632", "\u0647\u062f\u0627\u064a\u0627 VIP 1+"] },
    { level: 2, name: "VIP \u0630\u0647\u0628\u064a", badge: "\ud83e\udd47 VIP 2", perks: ["\u0634\u0627\u0631\u0629 VIP 2", "\u0644\u0648\u0646 \u0627\u0633\u0645 \u0630\u0647\u0628\u064a", "\u0647\u062f\u0627\u064a\u0627 VIP 1-2"] },
    { level: 3, name: "VIP \u0645\u0644\u0643\u064a", badge: "\ud83d\udc51 VIP 3", perks: ["\u0634\u0627\u0631\u0629 VIP 3", "\u062f\u062e\u0648\u0644 \u0645\u0644\u0643\u064a \u0645\u0645\u064a\u0632", "\u062c\u0645\u064a\u0639 \u0647\u062f\u0627\u064a\u0627 VIP"] }
  ];

  var EMOJIS = ["\ud83d\ude00", "\ud83d\ude02", "\ud83d\ude0d", "\ud83d\udd25", "\ud83d\udc4f", "\u2764\ufe0f", "\ud83d\ude0e", "\ud83c\udf89", "\ud83d\ude4f", "\ud83d\ude22", "\ud83d\udc4d", "\ud83d\udc8e"];
  var CATEGORIES = { chat: "\u062f\u0631\u062f\u0634\u0629", games: "\u0623\u0644\u0639\u0627\u0628", vip: "VIP", music: "\u0645\u0648\u0633\u064a\u0642\u0649", friends: "\u0623\u0635\u062f\u0642\u0627\u0621" };
  var COVERS = ["#7c3aed", "#2563eb", "#db2777", "#0891b2", "#ea580c", "#16a34a"];
  var COVER_ICONS = ["\ud83c\udf99\ufe0f", "\ud83c\udfae", "\ud83c\udfb5", "\ud83d\udc51", "\u2615", "\ud83c\udf19"];

  var DEFAULT_TRACKS = [
    { id: "t1", title: "Night Chill Beat", artist: "\u0645\u0648\u0633\u064a\u0642\u0649 \u0647\u0627\u062f\u0626\u0629", cover: "\ud83c\udfb5", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
    { id: "t2", title: "Acoustic Vibes", artist: "\u062c\u064a\u062a\u0627\u0631 \u0644\u064a\u0644\u064a", cover: "\ud83c\udfb8", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
    { id: "t3", title: "Midnight Lounge", artist: "\u0633\u0647\u0631\u0629 \u0631\u0627\u064a\u0642\u0629", cover: "\ud83c\udf19", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
  ];

  var STICKERS = [
    { id: "s1", e: "\ud83e\udd73", n: "\u062d\u0641\u0644\u0629" }, { id: "s2", e: "\ud83c\udfa4", n: "\u063a\u0646\u0627\u0621" }, { id: "s3", e: "\ud83d\udc51", n: "\u0645\u0644\u0643\u064a" },
    { id: "s4", e: "\ud83d\udd25", n: "\u0646\u0627\u0631" }, { id: "s5", e: "\ud83d\udc96", n: "\u062d\u0628" }, { id: "s6", e: "\ud83d\ude02", n: "\u0636\u062d\u0643" }
  ];

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* ===== ضبط الإطار تلقائياً: بنقيس "الفتحة" الشفافة جوه الإطار ونظبط حجم الصورة عليها (الإطار ما يغطيش الصورة) ===== */
  var FRAME_FIT = {}, FRAME_FIT_DEFAULT = { h: 0.58, cx: 0.5, cy: 0.5 };
  global.rvFrameFit = function (img) {
    try {
      var par = img && img.parentNode, url = img && (img.currentSrc || img.src);
      if (!par || !url) return;
      function apply(m) { par.style.setProperty("--fh", m.h); par.style.setProperty("--fcx", m.cx); par.style.setProperty("--fcy", m.cy); }
      if (FRAME_FIT[url]) { apply(FRAME_FIT[url]); return; }
      if (FRAME_FIT[url] === 0) { apply(FRAME_FIT_DEFAULT); return; }
      var im = new Image(); im.crossOrigin = "anonymous";
      im.onload = function () {
        var m = null;
        try {
          var N = 160, c = document.createElement("canvas"); c.width = N; c.height = N;
          var x = c.getContext("2d"); x.drawImage(im, 0, 0, N, N);
          var d = x.getImageData(0, 0, N, N).data;
          var open = function (k) { return d[k * 4 + 3] < 40; };
          var start = (N >> 1) * N + (N >> 1);
          if (open(start)) {
            var seen = new Uint8Array(N * N), st = [start], minx = N, maxx = 0, miny = N, maxy = 0; seen[start] = 1;
            while (st.length) {
              var k = st.pop(), px = k % N, py = (k / N) | 0;
              if (px < minx) minx = px; if (px > maxx) maxx = px; if (py < miny) miny = py; if (py > maxy) maxy = py;
              var nb = [px > 0 ? k - 1 : -1, px < N - 1 ? k + 1 : -1, py > 0 ? k - N : -1, py < N - 1 ? k + N : -1];
              for (var q = 0; q < 4; q++) { var t = nb[q]; if (t >= 0 && !seen[t] && open(t)) { seen[t] = 1; st.push(t); } }
            }
            var enclosed = minx > 0 && miny > 0 && maxx < N - 1 && maxy < N - 1; /* لو الفتحة بتوصل لحرف الصورة يبقى مش فتحة حقيقية */
            if (enclosed) {
              var w = (maxx - minx + 1) / N, h = (maxy - miny + 1) / N;
              m = { h: Math.max(0.3, Math.min(0.95, Math.min(w, h))), cx: (minx + maxx + 1) / 2 / N, cy: (miny + maxy + 1) / 2 / N };
            }
          }
        } catch (e) { m = null; }
        FRAME_FIT[url] = m || 0; apply(m || FRAME_FIT_DEFAULT);
      };
      im.onerror = function () { FRAME_FIT[url] = 0; apply(FRAME_FIT_DEFAULT); };
      im.src = url;
    } catch (e) { /* */ }
  };
  function initials(n) { n = String(n || "").trim(); return n ? n.slice(0, 2) : "RV"; }
  function now() { return Date.now(); }
  function serverTs() {
    if (global.firebase && firebase.database && firebase.database.ServerValue && firebase.database.ServerValue.TIMESTAMP) {
      return firebase.database.ServerValue.TIMESTAMP;
    }
    return Date.now();
  }
  function timeStr(t) {
    var d = new Date(typeof t === "number" ? t : Date.now());
    var h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
  }
  function dateTimeStr(t) {
    var d = new Date(typeof t === "number" ? t : Date.now());
    return d.toLocaleDateString("ar-EG") + " " + timeStr(t);
  }
  function uid() { return "u" + Math.random().toString(36).slice(2, 9); }
  function formatSpecialId(numVal) {
    var n = Math.max(CONFIG.initialSpecialIdNumber, Math.min(CONFIG.maxSpecialIdNumber, Math.floor(Number(numVal || CONFIG.initialSpecialIdNumber))));
    return String(n).padStart(7, "0");
  }
  function normalizeSpecialId(val, fallbackNum) {
    if (typeof val === "string" && /^\d{7}$/.test(val.trim())) {
      var parsed = Number(val.trim());
      if (parsed < CONFIG.initialSpecialIdNumber) return formatSpecialId(CONFIG.initialSpecialIdNumber);
      return val.trim();
    }
    if (typeof val === "string" && /^\d+$/.test(val.trim())) return formatSpecialId(Number(val.trim()));
    if (typeof val === "number" && isFinite(val) && val >= CONFIG.initialSpecialIdNumber) return formatSpecialId(val);
    if (typeof fallbackNum === "number" && isFinite(fallbackNum) && fallbackNum >= CONFIG.initialSpecialIdNumber) return formatSpecialId(fallbackNum);
    return formatSpecialId(CONFIG.initialSpecialIdNumber);
  }
  function displayUserId(u) {
    if (!u) return formatSpecialId(CONFIG.initialSpecialIdNumber);
    return normalizeSpecialId(u.specialId || (u.publicProfile && u.publicProfile.specialId), u.num);
  }
  function uidToAgoraNum(str) {
    var s = String(str || "rv"), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (Math.abs(h) % 2147483646) + 1;
  }
  function dmThreadId(a, b) { return [String(a), String(b)].sort().join("__"); }

  function mapLuckyErrorArabic(rawMsg) {
    var s = String(rawMsg || "").toLowerCase();
    if (s.indexOf("feature_disabled") >= 0 || s.indexOf("\u0645\u0639\u0637\u0644\u0629") >= 0) return "\u0645\u064a\u0632\u0629 \u0647\u062f\u0627\u064a\u0627 \u0627\u0644\u062d\u0638 \u0645\u062a\u0648\u0642\u0641\u0629 \u0645\u0624\u0642\u062a\u0627\u064b \u0645\u0646 \u0627\u0644\u0625\u062f\u0627\u0631\u0629.";
    if (s.indexOf("insufficient") >= 0 || s.indexOf("\u0631\u0635\u064a\u062f") >= 0) return "\u0631\u0635\u064a\u062f\u0643 \u0627\u0644\u062d\u0627\u0644\u064a \u063a\u064a\u0631 \u0643\u0627\u0641\u064d \u0644\u0625\u0631\u0633\u0627\u0644 \u0647\u0630\u0647 \u0627\u0644\u0647\u062f\u064a\u0629.";
    if (s.indexOf("daily_limit") >= 0 || s.indexOf("\u0627\u0644\u062d\u062f \u0627\u0644\u064a\u0648\u0645\u064a") >= 0) return "\u062a\u062c\u0627\u0648\u0632\u062a \u0627\u0644\u062d\u062f \u0627\u0644\u064a\u0648\u0645\u064a \u0644\u0644\u0625\u0646\u0641\u0627\u0642 (20,000 \u0639\u0645\u0644\u0629 \u0628\u062a\u0648\u0642\u064a\u062a UTC).";
    if (s.indexOf("quote") >= 0 || s.indexOf("\u062a\u063a\u064a\u0631") >= 0) return "\u062a\u063a\u064a\u0651\u0631 \u0633\u0639\u0631 \u0627\u0644\u0647\u062f\u064a\u0629 \u0623\u0648 \u0625\u0639\u062f\u0627\u062f\u0627\u062a\u0647\u0627\u060c \u064a\u0631\u062c\u0649 \u0645\u0631\u0627\u062c\u0639\u0629 \u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u062c\u062f\u064a\u062f \u0648\u062a\u0623\u0643\u064a\u062f \u0627\u0644\u0625\u0631\u0633\u0627\u0644.";
    if (s.indexOf("recipient") >= 0 || s.indexOf("\u0627\u0644\u0645\u0633\u062a\u0644\u0645") >= 0) return "\u0627\u0644\u0645\u0633\u062a\u0644\u0645 \u063a\u064a\u0631 \u0645\u062a\u0648\u0627\u062c\u062f \u062f\u0627\u062e\u0644 \u0627\u0644\u063a\u0631\u0641\u0629 \u062d\u0627\u0644\u064a\u0627\u064b \u0623\u0648 \u063a\u064a\u0631 \u0645\u0624\u0647\u0644.";
    if (s.indexOf("self") >= 0) return "\u0647\u062f\u0627\u064a\u0627 \u0627\u0644\u062d\u0638 \u0644\u0646\u0641\u0633\u0643 \u062a\u064f\u0631\u0633\u0644 \u0643\u0647\u062f\u064a\u0629 \u0639\u0627\u062f\u064a\u0629.";
    if (s.indexOf("auth") >= 0 || s.indexOf("token") >= 0 || s.indexOf("401") >= 0) return "\u0627\u0646\u062a\u0647\u062a \u062c\u0644\u0633\u062a\u0643\u060c \u064a\u0631\u062c\u0649 \u0625\u0639\u0627\u062f\u0629 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644.";
    if (s.indexOf("conflict") >= 0) return "\u062d\u062f\u062b \u062a\u0639\u0627\u0631\u0636 \u0641\u064a \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0637\u0644\u0628\u060c \u064a\u0631\u062c\u0649 \u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629.";
    if (s.indexOf("rate") >= 0 || s.indexOf("429") >= 0) return "\u0637\u0644\u0628\u0627\u062a \u0645\u062a\u0643\u0631\u0631\u0629 \u0628\u0633\u0631\u0639\u0629 \u0643\u0628\u064a\u0631\u0629\u060c \u0627\u0646\u062a\u0638\u0631 \u062b\u0648\u0627\u0646\u064d \u062b\u0645 \u062d\u0627\u0648\u0644 \u0645\u062c\u062f\u062f\u0627\u064b.";
    return rawMsg || "\u062a\u0639\u0630\u0631 \u0625\u062a\u0645\u0627\u0645 \u0627\u0644\u0639\u0645\u0644\u064a\u0629 \u0628\u0633\u0628\u0628 \u0645\u0634\u0643\u0644\u0629 \u0641\u064a \u0627\u0644\u0627\u062a\u0635\u0627\u0644\u060c \u064a\u0645\u0643\u0646\u0643 \u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646 \u0627\u0644\u0633\u062c\u0644 \u0642\u0628\u0644 \u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629.";
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $("toast");
    if (!t) return;
    t.textContent = String(msg || "");
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2700);
  }

  function hideSplash() {
    var sp = $("splash-screen");
    if (!sp) return;
    sp.style.opacity = "0";
    setTimeout(function () {
      sp.classList.add("hidden");
      sp.style.display = "none";
    }, 180);
  }

  function updateOverlayLock() {
    var roomOpen = $("room-view") && $("room-view").classList.contains("open");
    var dmOpen = $("chat-view") && $("chat-view").classList.contains("open");
    var lock = !!(roomOpen || dmOpen);
    document.body.classList.toggle("overlay-open", lock);
    var appEl = $("app"), navEl = document.querySelector(".bottom-nav");
    if (appEl) appEl.style.display = lock ? "none" : "";
    if (navEl) navEl.style.display = lock ? "none" : "";
  }

  function normWord(w) {
    return String(w).replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[\u0623\u0625\u0622]/g, "\u0627").toLowerCase();
  }
  var BAD_SET = {};
  CONFIG.badWords.forEach(function (w) { BAD_SET[normWord(w)] = true; });
  function clean(text) {
    return String(text == null ? "" : text).replace(
      /(https?:\/\/\S+|www\.\S+)|([\u0600-\u06FFA-Za-z0-9_]+)/g,
      function (m, url, word) { return url ? m : (BAD_SET[normWord(word)] ? "***" : m); }
    );
  }

  var actionTimestamps = [];
  function allowActionRateLimit() {
    var t = now();
    actionTimestamps = actionTimestamps.filter(function (x) { return t - x < CONFIG.rateLimitWindowMs; });
    if (actionTimestamps.length >= CONFIG.rateLimitMaxActions) {
      toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628\u0627\u062a \u0643\u062b\u064a\u0631\u0629 \u062e\u0644\u0627\u0644 \u0648\u0642\u062a \u0642\u0635\u064a\u0631\u060c \u0627\u0646\u062a\u0638\u0631 \u062b\u0648\u0627\u0646\u064d \u23f3");
      return false;
    }
    actionTimestamps.push(t);
    return true;
  }

  function readImageFileAsDataUrl(file, maxSize, quality) {
    maxSize = maxSize || 180; quality = quality || 0.55;
    return new Promise(function (resolve, reject) {
      if (!file || !file.type || file.type.indexOf("image/") !== 0) { reject(new Error("\u0627\u062e\u062a\u0631 \u0645\u0644\u0641 \u0635\u0648\u0631\u0629 \u0635\u062d\u064a\u062d")); return; }
      if (file.size > 6 * 1024 * 1024) { reject(new Error("\u062d\u062c\u0645 \u0627\u0644\u0635\u0648\u0631\u0629 \u0643\u0628\u064a\u0631 \u062c\u062f\u0627\u064b (\u0627\u0644\u062d\u062f \u0627\u0644\u0623\u0642\u0635\u0649 6 \u0645\u064a\u062c\u0627\u0628\u0627\u064a\u062a)")); return; }
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var w = img.width || maxSize, h = img.height || maxSize;
          if (w > h) { if (w > maxSize) { h = Math.round((h * maxSize) / w); w = maxSize; } }
          else { if (h > maxSize) { w = Math.round((w * maxSize) / h); h = maxSize; } }
          var canvas = document.createElement("canvas");
          canvas.width = Math.max(1, w); canvas.height = Math.max(1, h);
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          try { resolve(canvas.toDataURL("image/jpeg", quality)); } catch (e) { resolve(String(reader.result || "")); }
        };
        img.onerror = function () { resolve(String(reader.result || "")); };
        img.src = String(reader.result || "");
      };
      reader.onerror = function () { reject(new Error("\u062a\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629")); };
      reader.readAsDataURL(file);
    });
  }

  /* ===== نظام مستوى الثروة (0 → 100): قيمة الثروة = الكوينز المنفقة (هدايا الحظ كل 10 = 1) ===== */
  var WEALTH_STEPS = [[0, 3, 40000], [4, 6, 80000], [7, 7, 200000], [8, 9, 400000], [10, 19, 600000], [20, 29, 1000000], [30, 39, 1500000], [40, 49, 2500000], [50, 59, 4000000], [60, 69, 6000000], [70, 79, 9000000], [80, 89, 14000000], [90, 99, 20000000]];
  var WEALTH_LV = (function () {
    var v = [0];
    for (var k = 0; k < 100; k++) {
      var step = 0;
      for (var i = 0; i < WEALTH_STEPS.length; i++) if (k >= WEALTH_STEPS[i][0] && k <= WEALTH_STEPS[i][1]) step = WEALTH_STEPS[i][2];
      v.push(v[k] + step);
    }
    return v; /* v[k] = قيمة الثروة المطلوبة للوصول لمستوى k */
  })();
  function computeLevelFromXp(xp) {
    xp = Math.max(0, Number(xp || 0));
    var lo = 0, hi = 100;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (WEALTH_LV[mid] <= xp) lo = mid; else hi = mid - 1; }
    return lo;
  }
  function getCharmLevel(charm) { return Math.max(1, Math.min(CONFIG.maxLevel, Math.floor(Math.max(0, Number(charm || 0)) / 100) + 1)); }

  function getActiveGifts() {
    if (S && Array.isArray(S.customGifts)) return S.customGifts;
    return DEFAULT_GIFTS;
  }
  function getGiftMaps() {
    var byId = {}, byEmoji = {};
    getActiveGifts().forEach(function (g) { byId[g.id] = g; byEmoji[g.e] = g; });
    return { byId: byId, byEmoji: byEmoji };
  }
  function getEffectiveVip(u) {
    if (!u) return 0;
    var lv = Number(u.vip || 0);
    var exp = Number(u.vipExpiresAt || 0);
    if (lv > 0 && exp > 0 && now() > exp) return 0;
    return lv;
  }

  async function getIdTokenOrNull() {
    if (!cloud.on || !cloud.auth || !cloud.auth.currentUser || UI.isGuest) return null;
    try { return await cloud.auth.currentUser.getIdToken(false); } catch (e) { return null; }
  }

  async function callEconomyApi(endpoint, payload) {
    var token = await getIdTokenOrNull();
    if (!token || !ECONOMY_API_BASE) return { ok: false, error: "ابدأ التطبيق أولاً بحساب مسجل" };
    var response = null, lastErr = null;
    for (var attempt = 0; attempt < 2 && !response; attempt++) {
      try {
        response = await fetch(ECONOMY_API_BASE + "/" + endpoint, {
          method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
          body: JSON.stringify(payload || {})
        });
      } catch (err) { lastErr = err; if (attempt === 0) await new Promise(function (ok) { setTimeout(ok, 700); }); }
    }
    if (!response) {
      try { console.error("[economy] network/CORS error on /" + endpoint, lastErr); } catch (e) { /* */ }
      return { ok: false, network: true, error: "تعذر الاتصال بخادم المحفظة (" + endpoint + ") — تحقق من السيرفر أو CORS" };
    }
    var data = null;
    try { data = await response.json(); } catch (e) { data = null; }
    if (!data) {
      try { console.error("[economy] non-JSON reply from /" + endpoint + " HTTP " + response.status); } catch (e) { /* */ }
      if (response.status === 404) return { ok: false, error: "السيرفر على Railway نسخته قديمة وما فيهوش /" + endpoint + " — اعمل Redeploy لآخر نسخة" };
      return { ok: false, error: "رد غير صالح من خادم المحفظة (HTTP " + response.status + " على /" + endpoint + ")" };
    }
    if (!response.ok || !data.ok) return { ok: false, code: data.code, error: (data.error ? data.error : "تعذر تنفيذ العملية") + " [Railway /" + endpoint + " HTTP " + response.status + "]" };
    return data;
  }

  function applyRawGifts(rawGifts) {
    rawGifts = rawGifts || {};
      var remoteGifts = Object.keys(rawGifts).map(function (key) {
        var g = rawGifts[key] || {};
        return {
          id: String(g.id || key), e: String(g.e || g.emoji || "\ud83c\udf81"), n: String(g.n || g.name || "\u0647\u062f\u064a\u0629"),
          p: Math.max(0, Number(g.p != null ? g.p : g.price || 0)), vipMin: Math.max(0, Number(g.vipMin || 0)),
          image: String(g.gifUrl || g.image || ""), active: g.active !== false, category: String(g.cat || g.category || "\u0639\u0627\u0645"), order: Number(g.order || 0), luck: (g.luck && typeof g.luck === "object") ? g.luck : null,
          sound: String(g.sound || ""), full: g.full !== false,
          type: String(g.type || ((g.luck && g.luck.enabled) ? "lucky" : "normal")),
          recvPct: Math.min(100, Math.max(0, Number(g.recvPct != null ? g.recvPct : 100)))
        };
      }).filter(function (g) { return g.active; });
      if (S) { S.customGifts = remoteGifts; saveLocal(); }
      if (S) S.boxGifts = remoteGifts.slice().sort(function (a, b) { return a.order - b.order; });
  }
  function pullGiftsFromServer(cb) {
    return callEconomyApi("gifts", {}).then(function (r) { if (r && r.ok && r.gifts) applyRawGifts(r.gifts); if (cb) cb(r); }).catch(function () { if (cb) cb(null); });
  }

  async function initializeMyWallet() {
    if (UI.isGuest || !S || !S.me || !S.me.id) return;
    var result = await callEconomyApi("initWallet", {});
    if (result.ok) {
      S.me.coins = Math.max(0, Number(result.balance || 0));
      saveLocal(); renderTop();
      if (UI.page === "profile") renderProfile();
      if (UI.roomId) renderRoom();
    }
  }

  function getTotalSpendableCoins() {
    var paid = Math.max(0, Number(S && S.me && S.me.coins || 0));
    var bonus = Math.max(0, Number(S && S.me && S.me.senderBonusBalance || 0));
    return paid + bonus;
  }

  function isStandaloneApp() {
    return (global.matchMedia && global.matchMedia("(display-mode: standalone)").matches) || !!global.navigator.standalone;
  }
  var deferredInstallPrompt = null;
  var waitingServiceWorker = null;

  function updateInstallBarVisibility() {
    var bar = $("install-app-bar");
    if (!bar) return;
    if (isStandaloneApp()) bar.classList.add("hidden");
    else bar.classList.remove("hidden");
  }

  async function triggerAutoInstall() {
    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        var choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === "accepted") toast("\u062a\u0645 \u0628\u062f\u0621 \u062a\u062b\u0628\u064a\u062a REAL VOICE \u0639\u0644\u0649 \u062c\u0648\u0627\u0644\u0643 \u2705");
        else toast("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062a\u062b\u0628\u064a\u062a");
      } catch (e) { toast("\u062a\u0639\u0630\u0631 \u062a\u0634\u063a\u064a\u0644 \u0646\u0627\u0641\u0630\u0629 \u0627\u0644\u062a\u062b\u0628\u064a\u062a"); }
      deferredInstallPrompt = null;
      updateInstallBarVisibility();
      return;
    }
    openSheet(
      "<h3>\ud83d\udcf2 \u062a\u062b\u0628\u064a\u062a \u062a\u0637\u0628\u064a\u0642 REAL VOICE</h3>" +
      "<div class='actlist'>" +
        "<button type='button'><b>\u0623\u0646\u062f\u0631\u0648\u064a\u062f (Chrome):</b> \u0627\u0641\u062a\u062d \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u062a\u0635\u0641\u062d (\u22ee) \u0648\u0627\u062e\u062a\u0631 <b>\u00ab\u062a\u062b\u0628\u064a\u062a \u0627\u0644\u062a\u0637\u0628\u064a\u0642\u00bb</b> \u0623\u0648 <b>\u00ab\u0625\u0636\u0627\u0641\u0629 \u0625\u0644\u0649 \u0627\u0644\u0634\u0627\u0634\u0629 \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629\u00bb</b>.</button>" +
        "<button type='button'><b>\u0622\u064a\u0641\u0648\u0646 (Safari):</b> \u0627\u0636\u063a\u0637 \u0632\u0631 \u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629 (\u2b06\ufe0f) \u062b\u0645 <b>\u00ab\u0625\u0636\u0627\u0641\u0629 \u0625\u0644\u0649 \u0627\u0644\u0634\u0627\u0634\u0629 \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629\u00bb</b>.</button>" +
      "</div>" +
      "<button class='btn block' id='ins-close' type='button'>\u062d\u0633\u0646\u0627\u064b</button>"
    );
    if ($("ins-close")) $("ins-close").onclick = closeSheet;
  }

  function initPwaInstall() {
    try {
      updateInstallBarVisibility();
      window.addEventListener("beforeinstallprompt", function (e) {
        e.preventDefault();
        deferredInstallPrompt = e;
        updateInstallBarVisibility();
      });
      window.addEventListener("appinstalled", function () {
        deferredInstallPrompt = null;
        updateInstallBarVisibility();
        toast("\u062a\u0645 \u062a\u062b\u0628\u064a\u062a REAL VOICE \u0628\u0646\u062c\u0627\u062d \u2705");
      });
      if ($("install-app-btn")) $("install-app-btn").onclick = triggerAutoInstall;
      if ($("update-app-btn")) {
        $("update-app-btn").onclick = function () {
          if (waitingServiceWorker) waitingServiceWorker.postMessage({ type: "SKIP_WAITING" });
          else location.reload();
        };
      }
    } catch (e) { /* */ }
  }

  /* ========= \u0627\u0644\u0635\u0648\u062a (Agora RTC) + \u0627\u0644\u0645\u0648\u0633\u064a\u0642\u0649 \u0627\u0644\u0645\u062a\u0632\u0627\u0645\u0646\u0629 ========= */
  var voice = {
    client: null, localTrack: null, channel: null, role: null, uidNum: 0,
    joining: false, connectionState: VOICE_STATES.DISCONNECTED,
    speakingNums: {}, localSpeaking: false, localLevelTimer: null
  };
  var musicState = { roomAudio: null, currentUrl: "", currentTitle: "", playing: false };

  function setVoiceConnectionState(stateVal, customLabel) {
    voice.connectionState = stateVal;
    var dot = $("voice-status-dot"), txt = $("voice-status-text");
    if (!dot || !txt) return;
    dot.classList.remove("live", "warn", "bad");
    if (stateVal === VOICE_STATES.CONNECTED) {
      dot.classList.add("live");
      txt.textContent = customLabel || "\u0645\u062a\u0635\u0644 \u0628\u0627\u0644\u0635\u0648\u062a \u2014 \u0627\u0644\u062c\u0645\u064a\u0639 \u064a\u0633\u0645\u0639 \u0628\u0639\u0636\u0647 \ud83d\udd0a";
    } else if (stateVal === VOICE_STATES.CONNECTING) {
      dot.classList.add("warn");
      txt.textContent = customLabel || "\u062c\u0627\u0631\u064a \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u0627\u0644\u0635\u0648\u062a...";
    } else if (stateVal === VOICE_STATES.RECONNECTING) {
      dot.classList.add("warn");
      txt.textContent = customLabel || "\u0627\u0646\u0642\u0637\u0639 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0645\u0624\u0642\u062a\u0627\u064b \u2014 \u062c\u0627\u0631\u064a \u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0627\u062a\u0635\u0627\u0644...";
    } else if (stateVal === VOICE_STATES.FAILED) {
      dot.classList.add("bad");
      txt.textContent = customLabel || "\u0641\u0634\u0644 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0627\u0644\u0635\u0648\u062a\u064a";
    } else {
      txt.textContent = customLabel || "\u063a\u064a\u0631 \u0645\u062a\u0635\u0644 \u0628\u0627\u0644\u0635\u0648\u062a";
    }
  }

  function computeMusicPositionSec(mObj) {
    if (!mObj || !mObj.url) return 0;
    var basePos = Math.max(0, Number(mObj.positionSec || 0));
    if (!mObj.playing) return basePos;
    var refTs = Number(mObj.updatedAt || now());
    var elapsedSec = Math.max(0, (now() - refTs) / 1000);
    return basePos + elapsedSec;
  }

  function syncRoomMusicPlayer(room) {
    var mm = $("music-mini");
    if (!room || !room.music || !room.music.url || !room.music.playing) {
      if (musicState.roomAudio) { try { musicState.roomAudio.pause(); } catch (e) { /* */ } }
      musicState.playing = false;
      if (mm) {
        var pm = room && room.music && room.music.url ? room.music : null;
        mm.classList.toggle("hidden", !pm);
        if (pm && $("music-mini-title")) $("music-mini-title").textContent = "⏸ " + (pm.title || "أغنية");
      }
      return;
    }
    var mObj = room.music;
    if (!musicState.roomAudio) {
      musicState.roomAudio = new Audio();
      musicState.roomAudio.addEventListener("ended", function () {
        var curR = getRoom(UI.roomId || UI.floatingRoomId);
        if (!curR) return;
        var pl = Array.isArray(curR.playlist) && curR.playlist.length ? curR.playlist : DEFAULT_TRACKS;
        var curIdx = pl.findIndex(function (t) { return t.url === curR.music.url; });
        var nextTrack = curIdx >= 0 && curIdx + 1 < pl.length ? pl[curIdx + 1] : null;
        if (canControlRoomMusic(curR)) {
          if (nextTrack) {
            setRoomMusicRemote(curR.id, { url: nextTrack.url, title: nextTrack.title, artist: nextTrack.artist || "", playing: true, positionSec: 0, updatedAt: now() });
          } else {
            setRoomMusicRemote(curR.id, { url: "", title: "", artist: "", playing: false, positionSec: 0, updatedAt: now() });
          }
        }
      });
    }
    var vol = typeof UI.musicVolume === "number" ? UI.musicVolume : 0.7;
    try { musicState.roomAudio.volume = Math.max(0, Math.min(1, vol)); } catch (e) { /* */ }

    if (musicState.currentUrl !== mObj.url) {
      musicState.roomAudio.src = mObj.url;
      musicState.currentUrl = mObj.url;
      musicState.roomAudio.onerror = function () { toast("\u062a\u0639\u0630\u0631 \u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0645\u0642\u0637\u0639 \u0627\u0644\u0635\u0648\u062a\u064a \u2014 \u062a\u062d\u0642\u0642 \u0645\u0646 \u0635\u062d\u0629 \u0627\u0644\u0631\u0627\u0628\u0637"); };
    }

    var targetPos = computeMusicPositionSec(mObj);
    try {
      if (musicState.roomAudio.readyState >= 1 && Math.abs((musicState.roomAudio.currentTime || 0) - targetPos) > 2.2) {
        musicState.roomAudio.currentTime = targetPos;
      }
    } catch (e) { /* */ }

    musicState.roomAudio.muted = !!UI.roomSpeakerMuted;
    musicState.currentTitle = (mObj.title || "\u0623\u063a\u0646\u064a\u0629") + (mObj.artist ? " \u2014 " + mObj.artist : "");
    musicState.playing = true;
    if (mm) {
      mm.classList.remove("hidden");
      $("music-mini-title").textContent = "\ud83c\udfb5 " + musicState.currentTitle;
    }
    if (musicState.roomAudio.paused) musicState.roomAudio.play().catch(function () { /* */ });
  }

  function canControlRoomMusic(room) {
    if (!room) return false;
    if (room.owner === S.me.id) return true;
    return Array.isArray(room.mods) && room.mods.indexOf(S.me.id) >= 0;
  }

  function setRoomMusicRemote(roomId, musicObj) {
    if (!roomId) return;
    var r = getRoom(roomId);
    if (!canControlRoomMusic(r)) { toast("\u062a\u0634\u063a\u064a\u0644 \u0648\u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0645\u0648\u0633\u064a\u0642\u0649 \u0645\u062a\u0627\u062d \u0644\u0645\u0627\u0644\u0643 \u0627\u0644\u063a\u0631\u0641\u0629 \u0648\u0627\u0644\u0645\u0634\u0631\u0641\u064a\u0646 \u0641\u0642\u0637"); return; }
    if (r) r.music = musicObj;
    if (cloud.on && cloud.db && !UI.isGuest) cloud.db.ref("rooms/" + roomId + "/music").set(musicObj).catch(function () { /* */ });
    if (r && (UI.roomId === roomId || UI.floatingRoomId === roomId)) syncRoomMusicPlayer(r);
  }

  function showAudioUnlockBar(show) { var bar = $("audio-unlock-bar"); if (bar) bar.classList.toggle("hidden", !show); }
  function roomVol() { var v = Number(UI.roomVolume); return isFinite(v) ? Math.max(0, Math.min(400, v)) : 100; }
  function applyMicVolume() {
    var v = Number(UI.micVolume); if (!isFinite(v)) v = 100;
    if (voice.localTrack) { try { voice.localTrack.setVolume(Math.max(0, Math.min(400, v))); } catch (e) { /* */ } }
  }
  function applyRoomSpeakerMuteState() {
    var muted = !!UI.roomSpeakerMuted;
    if (voice.client && Array.isArray(voice.client.remoteUsers)) {
      voice.client.remoteUsers.forEach(function (u) {
        if (u && u.audioTrack) { try { u.audioTrack.setVolume(muted ? 0 : roomVol()); } catch (e) { /* */ } }
      });
    }
    if (musicState.roomAudio) { try { musicState.roomAudio.muted = muted; } catch (e) { /* */ } }
    var spkDock = $("room-speaker-dock"); if (spkDock) spkDock.textContent = muted ? "\ud83d\udd07" : "\ud83d\udd0a"; if (spkDock) spkDock.classList.toggle("is-muted", !!muted);
    var spkBtn = $("room-speaker-btn");
    if (spkBtn) {
      spkBtn.classList.toggle("spk-muted", muted);
      spkBtn.textContent = muted ? "\ud83d\udd07 \u0645\u0643\u062a\u0648\u0645" : "\ud83d\udd0a \u0627\u0644\u0633\u0645\u0627\u0639\u0629";
    }
  }
  /* الصوت يتسمع فقط من اللي قاعد على مقعد (وغير مكتوم). أي حد اتشال من المقعد صوته يتقطع عند الكل */
  function seatedAgoraMap(room) {
    var m = {};
    if (room && Array.isArray(room.seats)) room.seats.forEach(function (s) { if (s && s.uid && !s.muted) m[uidToAgoraNum(s.uid)] = true; });
    return m;
  }
  function isRemoteAllowedToSpeak(user) {
    var room = getRoom(UI.roomId || UI.floatingRoomId);
    if (!room || !Array.isArray(room.seats)) return true; /* لسه البيانات ماوصلتش: reconcile هيصلحها بعدين */
    return !!seatedAgoraMap(room)[user.uid];
  }
  function reconcileRemoteAudio() {
    if (!voice.client || !Array.isArray(voice.client.remoteUsers)) return;
    var room = getRoom(UI.roomId || UI.floatingRoomId);
    if (!room || !Array.isArray(room.seats)) return;
    var ok = seatedAgoraMap(room);
    voice.client.remoteUsers.forEach(function (u) {
      if (!u) return;
      if (ok[u.uid]) {
        if (u.hasAudio) {
          if (u.audioTrack) { try { u.audioTrack.setVolume(UI.roomSpeakerMuted ? 0 : roomVol()); u.audioTrack.play(); } catch (e) { /* */ } }
          else subscribeAndPlayRemoteUser(u, "audio");
        }
      } else if (u.audioTrack) {
        try { u.audioTrack.stop(); } catch (e) { /* */ }
        try { var pr = voice.client.unsubscribe(u, "audio"); if (pr && pr.catch) pr.catch(function () { /* */ }); } catch (e) { /* */ }
        if (voice.speakingNums) delete voice.speakingNums[u.uid];
      }
    });
  }
  async function subscribeAndPlayRemoteUser(user, mediaType) {
    if (!voice.client || !user || (!UI.roomId && !UI.floatingRoomId)) return;
    if (mediaType === "audio" && !isRemoteAllowedToSpeak(user)) return;
    for (var attempt = 0; attempt < 3; attempt++) {
      try {
        await voice.client.subscribe(user, mediaType);
        if (mediaType === "audio" && user.audioTrack) {
          user.audioTrack.setVolume(UI.roomSpeakerMuted ? 0 : roomVol());
          try { user.audioTrack.play(); showAudioUnlockBar(false); } catch (e) { showAudioUnlockBar(true); }
        }
        return;
      } catch (e) {
        try { console.warn("[voice] subscribe فشل (محاولة " + (attempt + 1) + ")", e); } catch (x) { /* */ }
        await new Promise(function (ok) { setTimeout(ok, 500 * (attempt + 1)); });
      }
    }
  }
  /* المتصفح/الـ WebView بيمنع تشغيل الصوت قبل أول لمسة — أول لمسة بتفك الحظر */
  (function () {
    function unlock() { try { resumeAllRemoteAudioTracks(); if (musicState && musicState.roomAudio && musicState.roomAudio.paused && musicState.playing) musicState.roomAudio.play().catch(function () { /* */ }); } catch (e) { /* */ } }
    ["touchstart", "pointerdown", "click", "keydown"].forEach(function (ev) { document.addEventListener(ev, unlock, { passive: true }); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) unlock(); });
  })();
  function resumeAllRemoteAudioTracks() {
    if (!voice.client || !Array.isArray(voice.client.remoteUsers)) return;
    voice.client.remoteUsers.forEach(function (u) {
      if (u && u.hasAudio) {
        if (u.audioTrack) {
          try { u.audioTrack.setVolume(UI.roomSpeakerMuted ? 0 : roomVol()); u.audioTrack.play(); showAudioUnlockBar(false); } catch (e) { showAudioUnlockBar(true); }
        } else { subscribeAndPlayRemoteUser(u, "audio"); }
      }
    });
  }
  function startLocalVoiceMeter() {
    stopLocalVoiceMeter();
    voice.localLevelTimer = setInterval(function () {
      var active = false;
      if (voice.localTrack && !UI.micMuted && !voice.localTrack.muted && voice.client && voice.client.connectionState === "CONNECTED") {
        try {
          var lvl = typeof voice.localTrack.getVolumeLevel === "function" ? voice.localTrack.getVolumeLevel() : 0;
          active = lvl > 0.025;
        } catch (e) { active = false; }
      }
      if (active !== voice.localSpeaking) { voice.localSpeaking = active; updateSpeakingIndicators(); }
    }, 150);
  }
  function stopLocalVoiceMeter() {
    if (voice.localLevelTimer) { clearInterval(voice.localLevelTimer); voice.localLevelTimer = null; }
    voice.localSpeaking = false;
  }
  function setupAgoraClient() {
    if (voice.client || !global.AgoraRTC) return;
    try {
      AgoraRTC.onAutoplayFailed = function () { showAudioUnlockBar(true); };
      voice.client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
      voice.client.enableAudioVolumeIndicator();
      voice.client.on("connection-state-change", function (curState) {
        if (curState === "CONNECTING") setVoiceConnectionState(VOICE_STATES.CONNECTING);
        else if (curState === "CONNECTED") {
          setVoiceConnectionState(VOICE_STATES.CONNECTED);
          syncMicHardwareState();
        }
        else if (curState === "RECONNECTING") setVoiceConnectionState(VOICE_STATES.RECONNECTING);
        else if (curState === "DISCONNECTED") setVoiceConnectionState(VOICE_STATES.DISCONNECTED);
      });
      voice.client.on("user-published", async function (user, mediaType) { await subscribeAndPlayRemoteUser(user, mediaType); updateSpeakingIndicators(); });
      voice.client.on("user-unpublished", function (user) {
        if (user && user.audioTrack) { try { user.audioTrack.stop(); } catch (e) { /* */ } }
        if (user) delete voice.speakingNums[user.uid];
        updateSpeakingIndicators();
      });
      voice.client.on("user-left", function (user) { if (user) delete voice.speakingNums[user.uid]; updateSpeakingIndicators(); });
      voice.client.on("volume-indicator", function (volumes) {
        var active = {};
        (volumes || []).forEach(function (v) { if (v.level > 1.5) active[v.uid === 0 ? voice.uidNum : v.uid] = true; });
        voice.speakingNums = active;
        updateSpeakingIndicators();
      });
    } catch (e) { setVoiceConnectionState(VOICE_STATES.FAILED, "\u062a\u0639\u0630\u0631 \u062a\u0647\u064a\u0626\u0629 \u0645\u062d\u0631\u0643 \u0627\u0644\u0635\u0648\u062a"); }
  }
  async function fetchRtcToken(channelName, uidNum, roleName) {
    var idToken = await getIdTokenOrNull();
    var headers = { "Content-Type": "application/json" };
    if (idToken) headers["Authorization"] = "Bearer " + idToken;

    if (RTC_TOKEN_ENDPOINT && !UI.isGuest && idToken) {
      try {
        var cRes = await fetch(RTC_TOKEN_ENDPOINT, {
          method: "POST",
          headers: headers,
          body: JSON.stringify({ channelName: channelName, uid: uidNum, role: roleName || "publisher" })
        });
        var cData = await cRes.json();
        if (cRes.ok && cData.token && cData.appId) return cData;
        try { console.error("[voice] /rtc-token رفض:", cRes.status, cData); } catch (x) { /* */ }
        voice.lastError = (cData && cData.error) || ("HTTP " + cRes.status);
      } catch (e) { voice.lastError = "تعذر الوصول للسيرفر"; try { console.error("[voice] /rtc-token network", e); } catch (x) { /* */ } }
    }

    var url = new URL(FALLBACK_TOKEN_URL);
    url.searchParams.set("channelName", channelName);
    url.searchParams.set("uid", String(uidNum));
    url.searchParams.set("role", roleName || "publisher");
    var res = await fetch(url.toString(), { method: "GET", headers: idToken ? { "Authorization": "Bearer " + idToken } : {} });
    var data = await res.json();
    if (!res.ok || !data.token || !data.appId) throw new Error(data.error || "\u0641\u0634\u0644 \u062c\u0644\u0628 \u062a\u0635\u0631\u064a\u062d \u0627\u0644\u0635\u0648\u062a \u0645\u0646 \u0627\u0644\u062e\u0627\u062f\u0645");
    return data;
  }
  async function stopLocalMic() {
    stopLocalVoiceMeter();
    if (voice.localTrack) {
      try { if (voice.client && voice.client.connectionState === "CONNECTED") await voice.client.unpublish([voice.localTrack]); } catch (e) { /* */ }
      try { voice.localTrack.stop(); voice.localTrack.close(); } catch (e) { /* */ }
      voice.localTrack = null;
    }
  }
  function isMyMicMutedNow(room, idx) {
    return !!UI.micMuted || !!(room && room.seats && room.seats[idx] && room.seats[idx].muted);
  }
  /* كتم حقيقي: نوقف إرسال الصوت للسيرفر (unpublish) فلا أحد يسمعك */
  async function muteLocalMic() {
    voice.localSpeaking = false;
    if (!voice.localTrack) return;
    try { await voice.localTrack.setMuted(true); } catch (e) { /* */ }
    try {
      if (voice.client && voice.client.connectionState === "CONNECTED" && (voice.client.localTracks || []).indexOf(voice.localTrack) >= 0) {
        await voice.client.unpublish([voice.localTrack]);
      }
    } catch (e) { /* */ }
  }
  /* فك الكتم: نفعّل التراك ونعيد نشره فيسمعك الجميع */
  async function publishLocalMic() {
    if (!voice.client || voice.client.connectionState !== "CONNECTED") return false;
    var room = getRoom(UI.roomId || UI.floatingRoomId);
    var mySeatIdx = room ? seatIndexOf(room, S.me.id) : -1;
    if (mySeatIdx < 0) { await stopLocalMic(); return false; }
    if (isMyMicMutedNow(room, mySeatIdx)) { await muteLocalMic(); return false; }
    try {
      if (!voice.localTrack) voice.localTrack = await AgoraRTC.createMicrophoneAudioTrack({ AEC: true, ANS: true, AGC: true });
      try { await voice.localTrack.setEnabled(true); } catch (e) { /* */ }
      try { await voice.localTrack.setMuted(false); } catch (e) { /* */ }
      applyMicVolume();
      if ((voice.client.localTracks || []).indexOf(voice.localTrack) < 0) await voice.client.publish([voice.localTrack]);
      startLocalVoiceMeter();
      resumeAllRemoteAudioTracks();
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0645\u064a\u0643\u0631\u0648\u0641\u0648\u0646 \u2014 \u062a\u0623\u0643\u062f \u0645\u0646 \u0625\u0639\u0637\u0627\u0621 \u0635\u0644\u0627\u062d\u064a\u0629 \u0627\u0644\u0645\u064a\u0643\u0631\u0648\u0641\u0648\u0646"); return false; }
  }
  /* يُنفَّذ بالتسلسل (قفل) كي لا تتداخل ضغطات الكتم/فك الكتم السريعة */
  var micSyncBusy = false, micSyncAgain = false;
  async function syncMicHardwareState() {
    if (micSyncBusy) { micSyncAgain = true; return; }
    micSyncBusy = true;
    try {
      do {
        micSyncAgain = false;
        var room = getRoom(UI.roomId || UI.floatingRoomId);
        if (!room) break;
        var mySeatIdx = seatIndexOf(room, S.me.id);
        if (mySeatIdx < 0) { await stopLocalMic(); }
        else if (isMyMicMutedNow(room, mySeatIdx)) { await muteLocalMic(); }
        else { await publishLocalMic(); }
        updateSpeakingIndicators();
      } while (micSyncAgain);
    } finally { micSyncBusy = false; }
  }
  async function waitForAgora(ms) {
    var t0 = Date.now();
    while (!global.AgoraRTC && Date.now() - t0 < ms) await new Promise(function (ok) { setTimeout(ok, 200); });
    return !!global.AgoraRTC;
  }
  async function joinVoiceChannel(channelName, desiredRole, attemptNo) {
    attemptNo = attemptNo || 0;
    if (voice.joining) return false;
    if (voice.channel === channelName && voice.client && voice.client.connectionState === "CONNECTED") return true;
    if (!(await waitForAgora(4000))) { setVoiceConnectionState(VOICE_STATES.FAILED, "مكتبة الصوت (Agora) لم تتحمل — تأكد من الإنترنت"); return false; }
    setupAgoraClient();
    if (!voice.client) { setVoiceConnectionState(VOICE_STATES.FAILED, "تعذر تهيئة الصوت"); return false; }
    voice.joining = true; voice.lastError = "";
    setVoiceConnectionState(VOICE_STATES.CONNECTING, "جاري الاتصال بالصوت...");
    var failed = false;
    try {
      try { AgoraRTC.setLogLevel(2); } catch (e) { /* */ }
      var targetUid = uidToAgoraNum(S.me.id);
      voice.uidNum = targetUid;
      if (voice.client.connectionState !== "DISCONNECTED") await leaveVoiceChannel(true);
      if (!UI.roomId && !UI.floatingRoomId) { voice.joining = false; return false; }
      var tokenData = await fetchRtcToken(channelName, targetUid, "publisher");
      await voice.client.join(tokenData.appId, channelName, tokenData.token, tokenData.uid || targetUid);
      voice.channel = channelName;
      voice.role = desiredRole || "publisher";
      if (Array.isArray(voice.client.remoteUsers)) {
        for (var i = 0; i < voice.client.remoteUsers.length; i++) {
          var ru = voice.client.remoteUsers[i];
          if (ru && ru.hasAudio) await subscribeAndPlayRemoteUser(ru, "audio");
        }
      }
      var room = getRoom(channelName);
      if (room && seatIndexOf(room, S.me.id) >= 0) await publishLocalMic();
      applyRoomSpeakerMuteState();
      setVoiceConnectionState(VOICE_STATES.CONNECTED, "متصل بالصوت — الجميع يسمع بعضه 🔊");
      return true;
    } catch (e) {
      failed = true;
      try { console.error("[voice] join فشل:", e); } catch (x) { /* */ }
      var why = voice.lastError || (e && (e.code || e.message)) || "";
      setVoiceConnectionState(VOICE_STATES.FAILED, "فشل الاتصال الصوتي" + (why ? " (" + why + ")" : "") + " — بنعيد المحاولة");
      return false;
    } finally {
      voice.joining = false;
      /* إعادة محاولة تلقائية (3 مرات) طالما لسه في الغرفة */
      if (failed && attemptNo < 3 && (UI.roomId === channelName || UI.floatingRoomId === channelName)) {
        setTimeout(function () { if (UI.roomId === channelName || UI.floatingRoomId === channelName) joinVoiceChannel(channelName, desiredRole, attemptNo + 1); }, 1500 * (attemptNo + 1));
      }
    }
  }
  async function leaveVoiceChannel(keepMusic) {
    showAudioUnlockBar(false);
    stopLocalVoiceMeter();
    if (!keepMusic) {
      if (musicState.roomAudio) {
        try { musicState.roomAudio.pause(); musicState.roomAudio.src = ""; } catch (e) { /* */ }
        musicState.roomAudio = null;
      }
      musicState.currentUrl = "";
      musicState.playing = false;
      var mm = $("music-mini");
      if (mm) mm.classList.add("hidden");
    }
    await stopLocalMic();
    if (voice.client) {
      try {
        (voice.client.remoteUsers || []).forEach(function (u) {
          if (u && u.audioTrack) { try { u.audioTrack.stop(); } catch (e) { /* */ } }
        });
      } catch (e) { /* */ }
      try { if (voice.client.connectionState !== "DISCONNECTED") await voice.client.leave(); } catch (e) { /* */ }
    }
    voice.channel = null;
    voice.role = null;
    voice.speakingNums = {};
    var spkEl = $("room-active-speaker");
    if (spkEl) spkEl.textContent = "";
    setVoiceConnectionState(VOICE_STATES.DISCONNECTED, "\u063a\u064a\u0631 \u0645\u062a\u0635\u0644 \u0628\u0627\u0644\u0635\u0648\u062a");
  }
  function updateSpeakingIndicators() {
    var room = getRoom(UI.roomId);
    if (!room) return;
    var activeNames = [];
    var seatEls = document.querySelectorAll("#room-seats .seat");
    room.seats.forEach(function (s, idx) {
      var el = seatEls[idx];
      if (!el) return;
      if (!s.uid) { el.classList.remove("speak"); return; }
      var u = resolveLiveUser(s.uid);
      var muted = s.muted || s.selfMuted || (s.uid === S.me.id && UI.micMuted);
      var isSelfSpeaking = (s.uid === S.me.id && !muted && voice.localSpeaking);
      var isRemoteSpeaking = (!muted && !!voice.speakingNums[uidToAgoraNum(s.uid)]);
      var isSpk = !muted && (isSelfSpeaking || isRemoteSpeaking);
      el.classList.toggle("speak", isSpk);
      if (isSpk) activeNames.push(u.name || "\u0645\u0633\u062a\u062e\u062f\u0645");
    });
    var spkEl = $("room-active-speaker");
    if (spkEl) spkEl.textContent = activeNames.length ? ("\ud83c\udfa4 \u064a\u062a\u062d\u062f\u062b \u0627\u0644\u0622\u0646: " + activeNames.slice(0, 2).join("\u060c ")) : "";
  }

  /* ========= \u0627\u0644\u062d\u0627\u0644\u0629 \u0648\u0627\u0644\u0645\u0632\u0627\u0645\u0646\u0629 ========= */
  var cloud = { on: false, db: null, auth: null, usersMap: {}, roomMsgs: {}, synced: false, connected: true, lastInitError: "" };
  var S = null;
  var UI = {
    page: "home", filter: "all", rfilter: "public", ftab: "friends", pftab: "overview",
    query: "", findQ: "", pfSocialQ: "", roomId: null, roomSessionStart: 0, floatingRoomId: null, dmId: null,
    micMuted: false, roomSpeakerMuted: false, musicVolume: 0.7, micVolume: 100, roomVolume: 100, giftSel: "heart", giftTarget: "",
    authReady: false, authSigningIn: false, isGuest: false, googleUser: null,
    onboardPhoto: "", onboardGender: "\u0630\u0643\u0631", loadingRooms: false,
    pfSocialLimit: CONFIG.socialPageSize,
    dmLimits: {},
    activeDmListenerLimits: {},
    inFlightActions: {},
    pendingSeatActionAt: 0
  };
  global.S = null;
  global.UI = UI;

  var listenersMap = {};
  var seenGiftEventIds = {};
  var giftRankEvents = {};
  var giftRankListeners = {};
  var dmRecorder = null, dmChunks = [], isRecordingDm = false;
  var renderRafId = null;

  function isActionLocked(key) { return !!UI.inFlightActions[key]; }
  function setActionLock(key, locked) {
    if (locked) UI.inFlightActions[key] = true;
    else delete UI.inFlightActions[key];
  }

  function scheduleRenderAll() {
    if (renderRafId) return;
    renderRafId = requestAnimationFrame(function () {
      renderRafId = null;
      renderTop();
      renderCurrentPage();
    });
  }

  function setAuthError(msg) {
    var box = $("auth-error-box");
    if (!box) return;
    if (msg) { box.textContent = msg; box.classList.remove("hidden"); }
    else { box.textContent = ""; box.classList.add("hidden"); }
  }
  function setOnboardError(msg) {
    var box = $("onboard-error-box");
    if (!box) return;
    if (msg) { box.textContent = msg; box.classList.remove("hidden"); }
    else { box.textContent = ""; box.classList.add("hidden"); }
  }
  function onDb(key, ref, ev, fn, errFn) {
    if (errFn) ref.on(ev, fn, errFn); else ref.on(ev, fn);
    (listenersMap[key] = listenersMap[key] || []).push({ ref: ref, ev: ev, fn: fn });
  }
  function offDb(key) {
    (listenersMap[key] || []).forEach(function (x) { try { x.ref.off(x.ev, x.fn); } catch (e) { /* */ } });
    listenersMap[key] = [];
  }
  function cleanupAllListeners() {
    Object.keys(listenersMap).forEach(function (k) { offDb(k); });
    UI.activeDmListenerLimits = {};
    cloud.synced = false;
    cloud.usersMap = {};
    cloud.roomMsgs = {};
    giftRankListeners = {}; giftRankEvents = {};
  }

  function makeSeats(n) {
    var arr = [];
    for (var i = 0; i < n; i++) arr.push({ uid: null, locked: false, muted: false, vip: i === 0 });
    return arr;
  }

  function baseEmptyState(userId, isGuestVal) {
    var id = userId || "guest_session";
    return {
      isGuest: !!isGuestVal,
      me: {
        id: id, num: uidToAgoraNum(id), specialId: "", name: "", gender: "\u0630\u0643\u0631", age: "", email: "",
        photo: "", coverPhoto: "", bio: "\u0645\u0631\u062d\u0628\u0627\u064b \u0628\u0643 \u0641\u064a REAL VOICE",
        xp: 0, level: 1, charm: 0, charmLevel: 1,
        coins: 0, senderBonusBalance: 0, recipientRewardBalance: 0,
        vip: 0, vipExpiresAt: 0,
        verified: false, isAdmin: false, followersCount: 0, followingCount: 0, friendsCount: 0,
        gifts: 0, receivedGifts: {}, receivedGiftLog: {}, joined: now()
      },
      users: [], rooms: [], customGifts: DEFAULT_GIFTS.slice(),
      luckyCatalog: DEFAULT_LUCKY_CATALOG.slice(),
      luckyOdds: DEFAULT_LUCKY_ODDS.slice(),
      appSettings: { luckyGiftsEnabled: false, allowCreateRoom: true, giftsEnabled: true },
      reports: [],
      friends: [], requests: [], sentReq: [], blocked: [], blockedBy: [], follows: [], followersList: [],
      relMeta: { friends: {}, followers: {}, following: {}, received: {}, sent: {}, blocked: {} },
      dms: {}, unread: {}, notifs: [], banners: [],
      settings: { notif: true, sound: true, lightTheme: false, hideFromSearch: false, privateAccount: false, stopMusicOnLeave: true }
    };
  }

  function resetInMemoryStateForSession(userId, isGuestVal) {
    S = baseEmptyState(userId, isGuestVal);
    global.S = S;
    UI.dmId = null; UI.roomId = null; UI.floatingRoomId = null; UI.dmLimits = {}; UI.activeDmListenerLimits = {};
    UI.pfSocialQ = ""; UI.pfSocialLimit = CONFIG.socialPageSize; UI.pendingSeatActionAt = 0;
    if ($("chat-view")) $("chat-view").classList.remove("open");
    if ($("room-view")) $("room-view").classList.remove("open");
    updateOverlayLock();
    renderFloatingOrb();
    applyThemeMode();
  }

  function applyThemeMode() { document.body.classList.remove("light-theme"); if (S && S.settings) S.settings.lightTheme = false; }

  function getUserStorageKey(userId, isGuestVal) {
    if (isGuestVal) return CONFIG.guestStorageKey + "_" + String(userId || "anon");
    return CONFIG.storageKeyPrefix + String(userId || "anon");
  }

  function loadUserLocalCache(userId, isGuestVal) {
    resetInMemoryStateForSession(userId, isGuestVal);
    try {
      var raw = localStorage.getItem(getUserStorageKey(userId, isGuestVal));
      if (!raw) return;
      var p = JSON.parse(raw);
      if (p && p.me && p.me.id === userId) {
        S = Object.assign({}, baseEmptyState(userId, isGuestVal), p, {
          me: Object.assign({}, baseEmptyState(userId, isGuestVal).me, p.me, { id: userId, num: uidToAgoraNum(userId) }),
          settings: Object.assign({}, baseEmptyState(userId, isGuestVal).settings, p.settings || {})
        });
        global.S = S;
        applyThemeMode();
      }
    } catch (e) { /* */ }
  }

  function saveLocal() {
    if (!S || !S.me || !S.me.id) return;
    try {
      localStorage.setItem(getUserStorageKey(S.me.id, UI.isGuest), JSON.stringify(S, function (k, v) {
        return (k === "users" || k === "rooms" || k === "boxGifts" || k === "dms") ? undefined : v;
      }));
    } catch (e) { /* */ }
  }

  function isValidOtherUid(otherId) { return !!(otherId && typeof otherId === "string" && S && S.me && otherId !== S.me.id); }
  function isFriendWith(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.friends) && S.friends.indexOf(otherId) >= 0; }
  function isFollowingUser(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.follows) && S.follows.indexOf(otherId) >= 0; }
  function isFollowedByUser(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.followersList) && S.followersList.indexOf(otherId) >= 0; }
  function hasBlockedUser(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.blocked) && S.blocked.indexOf(otherId) >= 0; }
  function isBlockedByUser(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.blockedBy) && S.blockedBy.indexOf(otherId) >= 0; }
  function isBlockedEitherWay(otherId) { return hasBlockedUser(otherId) || isBlockedByUser(otherId); }
  function hasSentFriendReq(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.sentReq) && S.sentReq.indexOf(otherId) >= 0; }
  function hasReceivedFriendReq(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.requests) && S.requests.indexOf(otherId) >= 0; }

  function getRelationshipStatus(otherId) {
    if (!otherId || otherId === S.me.id) return { state: "self", following: false, followedBy: false, label: "\u0623\u0646\u062a" };
    if (hasBlockedUser(otherId)) return { state: "blocked_by_me", following: false, followedBy: false, label: "\u0645\u062d\u0638\u0648\u0631" };
    if (isBlockedByUser(otherId)) return { state: "blocked_by_them", following: false, followedBy: false, label: "\u063a\u064a\u0631 \u0645\u062a\u0627\u062d" };
    var following = isFollowingUser(otherId), followedBy = isFollowedByUser(otherId), state = "none", label = "\u0644\u0627 \u062a\u0648\u062c\u062f \u0639\u0644\u0627\u0642\u0629";
    if (isFriendWith(otherId)) { state = "friends"; label = "\u0635\u062f\u064a\u0642"; }
    else if (hasSentFriendReq(otherId)) { state = "request_sent"; label = "\u0637\u0644\u0628 \u0635\u062f\u0627\u0642\u0629 \u0645\u0631\u0633\u0644"; }
    else if (hasReceivedFriendReq(otherId)) { state = "request_received"; label = "\u0637\u0644\u0628 \u0635\u062f\u0627\u0642\u0629 \u0648\u0627\u0631\u062f"; }
    else if (following && followedBy) label = "\u0645\u062a\u0627\u0628\u0639\u0629 \u0645\u062a\u0628\u0627\u062f\u0644\u0629";
    else if (following) label = "\u0623\u0646\u062a \u062a\u062a\u0627\u0628\u0639\u0647";
    else if (followedBy) label = "\u064a\u062a\u0627\u0628\u0639\u0643";
    return { state: state, following: following, followedBy: followedBy, label: label };
  }

  function getMyFollowersCount() { return Array.isArray(S.followersList) ? S.followersList.filter(function (id) { return !isBlockedEitherWay(id); }).length : 0; }
  function getMyFollowingCount() { return Array.isArray(S.follows) ? S.follows.filter(function (id) { return !isBlockedEitherWay(id); }).length : 0; }
  function getMyFriendsCount() { return Array.isArray(S.friends) ? S.friends.filter(function (id) { return !isBlockedEitherWay(id); }).length : 0; }

  function updateProfileRelationshipCounts() {
    var fCount = getMyFollowersCount(), ingCount = getMyFollowingCount(), frCount = getMyFriendsCount(), blkCount = Array.isArray(S.blocked) ? S.blocked.length : 0;
    S.me.followersCount = fCount; S.me.followingCount = ingCount; S.me.friendsCount = frCount;
    if ($("pf-followers-count")) $("pf-followers-count").textContent = String(fCount);
    if ($("pf-following-count")) $("pf-following-count").textContent = String(ingCount);
    if ($("pf-friends-count")) $("pf-friends-count").textContent = String(frCount);
    if ($("pf-blocked-count")) $("pf-blocked-count").textContent = String(blkCount);
    if ($("req-count")) $("req-count").textContent = S.requests.length ? "(" + S.requests.length + ")" : "";
    if ($("sent-count")) $("sent-count").textContent = S.sentReq.length ? "(" + S.sentReq.length + ")" : "";
  }

  function pushNotification(item) {
    if (!S || !S.settings || S.settings.notif === false) return;
    if (item && item.actorId && isBlockedEitherWay(item.actorId)) return;
    var entry = { id: uid(), type: item.type || "info", text: item.text || "\u0625\u0634\u0639\u0627\u0631 \u062c\u062f\u064a\u062f", t: now(), read: false };
    S.notifs.unshift(entry);
    if (S.notifs.length > 50) S.notifs = S.notifs.slice(0, 50);
    if (S.settings.sound !== false) toast("\ud83d\udd14 " + entry.text);
    if (cloud.on && cloud.db && !UI.isGuest && S.me && S.me.id) {
      cloud.db.ref("notifications/" + S.me.id).push(entry).catch(function () { /* */ });
    }
  }

  function save() {
    saveLocal();
    if (!S || !S.me || !S.me.id || UI.isGuest) return;
    var xpVal = Math.max(Number(S.me.xp || 0), Number(((cloud.usersMap || {})[S.me.id] || {}).xp || 0)), charmVal = Number(S.me.charm || 0);
    S.me.xp = xpVal;
    var lv = computeLevelFromXp(xpVal), cLv = getCharmLevel(charmVal);
    var followersTotal = getMyFollowersCount(), followingTotal = getMyFollowingCount(), friendsTotal = getMyFriendsCount();
    var activeVip = getEffectiveVip(S.me);

    S.me.level = lv; S.me.charmLevel = cLv;
    S.me.followersCount = followersTotal; S.me.followingCount = followingTotal; S.me.friendsCount = friendsTotal;
    if (!S.me.receivedGifts || typeof S.me.receivedGifts !== "object") S.me.receivedGifts = {};

    var publicProfilePayload = {
      id: S.me.id, num: S.me.num, specialId: S.me.specialId || formatSpecialId(CONFIG.initialSpecialIdNumber),
      name: S.me.name || "\u0645\u0633\u062a\u062e\u062f\u0645", username: S.me.name || "\u0645\u0633\u062a\u062e\u062f\u0645",
      gender: S.me.gender || "\u0630\u0643\u0631", age: S.me.age || "",
      photo: S.me.photo || "", coverPhoto: S.me.coverPhoto || "", bio: S.me.bio || "", country: S.me.country || "WW",
      xp: xpVal, level: lv, charm: charmVal, charmLevel: cLv,
      vip: activeVip, vipExpiresAt: Number(S.me.vipExpiresAt || 0), verified: !!S.me.verified,
      followersCount: followersTotal, followingCount: followingTotal, friendsCount: friendsTotal,
      receivedGifts: S.me.receivedGifts, receivedGiftLog: S.me.receivedGiftLog || {}, gifts: Number(S.me.gifts || 0),
      activeProfileFrame: (cloud.usersMap[S.me.id] || {}).activeProfileFrame || S.me.activeProfileFrame || null,
      hideFromSearch: !!(S.settings && S.settings.hideFromSearch),
      online: true, updatedAt: serverTs()
    };

    cloud.usersMap[S.me.id] = Object.assign({}, cloud.usersMap[S.me.id] || {}, publicProfilePayload);

    if (cloud.on && cloud.db) {
      var updates = {};
      updates["publicProfiles/" + S.me.id] = publicProfilePayload;
      updates["users/" + S.me.id + "/name"] = publicProfilePayload.name;
      updates["users/" + S.me.id + "/photo"] = publicProfilePayload.photo;
      updates["users/" + S.me.id + "/bio"] = publicProfilePayload.bio;
      updates["users/" + S.me.id + "/gender"] = publicProfilePayload.gender;
      updates["users/" + S.me.id + "/age"] = publicProfilePayload.age;
      if (S.me.specialId) updates["users/" + S.me.id + "/specialId"] = S.me.specialId;
      updates["users/" + S.me.id + "/online"] = true;
      updates["users/" + S.me.id + "/updatedAt"] = serverTs();
      cloud.db.ref().update(updates).catch(function () { /* */ });
    }
  }

  function resolveLiveUser(id) {
    if (!id) return { id: "", num: 0, specialId: formatSpecialId(CONFIG.initialSpecialIdNumber), name: "\u0645\u0633\u062a\u062e\u062f\u0645", gender: "", age: "", photo: "", coverPhoto: "", bio: "", online: false, level: 1, vip: 0, verified: false, followersCount: 0, followingCount: 0, friendsCount: 0, receivedGifts: {}, exists: false };
    if (id === S.me.id) {
      return Object.assign({}, cloud.usersMap[id] || {}, S.me, {
        level: computeLevelFromXp(S.me.xp || 0), vip: getEffectiveVip(S.me),
        followersCount: getMyFollowersCount(), followingCount: getMyFollowingCount(), friendsCount: getMyFriendsCount(),
        me: true, exists: true
      });
    }
    var fromCloud = cloud.usersMap[id], fromLocal = null;
    for (var i = 0; i < (S.users || []).length; i++) {
      if (S.users[i].id === id) { fromLocal = S.users[i]; break; }
    }
    var exists = !!(fromCloud || fromLocal);
    var base = Object.assign({
      id: id, num: uidToAgoraNum(id), specialId: "", name: exists ? "\u0645\u0633\u062a\u062e\u062f\u0645" : "\u062d\u0633\u0627\u0628 \u063a\u064a\u0631 \u0645\u062a\u0627\u062d",
      gender: "", age: "", photo: "", coverPhoto: "", bio: "", online: false, level: 1, vip: 0, verified: false,
      followersCount: 0, followingCount: 0, friendsCount: 0, receivedGifts: {}
    }, fromLocal || {}, fromCloud || {});
    base.vip = getEffectiveVip(base);
    base.exists = exists;
    if (!base.name) base.name = exists ? "\u0645\u0633\u062a\u062e\u062f\u0645" : "\u062d\u0633\u0627\u0628 \u063a\u064a\u0631 \u0645\u062a\u0627\u062d";
    return base;
  }

  function ensureCloudReadyForWrite() {
    if (UI.isGuest) { toast("\u0647\u0630\u0647 \u0627\u0644\u0645\u064a\u0632\u0629 \u062a\u062a\u0637\u0644\u0628 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u062d\u0633\u0627\u0628 \u0627\u0644\u062a\u0637\u0628\u064a\u0642"); return false; }
    if (!cloud.on || !cloud.db) { toast("\u0642\u0627\u0639\u062f\u0629 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a \u063a\u064a\u0631 \u0645\u062a\u0635\u0644\u0629 \u062d\u0627\u0644\u064a\u0627\u064b"); return false; }
    if (!cloud.connected) { toast("\u0644\u0627 \u064a\u0648\u062c\u062f \u0627\u062a\u0635\u0627\u0644 \u0628\u0627\u0644\u0625\u0646\u062a\u0631\u0646\u062a \u2014 \u062a\u062d\u0642\u0642 \u0645\u0646 \u0627\u0644\u0634\u0628\u0643\u0629"); return false; }
    return true;
  }

  function getOrCreateGuestId() {
    try {
      var existing = localStorage.getItem(CONFIG.guestSessionIdKey);
      if (existing && /^guest_[A-Za-z0-9_]+$/.test(existing)) return existing;
      var created = "guest_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
      localStorage.setItem(CONFIG.guestSessionIdKey, created);
      return created;
    } catch (e) {
      return "guest_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    }
  }

  function isGuestSession() {
    try { return !UI.googleUser && localStorage.getItem(CONFIG.guestModeKey) === "1"; } catch (e) { return false; }
  }
  function setGuestSession(enabled) {
    UI.isGuest = !!enabled;
    try {
      if (enabled) localStorage.setItem(CONFIG.guestModeKey, "1");
      else localStorage.removeItem(CONFIG.guestModeKey);
    } catch (e) { /* */ }
  }
  function isOnboardDoneForUser(userId, isGuestVal) {
    if (!userId) return false;
    try {
      var flag = localStorage.getItem(CONFIG.onboardDoneKeyPrefix + (isGuestVal ? "guest_" : "") + userId) === "1";
      return flag || !!(S && S.me && S.me.id === userId && S.me.name && String(S.me.name).trim());
    } catch (e) { return false; }
  }
  function setOnboardDoneForUser(userId, isGuestVal, v) {
    if (!userId) return;
    try {
      var k = CONFIG.onboardDoneKeyPrefix + (isGuestVal ? "guest_" : "") + userId;
      if (v) localStorage.setItem(k, "1");
      else localStorage.removeItem(k);
    } catch (e) { /* */ }
  }

  function showAuthGate(show, step) {
    var g = $("auth-gate");
    if (!g) return;
    g.classList.toggle("hidden", !show);
    if (!show) return;
    var loginBox = $("auth-step-login");
    var obBox = $("auth-step-onboard");
    var hasActiveSession = !!UI.googleUser || isGuestSession();
    var targetStep = step || (hasActiveSession ? "onboard" : "login");
    if (loginBox) loginBox.classList.toggle("hidden", targetStep !== "login");
    if (obBox) obBox.classList.toggle("hidden", targetStep !== "onboard");
    if (targetStep === "onboard") {
      setOnboardError("");
      if ($("ob-name")) $("ob-name").value = (S && S.me && S.me.name) || "";
      if ($("ob-age")) $("ob-age").value = (S && S.me && S.me.age) || "";
      UI.onboardPhoto = (S && S.me && S.me.photo) || "";
      UI.onboardGender = (S && S.me && S.me.gender) || "\u0630\u0643\u0631";
      renderOnboardPreview();
      document.querySelectorAll(".gender-pill").forEach(function (p) {
        p.classList.toggle("active", p.getAttribute("data-gender") === UI.onboardGender);
      });
    }
  }

  function renderOnboardPreview() {
    var prev = $("ob-av-preview");
    if (!prev) return;
    var nm = ($("ob-name") && $("ob-name").value.trim()) || (S && S.me && S.me.name) || "RV";
    if (UI.onboardPhoto) prev.innerHTML = '<img src="' + esc(UI.onboardPhoto) + '" alt="" />';
    else prev.textContent = initials(nm);
  }

  function initCloud() {
    cloud.lastInitError = "";
    if (!global.firebase || !FIREBASE_CONFIG.apiKey) {
      cloud.on = false;
      cloud.lastInitError = "\u0645\u0643\u062a\u0628\u0629 Firebase \u063a\u064a\u0631 \u0645\u062a\u0648\u0641\u0631\u0629";
      return false;
    }
    try {
      var app = firebase.apps.length ? firebase.app() : firebase.initializeApp(FIREBASE_CONFIG);
      cloud.db = firebase.database(app);
      cloud.auth = firebase.auth(app);
      cloud.on = true;
      cloud.db.ref(".info/connected").on("value", function (snap) {
        cloud.connected = !!snap.val();
      });
      return true;
    } catch (e) {
      cloud.on = false;
      cloud.lastInitError = e && e.message ? e.message : "\u062e\u0637\u0623 \u0641\u064a \u062a\u0647\u064a\u0626\u0629 Firebase";
      return false;
    }
  }

  async function ensureSequentialSpecialId(userId) {
    if (!userId) return formatSpecialId(CONFIG.initialSpecialIdNumber);
    if (S.me.specialId && /^\d{7}$/.test(S.me.specialId) && Number(S.me.specialId) >= CONFIG.initialSpecialIdNumber) {
      return S.me.specialId;
    }
    if (!cloud.on || !cloud.db || UI.isGuest) {
      if (!S.me.specialId || Number(S.me.specialId) < CONFIG.initialSpecialIdNumber) {
        S.me.specialId = formatSpecialId(CONFIG.initialSpecialIdNumber);
      }
      return S.me.specialId;
    }

    try {
      var existingSnap = await cloud.db.ref("users/" + userId + "/specialId").once("value");
      var existingVal = existingSnap.val();
      if (typeof existingVal === "string" && /^\d{7}$/.test(existingVal.trim()) && Number(existingVal.trim()) >= CONFIG.initialSpecialIdNumber) {
        S.me.specialId = existingVal.trim();
        await cloud.db.ref("publicProfiles/" + userId + "/specialId").set(S.me.specialId);
        return S.me.specialId;
      }

      var profilesSnap = await cloud.db.ref("publicProfiles").once("value");
      var allProfiles = profilesSnap.val() || {};
      var maxExistingNum = CONFIG.initialSpecialIdNumber - 1;
      var usedIdsSet = {};
      Object.keys(allProfiles).forEach(function (k) {
        var sid = String((allProfiles[k] && allProfiles[k].specialId) || "").trim();
        if (/^\d{7}$/.test(sid)) {
          usedIdsSet[sid] = true;
          var numVal = Number(sid);
          if (numVal > maxExistingNum) maxExistingNum = numVal;
        }
      });

      var limitReached = false;
      var assigned = null;
      await cloud.db.ref("system/userIdCounter/lastAssignedId").transaction(function (curr) {
        var baseNum = typeof curr === "number" && isFinite(curr) ? Math.floor(curr) : (CONFIG.initialSpecialIdNumber - 1);
        if (maxExistingNum > baseNum) baseNum = maxExistingNum;
        if (baseNum >= CONFIG.maxSpecialIdNumber) { limitReached = true; return baseNum; }
        var candidateNum = Math.max(CONFIG.initialSpecialIdNumber, baseNum + 1);
        var candidateStr = formatSpecialId(candidateNum);
        while (usedIdsSet[candidateStr] && candidateNum < CONFIG.maxSpecialIdNumber) {
          candidateNum++;
          candidateStr = formatSpecialId(candidateNum);
        }
        if (candidateNum > CONFIG.maxSpecialIdNumber || usedIdsSet[candidateStr]) {
          limitReached = true;
          return baseNum;
        }
        assigned = candidateStr;
        return candidateNum;
      });

      if (!limitReached && assigned) {
        S.me.specialId = assigned;
        await cloud.db.ref("users/" + userId + "/specialId").set(assigned);
        await cloud.db.ref("publicProfiles/" + userId + "/specialId").set(assigned);
      }
      return S.me.specialId || formatSpecialId(CONFIG.initialSpecialIdNumber);
    } catch (e) {
      if (!S.me.specialId || Number(S.me.specialId) < CONFIG.initialSpecialIdNumber) {
        S.me.specialId = formatSpecialId(CONFIG.initialSpecialIdNumber);
      }
      return S.me.specialId;
    }
  }

  /* \u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u0629 \u062a\u0644\u0642\u0627\u0626\u064a\u0629 \u0644\u0643\u0644 \u0645\u0633\u062a\u062e\u062f\u0645 \u062c\u062f\u064a\u062f \u0648\u062a\u0638\u0647\u0631 \u0644\u062c\u0645\u064a\u0639 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645\u064a\u0646 */
  async function ensureAutoPersonalRoom(userId, userName) {
    if (!userId || UI.isGuest || !cloud.on || !cloud.db) return null;
    try {
      var idxSnap = await cloud.db.ref("userRoomIndex/" + userId).once("value");
      var existingRoomId = idxSnap.val();
      if (existingRoomId) {
        var rmSnap = await cloud.db.ref("rooms/" + existingRoomId).once("value");
        if (rmSnap.exists()) return existingRoomId;
      }

      var myRoomsSnap = await cloud.db.ref("rooms").orderByChild("owner").equalTo(userId).limitToFirst(1).once("value");
      var myRoomsVal = myRoomsSnap.val();
      if (myRoomsVal) {
        var foundId = Object.keys(myRoomsVal)[0];
        if (foundId) {
          await cloud.db.ref("userRoomIndex/" + userId).set(foundId).catch(function () { /* */ });
          return foundId;
        }
      }

      var roomId = "room_" + userId;
      var reservation = await cloud.db.ref("userRoomIndex/" + userId).transaction(function (curr) {
        return curr == null ? roomId : undefined;
      });
      if (!reservation.committed) return reservation.snapshot.val();

      var cleanName = clean(userName || S.me.name || "\u0639\u0636\u0648 \u062c\u062f\u064a\u062f").trim();
      var roomPayload = {
        name: "\u063a\u0631\u0641\u0629 " + cleanName,
        desc: "\u0623\u0647\u0644\u0627\u064b \u0628\u0643\u0645 \u0641\u064a \u063a\u0631\u0641\u0629 " + cleanName + " \u0627\u0644\u0635\u0648\u062a\u064a\u0629 \ud83c\udf99\ufe0f",
        cat: "chat",
        owner: userId,
        seatCount: 10,
        seats: makeSeats(10),
        micApprovalMode: false,
        priv: false,
        passcode: "",
        locked: false,
        adminOrder: 1000,
        created: serverTs(),
        color: uidToAgoraNum(userId) % COVERS.length,
        icon: uidToAgoraNum(userId) % COVER_ICONS.length,
        roomPhoto: S.me.photo || ""
      };
      await cloud.db.ref("rooms/" + roomId).set(roomPayload);
      await cloud.db.ref("users/" + userId + "/autoRoomCreated").set(true).catch(function () { /* */ });
      var norm = normalizeRoom(roomId, Object.assign({}, roomPayload, { created: now() }));
      S.rooms = dedupeRoomsList([norm].concat(S.rooms || []));
      saveLocal();
      return roomId;
    } catch (e) {
      return null;
    }
  }

  function normalizeRoom(id, r) {
    r = r || {};
    var existing = getRoom(id);
    var n = Number(r.seatCount) || (Array.isArray(r.seats) ? r.seats.length : (existing && existing.seats ? existing.seats.length : 9)) || 9;
    var seats = [];
    for (var i = 0; i < n; i++) {
      var s = (r.seats && r.seats[i]) || {};
      var prevS = (existing && existing.seats && existing.seats[i]) || {};
      seats.push({
        uid: s.uid != null ? s.uid : null,
        locked: s.locked != null ? !!s.locked : !!prevS.locked,
        muted: s.muted != null ? !!s.muted : !!prevS.muted,
        selfMuted: !!s.selfMuted,
        vip: s.vip != null ? !!s.vip : (prevS.vip != null ? !!prevS.vip : i === 0)
      });
    }

    var myId = S && S.me ? S.me.id : null;
    var isCurrentActiveRoom = myId && (UI.roomId === id || UI.floatingRoomId === id);
    if (isCurrentActiveRoom && existing && Array.isArray(existing.seats)) {
      var localMySeatIdx = -1;
      for (var k = 0; k < existing.seats.length; k++) {
        if (existing.seats[k] && existing.seats[k].uid === myId) { localMySeatIdx = k; break; }
      }
      var cloudHasMe = seats.some(function (x) { return x && x.uid === myId; });
      if (localMySeatIdx >= 0 && localMySeatIdx < seats.length && !cloudHasMe) {
        var recentLocalAction = (now() - (UI.pendingSeatActionAt || 0)) < 2500;
        var slotFreeInCloud = !seats[localMySeatIdx].uid && !seats[localMySeatIdx].locked;
        /* لو اتشال من المقعد من حد تاني: لا نرجّعه محلياً (كان ده سبب استمرار الصوت بعد الإزالة) */
        if (recentLocalAction) {
          seats[localMySeatIdx].uid = myId;
          seats[localMySeatIdx].muted = !!existing.seats[localMySeatIdx].muted;
        }
      }
    }

    var seenSeatUids = {};
    for (var j = 0; j < seats.length; j++) {
      var uOnSeat = seats[j].uid;
      if (uOnSeat) {
        if (seenSeatUids[uOnSeat]) { seats[j].uid = null; seats[j].muted = false; }
        else seenSeatUids[uOnSeat] = true;
      }
    }

    var listenersArr = Array.isArray(r.listeners) ? r.listeners : Object.keys(r.listeners || {}).filter(function (k) { return r.listeners[k]; });
    listenersArr = listenersArr.filter(function (lid) { return !seenSeatUids[lid]; });
    var handArr = Array.isArray(r.handRequests) ? r.handRequests : Object.keys(r.handRequests || {}).filter(function (k) { return r.handRequests[k]; });
    var modsArr = Array.isArray(r.mods) ? r.mods : Object.keys(r.mods || {}).filter(function (k) { return r.mods[k]; });
    var bansArr = Array.isArray(r.bans) ? r.bans : Object.keys(r.bans || {}).filter(function (k) { return r.bans[k]; });

    return {
      id: id, name: r.name || (existing && existing.name) || "\u063a\u0631\u0641\u0629",
      adminOrder: Number(r.adminOrder != null ? r.adminOrder : (existing && existing.adminOrder != null ? existing.adminOrder : 1000)),
      desc: r.desc != null ? r.desc : ((existing && existing.desc) || ""),
      cat: r.cat || "chat", owner: r.owner || "", mods: modsArr, seats: seats,
      listeners: listenersArr, handRequests: handArr,
      micApprovalMode: r.micApprovalMode != null ? !!r.micApprovalMode : !!(existing && existing.micApprovalMode),
      bans: bansArr, priv: !!r.priv, passcode: r.passcode || (existing && existing.passcode) || "",
      locked: !!r.locked, pinned: r.pinned != null ? r.pinned : ((existing && existing.pinned) || ""),
      created: typeof r.created === "number" ? r.created : ((existing && existing.created) || now()),
      color: r.color != null ? r.color : 0, icon: r.icon != null ? r.icon : 0,
      roomPhoto: r.roomPhoto || (existing && existing.roomPhoto) || "",
      music: r.music || null,
      yt: (r.yt && typeof r.yt === "object") ? r.yt : null, ytPrevSeatCount: Number(r.ytPrevSeatCount) || 0,
      playlist: Array.isArray(r.playlist) ? r.playlist : ((existing && existing.playlist) || DEFAULT_TRACKS.slice()),
      seatHearts: r.seatHearts || {}, giftTotal: Number(r.giftTotal || 0), giftSenders: (r.giftSenders && typeof r.giftSenders === "object") ? r.giftSenders : {},
      msgs: (r.msgs ? (Array.isArray(r.msgs) ? r.msgs : Object.keys(r.msgs).map(function (k) { return r.msgs[k]; })).filter(Boolean) : null) || cloud.roomMsgs[id] || (existing && existing.msgs) || []
    };
  }

  function dedupeRoomsList(roomArr) {
    var seen = {}, out = [];
    (roomArr || []).forEach(function (rm) {
      if (!rm || !rm.id || seen[rm.id]) return;
      seen[rm.id] = true;
      out.push(rm);
    });
    return out;
  }

  function attachDmThreadListener(myId, peerId, customLimit) {
    if (!cloud.on || !cloud.db || !peerId || isBlockedEitherWay(peerId) || UI.isGuest) return;
    var limit = customLimit || UI.dmLimits[peerId] || CONFIG.dmInitialLimit;
    UI.dmLimits[peerId] = limit;
    var tid = dmThreadId(myId, peerId);
    if (UI.activeDmListenerLimits[tid] === limit) return;
    UI.activeDmListenerLimits[tid] = limit;
    var key = "dm_" + tid;
    offDb(key);
    onDb(key, cloud.db.ref("dms/" + tid).limitToLast(limit), "value", function (ms) {
      if (isBlockedEitherWay(peerId)) return;
      var v = ms.val() || {};
      var arr = Object.keys(v).map(function (k) { return Object.assign({ key: k }, v[k]); });
      arr.sort(function (a, b) { return (a.t || 0) - (b.t || 0); });
      var prevLen = (S.dms[peerId] || []).length;
      S.dms[peerId] = arr;
      if (arr.length > prevLen && UI.dmId !== peerId) {
        var last = arr[arr.length - 1];
        if (last && last.from !== myId && !isBlockedEitherWay(last.from)) {
          S.unread[peerId] = (S.unread[peerId] || 0) + 1;
          var senderU = resolveLiveUser(last.from);
          pushNotification({ type: "dm", actorId: last.from, text: "\u0631\u0633\u0627\u0644\u0629 \u062c\u062f\u064a\u062f\u0629 \u0645\u0646 " + senderU.name });
          if (document.visibilityState === "visible") toast("\ud83d\udcac \u0631\u0633\u0627\u0644\u0629 \u062e\u0627\u0635\u0629 \u062c\u062f\u064a\u062f\u0629 \u0645\u0646 " + senderU.name);
        }
      }
      if (UI.dmId === peerId) markThreadMessagesRead(peerId);
      saveLocal();
      if (UI.page === "messages") renderMessages();
      if (UI.dmId === peerId) renderDM();
      renderTop();
    });
  }

  function extractRelationKeys(obj) {
    if (!obj || typeof obj !== "object") return [];
    return Object.keys(obj).filter(function (k) { return !!obj[k]; });
  }

  function attachRealtimeListeners(myId) {
    if (!cloud.on || !cloud.db || cloud.synced || UI.isGuest) return;
    cloud.synced = true;
    UI.loadingRooms = true;
    initializeMyWallet();

    onDb("wallet_balance", cloud.db.ref("economy/wallets/" + myId), "value", function (snap) {
      var w = snap.val() || {};
      var bal = typeof w === "object" ? Number(w.balance != null ? w.balance : (w.coins != null ? w.coins : 0)) : Number(w || 0);
      var sBonus = typeof w === "object" ? Number(w.senderBonusBalance || 0) : 0;
      var rReward = typeof w === "object" ? Number(w.recipientRewardBalance || 0) : 0;
      S.me.coins = Math.max(0, Number.isFinite(bal) ? bal : 0);
      S.me.senderBonusBalance = Math.max(0, Number.isFinite(sBonus) ? sBonus : 0);
      S.me.recipientRewardBalance = Math.max(0, Number.isFinite(rReward) ? rReward : 0);
      var dm = typeof w === "object" ? Number(w.diamonds || 0) : 0;
      S.me.diamonds = Math.max(0, Number.isFinite(dm) ? dm : 0);
      if ($("pf-wallet-diamonds")) $("pf-wallet-diamonds").textContent = fmtCoins(S.me.diamonds);
      saveLocal();
      renderTop();
      var totalSpendable = getTotalSpendableCoins();
      if ($("pf-wallet-coins")) $("pf-wallet-coins").textContent = fmtCoins(totalSpendable);
      if ($("pf-lucky-reward-bal")) $("pf-lucky-reward-bal").textContent = fmtCoins(S.me.recipientRewardBalance);
      if ($("room-wallet-balance")) $("room-wallet-balance").textContent = fmtCoins(totalSpendable);
      if (UI.page === "profile") renderProfile();
    });

    var topupLoaded = false;
    onDb("topups", cloud.db.ref("userTopups/" + myId), "value", function (snap) {
      var v = snap.val() || {};
      if (topupLoaded) Object.keys(v).forEach(function (id) {
        var was = S.topups && S.topups[id], now2 = v[id] || {};
        if (was && was.status === "pending" && now2.status === "approved") toast("✅ تم شحن " + fmtCoins(now2.coins) + " عملة في محفظتك");
        if (was && was.status === "pending" && now2.status === "rejected") toast("❌ تم رفض طلب الشحن — راجع الإدارة");
      });
      S.topups = v; topupLoaded = true;
    });
    onDb("frames", cloud.db.ref("profileFrames/catalog"), "value", function (snap) {
      S.frameCatalog = snap.val() || {};
      if (UI.page === "profile") renderFrameStore();
    });

    onDb("app", cloud.db.ref("app_settings"), "value", function (snap) {
      var st = snap.val() || {};
      S.appSettings = Object.assign({ luckyGiftsEnabled: false, allowCreateRoom: true, giftsEnabled: true }, st);
      var mBanner = $("maintenance-banner");
      if (mBanner) {
        if (st.maintenanceMode) {
          mBanner.textContent = st.maintenanceMessage || "\u0627\u0644\u062a\u0637\u0628\u064a\u0642 \u0642\u064a\u062f \u0627\u0644\u0635\u064a\u0627\u0646\u0629 \u062d\u0627\u0644\u064a\u0627\u064b";
          mBanner.classList.remove("hidden");
        } else {
          mBanner.classList.add("hidden");
        }
      }
      saveLocal();
    });

    startAdminConfigListeners();

    onDb("app", cloud.db.ref("luckyGifts/catalog"), "value", function (snap) {
      var val = snap.val();
      if (val && typeof val === "object") {
        var arr = Object.keys(val).map(function (k) { return Object.assign({ id: k }, val[k]); })
          .filter(function (x) { return x && x.active !== false; })
          .sort(function (a, b) { return Number(a.sortOrder || 99) - Number(b.sortOrder || 99); });
        if (arr.length) {
          S.luckyCatalog = arr;
          saveLocal();
        }
      }
    });

    try {
      var pubRef = cloud.db.ref("publicProfiles/" + myId);
      pubRef.child("online").onDisconnect().set(false);
      pubRef.update({ online: true, specialId: S.me.specialId || "" }).catch(function () { /* */ });
      var uRef = cloud.db.ref("users/" + myId);
      uRef.child("online").onDisconnect().set(false);
      uRef.update({ online: true }).catch(function () { /* */ });
    } catch (e) { /* */ }

    var giftsHandler = function (giftSnap) { applyRawGifts(giftSnap.val() || {}); };
    try {
      cloud.db.ref("gifts").on("value", giftsHandler, function () { pullGiftsFromServer(); });
      (listenersMap["app"] = listenersMap["app"] || []).push({ ref: cloud.db.ref("gifts"), ev: "value", fn: giftsHandler });
    } catch (e) { pullGiftsFromServer(); }
    setTimeout(function () { if (S && !(S.customGifts && S.customGifts.length)) pullGiftsFromServer(); }, 3500);
    try { attachGiftBanner(); } catch (e) { /* */ }

    onDb("app", cloud.db.ref("publicProfiles"), "value", function (ps) {
      var val = ps.val() || {};
      cloud.usersMap = val;
      S.users = Object.keys(val).filter(function (k) { return k !== S.me.id; }).map(function (k) {
        return Object.assign({ id: k }, val[k]);
      });
      saveLocal();
      scheduleRenderAll();
    });

    var myUserBase = cloud.db.ref("users/" + myId);

    onDb("app", myUserBase, "value", function (us) {
      var priv = us.val() || {};
      if (typeof priv.vip === "number") S.me.vip = priv.vip;
      if (typeof priv.vipExpiresAt === "number") S.me.vipExpiresAt = priv.vipExpiresAt;
      if (typeof priv.charm === "number") S.me.charm = Math.max(Number(S.me.charm || 0), priv.charm);
      if (typeof priv.xp === "number") S.me.xp = Math.max(Number(S.me.xp || 0), priv.xp);
      if (typeof priv.isAdmin === "boolean") S.me.isAdmin = priv.isAdmin;
      if (typeof priv.verified === "boolean") S.me.verified = priv.verified;
      if (typeof priv.specialId === "string" && /^\d{7}$/.test(priv.specialId.trim()) && Number(priv.specialId.trim()) >= CONFIG.initialSpecialIdNumber) {
        S.me.specialId = priv.specialId.trim();
      }
      if (priv.receivedGifts && typeof priv.receivedGifts === "object") S.me.receivedGifts = Object.assign({}, priv.receivedGifts);
      if (priv.receivedGiftLog && typeof priv.receivedGiftLog === "object") S.me.receivedGiftLog = Object.assign({}, priv.receivedGiftLog);
      saveLocal();
      scheduleRenderAll();
    });

    onDb("my_profile_frames", myUserBase.child("profileFrames"), "value", function (snap) {
      S.me.profileFrames = snap.val() || {};
      saveLocal();
      if (UI.page === "profile") renderProfile();
    });
    onDb("my_active_profile_frame", myUserBase.child("activeProfileFrame"), "value", function (snap) {
      S.me.activeProfileFrame = snap.val() || null;
      cloud.usersMap[myId] = Object.assign({}, cloud.usersMap[myId] || {}, { activeProfileFrame: S.me.activeProfileFrame });
      saveLocal(); scheduleRenderAll();
    });

    onDb("rel_followers", myUserBase.child("followers"), "value", function (snap) {
      var data = snap.val() || {};
      var prevFollowers = S.followersList || [];
      var newFollowers = extractRelationKeys(data);
      newFollowers.forEach(function (fId) {
        if (prevFollowers.indexOf(fId) < 0 && !isBlockedEitherWay(fId)) {
          pushNotification({ type: "follow", actorId: fId, text: "\u0628\u062f\u0623 " + resolveLiveUser(fId).name + " \u0628\u0645\u062a\u0627\u0628\u0639\u062a\u0643 \u2728" });
        }
      });
      S.relMeta.followers = data; S.followersList = newFollowers;
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("rel_following", myUserBase.child("following"), "value", function (snap) {
      var data = snap.val() || {};
      S.relMeta.following = data; S.follows = extractRelationKeys(data);
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("rel_friends", myUserBase.child("friends"), "value", function (snap) {
      var data = snap.val() || {};
      S.relMeta.friends = data; S.friends = extractRelationKeys(data);
      S.friends.forEach(function (fid) {
        if (!isBlockedEitherWay(fid)) {
          if (!S.dms[fid]) S.dms[fid] = [];
          attachDmThreadListener(myId, fid);
        }
      });
      if (UI.dmId && !isFriendWith(UI.dmId)) closeDM();
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("rel_req_in", myUserBase.child("friendRequestsReceived"), "value", function (snap) {
      var data = snap.val() || {};
      var prevReqs = S.requests || [];
      var newReqs = extractRelationKeys(data);
      newReqs.forEach(function (reqId) {
        if (prevReqs.indexOf(reqId) < 0 && !isBlockedEitherWay(reqId)) {
          pushNotification({ type: "friend_req", actorId: reqId, text: "\u0637\u0644\u0628 \u0635\u062f\u0627\u0642\u0629 \u062c\u062f\u064a\u062f \u0645\u0646 " + resolveLiveUser(reqId).name });
        }
      });
      S.relMeta.received = data; S.requests = newReqs;
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("rel_req_out", myUserBase.child("friendRequestsSent"), "value", function (snap) {
      var data = snap.val() || {};
      S.relMeta.sent = data; S.sentReq = extractRelationKeys(data);
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("rel_blocked", myUserBase.child("blockedUsers"), "value", function (snap) {
      var data = snap.val() || {};
      S.relMeta.blocked = data; S.blocked = extractRelationKeys(data);
      if (UI.dmId && isBlockedEitherWay(UI.dmId)) closeDM();
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("rel_blocked_by", myUserBase.child("blockedBy"), "value", function (snap) {
      var data = snap.val() || {};
      S.blockedBy = extractRelationKeys(data);
      if (UI.dmId && isBlockedEitherWay(UI.dmId)) closeDM();
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("app", cloud.db.ref("rooms"), "value", function (rs) {
      UI.loadingRooms = false; UI.roomsSynced = true;
      var val = rs.val() || {};
      var list = Object.keys(val).map(function (rid) { return normalizeRoom(rid, val[rid]); });
      S.rooms = dedupeRoomsList(list);
      syncGiftRankListeners(S.rooms);
      if (UI.roomId) {
        var cur = getRoom(UI.roomId);
        if (!cur || (Array.isArray(cur.bans) && cur.bans.indexOf(S.me.id) >= 0) || isBlockedEitherWay(cur.owner)) {
          leaveRoom(true);
        } else {
          syncMicHardwareState();
          reconcileRemoteAudio();
          syncRoomMusicPlayer(cur);
          renderRoom();
        }
      } else if (UI.floatingRoomId) {
        var fRoom = getRoom(UI.floatingRoomId);
        if (!fRoom) { UI.floatingRoomId = null; renderFloatingOrb(); }
        else { syncMicHardwareState(); reconcileRemoteAudio(); syncRoomMusicPlayer(fRoom); }
      }
      renderFloatingOrb();
      if (UI.page === "home") renderHome();
      else if (UI.page === "rooms") renderRooms();
      else if (UI.page === "friends") renderFriends();
    });

    onDb("app", cloud.db.ref("userDms/" + myId), "value", function (ds) {
      var threads = ds.val() || {};
      Object.keys(threads).forEach(function (peerId) {
        if (!threads[peerId]) return;
        if (!isBlockedEitherWay(peerId) && isFriendWith(peerId)) {
          if (!S.dms[peerId]) S.dms[peerId] = [];
          attachDmThreadListener(myId, peerId);
        }
      });
    });

    onDb("app", cloud.db.ref("banners"), "value", function (bs) {
      var bv = bs.val();
      if (Array.isArray(bv)) S.banners = bv.filter(Boolean);
      else if (bv && typeof bv === "object") S.banners = Object.keys(bv).map(function (k) { return bv[k]; }).filter(Boolean);
      saveLocal();
      renderHomeBanners();
    });
  }

  async function syncUserCloudProfile(targetId) {
    var myId = targetId;
    if (!myId) return;
    S.me.id = myId; S.me.num = uidToAgoraNum(myId);
    if (!cloud.on || !cloud.db || UI.isGuest) {
      await ensureSequentialSpecialId(myId);
      return;
    }
    try {
      var results = await Promise.all([
        cloud.db.ref("users/" + myId).once("value"),
        cloud.db.ref("publicProfiles/" + myId).once("value")
      ]);
      var priv = results[0].val() || {}, pub = results[1].val() || {};
      S.me = Object.assign({}, S.me, pub, priv, {
        id: myId, num: uidToAgoraNum(myId),
        name: (pub.name || priv.name || S.me.name || ""),
        email: (priv.email || S.me.email || ""),
        photo: (pub.photo || priv.photo || S.me.photo || ""),
        coverPhoto: (pub.coverPhoto || priv.coverPhoto || S.me.coverPhoto || ""),
        bio: (pub.bio || priv.bio || S.me.bio || ""),
        receivedGifts: Object.assign({}, priv.receivedGifts || pub.receivedGifts || {})
      });
      if (S.me.name && String(S.me.name).trim()) setOnboardDoneForUser(myId, false, true);
    } catch (e) { /* */ }
    await ensureSequentialSpecialId(myId);
    attachRealtimeListeners(myId);
  }

  async function handleAuthenticatedUser(gUser) {
    try {
      await handleAuthenticatedUserInner(gUser);
    } catch (err) {
      if (global.console) console.error("auth flow error:", err);
      try { UI.authReady = true; showAuthGate(false); scheduleRenderAll(); } catch (e2) { /* */ }
    } finally {
      hideSplash();
    }
  }

  async function handleAuthenticatedUserInner(gUser) {
    if (!gUser || !gUser.uid) return;
    setAuthError(""); setGuestSession(false); UI.googleUser = gUser;
    var uidVal = gUser.uid;
    loadUserLocalCache(uidVal, false);
    S.me.id = uidVal; S.me.num = uidToAgoraNum(uidVal);
    if (gUser.email) S.me.email = gUser.email;
    if (gUser.displayName && !S.me.name) S.me.name = clean(gUser.displayName);
    if (gUser.photoURL && !S.me.photo) S.me.photo = gUser.photoURL;

    await syncUserCloudProfile(uidVal);
    if (gUser.isAnonymous && (!S.me.name || !String(S.me.name).trim())) {
      UI.authReady = false;
      showAuthGate(true, "onboard");
      return;
    }
    if (!S.me.name || !String(S.me.name).trim()) {
      S.me.name = clean(gUser.displayName || (gUser.email ? gUser.email.split("@")[0] : "\u0645\u0633\u062a\u062e\u062f\u0645"));
    }
    setOnboardDoneForUser(uidVal, false, true);
    UI.authReady = true;
    showAuthGate(false);
    save();
    /* \u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u0629 \u062a\u0644\u0642\u0627\u0626\u064a\u0629 \u0644\u0644\u0645\u0633\u062a\u062e\u062f\u0645 \u0627\u0644\u062c\u062f\u064a\u062f \u0648\u062a\u0638\u0647\u0631 \u0644\u062c\u0645\u064a\u0639 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645\u064a\u0646 */
    ensureAutoPersonalRoom(uidVal, S.me.name);
    scheduleRenderAll();
    hideSplash();
  }

  async function signInWithGoogleApp() {
    setAuthError("");
    if (UI.authSigningIn) return;
    if (!cloud.on || !cloud.auth) initCloud();
    if (!cloud.on || !cloud.auth) {
      setAuthError("\u062a\u0639\u0630\u0631 \u062a\u0647\u064a\u0626\u0629 Firebase \u0641\u064a \u0627\u0644\u0635\u0641\u062d\u0629: " + (cloud.lastInitError || "\u062a\u062d\u0642\u0642 \u0645\u0646 \u062a\u062d\u0645\u064a\u0644 \u0633\u0643\u0631\u0628\u062a\u0627\u062a Firebase"));
      return;
    }

    UI.authSigningIn = true;
    var btn = $("google-login-btn");
    if (btn) { btn.disabled = true; btn.style.opacity = ".55"; }
    try {
      var provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      var res;
      var isNativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
      if (isNativeApp) {
        var FA = window.Capacitor.Plugins && window.Capacitor.Plugins.FirebaseAuthentication;
        if (!FA) throw { code: "native/no-plugin", message: "FirebaseAuthentication plugin missing" };
        var nres = await FA.signInWithGoogle({ skipNativeAuth: true });
        var idToken = nres && nres.credential && nres.credential.idToken;
        if (!idToken) throw { code: "native/no-token", message: "no idToken" };
        res = await cloud.auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(idToken));
      } else {
        res = await cloud.auth.signInWithPopup(provider);
      }
      if (res && res.user) await handleAuthenticatedUser(res.user);
    } catch (e) {
      var code = e && e.code ? e.code : "";
      if (code === "auth/popup-blocked" || code === "auth/popup-closed-by-user" || code === "auth/operation-not-supported-in-this-environment") {
        try {
          var providerRedir = new firebase.auth.GoogleAuthProvider();
          providerRedir.setCustomParameters({ prompt: "select_account" });
          await cloud.auth.signInWithRedirect(providerRedir);
          return;
        } catch (redirErr) { e = redirErr; code = redirErr && redirErr.code ? redirErr.code : code; }
      }
      setAuthError("\u062a\u0639\u0630\u0631 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0628\u062d\u0633\u0627\u0628 Google (" + (code || "error") + "): " + (e && e.message ? e.message : "\u062e\u0637\u0623"));
    } finally {
      UI.authSigningIn = false;
      if (btn) { btn.disabled = false; btn.style.opacity = ""; }
    }
  }

  async function startWithoutGoogle() {
    setAuthError("");
    if (UI.authSigningIn) return;
    if (!cloud.on || !cloud.auth) initCloud();
    UI.authSigningIn = true;
    var btn = $("guest-login-btn");
    if (btn) { btn.disabled = true; btn.textContent = "\u062c\u0627\u0631\u064a \u0628\u062f\u0621 \u0627\u0644\u062a\u0637\u0628\u064a\u0642..."; }
    try {
      if (cloud.on && cloud.auth) {
        var current = cloud.auth.currentUser;
        if (!current) await cloud.auth.signInAnonymously();
        else await handleAuthenticatedUser(current);
      } else {
        await signInAsGuest();
      }
    } catch (e) {
      await signInAsGuest();
    } finally {
      UI.authSigningIn = false;
      if (btn) { btn.disabled = false; btn.textContent = "\u0627\u0644\u062f\u062e\u0648\u0644 \u0643\u0632\u0627\u0626\u0631"; }
    }
  }

  async function signInAsGuest() {
    setAuthError(""); UI.googleUser = null; setGuestSession(true);
    var guestId = getOrCreateGuestId();
    loadUserLocalCache(guestId, true);
    S.me.id = guestId; S.me.num = uidToAgoraNum(guestId); S.me.specialId = formatSpecialId(CONFIG.initialSpecialIdNumber);
    hideSplash();
    if (isOnboardDoneForUser(guestId, true)) {
      UI.authReady = true; showAuthGate(false); saveLocal(); scheduleRenderAll();
      toast("\u062a\u0645 \u0627\u0644\u062f\u062e\u0648\u0644 \u0643\u0632\u0627\u0626\u0631");
    } else {
      showAuthGate(true, "onboard");
    }
  }

  async function signOutApp() {
    closeSheet();
    if (UI.roomId || UI.floatingRoomId) await leaveRoom(true);
    if (UI.dmId) closeDM();
    if (cloud.on && cloud.db && !UI.isGuest && S && S.me && S.me.id) {
      try {
        await cloud.db.ref("publicProfiles/" + S.me.id + "/online").set(false);
        await cloud.db.ref("users/" + S.me.id + "/online").set(false);
      } catch (e) { /* */ }
    }
    cleanupAllListeners();
    var prevId = S && S.me ? S.me.id : null, wasGuest = UI.isGuest;
    try {
      if (prevId) localStorage.removeItem(getUserStorageKey(prevId, wasGuest));
      if (wasGuest) localStorage.removeItem(CONFIG.guestSessionIdKey);
    } catch (e) { /* */ }
    UI.googleUser = null; UI.authReady = false; setGuestSession(false);
    resetInMemoryStateForSession("guest_session", false); renderAll();
    if (cloud.on && cloud.auth && cloud.auth.currentUser) {
      try { await cloud.auth.signOut(); } catch (e) { /* */ }
    }
    showAuthGate(true, "login");
    toast("\u062a\u0645 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062e\u0631\u0648\u062c \u0628\u0646\u062c\u0627\u062d");
  }

  function completeOnboarding() {
    var nameInput = $("ob-name"), ageInput = $("ob-age");
    var nm = clean((nameInput && nameInput.value) || "").trim();
    var ag = ageInput ? String(ageInput.value || "").trim() : "";
    if (!nm) { setOnboardError("\u0645\u0646 \u0641\u0636\u0644\u0643 \u0627\u0643\u062a\u0628 \u0627\u0633\u0645\u0643 \u0623\u0648\u0644\u0627\u064b"); toast("\u0645\u0646 \u0641\u0636\u0644\u0643 \u0627\u0643\u062a\u0628 \u0627\u0633\u0645\u0643 \u0623\u0648\u0644\u0627\u064b"); return; }
    setOnboardError("");
    S.me.name = nm; S.me.age = ag; S.me.gender = UI.onboardGender || "\u0630\u0643\u0631";
    if (UI.onboardPhoto) S.me.photo = UI.onboardPhoto;
    setOnboardDoneForUser(S.me.id, UI.isGuest, true);
    UI.authReady = true; showAuthGate(false);
    if (UI.isGuest) saveLocal();
    else {
      attachRealtimeListeners(S.me.id);
      save();
      ensureAutoPersonalRoom(S.me.id, nm);
    }
    scheduleRenderAll(); toast("\u062a\u0645 \u062d\u0641\u0638 \u0628\u064a\u0627\u0646\u0627\u062a\u0643 \u0648\u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u062a\u0643 \u0628\u0646\u062c\u0627\u062d \u2705");
  }

  function getRoom(id) {
    if (!id || !S || !Array.isArray(S.rooms)) return null;
    for (var i = 0; i < S.rooms.length; i++) if (S.rooms[i].id === id) return S.rooms[i];
    return null;
  }

  function findUserCurrentRoom(userId) {
    if (!userId || isBlockedEitherWay(userId) || !S || !Array.isArray(S.rooms)) return null;
    for (var i = 0; i < S.rooms.length; i++) if (inRoom(S.rooms[i], userId)) return S.rooms[i];
    return null;
  }

  async function verifyTargetAccountExists(otherId) {
    if (!isValidOtherUid(otherId)) return false;
    if (cloud.usersMap && cloud.usersMap[otherId]) return true;
    if (!cloud.on || !cloud.db) return (S.users || []).some(function (u) { return u.id === otherId; });
    try {
      var snap = await cloud.db.ref("publicProfiles/" + otherId + "/id").once("value");
      return !!snap.val();
    } catch (e) { return false; }
  }

  async function sendFriendRequest(otherId) {
    if (!isValidOtherUid(otherId)) { toast("\u0644\u0627 \u064a\u0645\u0643\u0646\u0643 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0635\u062f\u0627\u0642\u0629 \u0644\u0646\u0641\u0633\u0643"); return false; }
    if (isBlockedEitherWay(otherId)) { toast("\u0644\u0627 \u064a\u0645\u0643\u0646 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0635\u062f\u0627\u0642\u0629 \u0628\u0633\u0628\u0628 \u0648\u062c\u0648\u062f \u062d\u0638\u0631"); return false; }
    if (!allowActionRateLimit()) return false;
    var lockKey = "freq_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (isFriendWith(otherId)) { toast("\u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645 \u0635\u062f\u064a\u0642\u0643 \u0628\u0627\u0644\u0641\u0639\u0644"); return false; }
      if (hasSentFriendReq(otherId)) { toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629 \u0645\u0633\u0628\u0642\u0627\u064b"); return false; }
      if (hasReceivedFriendReq(otherId)) return await acceptFriendRequest(otherId);
      if (!ensureCloudReadyForWrite()) return false;
      var exists = await verifyTargetAccountExists(otherId);
      if (!exists) { toast("\u0647\u0630\u0627 \u0627\u0644\u062d\u0633\u0627\u0628 \u063a\u064a\u0631 \u0645\u0648\u062c\u0648\u062f"); return false; }
      var checks = await Promise.all([
        cloud.db.ref("users/" + otherId + "/blockedUsers/" + S.me.id).once("value"),
        cloud.db.ref("users/" + S.me.id + "/blockedUsers/" + otherId).once("value")
      ]);
      if (checks[0].val() || checks[1].val()) { toast("\u062a\u0639\u0630\u0631 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629 \u0644\u0648\u062c\u0648\u062f \u062d\u0638\u0631"); return false; }
      var ts = serverTs(), ups = {};
      ups["users/" + S.me.id + "/friendRequestsSent/" + otherId] = { uid: otherId, status: "pending", createdAt: ts };
      ups["users/" + otherId + "/friendRequestsReceived/" + S.me.id] = { uid: S.me.id, status: "pending", createdAt: ts };
      await cloud.db.ref().update(ups);
      if (S.sentReq.indexOf(otherId) < 0) S.sentReq.push(otherId);
      saveLocal(); scheduleRenderAll(); toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629 \u0628\u0646\u062c\u0627\u062d \u2705");
      return true;
    } catch (e) { toast("\u0641\u0634\u0644 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function cancelFriendRequest(otherId) {
    if (!isValidOtherUid(otherId)) return false;
    var lockKey = "freq_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ups = {};
      ups["users/" + S.me.id + "/friendRequestsSent/" + otherId] = null;
      ups["users/" + otherId + "/friendRequestsReceived/" + S.me.id] = null;
      await cloud.db.ref().update(ups);
      S.sentReq = (S.sentReq || []).filter(function (x) { return x !== otherId; });
      saveLocal(); scheduleRenderAll(); toast("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629");
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u0625\u0644\u063a\u0627\u0621 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function rejectFriendRequest(otherId) {
    if (!isValidOtherUid(otherId)) return false;
    var lockKey = "freq_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ups = {};
      ups["users/" + S.me.id + "/friendRequestsReceived/" + otherId] = null;
      ups["users/" + otherId + "/friendRequestsSent/" + S.me.id] = null;
      await cloud.db.ref().update(ups);
      S.requests = (S.requests || []).filter(function (x) { return x !== otherId; });
      saveLocal(); scheduleRenderAll(); toast("\u062a\u0645 \u0631\u0641\u0636 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629");
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u0631\u0641\u0636 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function acceptFriendRequest(otherId) {
    if (!isValidOtherUid(otherId)) return false;
    if (isBlockedEitherWay(otherId)) { toast("\u0644\u0627 \u064a\u0645\u0643\u0646 \u0642\u0628\u0648\u0644 \u0627\u0644\u0637\u0644\u0628 \u0644\u0648\u062c\u0648\u062f \u062d\u0638\u0631"); return false; }
    var lockKey = "freq_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var wasFriend = isFriendWith(otherId), ts = serverTs(), ups = {};
      ups["users/" + S.me.id + "/friends/" + otherId] = { uid: otherId, createdAt: ts };
      ups["users/" + otherId + "/friends/" + S.me.id] = { uid: S.me.id, createdAt: ts };
      ups["users/" + S.me.id + "/friendRequestsReceived/" + otherId] = null;
            ups["users/" + otherId + "/friendRequestsSent/" + S.me.id] = null;
      ups["users/" + otherId + "/friendRequestsReceived/" + S.me.id] = null;
      ups["userDms/" + S.me.id + "/" + otherId] = true;
      ups["userDms/" + otherId + "/" + S.me.id] = true;
      await cloud.db.ref().update(ups);
      if (S.friends.indexOf(otherId) < 0) S.friends.push(otherId);
      S.requests = (S.requests || []).filter(function (x) { return x !== otherId; });
      S.sentReq = (S.sentReq || []).filter(function (x) { return x !== otherId; });
      if (!Array.isArray(S.dms[otherId])) S.dms[otherId] = [];
      if (!wasFriend) {
        cloud.db.ref("dms/" + dmThreadId(S.me.id, otherId)).push({
          from: S.me.id, to: otherId, text: "\u0645\u0631\u062d\u0628\u0627\u064b \ud83d\udc4b \u062a\u0645 \u0642\u0628\u0648\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629.", status: "sent", read: false, t: now()
        }).catch(function () { /* */ });
      }
      attachDmThreadListener(S.me.id, otherId);
      updateProfileRelationshipCounts(); save(); scheduleRenderAll(); toast("\u062a\u0645 \u0642\u0628\u0648\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629 \u2705");
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u0642\u0628\u0648\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function removeFriend(otherId) {
    if (!isValidOtherUid(otherId)) return false;
    var lockKey = "freq_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ups = {};
      ups["users/" + S.me.id + "/friends/" + otherId] = null;
      ups["users/" + otherId + "/friends/" + S.me.id] = null;
      await cloud.db.ref().update(ups);
      S.friends = (S.friends || []).filter(function (x) { return x !== otherId; });
      if (UI.dmId === otherId) closeDM();
      updateProfileRelationshipCounts(); save(); scheduleRenderAll(); toast("\u062a\u0645\u062a \u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0635\u062f\u064a\u0642");
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0635\u062f\u064a\u0642"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function followUser(otherId) {
    if (!isValidOtherUid(otherId)) { toast("\u0644\u0627 \u064a\u0645\u0643\u0646\u0643 \u0645\u062a\u0627\u0628\u0639\u0629 \u062d\u0633\u0627\u0628\u0643"); return false; }
    if (isBlockedEitherWay(otherId)) { toast("\u0644\u0627 \u064a\u0645\u0643\u0646 \u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629 \u0644\u0648\u062c\u0648\u062f \u062d\u0638\u0631"); return false; }
    if (isFollowingUser(otherId)) { toast("\u0623\u0646\u062a \u062a\u062a\u0627\u0628\u0639 \u0647\u0630\u0627 \u0627\u0644\u062d\u0633\u0627\u0628 \u0628\u0627\u0644\u0641\u0639\u0644"); return true; }
    if (!allowActionRateLimit()) return false;
    var lockKey = "fol_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ts = serverTs(), ups = {};
      ups["users/" + S.me.id + "/following/" + otherId] = { uid: otherId, createdAt: ts };
      ups["users/" + otherId + "/followers/" + S.me.id] = { uid: S.me.id, createdAt: ts };
      await cloud.db.ref().update(ups);
      if (S.follows.indexOf(otherId) < 0) S.follows.push(otherId);
      updateProfileRelationshipCounts(); save(); scheduleRenderAll(); toast("\u062a\u0645\u062a \u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629 \u0628\u0646\u062c\u0627\u062d \u2705");
      return true;
    } catch (e) { toast("\u0641\u0634\u0644 \u062a\u0646\u0641\u064a\u0630 \u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function unfollowUser(otherId) {
    if (!isValidOtherUid(otherId) || !isFollowingUser(otherId)) return true;
    var lockKey = "fol_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ups = {};
      ups["users/" + S.me.id + "/following/" + otherId] = null;
      ups["users/" + otherId + "/followers/" + S.me.id] = null;
      await cloud.db.ref().update(ups);
      S.follows = (S.follows || []).filter(function (x) { return x !== otherId; });
      updateProfileRelationshipCounts(); save(); scheduleRenderAll(); toast("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629");
      return true;
    } catch (e) { toast("\u0641\u0634\u0644 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function toggleFollowUser(otherId) {
    return isFollowingUser(otherId) ? await unfollowUser(otherId) : await followUser(otherId);
  }

  async function blockUser(otherId) {
    if (!isValidOtherUid(otherId)) return false;
    if (hasBlockedUser(otherId)) return true;
    var lockKey = "blk_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ts = serverTs(), ups = {};
      ups["users/" + S.me.id + "/blockedUsers/" + otherId] = { uid: otherId, createdAt: ts };
      ups["users/" + otherId + "/blockedBy/" + S.me.id] = { uid: S.me.id, createdAt: ts };
      ups["users/" + S.me.id + "/friends/" + otherId] = null;
      ups["users/" + otherId + "/friends/" + S.me.id] = null;
      ups["users/" + S.me.id + "/following/" + otherId] = null;
      ups["users/" + otherId + "/followers/" + S.me.id] = null;
      ups["users/" + otherId + "/following/" + S.me.id] = null;
      ups["users/" + S.me.id + "/followers/" + otherId] = null;
      ups["users/" + S.me.id + "/friendRequestsSent/" + otherId] = null;
      ups["users/" + otherId + "/friendRequestsReceived/" + S.me.id] = null;
      ups["users/" + otherId + "/friendRequestsSent/" + S.me.id] = null;
      ups["users/" + S.me.id + "/friendRequestsReceived/" + otherId] = null;
      await cloud.db.ref().update(ups);
      if (S.blocked.indexOf(otherId) < 0) S.blocked.push(otherId);
      S.friends = (S.friends || []).filter(function (x) { return x !== otherId; });
      S.follows = (S.follows || []).filter(function (x) { return x !== otherId; });
      S.followersList = (S.followersList || []).filter(function (x) { return x !== otherId; });
      S.requests = (S.requests || []).filter(function (x) { return x !== otherId; });
      S.sentReq = (S.sentReq || []).filter(function (x) { return x !== otherId; });
      delete S.dms[otherId]; delete S.unread[otherId];
      var tid = dmThreadId(S.me.id, otherId);
      offDb("dm_" + tid);
      delete UI.activeDmListenerLimits[tid];
      if (UI.dmId === otherId) closeDM();
      updateProfileRelationshipCounts(); save(); scheduleRenderAll(); toast("\u062a\u0645 \u062d\u0638\u0631 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645 \ud83d\udeab");
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u062a\u0646\u0641\u064a\u0630 \u0627\u0644\u062d\u0638\u0631"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function unblockUser(otherId) {
    if (!isValidOtherUid(otherId) || !hasBlockedUser(otherId)) return true;
    var lockKey = "blk_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ups = {};
      ups["users/" + S.me.id + "/blockedUsers/" + otherId] = null;
      ups["users/" + otherId + "/blockedBy/" + S.me.id] = null;
      await cloud.db.ref().update(ups);
      S.blocked = (S.blocked || []).filter(function (x) { return x !== otherId; });
      updateProfileRelationshipCounts(); save(); scheduleRenderAll(); toast("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062d\u0638\u0631 \u2705");
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062d\u0638\u0631"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  function confirmBlockUserSheet(otherId, onDone) {
    var u = resolveLiveUser(otherId);
    openSheet(
      "<h3>\ud83d\udeab \u062a\u0623\u0643\u064a\u062f \u062d\u0638\u0631 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645</h3>" +
      "<div class='confirm-box'>\u0647\u0644 \u0623\u0646\u062a \u0645\u062a\u0623\u0643\u062f \u0645\u0646 \u062d\u0638\u0631 <b>" + esc(u.name) + "</b>\u061f \u0633\u064a\u062a\u0645 \u0625\u0646\u0647\u0627\u0621 \u0627\u0644\u0635\u062f\u0627\u0642\u0629 \u0648\u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629 \u0648\u0627\u0644\u0631\u0633\u0627\u0626\u0644 \u0628\u064a\u0646\u0643\u0645\u0627.</div>" +
      "<div style='display:flex;gap:8px'>" +
        "<button class='btn red' style='flex:1' id='confirm-blk-yes' type='button'>\u0646\u0639\u0645\u060c \u062d\u0638\u0631</button>" +
        "<button class='btn ghost' style='flex:1' id='confirm-blk-no' type='button'>\u0625\u0644\u063a\u0627\u0621</button>" +
      "</div>"
    );
    $("confirm-blk-yes").onclick = async function () {
      this.disabled = true;
      var ok = await blockUser(otherId);
      closeSheet();
      if (ok && typeof onDone === "function") onDone();
    };
    $("confirm-blk-no").onclick = closeSheet;
  }

  function confirmUnblockUserSheet(otherId, onDone) {
    var u = resolveLiveUser(otherId);
    openSheet(
      "<h3>\ud83d\udd13 \u062a\u0623\u0643\u064a\u062f \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062d\u0638\u0631</h3>" +
      "<div class='confirm-box' style='background:rgba(34,197,94,.12);border-color:rgba(34,197,94,.35)'>\u0647\u0644 \u0623\u0646\u062a \u0645\u062a\u0623\u0643\u062f \u0645\u0646 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062d\u0638\u0631 \u0639\u0646 <b>" + esc(u.name) + "</b>\u061f</div>" +
      "<div style='display:flex;gap:8px'>" +
        "<button class='btn ok' style='flex:1' id='confirm-unblk-yes' type='button'>\u0646\u0639\u0645\u060c \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062d\u0638\u0631</button>" +
        "<button class='btn ghost' style='flex:1' id='confirm-unblk-no' type='button'>\u062a\u0631\u0627\u062c\u0639</button>" +
      "</div>"
    );
    $("confirm-unblk-yes").onclick = async function () {
      this.disabled = true;
      var ok = await unblockUser(otherId);
      closeSheet();
      if (ok && typeof onDone === "function") onDone();
    };
    $("confirm-unblk-no").onclick = closeSheet;
  }

  function submitUserReport(targetId, reason) {
    if (!targetId || targetId === S.me.id) return;
    var u = resolveLiveUser(targetId);
    var rep = {
      id: uid(), reporterId: S.me.id, reporterName: S.me.name || "\u0645\u0633\u062a\u062e\u062f\u0645",
      targetId: targetId, targetName: u.name || "\u0645\u0633\u062a\u062e\u062f\u0645",
      reason: clean(reason || "\u0645\u062e\u0627\u0644\u0641\u0629 \u0642\u0648\u0627\u0639\u062f \u0627\u0644\u063a\u0631\u0641\u0629").trim(), status: "open", t: now()
    };
    S.reports.unshift(rep);
    if (cloud.on && cloud.db && !UI.isGuest) cloud.db.ref("reports/" + rep.id).set(rep).catch(function () { /* */ });
    saveLocal(); toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0628\u0644\u0627\u063a \u0644\u0644\u0645\u0631\u0627\u062c\u0639\u0629 \u2705");
  }

  function inviteFriendToRoom(friendId, targetRoomId) {
    var room = getRoom(targetRoomId || UI.roomId || UI.floatingRoomId);
    if (!room) { toast("\u0627\u062f\u062e\u0644 \u063a\u0631\u0641\u0629 \u0623\u0648\u0644\u0627\u064b \u0644\u0625\u0631\u0633\u0627\u0644 \u062f\u0639\u0648\u0629"); return; }
    var u = resolveLiveUser(friendId);
    if (isBlockedEitherWay(friendId) || !isFriendWith(friendId)) { toast("\u0627\u0644\u062f\u0639\u0648\u0629 \u0645\u062a\u0627\u062d\u0629 \u0644\u0644\u0623\u0635\u062f\u0642\u0627\u0621 \u0641\u0642\u0637"); return; }
    var payload = {
      from: S.me.id, to: friendId,
      text: "\ud83c\udf99\ufe0f \u064a\u062f\u0639\u0648\u0643 " + (S.me.name || "\u0635\u062f\u064a\u0642\u0643") + " \u0644\u0644\u0627\u0646\u0636\u0645\u0627\u0645 \u0625\u0644\u0649 \u063a\u0631\u0641\u0629 \u00ab" + room.name + "\u00bb",
      inviteRoomId: room.id, inviteRoomName: room.name, status: "sent", read: false, t: now()
    };
    if (!S.dms[friendId]) S.dms[friendId] = [];
    S.dms[friendId].push(payload);
    if (cloud.on && cloud.db && !UI.isGuest) {
      cloud.db.ref("dms/" + dmThreadId(S.me.id, friendId)).push(payload).catch(function () { /* */ });
      cloud.db.ref("userDms/" + S.me.id + "/" + friendId).set(true).catch(function () { /* */ });
      cloud.db.ref("userDms/" + friendId + "/" + S.me.id).set(true).catch(function () { /* */ });
    }
    pushRoomMsg(room, { sys: true, text: "\ud83d\udce9 \u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u062f\u0639\u0648\u0629 \u063a\u0631\u0641\u0629 \u0625\u0644\u0649 " + u.name });
    saveLocal(); toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u062f\u0639\u0648\u0629 \u0627\u0644\u063a\u0631\u0641\u0629 \u0625\u0644\u0649 " + u.name + " \u2705");
  }

  function avatarInnerHTML(u) {
    var photo = u && u.photo ? '<img class="avatar-photo" src="' + esc(u.photo) + '" alt="' + esc(u.name || "avatar") + '" loading="lazy" onerror="this.style.display=\'none\';" />' : '<span>' + esc(initials(u && u.name)) + '</span>';
    var f = u && u.activeProfileFrame;
    var validFrame = f && f.imageUrl && (!Number(f.expiresAt) || Number(f.expiresAt) > Date.now());
    return photo + (validFrame ? '<img class="profile-frame-overlay" src="' + esc(f.imageUrl) + '" alt="" aria-hidden="true" onload="rvFrameFit(this)" />' : '');
  }
  function avatarHTML(u, cls) {
    var vipCls = getEffectiveVip(u) > 0 ? " vip-ring" : "";
    var f = u && u.activeProfileFrame, hasFrame = !!(f && f.imageUrl && (!Number(f.expiresAt) || Number(f.expiresAt) > Date.now()));
    return '<div class="avatar ' + (cls || "") + vipCls + (hasFrame ? " has-profile-frame" : "") + '">' + avatarInnerHTML(u) + "</div>";
  }
  function setAvatarEl(el, u) {
    if (!el) return;
    el.classList.toggle("vip-ring", getEffectiveVip(u) > 0);
    var f = u && u.activeProfileFrame;
    el.classList.toggle("has-profile-frame", !!(f && f.imageUrl && (!Number(f.expiresAt) || Number(f.expiresAt) > Date.now())));
    el.innerHTML = avatarInnerHTML(u);
  }

  /* ===== الدول والأعلام ===== */
  var COUNTRIES = [
    ["WW","جميع العالم"],["EG","مصر"],["SA","السعودية"],["AE","الإمارات"],["KW","الكويت"],["QA","قطر"],["BH","البحرين"],["OM","عُمان"],
    ["JO","الأردن"],["LB","لبنان"],["SY","سوريا"],["IQ","العراق"],["PS","فلسطين"],["YE","اليمن"],["LY","ليبيا"],["TN","تونس"],
    ["DZ","الجزائر"],["MA","المغرب"],["SD","السودان"],["SO","الصومال"],["MR","موريتانيا"],["DJ","جيبوتي"],["KM","جزر القمر"],
    ["TR","تركيا"],["IR","إيران"],["PK","باكستان"],["IN","الهند"],["BD","بنغلاديش"],["AF","أفغانستان"],["ID","إندونيسيا"],["MY","ماليزيا"],
    ["US","أمريكا"],["CA","كندا"],["MX","المكسيك"],["BR","البرازيل"],["AR","الأرجنتين"],["CO","كولومبيا"],["CL","تشيلي"],
    ["GB","بريطانيا"],["FR","فرنسا"],["DE","ألمانيا"],["IT","إيطاليا"],["ES","إسبانيا"],["PT","البرتغال"],["NL","هولندا"],["BE","بلجيكا"],
    ["CH","سويسرا"],["AT","النمسا"],["SE","السويد"],["NO","النرويج"],["DK","الدنمارك"],["FI","فنلندا"],["IE","أيرلندا"],["GR","اليونان"],
    ["PL","بولندا"],["RO","رومانيا"],["UA","أوكرانيا"],["RU","روسيا"],["AL","ألبانيا"],["BA","البوسنة والهرسك"],
    ["CN","الصين"],["JP","اليابان"],["KR","كوريا الجنوبية"],["TH","تايلاند"],["VN","فيتنام"],["PH","الفلبين"],["SG","سنغافورة"],
    ["AU","أستراليا"],["NZ","نيوزيلندا"],["ZA","جنوب أفريقيا"],["NG","نيجيريا"],["KE","كينيا"],["ET","إثيوبيا"],["SN","السنغال"],
    ["GH","غانا"],["TZ","تنزانيا"],["UG","أوغندا"],["CM","الكاميرون"],["ML","مالي"],["NE","النيجر"],["TD","تشاد"],["CY","قبرص"]
  ];
  function countryName(code) {
    code = String(code || "WW").toUpperCase();
    for (var i = 0; i < COUNTRIES.length; i++) if (COUNTRIES[i][0] === code) return COUNTRIES[i][1];
    return "جميع العالم";
  }
  function flagEmoji(code) {
    code = String(code || "WW").toUpperCase();
    if (code === "WW" || !/^[A-Z]{2}$/.test(code)) return "\ud83c\udf0d";
    return String.fromCodePoint(0x1F1E6 + code.charCodeAt(0) - 65, 0x1F1E6 + code.charCodeAt(1) - 65);
  }
  function roomCountryCode(r) {
    var o = r && r.owner ? resolveLiveUser(r.owner) : null;
    return (o && o.country) || "WW";
  }

  function roomSqMediaHTML(r, insideCount) {
    var bg = COVERS[(r.color || 0) % COVERS.length], ic = COVER_ICONS[(r.icon || 0) % COVER_ICONS.length];
    var inner = r.roomPhoto ? '<img src="' + esc(r.roomPhoto) + '" alt="' + esc(r.name || "") + '" loading="lazy" />' : "<span>" + ic + "</span>";
    return '<div class="room-sq-media" style="background:' + bg + '">' +
      '<span class="room-sq-flag" title="' + esc(countryName(roomCountryCode(r))) + '">' + flagEmoji(roomCountryCode(r)) + '</span>' +
      '<span class="room-sq-live-pill">\ud83c\udfa7 ' + insideCount + "</span>" +
      (r.micApprovalMode ? '<span class="room-sq-mode-pill">\u270b \u0628\u0637\u0644\u0628</span>' : "") +
      (r.priv ? '<span class="room-sq-priv-pill">\ud83d\udd12 \u062e\u0627\u0635\u0629</span>' : "") + inner + "</div>";
  }

  function getRoomParticipantIds(room) {
    var seen = {}, ids = [];
    if (!room) return ids;
    (room.seats || []).forEach(function (s) { if (s && s.uid && !seen[s.uid]) { seen[s.uid] = true; ids.push(s.uid); } });
    (room.listeners || []).forEach(function (uidItem) { if (uidItem && !seen[uidItem]) { seen[uidItem] = true; ids.push(uidItem); } });
    return ids;
  }
  function count(room) { return getRoomParticipantIds(room).length; }
  function seatIndexOf(room, id) {
    if (!room || !Array.isArray(room.seats)) return -1;
    for (var i = 0; i < room.seats.length; i++) if (room.seats[i] && room.seats[i].uid === id) return i;
    return -1;
  }
  function inRoom(room, id) { return !!room && (seatIndexOf(room, id) >= 0 || (room.listeners || []).indexOf(id) >= 0); }
  function isRoomModOrOwner(room, userId) {
    if (!room || !userId) return false;
    if (room.owner === userId) return true;
    return Array.isArray(room.mods) && room.mods.indexOf(userId) >= 0;
  }

  function pushRoomMsg(room, msgObj) {
    if (!room) return;
    var m = Object.assign({ key: uid() }, msgObj, { t: now() });
    if (!cloud.on || !cloud.db || UI.isGuest) {
      if (!Array.isArray(room.msgs)) room.msgs = [];
      room.msgs.push(m); if (UI.roomId === room.id) renderRoomChat(); saveLocal(); return;
    }
    cloud.db.ref("rooms/" + room.id + "/msgs").transaction(function (cur) {
      var a = Array.isArray(cur) ? cur : (cur ? Object.keys(cur).map(function (k) { return cur[k]; }) : []);
      a.push(m); return a.slice(-100);
    }).catch(function () { toast("\u062a\u0639\u0630\u0631 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0631\u0633\u0627\u0644\u0629"); });
    if (!Array.isArray(room.msgs)) room.msgs = [];
    room.msgs = room.msgs.concat([m]).slice(-100);
    if (UI.roomId === room.id) renderRoomChat();
  }
  function openSheet(html) {
    var sh = $("sheet"), sc = $("scrim");
    if (!sh || !sc) return;
    sh.classList.remove("gift-sheet", "prof-sheet", "room-info-sheet");
    sh.innerHTML = '<div class="sheet-handle"></div>' + html;
    sh.classList.add("open"); sc.classList.add("open");
  }
  function closeSheet() {
    if ($("sheet")) $("sheet").classList.remove("open");
    if ($("scrim")) $("scrim").classList.remove("open");
  }

  /* ===== زر الرجوع: يقفل أعلى شاشة مفتوحة، ولا يخرج من التطبيق إلا من الرئيسية (ضغطتين) ===== */
  function handleBack() {
    var sh = $("sheet"), cup = $("gift-cup-page");
    if (sh && sh.classList.contains("open")) { closeSheet(); return true; }
    var upg = $("up-page"); if (upg && upg.classList.contains("open")) { closeUserProfile(); return true; }
    if (cup && cup.classList.contains("open")) { cup.classList.remove("open"); return true; }
    var usp = $("us-page"); if (usp && usp.classList.contains("open")) { closeUserSearch(); return true; }
    if (UI.dmId) { closeDM(); return true; }
    if (UI.roomId) { minimizeRoom(); return true; }
    if (UI.page && UI.page !== "home") { showPage("home"); return true; }
    return false;
  }
  var backInit = false, exitArmed = false, exitTimer = null;
  function initBackButton() {
    if (backInit) return; backInit = true;
    function armExit() {
      exitArmed = true; toast("اضغط رجوع مرة أخرى للخروج");
      clearTimeout(exitTimer); exitTimer = setTimeout(function () { exitArmed = false; if (!capApp) armSentinel(); }, 2200);
    }
    var capApp = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.App;
    if (capApp && capApp.addListener) {
      capApp.addListener("backButton", function () {
        if (handleBack()) return;
        if (exitArmed) { try { capApp.exitApp(); } catch (e) { /* */ } return; }
        armExit();
      });
      return;
    }
    /* بدون إضافة App: نحتفظ بخطوة تاريخ احتياطية دايمًا قدام المستخدم */
    function armSentinel() { try { history.pushState({ rv: "back" }, ""); } catch (e) { /* */ } }
    armSentinel();
    global.addEventListener("popstate", function () {
      if (handleBack()) { armSentinel(); return; }
      if (exitArmed) return;      /* الضغطة التانية: المتصفح بيخرج من التطبيق */
      armExit();
    });
    global.__armSentinel = armSentinel;
  }

  function showPage(p) {
    UI.page = p;
    var pages = document.querySelectorAll(".page");
    for (var i = 0; i < pages.length; i++) pages[i].classList.toggle("active", pages[i].id === "page-" + p);
    var nb = document.querySelectorAll(".navbtn");
    for (var j = 0; j < nb.length; j++) nb[j].classList.toggle("active", nb[j].getAttribute("data-page") === p);
    var appEl = $("app"); if (appEl) appEl.classList.toggle("home-bg", p === "home");
    window.scrollTo(0, 0);
    pfScrollUntil = 0;
    renderCurrentPage();
  }

  function setTabs(boxId, attr, val) {
    var t = document.querySelectorAll("#" + boxId + " .tab");
    for (var i = 0; i < t.length; i++) t[i].classList.toggle("active", t[i].getAttribute(attr) === val);
  }

  function renderTop() {
    if (!S) return;
    setAvatarEl($("avatar-top"), S.me);
    var pill = $("session-mode-pill");
    if (pill) { var isG = !!(UI.isGuest || (UI.googleUser && UI.googleUser.isAnonymous)); pill.textContent = isG ? "زائر" : "عضو"; pill.classList.toggle("guest", isG); }
    var unread = (S.notifs || []).filter(function (n) { return n && !n.read; }).length;
    var b = $("notif-badge");
    if (b) { b.textContent = unread; b.classList.toggle("hidden", !unread); }
    var mb = $("msg-badge"), tot = 0;
    Object.keys(S.unread || {}).forEach(function (k) { tot += Number(S.unread[k]) || 0; });
    if (mb) { mb.textContent = tot; mb.classList.toggle("hidden", !tot); }
    var fb = $("friends-badge");
    if (fb) { fb.textContent = (S.requests || []).length; fb.classList.toggle("hidden", !(S.requests || []).length); }
  }

  function roomCardHTML(r) {
    return '<div class="room-sq" data-room="' + esc(r.id) + '">' + roomSqMediaHTML(r, count(r)) +
      '<div class="room-sq-name">' + esc(r.name || "\u063a\u0631\u0641\u0629") + "</div></div>";
  }
  function bindRoomCards(box) {
    var cs = box.querySelectorAll("[data-room]");
    for (var i = 0; i < cs.length; i++) cs[i].onclick = function () { openRoom(this.getAttribute("data-room")); };
  }
  function fillRooms(boxId, list) {
    var box = $(boxId);
    if (!box) return;
    box.innerHTML = list.length ? list.map(roomCardHTML).join("") : '<div class="gift-showcase-empty">\u0644\u0627 \u062a\u0648\u062c\u062f \u063a\u0631\u0641 \u062d\u0627\u0644\u064a\u0627\u064b</div>';
    bindRoomCards(box);
  }

  var bannerTimer = null;
  function renderHomeBanners() {
    var box = $("top-banners");
    if (!box) return;
    var list = ((S && S.banners) || []).map(function (b) {
      if (typeof b === "string") return { img: b, link: "", title: "" };
      return { img: b.image || b.img || b.url || "", link: b.link || b.href || "", title: b.title || "" };
    }).filter(function (b) { return /^https?:\/\//i.test(b.img) || /^data:image\//i.test(b.img); });
    if (bannerTimer) { clearInterval(bannerTimer); bannerTimer = null; }
    if (!list.length) { box.classList.add("hidden"); box.innerHTML = ""; return; }
    box.classList.remove("hidden");
    box.innerHTML = '<div class="tb-track">' + list.map(function (b, i) {
      return '<div class="tb-slide" data-i="' + i + '"><img src="' + esc(b.img) + '" alt="' + esc(b.title) + '" /></div>';
    }).join("") + '</div>' +
      (list.length > 1 ? '<div class="tb-dots">' + list.map(function (_, i) { return "<i" + (i === 0 ? ' class="on"' : "") + "></i>"; }).join("") + "</div>" : "");
    var track = box.querySelector(".tb-track"), dots = box.querySelectorAll(".tb-dots i");
    function sign() { return global.getComputedStyle(track).direction === "rtl" ? -1 : 1; }
    function cur() { return Math.max(0, Math.min(list.length - 1, Math.round(Math.abs(track.scrollLeft) / ((track.clientWidth + 10) || 1)))); }
    track.onscroll = function () { var c = cur(); for (var k = 0; k < dots.length; k++) dots[k].classList.toggle("on", k === c); };
    track.onclick = function (e) {
      var sl = e.target.closest(".tb-slide"); if (!sl) return;
      var b = list[Number(sl.getAttribute("data-i"))];
      if (b && /^https?:\/\//i.test(b.link)) global.open(b.link, "_blank", "noopener");
    };
    if (list.length > 1) bannerTimer = setInterval(function () {
      var n = (cur() + 1) % list.length;
      try { track.scrollTo({ left: sign() * n * (track.clientWidth + 10), behavior: "smooth" }); } catch (e) { /* */ }
    }, 4500);
  }

  function renderHome() {
    if (!S) return;
    var q = (UI.query || "").trim().toLowerCase();
    var list = (S.rooms || []).filter(function (r) { return !r.priv; });
    if (q) list = list.filter(function (r) { return String(r.name || "").toLowerCase().indexOf(q) >= 0 || String(r.id).toLowerCase().indexOf(q) >= 0; });
    if (UI.filter === "popular") list = list.slice().sort(function (a, b) { return count(b) - count(a); });
    else if (UI.filter === "new") list = list.slice().sort(function (a, b) { return (b.created || b.t || 0) - (a.created || a.t || 0); });
    else if (UI.filter === "friends") list = list.filter(function (r) { return isFriendWith(r.owner) || getRoomParticipantIds(r).some(isFriendWith); });
    else if (UI.filter === "vip") list = list.filter(function (r) { return r.vip || r.cat === "vip"; });
    else if (UI.filter === "games") list = list.filter(function (r) { return r.cat === "games"; });
    fillRooms("home-rooms", list);
    updateMyRoomCard();
    renderHomeBanners();
  }

  function renderRooms() {
    if (!S) return;
    var me = S.me.id;
    var list = (S.rooms || []).filter(function (r) {
      return UI.rfilter === "mine" ? (r.owner === me || (r.mods || []).indexOf(me) >= 0) : !r.priv;
    });
    fillRooms("rooms-list", list);
    updateMyRoomCard();
  }

  function personRow(id, extra) {
    var u = resolveLiveUser(id);
    return '<div class="glass" data-user="' + esc(id) + '" style="display:flex;align-items:center;gap:10px;padding:10px;margin-bottom:8px;cursor:pointer">' +
      avatarHTML(u, "") + '<div style="flex:1;min-width:0"><b>' + esc(u.name) + '</b><div class="meta">' + (extra || "") + "</div></div></div>";
  }
  function relId(x) { return x && typeof x === "object" ? x.id || x.uid : x; }

  function renderFriends() {
    if (!S) return;
    var box = $("friends-list"); if (!box) return;
    $("find-box").classList.toggle("hidden", UI.ftab !== "find");
    var ids = [];
    if (UI.ftab === "friends") ids = (S.friends || []).map(relId);
    else if (UI.ftab === "requests") ids = (S.requests || []).map(relId);
    else if (UI.ftab === "sent") ids = (S.sentReq || []).map(relId);
    else {
      var q = (UI.findQ || "").trim().toLowerCase();
      var all = Object.keys(cloud.usersMap || {}).filter(function (k) { return k !== S.me.id; });
      ids = q ? all.filter(function (k) { var u = resolveLiveUser(k); return String(u.name || "").toLowerCase().indexOf(q) >= 0 || String(u.specialId || "") === q; }).slice(0, 30) : [];
    }
    $("req-count").textContent = (S.requests || []).length ? "(" + S.requests.length + ")" : "";
    $("sent-count").textContent = (S.sentReq || []).length ? "(" + S.sentReq.length + ")" : "";
    box.innerHTML = ids.length ? ids.map(function (id) { return personRow(id, ""); }).join("") : '<div class="gift-showcase-empty">\u0644\u0627 \u064a\u0648\u062c\u062f \u0634\u064a\u0621 \u0647\u0646\u0627 \u0628\u0639\u062f</div>';
    var rows = box.querySelectorAll("[data-user]");
    for (var i = 0; i < rows.length; i++) rows[i].onclick = function () {
      var id = this.getAttribute("data-user");
      if (isFriendWith(id)) openDM(id); else showUserSheet(id);
    };
  }


  /* ===== الملف الشخصي لأي مستخدم + حائط الهدايا ===== */
  function ensureUserPageStyle() {
    if ($("up-style")) return;
    var st = document.createElement("style"); st.id = "up-style";
    st.textContent =
      "#up-page{position:fixed;inset:0;z-index:245;background:var(--bg,#070910);color:var(--text,#fff);display:none;flex-direction:column;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-bottom:calc(24px + var(--safe-bot,0px))}" +
      "#up-page.open{display:flex}" +
      ".up-hero{position:relative;padding:calc(14px + var(--safe-top,0px)) 16px 18px;background:linear-gradient(160deg,var(--brand,#7c3aed),var(--brand-2,#db2777));background-size:cover;background-position:center}" +
      ".up-hero::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.15),rgba(0,0,0,.55));pointer-events:none}" +
      ".up-hero>*{position:relative;z-index:1}" +
      ".up-bar{display:flex;align-items:center;justify-content:space-between}" +
      ".up-x{width:38px;height:38px;border-radius:50%;border:0;background:rgba(0,0,0,.35);color:#fff;font-size:18px;font-weight:800}" +
      ".up-who{display:flex;align-items:center;gap:14px;margin-top:14px}" +
      ".up-who .avatar{width:84px;height:84px;border-radius:50%;font-size:26px;flex:0 0 auto}" +
      ".up-nm{font-size:21px;font-weight:900;display:flex;align-items:center;gap:6px;flex-wrap:wrap}" +
      ".up-id{display:inline-flex;align-items:center;gap:5px;margin-top:6px;border:0;border-radius:999px;padding:4px 10px;background:rgba(0,0,0,.35);color:#fff;font:inherit;font-size:12.5px;font-weight:700}" +
      ".up-badges{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}" +
      ".up-b{border-radius:999px;padding:4px 10px;font-size:12px;font-weight:800;background:rgba(255,255,255,.2);color:#fff;backdrop-filter:blur(4px)}" +
      ".up-b.ad{background:#2563eb}.up-b.vip{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#3b2300}.up-b.vf{background:#10b981}" +
      ".up-bio{margin:14px 16px 0;font-size:14px;line-height:1.7;color:var(--muted,#9aa3b5)}" +
      ".up-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 16px 0}" +
      ".up-st{border-radius:14px;background:var(--card-2,#192034);border:1px solid var(--line,rgba(255,255,255,.08));padding:11px 4px;text-align:center}" +
      ".up-st b{display:block;font-size:18px}.up-st span{font-size:12px;color:var(--muted,#9aa3b5)}" +
      ".up-wal{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 16px 0}" +
      ".up-wc{border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:4px;font-weight:800}" +
      ".up-wc b{font-size:26px}.up-wc span{font-size:13px;opacity:.85}" +
      ".up-wc.c{background:linear-gradient(135deg,#fde68a,#f59e0b);color:#3b2300}.up-wc.d{background:linear-gradient(135deg,#a7f3d0,#38bdf8);color:#04283a}" +
      ".up-act{display:flex;gap:8px;margin:14px 16px 0}" +
      ".up-act button{flex:1;border:0;border-radius:14px;padding:12px 6px;font:inherit;font-size:14px;font-weight:800;color:#fff;background:var(--card-2,#192034)}" +
      ".up-act button.pri{background:linear-gradient(135deg,var(--brand,#7c3aed),var(--brand-2,#db2777))}" +
      ".up-sec{display:flex;align-items:center;justify-content:space-between;margin:20px 16px 10px}" +
      ".up-sec h3{margin:0;font-size:17px}.up-cnt{border-radius:999px;padding:3px 10px;font-size:12px;font-weight:800;background:rgba(251,191,36,.18);color:#fbbf24}" +
      ".up-wall{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 12px}" +
      ".up-g{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 4px 8px;border-radius:14px;background:var(--card-2,#192034);border:1px solid var(--line,rgba(255,255,255,.08));text-align:center}" +
      ".up-g .q{position:absolute;top:5px;left:5px;border-radius:999px;padding:1px 7px;font-size:11px;font-weight:900;background:#ef4444;color:#fff}" +
      ".up-g .e{height:54px;display:flex;align-items:center;justify-content:center;font-size:38px;line-height:1}.up-g .e img{max-width:58px;max-height:54px;object-fit:contain}" +
      ".up-g .n{font-size:12px;font-weight:700;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".up-empty{grid-column:1/-1;text-align:center;color:var(--muted,#9aa3b5);padding:30px 0;font-size:14px}";
    document.head.appendChild(st);
  }

  function getGiftWallItems(u) {
    var rg = u && u.receivedGifts && typeof u.receivedGifts === "object" ? u.receivedGifts : {}, maps = getGiftMaps();
    return Object.keys(rg).map(function (k) {
      var v = rg[k], isObj = v && typeof v === "object";
      var cnt = isObj ? Number(v.count || v.qty || v.n || 0) : Number(v || 0);
      var g = maps.byId[k] || maps.byEmoji[k] || (isObj ? v : null) || {};
      return { e: g.e || g.emoji || "🎁", n: g.n || g.name || "", image: g.image || "", c: cnt, p: Number(g.p) || 0 };
    }).filter(function (x) { return x.c > 0; }).sort(function (a, b) { return (b.p * b.c) - (a.p * a.c) || b.c - a.c; });
  }

  function closeUserProfile() {
    var pg = $("up-page"); if (pg) pg.classList.remove("open");
    UI.upId = null;
  }

  function openUserProfile(id) {
    if (!S || !S.me || !id) return;
    ensureUserPageStyle();
    var pg = $("up-page");
    if (!pg) { pg = document.createElement("div"); pg.id = "up-page"; document.body.appendChild(pg); }
    var me = S.me.id, mine = id === me, u = resolveLiveUser(id), r = UI.roomId ? getRoom(UI.roomId) : null;
    UI.upId = id;
    var cov = /^(https?:|data:image\/)/.test(String(u.coverPhoto || "")) ? " style='background-image:url(\"" + esc(u.coverPhoto) + "\")'" : "";
    var lvl = computeLevelFromXp(u.xp || 0), ch = getCharmLevel(u.charm || 0), vip = getEffectiveVip(u);
    var badges = "";
    if (u.isAdmin) badges += "<span class='up-b ad'>🛡️ Admin</span>";
    if (u.verified) badges += "<span class='up-b vf'>✓ موثق</span>";
    if (vip) badges += "<span class='up-b vip'>VIP " + vip + " 👑</span>";
    badges += "<span class='up-b'>" + lvl + " ⭐ مستوى</span><span class='up-b'>" + ch + " 💎 جاذبية</span>";
    var ga = [u.gender, u.age].filter(Boolean).join(" • "); if (ga) badges += "<span class='up-b'>" + esc(ga) + "</span>";

    var items = getGiftWallItems(u), total = 0; items.forEach(function (x) { total += x.c; });
    var canGift = !!(r && inRoom(r, id) && (mine || !isBlockedEitherWay(id)));
    var html =
      "<div class='up-hero'" + cov + ">" +
        "<div class='up-bar'><button type='button' class='up-x' id='up-close'>→</button><span></span></div>" +
        "<div class='up-who'>" + avatarHTML(u, "") +
          "<div style='min-width:0'><div class='up-nm'>" + esc(u.name) + (mine ? " <small style='opacity:.8;font-size:13px'>(أنا)</small>" : "") + "</div>" +
          idFrameHTML("up-copy", u.specialId) + "</div></div>" +
        "<div class='up-badges'>" + badges + "</div>" +
      "</div>" +
      (u.bio ? "<div class='up-bio'>" + esc(u.bio) + "</div>" : "") +
      "<div class='up-stats'><div class='up-st'><b>" + Number(u.followersCount || 0) + "</b><span>المتابعون</span></div>" +
        "<div class='up-st'><b>" + Number(u.followingCount || 0) + "</b><span>أتابع</span></div>" +
        "<div class='up-st'><b>" + Number(u.friendsCount || 0) + "</b><span>الأصدقاء</span></div></div>" +
      (mine ? "<div class='up-wal'><div class='up-wc c'><span>🪙 عملاتي</span><b>" + fmtCoins(getTotalSpendableCoins()) + "</b></div>" +
        "<div class='up-wc d'><span>💎 الماسات</span><b>" + fmtCoins(Math.floor(Number(S.me.diamonds || 0))) + "</b></div></div>" : "") +
      "<div class='up-act'>" +
        (canGift ? "<button type='button' class='pri' id='up-gift'>🎁 " + (mine ? "هدية لنفسي" : "إرسال هدية") + "</button>" : "") +
        (!mine && isFriendWith(id) ? "<button type='button' id='up-dm'>💬 مراسلة</button>" : "") +
        "<button type='button' id='up-more'>⋯ المزيد</button></div>" +
      "<div class='up-sec'><h3>🎁 حائط الهدايا</h3><span class='up-cnt'>" + total + " هدية</span></div>" +
      "<div class='up-wall'>" + (items.length ? items.map(function (x) {
        return "<div class='up-g'><span class='q'>x" + x.c + "</span><div class='e'>" + (x.image ? "<img src='" + esc(x.image) + "' alt=''>" : esc(x.e)) + "</div><div class='n'>" + esc(x.n) + "</div></div>";
      }).join("") : "<div class='up-empty'>" + (mine ? "لم تستلم هدايا بعد" : "لم يستلم هدايا بعد") + "</div>") + "</div>";
    pg.innerHTML = html; pg.scrollTop = 0; pg.classList.add("open");

    function h(bid, fn) { var el = $(bid); if (el) el.onclick = fn; }
    h("up-close", closeUserProfile);
    h("up-copy", function () { try { navigator.clipboard.writeText(String(u.specialId || "")); toast("تم نسخ الـ ID"); } catch (e) { /* */ } });
    h("up-gift", function () { UI.giftTarget = id; setTimeout(giftSheet, 30); });
    h("up-dm", function () { closeUserProfile(); openDM(id); });
    h("up-more", function () { showUserSheet(id); });
  }

  /* تصميم الـ ID (إطار ملكي) — بيظهر لكل المستخدمين في حسابي وفي بروفايل الغرفة */
  var ID_FRAME_URL = "https://res.cloudinary.com/plxoihz0/image/upload/v1796013486/royal-frame-512.png";
  function idFrameHTML(btnId, specialId) {
    return "<button type='button' class='idf' id='" + btnId + "' title='نسخ ID'><img class='idf-img' src='" + ID_FRAME_URL + "' alt='' onerror=\"this.style.display='none';this.parentNode.classList.add('noimg')\">" +
      "<span class='idf-tx'>ID: " + esc(specialId || "—") + " 📋</span></button>";
  }
  function showUserSheet(id, seatIdx) {
    var u = resolveLiveUser(id), me = S.me.id, r = UI.roomId ? getRoom(UI.roomId) : null;
    var mine = id === me, mod = !!(r && isRoomModOrOwner(r, me));
    var si = r ? (seatIdx != null ? seatIdx : seatIndexOf(r, id)) : -1;
    var seat = r && si >= 0 ? r.seats[si] : null;
    var lvl = computeLevelFromXp(u.xp), ch = getCharmLevel(u.charm), vip = getEffectiveVip(u);
    var rel = mine ? null : getRelationshipStatus(id);
    var blockedByThem = !!(rel && rel.state === "blocked_by_them"), blockedByMe = !!(rel && rel.state === "blocked_by_me");
    var canMod = !!(r && mod && !mine && id !== r.owner);
    var isOwnerU = !!(r && r.owner === id), isModU = !!(r && !isOwnerU && Array.isArray(r.mods) && r.mods.indexOf(id) >= 0);
    function circ(bid, ico, label, cls) { return "<button id='" + bid + "' type='button' class='rpf-circ " + (cls || "") + "'><i>" + ico + "</i><span>" + label + "</span></button>"; }
    function chip(bid, ico, label, cls) { return "<button id='" + bid + "' type='button' class='rpf-chip " + (cls || "") + "'>" + ico + " " + label + "</button>"; }
    var canInteract = !mine && !blockedByMe && !blockedByThem;
    /* الصف الأساسي (من اليمين لليسار): @ ، محادثة/صديق ، هدية ، متابعة */
    var actions = "";
    if (r && !mine && inRoom(r, id)) actions += circ("us-mention", "@", "@Ta", "c-at");
    if (canInteract) {
      if (rel.state === "friends") actions += circ("us-dm", "💬", "محادثة", "c-chat");
      else if (rel.state === "request_sent") actions += circ("us-cancelreq", "⏳", "إلغاء الطلب", "c-chat");
      else if (rel.state === "request_received") actions += circ("us-accept", "✅", "قبول", "c-ok") + circ("us-reject", "✖️", "رفض", "c-no");
      else actions += circ("us-addfriend", "➕", "إضافة", "c-chat");
    }
    if (r && (mine || (!blockedByMe && !blockedByThem)) && (mine || inRoom(r, id))) actions += circ("us-gift", "🎁", "هدية", "c-gift");
    if (canInteract) actions += "<button id='us-follow' type='button' class='rpf-follow" + (rel.following ? " on" : "") + "'>" + (rel.following ? "✓ تتابعه" : "+ متابعة") + "</button>";
    else if (mine && seat) actions += "<button id='us-leave' type='button' class='rpf-follow'>⬇️ نزول من المايك</button>";
    /* الإجراءات الثانوية */
    var sec = "";
    if (!UI.upId) sec += chip("us-profile", "👤", "الملف الشخصي");
    if (canInteract && rel.state === "friends") sec += chip("us-unfriend", "💔", "إزالة صديق");
    if (canMod && seat) sec += chip("us-mute", seat.muted ? "🔊" : "🔇", seat.muted ? "فك الكتم" : "كتم") + chip("us-kick", "⬇️", "إنزال");
    if (canMod) sec += chip("us-ban", "⛔", "حظر من الغرفة", "danger");
    if (!mine) {
      if (blockedByMe) sec += chip("us-unblk", "🔓", "إلغاء الحظر");
      else if (!blockedByThem) sec += chip("us-blk", "🚫", "حظر", "danger");
    }
    var roleChips = (isOwnerU ? "<span class='rpf-role o'>👑 مالك الغرفة</span>" : "") + (isModU ? "<span class='rpf-role m'>🛡️ مشرف</span>" : "") + (seat ? "<span class='rpf-role s'>🎙️ على المقعد " + (si + 1) + "</span>" : "");
    openSheet("<div class='rpf'>" +
      "<div class='rpf-hero'>" +
        (!mine ? "<button id='us-report' type='button' class='rpf-report'>🚩 إبلاغ</button>" : "") +
        "<div class='rpf-av'>" + avatarHTML(u, "lg") + "</div>" +
        "<div class='rpf-name'>" + esc(u.name) + (mine ? " <small>(أنا)</small>" : "") + "</div>" +
        idFrameHTML("us-copy", u.specialId) +
        (roleChips ? "<div class='rpf-roles'>" + roleChips + "</div>" : "") +
      "</div>" +
      "<div class='rpf-stats'>" +
        "<div class='rpf-stat s1'><b>" + lvl + "</b><span>⭐ المستوى</span></div>" +
        "<div class='rpf-stat s2'><b>" + ch + "</b><span>💎 الجاذبية</span></div>" +
        "<div class='rpf-stat s3'><b>" + (vip ? vip : "—") + "</b><span>👑 VIP</span></div>" +
      "</div>" +
      (u.bio ? "<div class='rpf-bio'>" + esc(u.bio) + "</div>" : "") +
      (sec ? "<div class='rpf-sec'>" + sec + "</div>" : "") +
      (actions ? "<div class='rpf-actions'>" + actions + "</div>" : "") +
    "</div>");
    $("sheet").classList.add("prof-sheet");
    function h(bid, fn) { var el = $(bid); if (el) el.onclick = fn; }
    h("us-mention", function () { closeSheet(); var d = $("room-dock-input"), inp = $("room-input"); if (!d || !inp) return; d.style.display = "flex"; inp.value = "@" + (u.name || "") + " " + inp.value; setTimeout(function () { inp.focus(); }, 60); });
    h("us-copy", function () { try { navigator.clipboard.writeText(String(u.specialId || "")); toast("تم نسخ الـ ID"); } catch (e) { /* */ } });
    h("us-profile", function () { closeSheet(); setTimeout(function () { openUserProfile(id); }, 40); });
    h("us-gift", function () { UI.giftTarget = id; closeSheet(); setTimeout(giftSheet, 60); });
    h("us-dm", function () { closeSheet(); openDM(id); });
    h("us-unfriend", function () { if (global.confirm("إزالة " + u.name + " من الأصدقاء؟")) { closeSheet(); removeFriend(id); } });
    h("us-cancelreq", function () { closeSheet(); cancelFriendRequest(id); });
    h("us-accept", function () { closeSheet(); acceptFriendRequest(id); });
    h("us-reject", function () { closeSheet(); rejectFriendRequest(id); });
    h("us-addfriend", function () { closeSheet(); sendFriendRequest(id); });
    h("us-follow", function () { closeSheet(); toggleFollowUser(id); });
    h("us-leave", function () { closeSheet(); leaveSeat(); });
    h("us-mute", function () { closeSheet(); roomRef(r.id).child("seats/" + si + "/muted").set(!seat.muted); });
    h("us-kick", function () { closeSheet(); roomRef(r.id).child("seats/" + si).update({ uid: null, muted: false }).then(function () { roomRef(r.id).child("seats/" + si + "/selfMuted").set(null).catch(function () { /* */ }); }); });
    h("us-ban", function () {
      if (!global.confirm("حظر " + u.name + " من هذه الغرفة؟")) return;
      closeSheet();
      if (!ensureCloudReadyForWrite()) return;
      var ups = {};
      ups["rooms/" + r.id + "/bans/" + id] = true;
      ups["rooms/" + r.id + "/listeners/" + id] = null;
      if (si >= 0) { ups["rooms/" + r.id + "/seats/" + si + "/uid"] = null; ups["rooms/" + r.id + "/seats/" + si + "/muted"] = false; }
      cloud.db.ref().update(ups).then(function () { toast("تم حظر المستخدم من الغرفة"); }).catch(function () { toast("تعذر تنفيذ الحظر"); });
    });
    h("us-report", function () {
      var reason = global.prompt("سبب البلاغ:", "مخالفة قواعد الغرفة");
      if (reason === null) return;
      closeSheet(); submitUserReport(id, reason);
    });
    h("us-blk", function () { confirmBlockUserSheet(id, renderCurrentPage); });
    h("us-unblk", function () { confirmUnblockUserSheet(id, renderCurrentPage); });
  }

  function renderMessages() {
    var box = $("dm-list"); if (!box || !S) return;
    var ids = Object.keys(S.dms || {}).filter(function (k) { return (S.dms[k] || []).length && !isBlockedEitherWay(k); });
    ids.sort(function (a, b) { var x = S.dms[a], y = S.dms[b]; return (y[y.length - 1].t || 0) - (x[x.length - 1].t || 0); });
    box.innerHTML = ids.length ? ids.map(function (id) {
      var m = S.dms[id][S.dms[id].length - 1], n = S.unread[id] || 0;
      return personRow(id, esc(String(m.text || "\ud83d\udcf7").slice(0, 40)) + (n ? " \ud83d\udd34 " + n : ""));
    }).join("") : '<div class="gift-showcase-empty">\u0644\u0627 \u062a\u0648\u062c\u062f \u0631\u0633\u0627\u0626\u0644 \u0628\u0639\u062f</div>';
    var rows = box.querySelectorAll("[data-user]");
    for (var i = 0; i < rows.length; i++) rows[i].onclick = function () { openDM(this.getAttribute("data-user")); };
  }

  /* ===== شحن العملات + تحويل الماسات + متجر الإطارات ===== */
  var DEFAULT_PAY_NUMBER = "01044049390";
  var DEFAULT_TOPUP_PACKAGES = [
    { id: "p50", coins: 50000, price: 50 }, { id: "p100", coins: 100000, price: 100 },
    { id: "p250", coins: 250000, price: 250 }, { id: "p500", coins: 500000, price: 500 },
    { id: "p1000", coins: 1000000, price: 1000 }, { id: "p2500", coins: 2500000, price: 2500 }
  ];
  function topupPackages() {
    var v = S && S.appSettings && S.appSettings.topupPackages;
    var arr = Array.isArray(v) ? v : (v && typeof v === "object" ? Object.keys(v).map(function (k) { return v[k]; }) : []);
    arr = arr.filter(function (p) { return p && Number(p.coins) > 0 && Number(p.price) > 0; })
      .map(function (p, i) { return { id: String(p.id || ("p" + i)), coins: Math.floor(Number(p.coins)), price: Number(p.price) }; });
    return arr.length ? arr : DEFAULT_TOPUP_PACKAGES;
  }
  function payNumber() { return String((S && S.appSettings && S.appSettings.payNumber) || DEFAULT_PAY_NUMBER); }
  function compressImageFile(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onerror = function () { reject(new Error("read")); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error("img")); };
        img.onload = function () {
          var sc = Math.min(1, 1000 / Math.max(img.width, img.height));
          var cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(img.width * sc)); cv.height = Math.max(1, Math.round(img.height * sc));
          cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
          var q = 0.7, out = cv.toDataURL("image/jpeg", q);
          while (out.length > 600000 && q > 0.3) { q -= 0.1; out = cv.toDataURL("image/jpeg", q); }
          resolve(out);
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function topupStatusText(s) { return s === "approved" ? "✅ تم الشحن" : s === "rejected" ? "❌ مرفوض" : "⏳ قيد المراجعة"; }
  function openTopupSheet() {
    if (UI.isGuest || !S || !S.me) { toast("سجّل الدخول بحسابك أولاً"); return; }
    var pk = topupPackages(), tops = S.topups || {};
    var hist = Object.keys(tops).map(function (id) { return tops[id]; }).sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); }).slice(0, 5);
    openSheet('<h3>💳 شحن العملات</h3><div class="meta">اختر الباقة، حوّل المبلغ، وارفع صورة التحويل</div>' +
      '<div class="tp-grid">' + pk.map(function (p) {
        return '<button type="button" class="tp-pkg" data-pkg="' + esc(p.id) + '"><span class="tp-coins">🪙 ' + fmtCoins(p.coins) + '</span><span class="tp-price">' + esc(p.price) + ' جنيه</span></button>';
      }).join("") + '</div>' +
      (hist.length ? '<div class="meta" style="margin-top:10px">آخر طلباتك</div>' + hist.map(function (t) {
        return '<div class="tp-hist"><span>🪙 ' + fmtCoins(t.coins) + ' — ' + esc(t.price) + ' جنيه</span><b>' + topupStatusText(t.status) + '</b></div>';
      }).join("") : ""));
    var btns = $("sheet").querySelectorAll(".tp-pkg");
    for (var i = 0; i < btns.length; i++) btns[i].onclick = function () {
      var id = this.getAttribute("data-pkg"), p = pk.filter(function (x) { return x.id === id; })[0];
      if (p) openTopupConfirm(p);
    };
  }
  function openTopupConfirm(p) {
    var num = payNumber();
    openSheet('<h3>💳 باقة ' + fmtCoins(p.coins) + ' 🪙</h3>' +
      '<div class="glass" style="padding:12px;text-align:center;margin:8px 0">' +
      '<div>حوّل <b>' + esc(p.price) + ' جنيه</b> على الرقم</div>' +
      '<div class="tp-num">' + esc(num) + '</div>' +
      '<button class="btn sm ghost" id="tp-copy" type="button">📋 نسخ الرقم</button></div>' +
      '<div class="meta" style="margin-bottom:6px">بعد التحويل ارفع صورة (سكرين) التحويل ثم اضغط تأكيد</div>' +
      '<input type="file" id="tp-file" accept="image/*" />' +
      '<img id="tp-prev" class="hidden" alt="" style="max-width:100%;max-height:200px;margin:8px auto;display:block;border-radius:10px" />' +
      '<button class="btn block" id="tp-send" type="button">✅ تأكيد التحويل</button>' +
      '<button class="btn ghost block" id="tp-back" type="button" style="margin-top:6px">رجوع</button>');
    var file = null;
    $("tp-copy").onclick = function () {
      try { navigator.clipboard.writeText(num).then(function () { toast("تم نسخ الرقم"); }, function () { toast(num); }); } catch (e) { toast(num); }
    };
    $("tp-back").onclick = openTopupSheet;
    $("tp-file").onchange = function () {
      file = this.files && this.files[0] || null;
      var pv = $("tp-prev");
      if (file) { pv.src = URL.createObjectURL(file); pv.classList.remove("hidden"); } else pv.classList.add("hidden");
    };
    $("tp-send").onclick = async function () {
      if (!file) { toast("ارفع صورة التحويل أولاً"); return; }
      var btn = this; btn.disabled = true; btn.textContent = "جاري الإرسال...";
      try {
        var shot = await compressImageFile(file);
        var res = await callEconomyApi("topupRequest", { packageId: p.id, screenshot: shot });
        if (res && res.ok) { toast("تم إرسال الطلب ✅ هيتم مراجعته وشحن رصيدك"); closeSheet(); return; }
        toast((res && res.error) || "تعذر إرسال الطلب");
      } catch (e) { toast("تعذر قراءة الصورة — جرّب صورة تانية"); }
      btn.disabled = false; btn.textContent = "✅ تأكيد التحويل";
    };
  }
  function openConvertSheet() {
    if (UI.isGuest || !S || !S.me) { toast("سجّل الدخول بحسابك أولاً"); return; }
    var diamonds = Math.max(0, Math.floor(Number(S.me.diamonds || 0)));
    var rate = Number(S.appSettings && S.appSettings.diamondToCoin);
    if (!Number.isFinite(rate) || rate <= 0) rate = 0.5;
    var presets = [800000, 4000000, 5600000, 8000000, 12000000, 16000000];
    function quote(n) { return Math.floor(n * rate); }
    openSheet('<h3>💎 تحويل الماسات إلى عملات</h3>' +
      '<div class="meta">رصيد الماسات: 💎 ' + fmtCoins(diamonds) + ' — كل ماسة = ' + rate + ' عملة</div>' +
      '<div class="exchange-options">' + presets.map(function (n) {
        return '<button type="button" class="exchange-option" data-exchange="' + n + '"><span>💎 ' + fmtCoins(n) + '</span><b>🪙 ' + fmtCoins(quote(n)) + '</b></button>';
      }).join("") + '</div>' +
      '<label class="meta" for="cv-amt">تخصيص عدد الماسات</label>' +
      '<input id="cv-amt" type="number" min="1" max="' + diamonds + '" inputmode="numeric" placeholder="اكتب عدد الماسات" style="width:100%;margin:8px 0" />' +
      '<div class="exchange-preview" id="cv-preview">ستحصل على 🪙 0</div>' +
      '<button class="btn block" id="cv-go" type="button">استبدل الآن</button>');
    function updatePreview() {
      var n = Math.floor(Number($("cv-amt").value) || 0);
      $("cv-preview").textContent = "ستحصل على 🪙 " + fmtCoins(quote(Math.max(0, n)));
    }
    $("cv-amt").oninput = updatePreview;
    var options = $("sheet").querySelectorAll("[data-exchange]");
    for (var i = 0; i < options.length; i++) options[i].onclick = function () {
      $("cv-amt").value = this.getAttribute("data-exchange"); updatePreview();
    };
    $("cv-go").onclick = async function () {
      var amount = Math.floor(Number($("cv-amt").value));
      if (!(amount > 0)) { toast("اكتب عدد الماسات"); return; }
      if (amount > diamonds) { toast("رصيد الماسات غير كافٍ"); return; }
      if (!(quote(amount) > 0)) { toast("المبلغ صغير جداً للتحويل"); return; }
      if (!global.confirm("تحويل " + fmtCoins(amount) + " ماسة إلى " + fmtCoins(quote(amount)) + " عملة؟")) return;
      var btn = this; btn.disabled = true;
      var res = await callEconomyApi("convertDiamonds", { amount: amount });
      btn.disabled = false;
      if (res && res.ok) {
        S.me.diamonds = Number(res.diamonds || 0);
        S.me.coins = Number(res.balance || 0);
        toast("تم التحويل بنجاح 🪙 " + fmtCoins(res.gained) + " عملة — تقدر تستخدمها في الغرف");
        closeSheet(); renderProfile(); renderTop();
      } else toast((res && res.error) || "تعذر التحويل");
    };
  }
  function renderFrameStore() {
    var box = $("pf-store-list"); if (!box || !S) return;
    var cat = S.frameCatalog || {};
    var list = Object.keys(cat).map(function (id) { var f = cat[id] || {}; return Object.assign({}, f, { id: id }); })
      .filter(function (f) { return f.forSale === true && f.active !== false && f.imageUrl; })
      .sort(function (a, b) { return Number(a.price || 0) - Number(b.price || 0); });
    if (!list.length) { box.innerHTML = '<div class="meta">المتجر فاضي حالياً — هتظهر الإطارات هنا قريباً 🛍️</div>'; return; }
    var owned = {}; getOwnedProfileFrames().forEach(function (f) { owned[f.id] = true; });
    box.innerHTML = list.map(function (f) {
      var has = !!owned[f.id], days = Number(f.days || 0);
      return '<div class="pf-frame-item"><div class="pf-frame-preview"><img src="' + esc(f.imageUrl) + '" alt="' + esc(f.name || "إطار") + '" loading="lazy"></div>' +
        '<div class="pf-frame-info"><b>' + esc(f.name || "إطار") + '</b><small>' + (days ? "مدة " + days + " يوم" : "دائم") + '</small><small>🪙 ' + fmtCoins(Number(f.price || 0)) + '</small></div>' +
        (has ? '<button class="btn sm ghost" type="button" disabled>✅ مملوك</button>'
             : '<button class="btn sm ok" type="button" data-buy-frame="' + esc(f.id) + '" data-price="' + esc(Number(f.price || 0)) + '" data-name="' + esc(f.name || "إطار") + '">شراء</button>') + '</div>';
    }).join("");
  }
  async function buyFrameAction(id, price, name) {
    if (UI.isGuest) { toast("سجّل الدخول بحسابك أولاً"); return; }
    if (!global.confirm("شراء «" + name + "» مقابل " + fmtCoins(price) + " عملة؟")) return;
    var res = await callEconomyApi("buyFrame", { frameId: id });
    if (res && res.ok) { toast("تم شراء الإطار 🎉 هتلاقيه في 🎒 الحقيبة"); renderProfile(); }
    else toast((res && res.error) || "تعذر شراء الإطار");
  }

  function getOwnedProfileFrames() {
    var raw = S && S.me && S.me.profileFrames && typeof S.me.profileFrames === "object" ? S.me.profileFrames : {};
    var t = Date.now();
    var activeId = S && S.me && S.me.activeProfileFrame ? S.me.activeProfileFrame.id : null;
    var list = Object.keys(raw).map(function (id) { return raw[id] || {}; }).filter(function (f) {
      return !!(f.id && f.imageUrl && (!Number(f.expiresAt) || Number(f.expiresAt) > t));
    });
    /* دمج الإطارات المتكررة (نفس الصورة): نحتفظ بالمرتدى حالياً، وإلا الأطول مدة (0 = دائم) */
    var byImg = {};
    list.forEach(function (f) {
      var k = String(f.imageUrl), cur = byImg[k];
      var exp = Number(f.expiresAt) || Infinity, curExp = cur ? (Number(cur.expiresAt) || Infinity) : -1;
      if (!cur || f.id === activeId || (cur.id !== activeId && exp > curExp)) byImg[k] = f;
    });
    return Object.keys(byImg).map(function (k) { return byImg[k]; })
      .sort(function (a, b) { return Number(b.grantedAt || 0) - Number(a.grantedAt || 0); });
  }
  function renderProfileFramesBag() {
    var box = $("pf-frames-list"); if (!box || !S || !S.me) return;
    var frames = getOwnedProfileFrames();
    var active = S.me.activeProfileFrame || (cloud.usersMap[S.me.id] || {}).activeProfileFrame || null;
    if (!frames.length) { box.innerHTML = '<div class="meta">\u062d\u0642\u064a\u0628\u062a\u0643 \u0641\u0627\u0631\u063a\u0629 \u062d\u0627\u0644\u064a\u0627\u064b \u2014 \u0627\u0637\u0644\u0628 \u0645\u0646 \u0627\u0644\u0625\u062f\u0627\u0631\u0629 \u0625\u0631\u0633\u0627\u0644 \u0625\u0637\u0627\u0631 \u0644\u0643 \ud83c\udf81</div>'; return; }
    box.innerHTML = frames.map(function (f) {
      var isActive = !!(active && active.id === f.id);
      var expiry = Number(f.expiresAt) ? '\u064a\u0646\u062a\u0647\u064a: ' + esc(new Date(Number(f.expiresAt)).toLocaleDateString('ar-EG')) : '\u0628\u062f\u0648\u0646 \u0627\u0646\u062a\u0647\u0627\u0621';
      return '<div class="pf-frame-item"><div class="pf-frame-preview"><img src="' + esc(f.imageUrl) + '" alt="' + esc(f.name || '\u0625\u0637\u0627\u0631') + '" loading="lazy"></div>' +
        '<div class="pf-frame-info"><b>' + esc(f.name || '\u0625\u0637\u0627\u0631 \u0634\u062e\u0635\u064a') + '</b><small>' + expiry + '</small><small>' + (isActive ? '\u2705 \u0645\u0633\u062a\u062e\u062f\u0645 \u062d\u0627\u0644\u064a\u0627\u064b' : '\ud83d\udce6 \u062f\u0627\u062e\u0644 \u0627\u0644\u062d\u0642\u064a\u0628\u0629') + '</small></div>' +
        '<button class="btn sm ' + (isActive ? 'ghost' : 'ok') + '" type="button" data-frame-action="' + (isActive ? 'remove' : 'equip') + '" data-frame-id="' + esc(f.id) + '">' + (isActive ? '\u062e\u0644\u0639 \u2716' : '\u0644\u0628\u0633 \ud83d\udc51') + '</button></div>';
    }).join('');
  }
  async function setProfileFrame(frameId) {
    if (!S || !S.me || !cloud.on || !cloud.db || UI.isGuest) { toast('\u0633\u062c\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0644\u0627\u0633\u062a\u062e\u062f\u0627\u0645 \u0627\u0644\u062d\u0642\u064a\u0628\u0629'); return; }
    var frames = getOwnedProfileFrames(), chosen = frames.find(function (f) { return f.id === frameId; });
    if (frameId && !chosen) { toast('\u0647\u0630\u0627 \u0627\u0644\u0625\u0637\u0627\u0631 \u063a\u064a\u0631 \u0645\u0648\u062c\u0648\u062f \u0641\u064a \u062d\u0642\u064a\u0628\u062a\u0643 \u0623\u0648 \u0627\u0646\u062a\u0647\u062a \u0635\u0644\u0627\u062d\u064a\u062a\u0647'); return; }
    var active = chosen ? { id: chosen.id, name: chosen.name || '\u0625\u0637\u0627\u0631 \u0634\u062e\u0635\u064a', imageUrl: chosen.imageUrl, expiresAt: Number(chosen.expiresAt || 0) } : null;
    var uid = S.me.id, updates = {};
    updates['publicProfiles/' + uid + '/activeProfileFrame'] = active;
    updates['users/' + uid + '/activeProfileFrame'] = active;
    try {
      await cloud.db.ref().update(updates);
      S.me.activeProfileFrame = active;
      cloud.usersMap[uid] = Object.assign({}, cloud.usersMap[uid] || {}, { activeProfileFrame: active });
      renderProfile(); renderRoom(); toast(active ? '\u062a\u0645 \u062a\u0631\u0643\u064a\u0628 \u0627\u0644\u0625\u0637\u0627\u0631 \u062d\u0648\u0644 \u0635\u0648\u0631\u062a\u0643 \ud83d\udc51' : '\u062a\u0645\u062a \u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0625\u0637\u0627\u0631');
    } catch (e) { toast('\u062a\u0639\u0630\u0631 \u062a\u062d\u062f\u064a\u062b \u0627\u0644\u0625\u0637\u0627\u0631\u060c \u062a\u062d\u0642\u0642 \u0645\u0646 \u0642\u0648\u0627\u0639\u062f Firebase'); }
  }

  /* يحفظ مكان التمرير حتى لا تقفز الصفحة لأعلى/لأسفل عند أي تحديث */
  var pfScrollUntil = 0, pfDeferTimer = null, pfScrollWired = false;
  function wireProfileScrollGuard() {
    if (pfScrollWired) return; pfScrollWired = true;
    var bump = function () { pfScrollUntil = Date.now() + 280; };
    window.addEventListener("scroll", bump, { passive: true });
    window.addEventListener("touchmove", bump, { passive: true });
    window.addEventListener("wheel", bump, { passive: true });
  }
  function renderProfile() {
    wireProfileScrollGuard();
    var nowT = Date.now();
    if (nowT < pfScrollUntil) {
      /* المستخدم بيسكرول: أجّل إعادة الرسم لحد ما يوقف عشان الصفحة ما تهنجش */
      if (pfDeferTimer) clearTimeout(pfDeferTimer);
      pfDeferTimer = setTimeout(function () { pfDeferTimer = null; renderProfile(); }, pfScrollUntil - nowT + 40);
      return;
    }
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    try { renderProfileInner(); } finally {
      var y2 = window.pageYOffset || document.documentElement.scrollTop || 0;
      if (Math.abs(y2 - y) > 1) window.scrollTo(0, y);
    }
  }
  function renderProfileHero(u) {
    function t(id, v) { var e = $(id); if (e) e.textContent = v; }
    t("pf-ach-vip", "VIP " + (getEffectiveVip(u) || 0)); t("pf-ach-wealth", "Lv." + computeLevelFromXp(u.xp || 0));
    t("pf-ach-charm", "Lv." + getCharmLevel(u.charm || 0)); t("pf-ach-ver", u.verified ? "✓" : "—");
  }
  function renderProfileInner() {
    if (!S) return;
    var u = resolveLiveUser(S.me.id);
    setAvatarEl($("pf-avatar"), u);
    $("pf-name").textContent = u.name || "\u0645\u0633\u062a\u062e\u062f\u0645";
    $("pf-id").textContent = "ID: " + (u.specialId || "\u2014");
    $("pf-bio").textContent = u.bio || "";
    $("pf-gender-age").textContent = [u.gender, u.age].filter(Boolean).join(" \u2022 ") || "\u2014";
    $("pf-followers-count").textContent = getMyFollowersCount();
    $("pf-following-count").textContent = getMyFollowingCount();
    $("pf-friends-count").textContent = getMyFriendsCount();
    $("pf-user-level").textContent = "Lv." + computeLevelFromXp(u.xp || 0) + " (" + (u.xp || 0) + ")";
    $("pf-charm-level").textContent = "Lv." + getCharmLevel(u.charm || 0) + " (" + (u.charm || 0) + ")";
    $("pf-vip-badge").textContent = "VIP " + (getEffectiveVip(u) || 0);
    renderProfileFramesBag();
    renderFrameStore();
    renderProfileExtras();
    renderProfileHero(u);
    $("pf-blocked-count").textContent = (S.blocked || []).length;
    $("pf-admin-btn").classList.toggle("hidden", !u.isAdmin);
    $("pf-verified-badge").classList.toggle("hidden", !u.verified);
    var stt = S.settings || {};
    if ($("ps-notif")) { $("ps-notif").checked = stt.notif !== false; $("ps-sound").checked = stt.sound !== false; $("ps-hide").checked = !!stt.hideFromSearch; }
    var pft = UI.pftab || "overview";
    var social = (pft === "friends" || pft === "followers" || pft === "following");
    var bagTab = (pft === "bag"), storeTab = (pft === "store");
    $("pf-tab-overview").classList.toggle("hidden", social || bagTab || storeTab);
    if ($("pf-tab-store")) $("pf-tab-store").classList.toggle("hidden", !storeTab);
    $("pf-tab-social").classList.toggle("hidden", !social);
    if ($("pf-tab-bag")) $("pf-tab-bag").classList.toggle("hidden", !bagTab);
    if (social) {
      var src = UI.pftab === "friends" ? S.friends : UI.pftab === "followers" ? S.followersList : S.follows;
      var q = (UI.pfSocialQ || "").toLowerCase();
      var ids = (src || []).map(relId).filter(function (id) { return !q || String(resolveLiveUser(id).name).toLowerCase().indexOf(q) >= 0; });
      $("pf-social-tab-list").innerHTML = ids.slice(0, UI.pfSocialLimit).map(function (id) { return personRow(id, ""); }).join("") || '<div class="gift-showcase-empty">\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0641\u0627\u0631\u063a\u0629</div>';
      $("pf-social-load-more").classList.toggle("hidden", ids.length <= UI.pfSocialLimit);
    }
  }

  function renderCurrentPage() {
    if (!S) return;
    ({ home: renderHome, rooms: renderRooms, friends: renderFriends, messages: renderMessages, profile: renderProfile }[UI.page] || renderHome)();
  }
  function renderAll() {
    renderTop(); renderCurrentPage(); renderFloatingOrb();
    if (UI.roomId) renderRoom();
    if (UI.dmId) renderDM();
  }
  function syncGiftRankListeners() { /* gift-cup ranking lives in the part of the file that was cut off */ }

  /* ----- room ----- */
  function renderFloatingOrb() {
    var o = $("floating-room-orb"); if (!o) return;
    var r = UI.floatingRoomId ? getRoom(UI.floatingRoomId) : null;
    o.classList.toggle("hidden", !r);
    if (r) $("floating-orb-label").textContent = r.name || "\u063a\u0631\u0641\u0629";
  }
  function renderRoomChat() {
    var r = getRoom(UI.roomId), box = $("room-chat"); if (!r || !box) return;
    var tab = UI.roomTab || "all";
    var near = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    var head = "";
    if (tab === "all") {
      head = '<div class="rv-card rv-ann"><b>\ud83d\udce2 \u0625\u0639\u0644\u0627\u0646 \u0631\u0633\u0645\u064a: REAL VOICE</b><br>' + esc(r.pinned || "\u0623\u0647\u0644\u0627\u064b \u0628\u0643 \u0641\u064a REAL VOICE \u2014 \u063a\u0631\u0641 \u0635\u0648\u062a\u064a\u0629 \u0648\u062f\u0631\u062f\u0634\u0629 \u0645\u0628\u0627\u0634\u0631\u0629. \u0627\u0644\u062a\u0632\u0645 \u0628\u0627\u0644\u0622\u062f\u0627\u0628 \u0627\u0644\u0639\u0627\u0645\u0629\u060c \u0648\u062a\u062c\u0646\u0628 \u0645\u0634\u0627\u0631\u0643\u0629 \u0628\u064a\u0627\u0646\u0627\u062a\u0643 \u0627\u0644\u0634\u062e\u0635\u064a\u0629 \u0623\u0648 \u0627\u0644\u062a\u062d\u0648\u064a\u0644\u0627\u062a \u0627\u0644\u0645\u0627\u0644\u064a\u0629.") + '</div>' +
        '<div class="rv-card rv-row">\ud83d\udea9 \u0623\u0628\u0644\u063a \u0627\u0644\u0645\u0639\u062c\u0628\u064a\u0646 \u0644\u0644\u0645\u0633\u0627\u0639\u062f\u0629 \u0641\u064a \u062c\u0639\u0644 \u0627\u0644\u063a\u0631\u0641\u0629 \u0623\u0643\u062b\u0631 \u0634\u0639\u0628\u064a\u0629</div>' +
        '<div class="rv-pill-sys">\ud83d\udc4b \u062f\u062e\u0644 \u0627\u0644\u063a\u0631\u0641\u0629 <b>' + esc(r.name || "REAL VOICE") + '</b></div>' +
        '<div class="rv-card rv-row">\u270f\ufe0f \u0645\u0648\u0627\u0636\u064a\u0639 \u0644\u0645\u0634\u0627\u0631\u0643\u062a\u0647\u0627 \u0645\u0639 \u0627\u0644\u062c\u0645\u064a\u0639</div>';
    }
    var body = (r.msgs || []).slice(-100).filter(function (m) {
      if (tab === "gifts") return m.type === "gift";
      if (tab === "chat") return m.type !== "gift";
      return true;
    }).map(function (m) {
      var id = m.uid || m.from, u = id ? resolveLiveUser(id) : null;
      if (id && isBlockedEitherWay(id)) return "";
      var body2 = m.img ? '<br><img class="rv-msg-img" src="' + esc(m.img) + '" alt="">' : (m.type === "sticker" ? '<span class="rv-sticker">' + esc(m.text || "") + "</span>" : esc(m.text || ""));
      return '<div class="room-msg' + (m.type === "gift" ? " gift" : "") + '"><b>' + (u ? esc(u.name) : "") + "</b> " + body2 + "</div>";
    }).join("");
    if (tab === "gifts" && !body) body = '<div class="rv-card rv-row">\ud83c\udf81 \u0644\u0627 \u062a\u0648\u062c\u062f \u0645\u0643\u0627\u0641\u0622\u062a \u0628\u0639\u062f</div>';
    box.innerHTML = head + body;
    if (near) box.scrollTop = box.scrollHeight;
  }
  function sendRoomMsg() {
    var inp = $("room-input"), r = getRoom(UI.roomId);
    var text = clean((inp.value || "")).trim();
    if (!r || !text) return;
    if (!allowActionRateLimit()) return;
    pushRoomMsg(r, { uid: S.me.id, from: S.me.id, text: text, type: "text" });
    inp.value = "";
  }

  /* ----- private chat ----- */
  function openDM(id) {
    UI.dmId = id; S.unread[id] = 0;
    attachDmThreadListener(S.me.id, id);
    $("chat-view").classList.add("open");
    updateOverlayLock(); renderDM(); renderTop();
  }
  function closeDM() {
    UI.dmId = null; $("chat-view").classList.remove("open");
    updateOverlayLock(); renderCurrentPage(); renderTop();
  }
  function markThreadMessagesRead(id) { if (S.unread) S.unread[id] = 0; saveLocal(); renderTop(); }
  function renderDM() {
    var id = UI.dmId; if (!id) return;
    var u = resolveLiveUser(id);
    setAvatarEl($("chat-avatar"), u);
    $("chat-title").textContent = u.name;
    $("chat-sub").textContent = u.online ? "متصل" : "غير متصل";
    var box = $("chat-msgs");
    var near = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
    box.innerHTML = (S.dms[id] || []).map(function (m) {
      var mine = m.from === S.me.id;
      var inner = m.img ? '<img class="rv-msg-img" src="' + esc(m.img) + '" alt="">' : esc(m.text || "");
      if (m.inviteRoomId) inner += '<br><button type="button" class="invite-join-chip" data-join="' + esc(m.inviteRoomId) + '">دخول الغرفة 🎙️</button>';
      return '<div class="dm-bubble ' + (mine ? "me" : "them") + '">' + inner + "</div>";
    }).join("");
    if (near || !box.__rvInit) box.scrollTop = box.scrollHeight;
    box.__rvInit = true;
  }
  function sendDM() {
    var inp = $("chat-input");
    var text = clean(inp.value || "").trim();
    if (!text) return;
    if (dmPush({ text: text })) inp.value = "";
  }


  /* ----- events + boot ----- */
  function on(id, fn, ev) { var e = $(id); if (e) e.addEventListener(ev || "click", fn); }
  function tabsOf(boxId, attr, fn) {
    var box = $(boxId); if (!box) return;
    box.addEventListener("click", function (e) {
      var t = e.target.closest(".tab"); if (!t) return;
      var v = t.getAttribute(attr); setTabs(boxId, attr, v); fn(v);
    });
  }
  function wireUI() {
    var nb = document.querySelectorAll(".navbtn");
    for (var i = 0; i < nb.length; i++) nb[i].addEventListener("click", function () {
      if (UI.roomId) minimizeRoom();
      if (UI.dmId) closeDM();
      showPage(this.getAttribute("data-page"));
    });
    tabsOf("home-tabs", "data-filter", function (v) { UI.filter = v; renderHome(); });
    tabsOf("rooms-tabs", "data-rfilter", function (v) { UI.rfilter = v; renderRooms(); });
    tabsOf("friends-tabs", "data-ftab", function (v) { UI.ftab = v; renderFriends(); });
    tabsOf("profile-subtabs", "data-pftab", function (v) { UI.pftab = v; renderProfile(); });
    on("user-search-btn", function () { openUserSearch(); });
    on("find-input", function () { UI.findQ = this.value; renderFriends(); }, "input");
    on("pf-social-search", function () { UI.pfSocialQ = this.value; renderProfile(); }, "input");
    on("pf-social-load-more", function () { UI.pfSocialLimit += CONFIG.socialPageSize; renderProfile(); });
    on("pf-frames-list", function (e) {
      var b = e.target.closest('[data-frame-action]'); if (!b) return;
      var id = b.getAttribute('data-frame-id');
      setProfileFrame(b.getAttribute('data-frame-action') === 'remove' ? '' : id);
    });
    on("pf-store-list", function (e) {
      var b = e.target.closest("[data-buy-frame]"); if (!b) return;
      buyFrameAction(b.getAttribute("data-buy-frame"), Number(b.getAttribute("data-price")), b.getAttribute("data-name"));
    });
    on("pf-topup-btn", openTopupSheet);
    on("pf-convert-btn", openConvertSheet);
    on("refresh-rooms", function () { renderHome(); toast("\u062a\u0645 \u0627\u0644\u062a\u062d\u062f\u064a\u062b"); });
    on("avatar-top", function () { showPage("profile"); });
    on("scrim", closeSheet);
    on("google-login-btn", signInWithGoogleApp);
    on("guest-login-btn", startWithoutGoogle);
    on("ob-submit-btn", completeOnboarding);
    on("ob-back-login-btn", function () { showAuthGate(true, "login"); });
    var gp = document.querySelectorAll(".gender-pill");
    for (var g = 0; g < gp.length; g++) gp[g].addEventListener("click", function () {
      UI.onboardGender = this.getAttribute("data-gender");
      for (var k = 0; k < gp.length; k++) gp[k].classList.toggle("active", gp[k] === this);
    });
    on("ob-photo-input", function () {
      var f = this.files && this.files[0]; if (!f) return;
      readImageFileAsDataUrl(f, 256, 0.7).then(function (d) { UI.onboardPhoto = d; renderOnboardPreview(); })
        .catch(function (e) { toast(e && e.message ? e.message : "تعذر قراءة الصورة"); });
    }, "change");
    on("room-back", function () { handleBack(); });
    on("room-leave-top", function () { leaveRoom(true); });
    on("room-send", sendRoomMsg);
    on("room-input", function (e) { if (e.key === "Enter") sendRoomMsg(); }, "keydown");
    on("chat-back", function () { closeDM(); });
    on("chat-send", sendDM);
    on("chat-input", function (e) { if (e.key === "Enter") sendDM(); }, "keydown");
    on("floating-room-orb", function (e) { if (e.target.id !== "floating-orb-leave") openRoom(UI.floatingRoomId); });
    on("floating-orb-leave", function (e) { e.stopPropagation(); leaveRoom(true); });
    on("pf-admin-btn", function () { location.href = "admin.html"; });
    on("fab-create", function () { createRoomSheet(); });
    on("home-create-btn", function () { createRoomSheet(); });
    wireRoomExtras(); wireExtras();
    /* Back button closes the top screen instead of leaving the app */
    initBackButton();
  }

  function boot() {
    global.__RV_BOOTED = true;
    resetInMemoryStateForSession("guest_session", false);
    wireUI();
    initPwaInstall(); initSwUpdate();
    var cloudOk = initCloud();
    if (isGuestSession()) { signInAsGuest(); return; }
    if (cloudOk && cloud.auth) {
      cloud.auth.getRedirectResult().catch(function () {});
      cloud.auth.onAuthStateChanged(function (u) {
        if (u) handleAuthenticatedUser(u);
        else { hideSplash(); showAuthGate(true, "login"); }
      });
    } else { hideSplash(); showAuthGate(true, "login"); }
    setTimeout(function () {
      hideSplash();
      if (!UI.authReady && (!$("auth-gate") || $("auth-gate").classList.contains("hidden"))) {
        showAuthGate(true, "login");
        setAuthError("\u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062f\u0629 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a \u0628\u0637\u064a\u0621 \u0623\u0648 \u0642\u0648\u0627\u0639\u062f Firebase \u062a\u0631\u0641\u0636 \u0627\u0644\u0642\u0631\u0627\u0621\u0629. \u062c\u0631\u0651\u0628 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649.");
      }
    }, 8000);
  }



  /* ===== Layer 2: rooms on Firebase, seats, Agora voice, create room, gifts ===== */
  function roomRef(id) { return cloud.db.ref("rooms/" + id); }
  function showRoomView() {
    $("room-view").classList.add("open");
    updateOverlayLock(); renderFloatingOrb(); renderRoom();
  }

  async function openRoom(id) {
    var r = getRoom(id);
    if (!r) { toast("\u0627\u0644\u063a\u0631\u0641\u0629 \u063a\u064a\u0631 \u0645\u062a\u0627\u062d\u0629"); return; }
    if (UI.floatingRoomId === id) { UI.roomId = id; UI.floatingRoomId = null; showRoomView(); return; }
    if (UI.roomId || UI.floatingRoomId) await leaveRoom(true);
    var me = S.me.id;
    if ((r.bans || []).indexOf(me) >= 0) { toast("\u0623\u0646\u062a \u0645\u062d\u0638\u0648\u0631 \u0645\u0646 \u0647\u0630\u0647 \u0627\u0644\u063a\u0631\u0641\u0629"); return; }
    if (isBlockedEitherWay(r.owner)) { toast("\u0644\u0627 \u064a\u0645\u0643\u0646 \u062f\u062e\u0648\u0644 \u0647\u0630\u0647 \u0627\u0644\u063a\u0631\u0641\u0629"); return; }
    if (r.passcode && !isRoomModOrOwner(r, me)) {
      var p = global.prompt("\u0643\u0644\u0645\u0629 \u0633\u0631 \u0627\u0644\u063a\u0631\u0641\u0629");
      if (p !== r.passcode) { toast("\u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631 \u063a\u064a\u0631 \u0635\u062d\u064a\u062d\u0629"); return; }
    }
    UI.roomId = id; UI.roomSessionStart = now();
    showRoomView();
    if (cloud.on && cloud.db) {
      var lr = roomRef(id).child("listeners/" + me);
      lr.set(true).catch(function () { toast("\u062a\u0639\u0630\u0631 \u0627\u0644\u062f\u062e\u0648\u0644 \u0644\u0644\u063a\u0631\u0641\u0629 \u2014 \u0631\u0627\u062c\u0639 \u0642\u0648\u0627\u0639\u062f Firebase"); });
      lr.onDisconnect().remove();
      attachGiftFx(id);
      attachEntryFx(id);
    }
    queueEntryFx(me); /* بنر دخولي أنا (محلي، فوري) */
    syncRoomMusicPlayer(getRoom(id));
    joinVoiceChannel(id, "publisher");
  }

  function minimizeRoom() {
    if (!UI.roomId) return;
    UI.floatingRoomId = UI.roomId; UI.roomId = null;
    ytDestroy();
    $("room-view").classList.remove("open");
    updateOverlayLock(); renderFloatingOrb(); renderCurrentPage();
  }

  async function leaveRoom(full) {
    if (!full) { minimizeRoom(); return; }
    var id = UI.roomId || UI.floatingRoomId, r = id ? getRoom(id) : null, me = S.me.id;
    UI.roomId = null; UI.floatingRoomId = null; offDb("giftFx"); offDb("entryFx"); efQueue.length = 0; ytDestroy();
    $("room-view").classList.remove("open");
    updateOverlayLock(); renderFloatingOrb(); renderCurrentPage();
    if (id && cloud.on && cloud.db) {
      var idx = r ? seatIndexOf(r, me) : -1;
      try {
        await roomRef(id).child("listeners/" + me).remove();
        roomRef(id).child("listeners/" + me).onDisconnect().cancel();
        if (idx >= 0) {
          await roomRef(id).child("seats/" + idx + "/uid").set(null);
          roomRef(id).child("seats/" + idx + "/uid").onDisconnect().cancel();
        }
      } catch (e) { /* ignore */ }
    }
    try { await leaveVoiceChannel(false); } catch (e) { /* ignore */ }
  }

  function roomDisplayId(r) {
    var o = r && r.owner ? resolveLiveUser(r.owner) : null;
    if (o && o.specialId) return String(o.specialId);
    var h = 0, k = String(r && r.id || "");
    for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) % 9000000;
    return String(1000000 + h);
  }
  function renderRoom() {
    var r = getRoom(UI.roomId);
    if (!r) { if (UI.roomId) leaveRoom(true); return; }
    $("room-title").textContent = r.name || "REAL VOICE";
    $("room-right-id").textContent = roomDisplayId(r);
    var fc = $("room-flag-chip"); if (fc) { fc.textContent = flagEmoji(roomCountryCode(r)); fc.title = "دولة الغرفة: " + countryName(roomCountryCode(r)); }
    $("room-online-count").textContent = count(r);
    var tp = $("room-topic"); if (tp) tp.textContent = r.desc || r.topic || "\u0627\u0633\u062a\u0645\u0639 \u0625\u0644\u0649 \u0627\u0644\u0623\u063a\u0627\u0646\u064a \u0648\u062a\u062d\u062f\u062b \u0645\u0639\u064b\u0627";
    var th = $("room-top-thumb");
    if (th) th.innerHTML = r.roomPhoto ? '<img src="' + esc(r.roomPhoto) + '" alt="" />' : '<span>\ud83c\udf99\ufe0f</span>';
    var seatsGrid = $("room-seats");
    if (seatsGrid) seatsGrid.setAttribute("data-n", String((r.seats || []).length));
    var seatsHtml = (r.seats || []).map(function (s, i) {
      var u = s.uid ? resolveLiveUser(s.uid) : null;
      var inner = u ? avatarInnerHTML(u) : (s.locked ? "\ud83d\udd12" : "\ud83c\udf99\ufe0f");
      var hasFrame = !!(u && u.activeProfileFrame && u.activeProfileFrame.imageUrl && (!Number(u.activeProfileFrame.expiresAt) || Number(u.activeProfileFrame.expiresAt) > Date.now()));
      var speaking = false;
      var hearts = Number((r.seatHearts && s.uid && r.seatHearts[s.uid]) || 0);
      return '<div class="seat' + (u ? ' occ' : '') + (speaking ? ' speak' : '') + (s.locked ? ' locked' : '') + (i === 0 ? ' host' : '') + '" data-seat="' + i + '" data-uid="' + esc(s.uid || '') + '"><div class="seat-orb' + (u ? "" : " empty") + (hasFrame ? " has-profile-frame" : "") + '">' + inner + "</div>" + ((s.uid && (s.muted || s.selfMuted || (s.uid === S.me.id && UI.micMuted))) ? '<span class="seat-mutebadge">\ud83d\udd07</span>' : "") +
        '<div class="seat-name">' + (u ? esc(u.name) : "No." + (i + 1)) + '</div><div class="seat-heart">' + fmtCoins(hearts) + ' <i>\ud83d\udc97</i></div></div>';
    }).join("");
    if (seatsGrid && seatsGrid.__rvHtml !== seatsHtml) { seatsGrid.innerHTML = seatsHtml; seatsGrid.__rvHtml = seatsHtml; }
    updateSpeakingIndicators();
    var strip = $("room-cup-strip");
    if (strip) strip.innerHTML = "<span class='rcs-title'>🏆 كاس الغرفة</span><span class='rcs-item'>" + fmtCoins(r.giftTotal || 0) + " 🪙</span>";
    var c1 = $("chip-presence-n"); if (c1) c1.textContent = count(r);
    var cupPg = $("gift-cup-page"); if (cupPg && cupPg.classList.contains("open") && cupPg.getAttribute("data-kind") === "room") renderRoomCup();
    renderPresenceStack(r);
    var mic = $("mic-btn"); if (mic) mic.textContent = UI.micMuted ? "\ud83d\udd07" : "\ud83c\udf99\ufe0f"; if (mic) mic.classList.toggle("is-muted", !!UI.micMuted);
    var rh = $("raise-hand-btn");
    if (rh) { var amMod = isRoomModOrOwner(r, S.me.id); rh.classList.toggle("hidden", !(r.micApprovalMode && (amMod || seatIndexOf(r, S.me.id) < 0))); var rb = $("raise-badge"); if (rb) { rb.textContent = (r.handRequests || []).length; rb.classList.toggle("hidden", !amMod || !(r.handRequests || []).length); } }
    var pin = $("room-pinned-banner");
    if (pin) { pin.classList.toggle("hidden", !r.pinned); $("room-pinned-text").textContent = r.pinned || ""; }
    renderYtStage(r);
    renderRoomChat();
  }

  async function takeSeat(i) {
    var r = getRoom(UI.roomId), me = S.me.id; if (!r || !cloud.on) return;
    var s = r.seats[i], mod = isRoomModOrOwner(r, me);
    if (s.uid) return;
    if (s.locked && !mod) { toast("\u0647\u0630\u0627 \u0627\u0644\u0645\u0642\u0639\u062f \u0645\u0642\u0641\u0644"); return; }
    var oldIdx = seatIndexOf(r, me);
    if (oldIdx >= 0) {
      UI.pendingSeatActionAt = now();
      var nref = roomRef(r.id).child("seats/" + i + "/uid");
      var nres = await nref.transaction(function (c) { return c == null ? me : undefined; });
      if (!nres.committed) { toast("\u0627\u0644\u0645\u0642\u0639\u062f \u0627\u062a\u062d\u062c\u0632"); return; }
      nref.onDisconnect().set(null);
      try { roomRef(r.id).child("seats/" + oldIdx + "/uid").onDisconnect().cancel(); } catch (e) { /* */ }
      await roomRef(r.id).child("seats/" + oldIdx).update({ uid: null, muted: false });
      roomRef(r.id).child("seats/" + oldIdx + "/selfMuted").set(null).catch(function () { /* */ });
      roomRef(r.id).child("seats/" + i + "/selfMuted").set(UI.micMuted ? true : null).catch(function () { /* */ });
      syncMicHardwareState(); return;
    }
    if (r.micApprovalMode && !mod) {
      await roomRef(r.id).child("handRequests/" + me).set(true);
      toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u0645\u0627\u064a\u0643 \u0644\u0644\u0645\u0634\u0631\u0641"); return;
    }
    if (seatIndexOf(r, me) >= 0) { toast("\u0623\u0646\u062a \u0639\u0644\u0649 \u0645\u0642\u0639\u062f \u0628\u0627\u0644\u0641\u0639\u0644"); return; }
    UI.pendingSeatActionAt = now();
    var ref = roomRef(r.id).child("seats/" + i + "/uid");
    var res = await ref.transaction(function (c) { return c == null ? me : undefined; });
    if (!res.committed) { toast("\u0627\u0644\u0645\u0642\u0639\u062f \u0627\u062a\u062d\u062c\u0632"); return; }
    ref.onDisconnect().set(null);
    roomRef(r.id).child("seats/" + i + "/muted").set(false).catch(function () { /* */ });
    roomRef(r.id).child("seats/" + i + "/selfMuted").set(null).catch(function () { /* */ });
    roomRef(r.id).child("listeners/" + me).remove();
    UI.micMuted = false;
    syncMicHardwareState();
  }

  async function leaveSeat() {
    var r = getRoom(UI.roomId), idx = r ? seatIndexOf(r, S.me.id) : -1; if (idx < 0) return;
    /* لازم يتصفّر: normalizeRoom كان بيرجّعني للمقعد محلياً لو آخر حركة كانت من أقل من 2.5 ثانية (ده كان سبب إني ما أنزلش) */
    UI.pendingSeatActionAt = 0;
    UI.micMuted = false;
    var seatRef = roomRef(r.id).child("seats/" + idx);
    try { seatRef.child("uid").onDisconnect().cancel(); } catch (e) { /* */ }
    try {
      await seatRef.update({ uid: null, muted: false });
    } catch (e) {
      try { seatRef.child("uid").onDisconnect().set(null); } catch (e2) { /* */ }
      toast("تعذر النزول من المايك — حاول مرة تانية");
      return;
    }
    seatRef.child("selfMuted").set(null).catch(function () { /* */ });
    roomRef(r.id).child("listeners/" + S.me.id).set(true);
    renderRoom();
    syncMicHardwareState();
  }

  function seatTapped(i) {
    var r = getRoom(UI.roomId); if (!r) return;
    var s = r.seats[i], me = S.me.id, mod = isRoomModOrOwner(r, me);
    if (!s.uid) {
      if (mod) {
        openSheet("<h3>\u0627\u0644\u0645\u0642\u0639\u062f " + (i + 1) + "</h3><div class='actlist'><button id='sa-take' type='button'>\ud83c\udf99\ufe0f " + (seatIndexOf(r, me) >= 0 ? "\u0627\u0646\u0642\u0644\u0646\u064a \u0647\u0646\u0627" : "\u0627\u062c\u0644\u0633 \u0647\u0646\u0627") + "</button><button id='sa-lock' type='button'>" + (s.locked ? "\ud83d\udd13 \u0641\u062a\u062d \u0627\u0644\u0645\u0642\u0639\u062f" : "\ud83d\udd12 \u0642\u0641\u0644 \u0627\u0644\u0645\u0642\u0639\u062f") + "</button></div>");
        $("sa-take").onclick = function () { closeSheet(); takeSeat(i); };
        $("sa-lock").onclick = function () { closeSheet(); roomRef(r.id).child("seats/" + i + "/locked").set(!s.locked); };
      } else takeSeat(i);
      return;
    }
    showUserSheet(s.uid, i);
  }

  function volumeSheet() {
    var r = getRoom(UI.roomId);
    var micV = isFinite(Number(UI.micVolume)) ? Number(UI.micVolume) : 100;
    var spkV = roomVol();
    var musV = Math.round((typeof UI.musicVolume === "number" ? UI.musicVolume : 0.7) * 100);
    function row(id, label, val, max) {
      return "<div style='margin:12px 0'><div style='display:flex;justify-content:space-between;font-weight:800'><span>" + label + "</span><span id='" + id + "-v'>" + val + "%</span></div>" +
        "<input type='range' id='" + id + "' min='0' max='" + max + "' step='5' value='" + val + "' style='width:100%'></div>";
    }
    openSheet("<h3>🎚️ التحكم في الصوت</h3>" +
      row("vs-mic", "🎙️ صوت المايك (صوتك)", micV, 200) +
      row("vs-spk", "🔊 صوت الغرفة (الأعضاء)", spkV, 200) +
      row("vs-mus", "🎵 صوت الموسيقى", musV, 100) +
      "<div class='actlist'><button id='vs-mute' type='button'>" + (UI.micMuted ? "🎙️ فك كتم المايك" : "🔇 كتم المايك") + "</button>" +
      "<button id='vs-spkmute' type='button'>" + (UI.roomSpeakerMuted ? "🔊 تشغيل السماعة" : "🔇 كتم السماعة") + "</button>" +
      "<button id='vs-reset' type='button'>↺ إعادة الضبط</button></div>" +
      "<div class='meta' style='text-align:center'>ضغطة على أيقونة المايك = كتم / فك الكتم، وضغطة مطوّلة = هذه الشاشة</div>");
    function bind(id, fn) { var el = $(id); if (!el) return; el.oninput = function () { var v = Number(this.value); $(id + "-v").textContent = v + "%"; fn(v); }; }
    bind("vs-mic", function (v) { UI.micVolume = v; applyMicVolume(); });
    bind("vs-spk", function (v) { UI.roomVolume = v; applyRoomSpeakerMuteState(); resumeAllRemoteAudioTracks(); });
    bind("vs-mus", function (v) { UI.musicVolume = v / 100; if (musicState.roomAudio) { try { musicState.roomAudio.volume = Math.max(0, Math.min(1, v / 100)); } catch (e) { /* */ } } });
    $("vs-mute").onclick = function () { closeSheet(); if (r && seatIndexOf(r, S.me.id) >= 0) toggleMic(); else toast("اجلس على مقعد أولاً"); };
    $("vs-spkmute").onclick = function () { closeSheet(); UI.roomSpeakerMuted = !UI.roomSpeakerMuted; applyRoomSpeakerMuteState(); };
    $("vs-reset").onclick = function () { UI.micVolume = 100; UI.roomVolume = 100; UI.musicVolume = 0.7; applyMicVolume(); applyRoomSpeakerMuteState(); resumeAllRemoteAudioTracks(); closeSheet(); toast("تمت إعادة ضبط الصوت"); };
  }

  function toggleMic() {
    var r = getRoom(UI.roomId);
    if (!r || seatIndexOf(r, S.me.id) < 0) { toast("\u0627\u062c\u0644\u0633 \u0639\u0644\u0649 \u0645\u0642\u0639\u062f \u0623\u0648\u0644\u0627\u064b"); return; }
    UI.micMuted = !UI.micMuted; renderRoom(); syncMicHardwareState();
    /* نبلّغ باقي اللي في الغرفة إني عملت ميوت لنفسي (يظهر على صورتي في المقعد) */
    try { roomRef(r.id).child("seats/" + seatIndexOf(r, S.me.id) + "/selfMuted").set(UI.micMuted ? true : null).catch(function () { /* */ }); } catch (e) { /* */ }
  }

  function myOwnedRoom() {
    if (!S || !S.me) return null;
    var list = (S.rooms || []).filter(function (r) { return r && r.owner === S.me.id; });
    return list.length ? list[0] : null;
  }
  function updateMyRoomCard() {
    var card = $("home-my-room"); if (!card || !S || !S.me) return;
    var mine = myOwnedRoom();
    var canShow = !!(mine || UI.roomsSynced);
    card.classList.toggle("hidden", !canShow);
    if (!canShow) return;
    var ico = $("hmr-ico"), tt = $("hmr-title"), sb = $("hmr-sub"), bt = $("home-create-btn");
    if (mine) {
      if (ico) ico.innerHTML = mine.roomPhoto ? '<img src="' + esc(mine.roomPhoto) + '" alt="" />' : "\ud83c\udfe0";
      if (tt) tt.textContent = "\ud83c\udfe0 \u063a\u0631\u0641\u062a\u064a: " + (mine.name || "");
      if (sb) sb.textContent = "ID:" + roomDisplayId(mine) + " \u2022 \ud83c\udfa7 " + count(mine);
      if (bt) bt.textContent = "\u062f\u062e\u0648\u0644";
    } else {
      if (ico) ico.textContent = "\ud83c\udf99\ufe0f";
      if (tt) tt.textContent = "\u0623\u0646\u0634\u0626 \u063a\u0631\u0641\u062a\u0643 \u0627\u0644\u062e\u0627\u0635\u0629";
      if (sb) sb.textContent = "\u0627\u0643\u062a\u0628 \u0627\u0633\u0645 \u0627\u0644\u063a\u0631\u0641\u0629 \u0648\u062d\u0637 \u0635\u0648\u0631\u062a\u0647\u0627 \u0648\u0627\u0628\u062f\u0623";
      if (bt) bt.textContent = "+ \u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u0629";
    }
    var fab = $("fab-create"); if (fab) fab.textContent = mine ? "\ud83c\udfe0 \u063a\u0631\u0641\u062a\u064a" : "+ \u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u0629";
  }

  function createRoomSheet() {
    var mine = myOwnedRoom();
    if (mine) { toast("\u0639\u0646\u062f\u0643 \u063a\u0631\u0641\u0629 \u0628\u0627\u0644\u0641\u0639\u0644 \u2014 \u062f\u062e\u0644\u0646\u0627\u0643 \u0639\u0644\u064a\u0647\u0627"); openRoom(mine.id); return; }
    if (UI.isGuest || !cloud.on) { toast("\u0633\u062c\u0651\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0644\u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u0629"); return; }
    if (S.appSettings && S.appSettings.allowCreateRoom === false) { toast("\u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u063a\u0631\u0641 \u0645\u062a\u0648\u0642\u0641 \u062d\u0627\u0644\u064a\u0627\u064b"); return; }
    openSheet("<h3>\u2795 \u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u062a\u0643</h3>" +
      "<label>\u0627\u0633\u0645 \u0627\u0644\u063a\u0631\u0641\u0629</label><input id='cr-name' maxlength='30' placeholder='\u0645\u062b\u0627\u0644: \u0633\u0647\u0631\u0629 \u0627\u0644\u0623\u0635\u062f\u0642\u0627\u0621' />" +
      "<label>\u0635\u0648\u0631\u0629 \u0627\u0644\u063a\u0631\u0641\u0629</label><div class='cr-photo-row'><div class='cr-photo-prev' id='cr-prev'>\ud83d\uddbc\ufe0f</div><label class='btn sm ghost' for='cr-photo' style='margin:0;cursor:pointer'>\u0627\u062e\u062a\u064a\u0627\u0631 \u0635\u0648\u0631\u0629</label><input id='cr-photo' type='file' accept='image/*' class='hidden' /></div>" +
      "<div style='font-size:11.5px;opacity:.7;margin-top:8px'>\u26a0\ufe0f \u0644\u0643\u0644 \u0639\u0636\u0648 \u063a\u0631\u0641\u0629 \u0648\u0627\u062d\u062f\u0629 \u0628\u0633\u060c \u0648\u0645\u0634 \u0647\u062a\u0642\u062f\u0631 \u062a\u062d\u0630\u0641\u0647\u0627 \u0628\u0639\u062f \u0627\u0644\u0625\u0646\u0634\u0627\u0621.</div>" +
      "<button class='btn block' id='cr-go' type='button' style='margin-top:12px'>\u0625\u0646\u0634\u0627\u0621</button>");
    var photoData = "";
    $("cr-photo").onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      readImageFileAsDataUrl(f, 800, 0.85).then(function (d) {
        photoData = d; var pv = $("cr-prev"); if (pv) pv.innerHTML = '<img src="' + d + '" alt="" />';
      }).catch(function (e) { toast((e && e.message) || "\u062a\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629"); });
    };
    $("cr-go").onclick = async function () {
      var name = clean($("cr-name").value || "").trim();
      if (!name) { toast("\u0627\u0643\u062a\u0628 \u0627\u0633\u0645 \u0627\u0644\u063a\u0631\u0641\u0629"); return; }
      if (!photoData) { toast("\u0627\u062e\u062a\u0627\u0631 \u0635\u0648\u0631\u0629 \u0644\u0644\u063a\u0631\u0641\u0629"); return; }
      if (myOwnedRoom()) { toast("\u0639\u0646\u062f\u0643 \u063a\u0631\u0641\u0629 \u0628\u0627\u0644\u0641\u0639\u0644"); return; }
      this.disabled = true;
      var n = 10, id = "room_" + S.me.id;
      var payload = { name: name, desc: "", cat: "chat", owner: S.me.id, seatCount: n, seats: makeSeats(n), micApprovalMode: false, priv: false, passcode: "", locked: false, adminOrder: 1000, created: Date.now(), color: Math.floor(Math.random() * COVERS.length), icon: Math.floor(Math.random() * COVER_ICONS.length), roomPhoto: photoData };
      try {
        var res = await roomRef(id).transaction(function (cur) { return cur === null ? payload : undefined; });
        if (!res || !res.committed) { toast("\u0639\u0646\u062f\u0643 \u063a\u0631\u0641\u0629 \u0628\u0627\u0644\u0641\u0639\u0644"); this.disabled = false; return; }
        S.rooms = dedupeRoomsList([normalizeRoom(id, Object.assign({}, payload, { created: now() }))].concat(S.rooms || []));
        updateMyRoomCard(); closeSheet(); openRoom(id);
      } catch (e) { toast("\u062a\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u063a\u0631\u0641\u0629 \u2014 \u0631\u0627\u062c\u0639 \u0642\u0648\u0627\u0639\u062f Firebase"); this.disabled = false; }
    };
  }

  function roomMenuSheet() {
    var r = getRoom(UI.roomId); if (!r) return;
    var mod = isRoomModOrOwner(r, S.me.id), owner = r.owner === S.me.id;
    openSheet("<h3>\u062e\u064a\u0627\u0631\u0627\u062a \u0627\u0644\u063a\u0631\u0641\u0629</h3><div class='actlist'>" +
      "<button id='rm-spk' type='button'>" + (UI.roomSpeakerMuted ? "\ud83d\udd0a \u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0633\u0645\u0627\u0639\u0629" : "\ud83d\udd07 \u0643\u062a\u0645 \u0627\u0644\u0633\u0645\u0627\u0639\u0629") + "</button>" +
      (mod ? "<button id='rm-appr' type='button'>\u270b \u0637\u0644\u0628 \u0627\u0644\u0645\u0627\u064a\u0643: " + (r.micApprovalMode ? "\u0645\u0641\u0639\u0651\u0644" : "\u0645\u062a\u0648\u0642\u0641") + "</button>" : "") +
      (owner ? "<button id='rm-name' type='button'>\u270f\ufe0f \u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0627\u0633\u0645</button>" : "") + "</div>");
    $("rm-spk").onclick = function () { closeSheet(); UI.roomSpeakerMuted = !UI.roomSpeakerMuted; applyRoomSpeakerMuteState(); };
    if ($("rm-appr")) $("rm-appr").onclick = function () { closeSheet(); roomRef(r.id).child("micApprovalMode").set(!r.micApprovalMode); };
    if ($("rm-name")) $("rm-name").onclick = function () { closeSheet(); var n = clean(global.prompt("\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u062c\u062f\u064a\u062f", r.name) || "").trim(); if (n) roomRef(r.id).child("name").set(n); };
  }

  function renderPresenceStack(r) {
    var box = $("pa-stack"); if (!box || !r) return;
    var ids = getRoomParticipantIds(r), total = ids.length;
    var show = ids.slice(-3).reverse();
    box.innerHTML = show.map(function (id) {
      var u = resolveLiveUser(id), n = esc((u.name || "?").charAt(0));
      return u.photo ? '<i class="pa-av" style="background-image:url(' + "'" + esc(u.photo) + "'" + ')"></i>' : '<i class="pa-av pa-ini">' + n + '</i>';
    }).join("") + (total > 3 ? '<i class="pa-av pa-more">+' + (total - 3) + '</i>' : "");
  }
  function presenceSheet() {
    var r = getRoom(UI.roomId); if (!r) return;
    var ids = getRoomParticipantIds(r);
    function role(id) { if (r.owner === id) return 0; if ((r.mods || []).indexOf(id) >= 0) return 1; if (seatIndexOf(r, id) >= 0) return 2; return 3; }
    var labels = ["👑 صاحب الغرفة", "🛡️ المشرفون", "🎙️ على المايك", "🎧 المستمعون"];
    function row(id) {
      var u = resolveLiveUser(id), rl = role(id);
      return '<div class="pr-row" data-user="' + esc(id) + '" data-n="' + esc(String(u.name || "").toLowerCase()) + '">' + avatarHTML(u, "") +
        '<div class="pr-info"><b>' + esc(u.name) + '</b><small>ID: ' + esc(u.specialId || "—") + '</small></div>' +
        (rl === 2 ? '<span class="pr-mic">🎙️</span>' : "") + (id === S.me.id ? '<span class="pr-me">أنت</span>' : "") + '</div>';
    }
    var h = '<div class="pr-head"><h3>🎧 المتواجدون <span class="pr-count">' + ids.length + '</span></h3><input id="pr-search" type="search" placeholder="ابحث بالاسم..."></div><div class="pr-body" id="pr-body">';
    for (var k = 0; k < 4; k++) {
      var g = ids.filter(function (id) { return role(id) === k; });
      if (g.length) h += '<div class="pr-sec">' + labels[k] + ' (' + g.length + ')</div>' + g.map(row).join("");
    }
    openSheet(h + "</div>");
    var rows = $("sheet").querySelectorAll("[data-user]");
    for (var i = 0; i < rows.length; i++) rows[i].onclick = function () { showUserSheet(this.getAttribute("data-user")); };
    var q = $("pr-search");
    if (q) q.oninput = function () { var v = q.value.trim().toLowerCase(); for (var j = 0; j < rows.length; j++) rows[j].style.display = (!v || rows[j].getAttribute("data-n").indexOf(v) >= 0) ? "" : "none"; };
  }

  function giftGuideSheet() {
    var gifts = getActiveGifts().filter(function (g) { return g && g.id; });
    function ico(g) { return g.image ? "<img src='" + esc(g.image) + "' alt='' style='width:28px;height:28px;object-fit:contain;vertical-align:middle'>" : "<span style='font-size:22px;vertical-align:middle'>" + esc(g.e || "🎁") + "</span>"; }
    var normal = gifts.filter(function (g) { return !isLuckyGift(g); }), lucky = gifts.filter(isLuckyGift);
    var h = "<h3>📖 دليل الهدايا</h3>";
    if (!gifts.length) { openSheet(h + "<div class='empty'>لا توجد هدايا حالياً</div>"); return; }
    if (normal.length) {
      h += "<div class='gd-title'>🎁 الهدايا العادية</div><div class='gd-wrap'><table class='gd-table'><thead><tr><th>الهدية</th><th>السعر</th><th>يصل للمستلم</th></tr></thead><tbody>" +
        normal.map(function (g) {
          var rp = g.recvPct != null ? g.recvPct : 100, got = Math.floor((Number(g.p) || 0) * rp / 100);
          return "<tr><td>" + ico(g) + " <b>" + esc(g.n) + "</b></td><td>" + fmtCoins(g.p) + " 🪙</td><td>" + fmtCoins(got) + " 🪙" + (rp !== 100 ? " <small>(" + rp + "%)</small>" : "") + "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }
    if (lucky.length) {
      h += "<div class='gd-title'>🍀 هدايا الحظ</div><div class='gd-wrap'><table class='gd-table'><thead><tr><th>الهدية</th><th>السعر</th><th>الاحتمالات (يرجع لحسابك)</th></tr></thead><tbody>" +
        lucky.map(function (g) {
          var odds = (g.luck && g.luck.odds || []).filter(function (o) { return Number(o.pct) > 0; });
          var txt = odds.map(function (o) { return "<span class='gd-odd'>" + Number(o.mult) + "× <i>" + Number(o.pct) + "%</i></span>"; }).join("");
          return "<tr><td>" + ico(g) + " <b>" + esc(g.n) + "</b></td><td>" + fmtCoins(g.p) + " 🪙</td><td>" + (txt || "—") + "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }
    openSheet(h);
  }


  /* ===== Gift FX: الهدية تظهر لكل اللي في الغرفة (واحدة لكل مستلم) ===== */
  var giftFxNext = 0;
  function ensureGiftFxStyle() {
    if ($("rv-gfx-style")) return;
    var st = document.createElement("style"); st.id = "rv-gfx-style";
    st.textContent =
      ".rv-gfx-layer{position:fixed;inset:0;z-index:5000;pointer-events:none;overflow:hidden}" +
      ".rv-gfx{position:absolute;will-change:transform,opacity}" +
      ".rv-gfx .glow{position:absolute;inset:-35%;border-radius:50%;background:radial-gradient(circle,rgba(255,214,102,.6) 0%,rgba(219,39,119,.28) 42%,rgba(124,58,237,0) 70%);filter:blur(6px)}" +
      ".rv-gfx .gi{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;line-height:1;filter:drop-shadow(0 10px 18px rgba(0,0,0,.55))}" +
      ".rv-gfx .gi img{width:100%;height:100%;object-fit:contain}" +
      ".rv-gfx .sp{position:absolute;left:50%;top:50%;color:#ffe08a;text-shadow:0 0 8px rgba(255,200,60,.95);opacity:0}" +
      ".rv-gfx .gt{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:12px;display:flex;align-items:center;gap:6px;white-space:nowrap;max-width:88vw;padding:5px 14px;border-radius:99px;font-size:12.5px;font-weight:900;color:#fff;background:linear-gradient(90deg,rgba(124,58,237,.94),rgba(219,39,119,.94));border:1px solid rgba(255,255,255,.35);box-shadow:0 6px 18px rgba(0,0,0,.45)}" +
      ".rv-gfx .gt small{font-weight:800;color:#ffe08a}" +
      ".rv-gfx-ring{position:absolute;border-radius:50%;border:3px solid #fbbf24;box-shadow:0 0 14px rgba(251,191,36,.85)}" +
      ".rv-gfx-flash{position:absolute;inset:0;background:radial-gradient(circle at 50% 40%,rgba(255,214,102,.35),rgba(0,0,0,.55) 72%)}" +
      ".gfull{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden}" +
      ".gf-bg{position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,rgba(30,16,70,.35),rgba(0,0,0,.74) 80%)}" +
      ".gf-rays{position:absolute;left:50%;top:45%;width:150vmax;height:150vmax;margin:-75vmax 0 0 -75vmax;background:repeating-conic-gradient(from 0deg,rgba(255,214,102,.24) 0 9deg,transparent 9deg 22deg);-webkit-mask-image:radial-gradient(circle,#000 0%,transparent 52%);mask-image:radial-gradient(circle,#000 0%,transparent 52%)}" +
      ".gf-glow{position:absolute;left:50%;top:45%;width:90vmin;height:90vmin;margin:-45vmin 0 0 -45vmin;border-radius:50%;background:radial-gradient(circle,rgba(255,214,102,.5),rgba(219,39,119,.22) 45%,transparent 70%);filter:blur(8px)}" +
      ".gf-main{position:relative;margin-top:-8vh;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 22px 30px rgba(0,0,0,.6))}" +
      ".gf-main img{width:100%;height:100%;object-fit:contain}" +
      ".gf-main.bleed{position:absolute;left:7vw;top:11vh;width:86vw;height:66vh;margin:0;filter:drop-shadow(0 16px 30px rgba(0,0,0,.55))}.gf-main.bleed img{object-fit:cover;border-radius:20px}" +
      ".gf-main img,.gf-main span{opacity:.88}" +
      ".gf-banner{position:absolute;left:50%;bottom:15%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;white-space:nowrap;max-width:94vw;padding:9px 18px;border-radius:99px;font-size:14px;color:#fff;background:linear-gradient(90deg,rgba(124,58,237,.95),rgba(219,39,119,.95));border:1px solid rgba(255,255,255,.35);box-shadow:0 8px 24px rgba(0,0,0,.5)}" +
      ".gf-banner em{font-style:normal;color:#ffe08a;font-weight:900}.gf-banner small{font-weight:900;color:#ffe08a;display:inline-flex;align-items:center;gap:4px}" +
      ".gf-sp{position:absolute;color:#ffe08a;text-shadow:0 0 10px rgba(255,200,60,.95);opacity:0}" +
      ".cn{display:inline-block;width:1em;height:1em;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3b0,#f5b301 55%,#b45309);box-shadow:inset 0 0 0 .12em #fbbf24,0 0 0 1px rgba(0,0,0,.35);vertical-align:-.12em}" +
      ".gf-chips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}" +
      ".gf-chip{border:1px solid var(--line);background:var(--card-2);color:var(--ink);border-radius:99px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer}" +
      ".gf-chip.on{background:linear-gradient(135deg,var(--brand),var(--brand-2));border-color:transparent;color:#fff}";
    document.head.appendChild(st);
  }
  var giftFxSlot = 0;
  var rvAudioCtx = null;
  function giftSynth(p) {
    try {
      var AC = global.AudioContext || global.webkitAudioContext; if (!AC) return;
      if (!rvAudioCtx) rvAudioCtx = new AC();
      var c = rvAudioCtx; if (c.state === "suspended" && c.resume) c.resume();
      var base = p >= 2000 ? 392 : (p >= 500 ? 440 : 523.25);
      var notes = p >= 2000 ? [1, 1.25, 1.5, 2, 2.5, 3] : (p >= 500 ? [1, 1.25, 1.5, 2, 2.5] : [1, 1.25, 1.5, 2]);
      var t0 = c.currentTime + 0.02;
      notes.forEach(function (m, i) {
        var o = c.createOscillator(), g = c.createGain(), t = t0 + i * 0.11;
        o.type = "triangle"; o.frequency.value = base * m;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.75);
      });
      var o2 = c.createOscillator(), g2 = c.createGain();
      o2.type = "sine"; o2.frequency.setValueAtTime(base / 2, t0); g2.gain.setValueAtTime(0.0001, t0);
      g2.gain.exponentialRampToValueAtTime(0.4, t0 + 0.05); g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.2);
      o2.connect(g2); g2.connect(c.destination); o2.start(t0); o2.stop(t0 + 1.25);
    } catch (e) { /* */ }
  }
  function playGiftSound(ev) {
    if (UI && UI.roomSpeakerMuted) return;
    var url = ev && ev.snd;
    if (url && /^https:\/\//.test(String(url))) {
      try {
        var au = new Audio(url); au.volume = 1; var pr = au.play();
        if (pr && pr.catch) pr.catch(function () { giftSynth(Number(ev.p) || 0); });
        return;
      } catch (e) { /* */ }
    }
    giftSynth(Number(ev && ev.p) || 0);
  }
  function playGiftFull(ev) {
    playGiftSound(ev);
    ensureGiftFxStyle();
    var layer = $("rv-gfx-layer");
    if (!layer) { layer = document.createElement("div"); layer.id = "rv-gfx-layer"; layer.className = "rv-gfx-layer"; document.body.appendChild(layer); }
    var W = global.innerWidth, H = global.innerHeight, p = Number(ev.p) || 0, mine = ev.to === (S && S.me && S.me.id);
    var size = Math.round(Math.min(W * 0.8, H * 0.5)), dur = p >= 2000 ? 5200 : 3600;
    var icon = ev.img ? '<img src="' + esc(ev.img) + '" alt="" />' : '<span style="font-size:' + Math.round(size * 0.68) + 'px;line-height:1">' + esc(ev.e || "🎁") + '</span>';
    var fullBleed = !!(ev.img && ev.fs !== 0);
    var wrap = document.createElement("div"); wrap.className = "gfull";
    wrap.innerHTML = '<div class="gf-bg"></div>' + (fullBleed ? "" : '<div class="gf-rays"></div><div class="gf-glow"></div>') +
      '<div class="gf-main' + (fullBleed ? " bleed" : "") + '" style="' + (fullBleed ? "" : "width:" + size + "px;height:" + size + "px") + '">' + icon + '</div>' +
      '<div class="gf-banner">' + (mine ? "🎉 " : "") + '<b>' + esc(ev.fromName || "") + '</b><span>➜</span><b>' + esc(ev.toName || "") + '</b>' +
      (ev.n ? '<em>' + esc(ev.n) + '</em>' : "") + (p ? '<small><i class="cn"></i> ' + fmtCoins(p) + '</small>' : "") + '</div>';
    layer.appendChild(wrap);
    var done = false;
    function end() { if (done) return; done = true; if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }
    if (!wrap.animate) { setTimeout(end, 2600); return; }
    var fa = wrap.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.84 }, { opacity: 0 }], { duration: dur, fill: "both" });
    fa.onfinish = end; setTimeout(end, dur + 800);
    var main = wrap.querySelector(".gf-main");
    if (fullBleed) main.animate([
      { transform: "scale(1.14)", opacity: 0, easing: "ease-out" },
      { transform: "scale(1)", opacity: 1, offset: 0.14 },
      { transform: "scale(1.04)", opacity: 1, offset: 0.86, easing: "ease-in-out" },
      { transform: "scale(1.1)", opacity: 0 }
    ], { duration: dur, fill: "both" });
    else main.animate([
      { transform: "scale(.15) rotate(-10deg)", opacity: 0, easing: "cubic-bezier(.2,1.5,.4,1)" },
      { transform: "scale(1.12) rotate(3deg)", opacity: 1, offset: 0.16 },
      { transform: "scale(1) rotate(0)", opacity: 1, offset: 0.26 },
      { transform: "scale(1.05) translateY(-8px)", opacity: 1, offset: 0.78, easing: "ease-in-out" },
      { transform: "scale(1.2) translateY(-20px)", opacity: 0 }
    ], { duration: dur, fill: "both" });
    var rays = wrap.querySelector(".gf-rays");
    if (rays && rays.animate) rays.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(90deg)" }], { duration: dur, fill: "both" });
    var banner = wrap.querySelector(".gf-banner");
    banner.animate([{ transform: "translate(-50%,40px)", opacity: 0 }, { transform: "translate(-50%,0)", opacity: 1, offset: 0.2 }, { transform: "translate(-50%,0)", opacity: 1, offset: 0.85 }, { transform: "translate(-50%,0)", opacity: 0 }], { duration: dur, fill: "both" });
    var chars = ["✦", "✧", "★", "•"], n = p >= 2000 ? 30 : 20, cy = H * 0.45;
    for (var i = 0; i < n; i++) {
      var sp = document.createElement("span"); sp.className = "gf-sp"; sp.textContent = chars[i % 4];
      sp.style.cssText = "left:" + (W / 2) + "px;top:" + cy + "px;font-size:" + (12 + Math.random() * 16) + "px";
      wrap.appendChild(sp);
      var ang = (Math.PI * 2 * i) / n + Math.random() * 0.6, rad = size * (0.38 + Math.random() * 0.4);
      sp.animate([{ transform: "translate(-50%,-50%) scale(.2)", opacity: 0 },
        { transform: "translate(calc(-50% + " + Math.cos(ang) * rad * 0.6 + "px),calc(-50% + " + Math.sin(ang) * rad * 0.6 + "px)) scale(1.1)", opacity: 1, offset: 0.35 },
        { transform: "translate(calc(-50% + " + Math.cos(ang) * rad + "px),calc(-50% + " + Math.sin(ang) * rad + "px)) scale(.3)", opacity: 0 }],
        { duration: 1200 + Math.random() * 700, delay: 300 + Math.random() * 1100, easing: "ease-out", fill: "both" });
    }
    if (mine && global.navigator && navigator.vibrate) { try { navigator.vibrate(p >= 500 ? [30, 40, 30] : 25); } catch (e) { /* */ } }
  }
  function playGiftFx(ev) {
    var id = UI.roomId;
    if (!ev || !id) return;
    if (!ev.lk) { playGiftFull(ev); return; }
    ensureGiftFxStyle();
    var layer = $("rv-gfx-layer");
    if (!layer) { layer = document.createElement("div"); layer.id = "rv-gfx-layer"; layer.className = "rv-gfx-layer"; document.body.appendChild(layer); }
    var W = global.innerWidth, H = global.innerHeight;
    var p = Number(ev.p) || 0, big = p >= 500, mega = p >= 2000, mine = ev.to === (S && S.me && S.me.id);
    var size = Math.min(Math.round(W * (mega ? 0.62 : 0.5)), 120 + Math.min(110, Math.floor(p / 30)));
    var slots = [0, -0.24, 0.24, -0.12, 0.12];
    var cx = W / 2 + slots[giftFxSlot++ % slots.length] * W, cy = H * 0.4;
    var dur = mega ? 4600 : (big ? 3800 : 3200);

    var box = document.createElement("div");
    box.className = "rv-gfx";
    box.style.cssText = "left:" + (cx - size / 2) + "px;top:" + (cy - size / 2) + "px;width:" + size + "px;height:" + size + "px";
    var icon = ev.img
      ? '<img src="' + esc(ev.img) + '" alt="" />'
      : '<span style="font-size:' + Math.round(size * 0.78) + 'px">' + esc(ev.e || "🎁") + '</span>';
    box.innerHTML = '<div class="glow"></div><div class="gi">' + icon + '</div>' +
      '<div class="gt">' + (mine ? "🎉 " : "") + '<span>' + esc(ev.fromName || "") + '</span><span>➜</span><span>' + esc(ev.toName || "") + '</span>' +
      (p ? '<small>🪙 ' + p + '</small>' : "") + '</div>';
    layer.appendChild(box);

    /* مكان المستلم على المقاعد */
    var r = getRoom(id), idx = r ? seatIndexOf(r, ev.to) : -1;
    var grid = $("room-seats");
    var seatEl = (idx >= 0 && grid) ? grid.querySelector('[data-seat="' + idx + '"]') : null;
    var dx = 0, dy = -H * 0.14, sx = 0, sy = 0;
    if (seatEl) {
      var bb = seatEl.getBoundingClientRect();
      sx = bb.left + bb.width / 2; sy = bb.top + bb.height / 2;
      dx = sx - cx; dy = sy - cy;
    }

    /* وميض خفيف للهدايا الكبيرة */
    if (big && box.animate) {
      var fl = document.createElement("div"); fl.className = "rv-gfx-flash"; layer.insertBefore(fl, box);
      var fa = fl.animate([{ opacity: 0 }, { opacity: mega ? 1 : 0.7, offset: 0.25 }, { opacity: 0 }], { duration: 1100, easing: "ease-out" });
      fa.onfinish = function () { if (fl.parentNode) fl.parentNode.removeChild(fl); };
      setTimeout(function () { if (fl.parentNode) fl.parentNode.removeChild(fl); }, 1600);
    }

    var done = false;
    function finish() {
      if (done) return; done = true;
      if (box.parentNode) box.parentNode.removeChild(box);
      if (!seatEl) return;
      for (var k = 0; k < 2; k++) (function (k) {
        var ring = document.createElement("div"); ring.className = "rv-gfx-ring";
        ring.style.cssText = "left:" + (sx - 28) + "px;top:" + (sy - 28) + "px;width:56px;height:56px";
        layer.appendChild(ring);
        if (ring.animate) {
          var ra = ring.animate([{ transform: "scale(.4)", opacity: 0.95 }, { transform: "scale(2.4)", opacity: 0 }], { duration: 750, delay: k * 170, easing: "ease-out", fill: "both" });
          ra.onfinish = function () { if (ring.parentNode) ring.parentNode.removeChild(ring); };
        }
        setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 1400 + k * 170);
      })(k);
      if (seatEl.animate) { try { seatEl.animate([{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }], { duration: 480 }); } catch (e) { /* */ } }
      if (mine && global.navigator && navigator.vibrate) { try { navigator.vibrate(big ? [30, 40, 30] : 25); } catch (e) { /* */ } }
    }
    if (!box.animate) { setTimeout(finish, 2400); return; }

    /* الهدية نفسها: ظهور بنطة ثم تطفو ثم تطير للمستلم */
    var main = box.animate([
      { transform: "translate(0,60px) scale(.1) rotate(-14deg)", opacity: 0, easing: "cubic-bezier(.2,1.4,.4,1)" },
      { transform: "translate(0,0) scale(1.28) rotate(6deg)", opacity: 1, offset: 0.16 },
      { transform: "translate(0,0) scale(.96) rotate(-3deg)", opacity: 1, offset: 0.26 },
      { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1, offset: 0.34 },
      { transform: "translate(0,-10px) scale(1.04) rotate(0deg)", opacity: 1, offset: 0.68, easing: "ease-in" },
      { transform: "translate(" + dx + "px," + dy + "px) scale(.28) rotate(0deg)", opacity: 0.15 }
    ], { duration: dur, easing: "linear", fill: "both" });
    main.onfinish = finish;
    setTimeout(finish, dur + 900);

    var glow = box.querySelector(".glow");
    if (glow && glow.animate) glow.animate([
      { opacity: 0, transform: "scale(.4)" },
      { opacity: 1, transform: "scale(1)", offset: 0.25 },
      { opacity: 0.7, transform: "scale(1.15)", offset: 0.7 },
      { opacity: 0, transform: "scale(.6)" }
    ], { duration: dur, easing: "ease-in-out", fill: "both" });

    /* شرارات تنطلق حوالين الهدية */
    var chars = ["✦", "✧", "★", "•"], n = mega ? 26 : (big ? 18 : 12);
    for (var i = 0; i < n; i++) {
      var sp = document.createElement("span"); sp.className = "sp";
      sp.textContent = chars[i % chars.length];
      sp.style.fontSize = (10 + Math.random() * 14) + "px";
      box.appendChild(sp);
      var ang = (Math.PI * 2 * i) / n + Math.random() * 0.5, rad = size * (0.7 + Math.random() * 0.45);
      sp.animate([
        { transform: "translate(-50%,-50%) scale(.2)", opacity: 0 },
        { transform: "translate(calc(-50% + " + Math.cos(ang) * rad * 0.55 + "px),calc(-50% + " + Math.sin(ang) * rad * 0.55 + "px)) scale(1.1)", opacity: 1, offset: 0.3 },
        { transform: "translate(calc(-50% + " + Math.cos(ang) * rad + "px),calc(-50% + " + Math.sin(ang) * rad + "px)) scale(.4)", opacity: 0 }
      ], { duration: 1000 + Math.random() * 500, delay: 380 + Math.random() * 700, easing: "ease-out", fill: "both" });
    }
  }
  function queueGiftFx(ev) {
    var t = Date.now();
    giftFxNext = Math.max(giftFxNext, t);
    var d = giftFxNext - t;
    giftFxNext += ev.lk ? 650 : 2400; /* لو رميت على أكتر من واحد: بتظهر واحدة ورا التانية */
    setTimeout(function () { playGiftFx(ev); }, d);
  }
  function attachGiftFx(id) {
    offDb("giftFx");
    if (!cloud.on || !cloud.db) return;
    var q = roomRef(id).child("giftFx").limitToLast(30), ready = false;
    onDb("giftFx", q, "child_added", function (snap) {
      if (!ready) return;
      var ev = snap.val();
      if (ev) queueGiftFx(ev);
    });
    q.once("value").then(function () { ready = true; }).catch(function () { ready = true; });
  }
  function broadcastGiftFx(r, g, to) {
    var ev = {
      from: S.me.id, to: to, fromName: S.me.name || "", toName: resolveLiveUser(to).name || "",
      gid: g.id, e: g.e || "🎁", img: g.image || "", n: g.n || "", p: Number(g.p) || 0, lk: isLuckyGift(g) ? 1 : 0, snd: g.sound || "", fs: g.full === false ? 0 : 1, t: serverTs()
    };
    if (!cloud.on || !cloud.db) { queueGiftFx(ev); return; }
    var ref = roomRef(r.id).child("giftFx").push();
    ref.set(ev).then(function () { setTimeout(function () { ref.remove().catch(function () { /* */ }); }, 20000); })
      .catch(function () { queueGiftFx(ev); });
  }


  /* ===================================================================
   * شريط الهدايا العام (Gift Banner) — يظهر فوق كل الشاشات: الغرف + الرئيسية
   * الأحداث في giftBanners (السيرفر بيكتبها للهدايا العادية، والكلاينت للحظ)
   * =================================================================== */
  var GB_FRAME = "data:image/webp;base64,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";
  var gbQueue = [], gbBusy = false, gbSeen = {};
  function ensureGiftBannerStyle() {
    if ($("rv-gb-style")) return;
    var st = document.createElement("style"); st.id = "rv-gb-style";
    st.textContent =
      "#rv-gb-layer{position:fixed;left:0;right:0;top:0;z-index:10000;pointer-events:none;display:flex;justify-content:center;padding-top:calc(env(safe-area-inset-top,0px) + 4px)}" +
      ".rv-gb{position:relative;width:min(96vw,440px);aspect-ratio:1000/419;container-type:inline-size;direction:ltr;will-change:transform,opacity;filter:drop-shadow(0 8px 14px rgba(40,10,120,.55))}" +
      ".rv-gb>img.fr{position:absolute;inset:0;width:100%;height:100%;display:block;z-index:3}" +
      ".rv-gb .av{position:absolute;z-index:4;left:20.6%;top:57.4%;width:24.2%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:#1b0f4a center/cover no-repeat;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:9cqw;overflow:hidden}" +
      ".rv-gb .tx{position:absolute;z-index:4;left:37.5%;width:41%;top:33%;height:42%;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:1.1cqw;text-align:center;overflow:hidden}" +
      ".rv-gb .l1{max-width:100%;display:flex;align-items:baseline;justify-content:center;gap:1.6cqw;white-space:nowrap}" +
      ".rv-gb .nm{font-size:4.6cqw;font-weight:900;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.8),0 0 8px rgba(160,120,255,.8);overflow:hidden;text-overflow:ellipsis;max-width:23cqw}" +
      ".rv-gb .id{font-size:3.1cqw;font-weight:800;color:#ffd96b;text-shadow:0 1px 2px rgba(0,0,0,.8);flex:none}" +
      ".rv-gb .l2{max-width:100%;display:flex;align-items:center;justify-content:center;gap:1.4cqw;font-size:3.7cqw;font-weight:800;color:#e9e0ff;white-space:nowrap;text-shadow:0 1px 3px rgba(0,0,0,.85)}" +
      ".rv-gb .l2 b{color:#ffd96b;font-weight:900;overflow:hidden;text-overflow:ellipsis;max-width:19cqw}" +
      ".rv-gb .gf{position:absolute;z-index:4;left:84.2%;top:55.5%;width:21%;aspect-ratio:1;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;font-size:12cqw;line-height:1}" +
      ".rv-gb .gf img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 6px rgba(0,0,0,.6))}" +
      "@keyframes rvGbPop{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.14)}}" +
      ".rv-gb .gf{animation:rvGbPop 1.1s ease-in-out .6s 3}";
    document.head.appendChild(st);
  }
  function gbBuild(ev) {
    var fu = (ev.from && resolveLiveUser(ev.from)) || {}, tu = (ev.to && resolveLiveUser(ev.to)) || {};
    var fn = ev.fromName || fu.name || "مستخدم", tn = ev.toName || tu.name || "مستخدم";
    var fsid = ev.fromSid || fu.specialId || "", photo = ev.fromPhoto || fu.photo || "";
    var avStyle = /^(https?:|data:image\/)/.test(String(photo)) ? ' style="background-image:url(\'' + esc(photo) + '\')"' : "";
    var avTxt = avStyle ? "" : esc(initials(fn));
    var gift = ev.img ? '<img src="' + esc(ev.img) + '" alt="" />' : '<span>' + esc(ev.e || "🎁") + '</span>';
    var el = document.createElement("div"); el.className = "rv-gb";
    el.innerHTML =
      '<div class="av"' + avStyle + '>' + avTxt + '</div>' +
      '<div class="gf">' + gift + '</div>' +
      '<img class="fr" src="' + GB_FRAME + '" alt="" />' +
      '<div class="tx"><div class="l1"><span class="nm">' + esc(fn) + '</span>' + (fsid ? '<span class="id">ID:' + esc(fsid) + '</span>' : "") + '</div>' +
      '<div class="l2"><span>أرسل إلى</span><b>' + esc(tn) + '</b></div></div>' +
      '';
    return el;
  }
  function gbNext() {
    if (gbBusy || !gbQueue.length) return;
    gbBusy = true;
    var ev = gbQueue.shift();
    ensureGiftBannerStyle();
    var layer = $("rv-gb-layer");
    if (!layer) { layer = document.createElement("div"); layer.id = "rv-gb-layer"; document.body.appendChild(layer); }
    var el = gbBuild(ev); layer.appendChild(el);
    var hold = (Number(ev.p) || 0) >= 2000 ? 6000 : 4200;
    function end() { if (el.parentNode) el.parentNode.removeChild(el); gbBusy = false; setTimeout(gbNext, 150); }
    if (!el.animate) { setTimeout(end, hold); return; }
    var inA = el.animate([
      { transform: "translateY(-130%) scale(.92)", opacity: 0 },
      { transform: "translateY(6%) scale(1.03)", opacity: 1, offset: 0.7 },
      { transform: "translateY(0) scale(1)", opacity: 1 }
    ], { duration: 650, easing: "cubic-bezier(.2,.9,.3,1)", fill: "both" });
    inA.onfinish = function () {
      setTimeout(function () {
        var outA = el.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-130%)", opacity: 0 }], { duration: 450, easing: "ease-in", fill: "both" });
        outA.onfinish = end; setTimeout(end, 700);
      }, hold);
    };
  }
  function queueGiftBanner(ev) {
    if (!ev) return;
    var key = ev.k || ((ev.from || "") + ">" + (ev.to || "") + ":" + (ev.giftId || ev.gid || "") + ":" + (ev.t || ""));
    if (gbSeen[key]) return; gbSeen[key] = 1;
    /* منع تكرار نفس الهدية (السيرفر + الكلاينت بيكتبوا نفس الحدث): نفس المرسل/المستلم/الهدية خلال 4 ثواني = شريط واحد */
    var sig = (ev.from || "") + ">" + (ev.to || "") + ":" + (ev.giftId || ev.gid || ""), tn = Date.now();
    if (gbSeen["sig:" + sig] && tn - gbSeen["sig:" + sig] < 4000) return;
    gbSeen["sig:" + sig] = tn;
    if (gbQueue.length >= 8) gbQueue.shift(); /* منع التكدس */
    gbQueue.push(ev); gbNext();
  }
  function attachGiftBanner() {
    offDb("giftBanner");
    if (!cloud.on || !cloud.db) return;
    var q = cloud.db.ref("giftBanners").limitToLast(1), ready = false;
    onDb("giftBanner", q, "child_added", function (snap) {
      if (!ready) return;
      var ev = snap.val(); if (!ev) return;
      if (typeof ev.t === "number" && Math.abs(Date.now() - ev.t) > 90000) return; /* حدث قديم */
      ev.k = snap.key; queueGiftBanner(ev);
    }, function (er) { try { console.error("[giftBanner] read refused — check Firebase rules for giftBanners", er); } catch (x) { /* */ } });
    q.once("value").then(function () { ready = true; }).catch(function () { ready = true; });
  }
  /* ===================================================================
   * بنر دخول الغرفة (Entry Banner) — يظهر 3 ثواني لما مستخدم يدخل الغرفة
   * فيه صورته واسمه، ويظهر لكل اللي في الغرفة (من غير أي كتابة جديدة في Firebase:
   * بنسمع على rooms/{id}/listeners اللي التطبيق بيكتب فيه أصلاً عند الدخول)
   * =================================================================== */
  var EF_FRAME = "data:image/webp;base64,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";
  var EF_MS = 6000, efQueue = [], efActive = 0, efLast = {};
  function ensureEntryFxStyle() {
    if ($("rv-ef-style")) return;
    var st = document.createElement("style"); st.id = "rv-ef-style";
    st.textContent =
      "#rv-ef-layer{position:fixed;left:0;right:0;top:56%;z-index:9990;pointer-events:none;display:flex;flex-direction:column;align-items:flex-end;gap:2px;overflow:hidden;padding:4px 6px 4px 0}" +
      ".rv-ef{position:relative;width:min(46vw,185px);aspect-ratio:1290/416;container-type:inline-size;direction:ltr;will-change:transform,opacity;filter:drop-shadow(0 8px 14px rgba(40,10,120,.55))}" +
      ".rv-ef>img.fr{position:absolute;inset:0;width:100%;height:100%;display:block;z-index:3}" +
      ".rv-ef .av{position:absolute;z-index:4;left:19.1%;top:62%;width:15.3%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:#1b0f4a center/cover no-repeat;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:6cqw;overflow:hidden}" +
      ".rv-ef .tx{position:absolute;z-index:4;left:35.5%;width:47%;top:50%;height:28%;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:.6cqw;text-align:center;overflow:hidden}" +
      ".rv-ef .nm{max-width:100%;font-size:5.4cqw;font-weight:900;line-height:1.15;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px rgba(0,0,0,.85),0 0 8px rgba(160,120,255,.85)}" +
      ".rv-ef .sb{font-size:3.2cqw;font-weight:800;line-height:1.1;color:#ffd96b;white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,.85)}";
    document.head.appendChild(st);
  }
  function efBuild(uid) {
    var u = resolveLiveUser(uid) || {}, nm = u.name || "مستخدم", photo = u.photo || "";
    var avStyle = /^(https?:|data:image\/)/.test(String(photo)) ? ' style="background-image:url(\'' + esc(photo) + '\')"' : "";
    var el = document.createElement("div"); el.className = "rv-ef";
    el.innerHTML =
      '<div class="av"' + avStyle + '>' + (avStyle ? "" : esc(initials(nm))) + '</div>' +
      '<img class="fr" src="' + EF_FRAME + '" alt="" />' +
      '<div class="tx"><span class="nm">' + esc(nm) + '</span><span class="sb">دخل الغرفة 👑</span></div>';
    return el;
  }
  function efNext() {
    if (!UI.roomId) { efQueue.length = 0; return; } /* ما نعرضش لو الغرفة مش مفتوحة */
    while (efActive < 3 && efQueue.length) efShow(efQueue.shift()); /* لحد 3 بنرات مع بعض */
  }
  function efShow(uid) {
    efActive++;
    ensureEntryFxStyle();
    var layer = $("rv-ef-layer");
    if (!layer) { layer = document.createElement("div"); layer.id = "rv-ef-layer"; document.body.appendChild(layer); }
    var el = efBuild(uid); layer.appendChild(el);
    var done = false;
    function end() { if (done) return; done = true; if (el.parentNode) el.parentNode.removeChild(el); efActive = Math.max(0, efActive - 1); efNext(); }
    if (!el.animate) { setTimeout(end, EF_MS); return; }
    /* 6 ثواني: يدخل من اليمين بسرعة (~0.4 ث) وبعدها يختفي تدريجياً لحد ما يتلاشى */
    el.animate([
      { transform: "translateX(115%)", opacity: 0, offset: 0, easing: "ease-out" },
      { transform: "translateX(0)", opacity: 1, offset: 0.07, easing: "linear" },
      { transform: "translateX(0)", opacity: 0, offset: 1 }
    ], { duration: EF_MS, fill: "both" }).onfinish = end;
    setTimeout(end, EF_MS + 400);
  }
  function queueEntryFx(uid) {
    if (!uid || !UI.roomId) return;
    var t = Date.now();
    if (efLast[uid] && t - efLast[uid] < 5000) return; /* نفس الشخص خلال 5 ثواني = بنر واحد */
    efLast[uid] = t;
    if (efQueue.length >= 4) efQueue.shift(); /* منع التكدس لو دخل ناس كتير مرة واحدة */
    efQueue.push(uid); efNext();
  }
  function attachEntryFx(id) {
    offDb("entryFx"); efQueue.length = 0; efLast = {};
    if (!cloud.on || !cloud.db) return;
    var me = S.me && S.me.id, q = roomRef(id).child("listeners"), ready = false;
    onDb("entryFx", q, "child_added", function (snap) {
      if (!ready || snap.key === me) return; /* اللي موجودين قبلي ما يظهروش، وأنا بيظهرلي محلياً */
      queueEntryFx(snap.key);
    });
    q.once("value").then(function () { ready = true; }).catch(function () { ready = true; });
  }

  /* هدايا الحظ بتعدي على Cloud Function مش السيرفر ده، فالكلاينت بيكتب الشريط بنفسه */
  function pushGiftBanner(g, to, roomId) {
    try {
      if (!cloud.on || !cloud.db) return;
      var fu = resolveLiveUser(S.me.id), tu = resolveLiveUser(to), ref = cloud.db.ref("giftBanners").push();
      var bev = {
        from: S.me.id, to: to, roomId: roomId || "", fromName: fu.name || "", fromSid: fu.specialId || "", fromPhoto: fu.photo || "",
        toName: tu.name || "", toSid: tu.specialId || "", giftId: g.id, n: g.n || "", e: g.e || "🎁", img: g.image || "", p: Number(g.p) || 0, t: serverTs()
      };
      queueGiftBanner(Object.assign({}, bev, { t: Date.now() })); /* المرسل يشوف شريطه فوراً حتى لو الكتابة على Firebase اترفضت */
      ref.set(bev).then(function () { setTimeout(function () { ref.remove().catch(function (er) { try { console.error("[giftBanner] write refused — check Firebase rules", er); } catch (x) { /* */ } }); }, 60000); }).catch(function () { /* */ });
    } catch (e) { /* */ }
  }

  /* ===================================================================
   * REAL VOICE v27 — نظام الحظ من السيرفر + زر إعادة الإرسال + التحكم بالتصميم
   * كل منطق الحظ والرصيد يتم في Cloud Functions (luckySend). المتصفح يعرض النتيجة فقط.
   * =================================================================== */
  var LUCKY = { enabled: false, gifts: {}, general: null };
  function isLuckyGift(g) {
    if (!g || !LUCKY.enabled) return false;
    var c = LUCKY.gifts && LUCKY.gifts[g.id];
    if (c && c.enabled === false) return false;
    return !!((c && c.enabled === true) || (g.luck && g.luck.enabled));
  }
  function newTxId() {
    var a = new Uint32Array(4); (global.crypto || window.crypto).getRandomValues(a);
    return "tx" + Date.now().toString(36) + Array.prototype.map.call(a, function (x) { return x.toString(36); }).join("");
  }
  async function callFunctionsApi(name, payload) {
    var token = await getIdTokenOrNull();
    if (!token) return { ok: false, code: "AUTH", error: "ابدأ التطبيق أولاً بحساب مسجل" };
    try {
      var resp = await fetch(FUNCTIONS_BASE + "/" + name, {
        method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify(payload || {})
      });
      var data = await resp.json().catch(function () { return null; });
      if (!data) return { ok: false, network: true, error: "تعذر قراءة رد الخادم" };
      return data;
    } catch (e) { return { ok: false, network: true, code: "NETWORK", error: "لا يوجد اتصال بالإنترنت" }; }
  }
  function luckyErrorText(res) {
    var c = String((res && res.code) || "");
    if (c === "INSUFFICIENT") return "رصيدك غير كافٍ لإرسال هذه الهدية — اشحن رصيدك أولاً 🪙";
    if (c === "FEATURE_DISABLED") return "نظام هدايا الحظ متوقف مؤقتاً";
    if (c === "PENDING") return "العملية قيد المعالجة، انتظر لحظات";
    if (c === "RECIPIENT") return "المستلم غير متواجد داخل الغرفة";
    if (res && res.network) return "انقطع الاتصال بالإنترنت — لم يتم خصم أي رصيد، حاول مرة أخرى";
    return mapLuckyErrorArabic((res && res.error) || "") || "تعذر إرسال الهدية";
  }

  /* ---------- إرسال الهدية (عادية أو محظوظة) ---------- */
  var giftBusy = false, lastGiftJob = null;
  async function sendOneNormal(r, g, to) {
    return await callEconomyApi("sendGift", { roomId: r.id, toUid: to, giftId: g.id });
  }
  async function sendOneLucky(r, g, to, qty) {
    var txId = newTxId(), body = { txId: txId, roomId: r.id, toUid: to, giftId: g.id, qty: qty };
    var res = await callFunctionsApi("luckySend", body);
    if (res && res.network) { await new Promise(function (ok) { setTimeout(ok, 1200); }); res = await callFunctionsApi("luckySend", body); } /* نفس txId = آمن من التكرار */
    return res;
  }
  function luckyMessage(res) {
    if (res.refunded > 0) return "⚠️ وصلت للحد الأقصى للأرباح — تم رد سعر الهدية كاملاً (" + fmtCoins(res.refunded) + " 🪙)";
    if (res.payout > 0) return "🍀 ربحت " + fmtCoins(res.payout) + " 🪙" + (res.mult ? " (" + res.mult + "×)" : "") + (res.capped ? " — تم تقييد الربح بسبب الحد الأقصى (كان " + fmtCoins(res.wanted) + ")" : "");
    return "🍀 لم تربح هذه المرة";
  }
  /* returns true إذا نجح الإرسال لمستلم واحد على الأقل */
  async function sendGiftAction(job) {
    if (giftBusy) return false;
    var r = getRoom(job.roomId); if (!r) { toast("الغرفة غير متاحة"); return false; }
    var g = getActiveGifts().filter(function (x) { return x.id === job.giftId; })[0];
    if (!g) { toast("الهدية غير متاحة حالياً"); return false; }
    var price = Math.max(0, Number(g.p) || 0), qty = Math.max(1, job.qty || 1), me = S.me.id, lucky = isLuckyGift(g);
    if (price * job.targets.length * qty > getTotalSpendableCoins()) { toast("رصيدك غير كافٍ لإرسال هذه الهدية — اشحن رصيدك أولاً 🪙"); return false; }
    giftBusy = true;
    var sentTo = [], failMsg = "", giftDiamonds = 0;
    try {
      for (var j = 0; j < job.targets.length; j++) {
        var to = job.targets[j], res, okCount = 0;
        /* إرسال الهدية للنفس مسموح دائماً. هدايا الحظ عند إرسالها للنفس
           تُنفّذ كهدية عادية عبر خادم المحفظة حتى لا تُرفض بواسطة luckySend
           الذي يمنع حالياً استهداف نفس الحساب. يحصل الحساب على الماسات كالمعتاد. */
        var useLucky = lucky && String(to) !== String(me);
        if (useLucky) {
          res = await sendOneLucky(r, g, to, qty);
          if (!(res && res.ok)) { failMsg = luckyErrorText(res); break; }
          if (res.balance != null) S.me.coins = Math.max(0, Number(res.balance));
          okCount = qty;
          var lm = luckyMessage(res);
          pushRoomMsg(r, { uid: me, from: me, text: lm, type: "gift" }); toast(lm);
        } else {
          for (var q = 0; q < qty; q++) {
            res = await sendOneNormal(r, g, to);
            if (!(res && res.ok !== false)) { failMsg = (res && res.error) || "تعذر إرسال الهدية"; break; }
            if (res.balance != null) S.me.coins = Math.max(0, Number(res.balance));
            if (res.senderBonusBalance != null) S.me.senderBonusBalance = Math.max(0, Number(res.senderBonusBalance));
            if (res.diamonds > 0) giftDiamonds += Number(res.diamonds);
            okCount++;
          }
        }
        if (okCount > 0) {
          sentTo.push(to);
          broadcastGiftFx(r, g, to);
          pushGiftBanner(g, to, r.id);
          roomRef(r.id).child("seatHearts/" + to).transaction(function (c) { return (Number(c) || 0) + price * okCount; });
          roomRef(r.id).child("giftTotal").transaction(function (c) { return (Number(c) || 0) + price * okCount; });
          roomRef(r.id).child("giftSenders/" + me).transaction(function (c) { return (Number(c) || 0) + price * okCount; });
        }
        if (failMsg) break;
      }
    } finally { giftBusy = false; }
    if (failMsg) toast(failMsg);
    if (!sentTo.length) return false;
    if (giftDiamonds > 0 && sentTo.indexOf(me) >= 0 && sentTo.length === 1) toast("💎 رجع لمحفظتك " + fmtCoins(giftDiamonds) + " ماسة");
    try { closeSheet(); renderTop(); } catch (e) { /* */ }
    pushRoomMsg(r, { uid: me, from: me, text: "أرسل " + (g.e || "🎁") + " " + (g.n || "") + (qty > 1 ? " ×" + qty : "") + " إلى " + sentTo.map(function (t) { return t === me ? "نفسه" : resolveLiveUser(t).name; }).join("، "), type: "gift" });
    lastGiftJob = { roomId: job.roomId, giftId: job.giftId, targets: job.targets.slice(), qty: qty };
    armRepeatButton();
    return true;
  }

  /* ---------- زر 🔁 إرسال نفس الهدية (5 ثوانٍ) ---------- */
  var REPEAT_MS = 5000, repeatExpires = 0, repeatEl = null, repeatTick = null;
  function ensureRepeatStyle() {
    if ($("rv-repeat-style")) return;
    var st = document.createElement("style"); st.id = "rv-repeat-style";
    st.textContent = "#rv-repeat{position:fixed;left:50%;bottom:calc(var(--safe-bot,0px) + 92px);transform:translate(-50%,24px) scale(.9);opacity:0;pointer-events:none;z-index:300;transition:transform .28s cubic-bezier(.2,.9,.3,1.2),opacity .22s}" +
      "#rv-repeat.show{transform:translate(-50%,0) scale(1);opacity:1;pointer-events:auto}" +
      "#rv-repeat button{position:relative;overflow:hidden;border:0;border-radius:999px;padding:13px 26px;font:inherit;font-weight:900;font-size:15px;color:#fff;cursor:pointer;background:var(--rv-repeat-bg,linear-gradient(135deg,var(--brand,#7c3aed),var(--brand-2,#db2777)));box-shadow:0 10px 28px rgba(124,58,237,.55),0 0 0 2px rgba(255,255,255,.18) inset;white-space:nowrap}" +
      "#rv-repeat button:active{transform:scale(.96)}#rv-repeat button:disabled{opacity:.7}" +
      "#rv-repeat .rp-bar{position:absolute;left:0;bottom:0;height:4px;width:100%;background:rgba(255,255,255,.85);transform-origin:right;transform:scaleX(1)}" +
      "#rv-repeat.run .rp-bar{animation:rvRp " + REPEAT_MS + "ms linear forwards}@keyframes rvRp{to{transform:scaleX(0)}}";
    document.head.appendChild(st);
  }
  function ensureRepeatEl() {
    if (repeatEl && document.body.contains(repeatEl)) return repeatEl;
    ensureRepeatStyle();
    repeatEl = document.createElement("div"); repeatEl.id = "rv-repeat";
    repeatEl.innerHTML = "<button type='button'><span class='rp-t'>🔁 إرسال نفس الهدية</span><i class='rp-bar'></i></button>";
    document.body.appendChild(repeatEl);
    repeatEl.querySelector("button").onclick = async function () {
      if (giftBusy || !lastGiftJob || Date.now() > repeatExpires) return;
      var btn = this; btn.disabled = true;
      try { await sendGiftAction(lastGiftJob); } finally { btn.disabled = false; }
      /* عند الفشل لا يُعاد العداد: الزر يبقى حتى انتهاء مهلته الأصلية */
    };
    return repeatEl;
  }
  function hideRepeatButton() {
    repeatExpires = 0;
    if (repeatEl) repeatEl.classList.remove("show", "run");
    if (repeatTick) { clearInterval(repeatTick); repeatTick = null; }
  }
  function armRepeatButton() {
    var el = ensureRepeatEl(), th = THEME_CACHE && THEME_CACHE.repeat;
    var t = el.querySelector(".rp-t"); if (t) t.textContent = (th && th.text) || "🔁 إرسال نفس الهدية";
    el.style.setProperty("--rv-repeat-bg", (th && th.bg) || "");
    repeatExpires = Date.now() + REPEAT_MS;
    el.classList.remove("run"); void el.offsetWidth; el.classList.add("show", "run");
    if (repeatTick) clearInterval(repeatTick);
    repeatTick = setInterval(function () {
      var rv = $("room-view"), open = rv && rv.classList.contains("open");
      if (!lastGiftJob || !open || UI.roomId !== lastGiftJob.roomId || (Date.now() >= repeatExpires && !giftBusy)) hideRepeatButton();
    }, 200);
  }

  /* ---------- إعدادات الحظ والتصميم من Firebase ---------- */
  var THEME_CACHE = null, themeObserver = null, themeBusy = false, themeTimer = null;
  try { THEME_CACHE = JSON.parse(global.localStorage.getItem("rv_theme_cache_v1") || "null"); } catch (e) { THEME_CACHE = null; }
  function themeIsUrl(v) { return /^(https:\/\/|data:image\/)/.test(String(v || "")); }
  function setIconContent(el, v) {
    if (!el) return;
    if (themeIsUrl(v)) {
      var im = el.firstElementChild;
      if (im && im.tagName === "IMG" && im.getAttribute("src") === v) return;
      el.textContent = ""; var i2 = document.createElement("img"); i2.src = v; i2.alt = ""; i2.style.cssText = "width:1.3em;height:1.3em;object-fit:contain;vertical-align:middle"; el.appendChild(i2);
    } else if (el.textContent !== v) el.textContent = v;
  }
  function applyThemeDom(t) {
    if (!t || themeBusy) return; themeBusy = true;
    try {
      var navMap = t.nav || {};
      Object.keys(navMap).forEach(function (k) {
        var b = document.querySelector(".navbtn[data-page='" + k + "']"); if (!b) return; if (b.querySelector(".nav-ic")) return;
        var sp = b.querySelectorAll(":scope > span:not(.badge-dot)");
        if (navMap[k].icon && sp[0]) setIconContent(sp[0], navMap[k].icon);
        if (navMap[k].label && sp[1] && sp[1].textContent !== navMap[k].label) sp[1].textContent = navMap[k].label;
      });
      (t.icons || []).forEach(function (rule) {
        if (!rule.selector || !rule.value) return;
        var els; try { els = document.querySelectorAll(rule.selector); } catch (e) { return; }
        for (var i = 0; i < els.length; i++) setIconContent(els[i], rule.value);
      });
      if (t.appName) {
        var bl = document.querySelectorAll(".app-brand-label");
        for (var i = 0; i < bl.length; i++) if (bl[i].textContent !== t.appName) bl[i].textContent = t.appName;
      }
      if (t.splashLogo) { var si = document.querySelector(".splash-img"); if (si && si.getAttribute("src") !== t.splashLogo) si.src = t.splashLogo; }
    } finally { themeBusy = false; }
  }
  function applyTheme(t) {
    THEME_CACHE = t || null;
    var st = $("rv-theme-style");
    if (!st) { st = document.createElement("style"); st.id = "rv-theme-style"; document.head.appendChild(st); }
    if (!t) { st.textContent = ""; return; }
    var map = { bg: "--bg", bg2: "--bg-2", card: "--card", card2: "--card-2", ink: "--ink", muted: "--muted", brand: "--brand", brand2: "--brand-2", cyan: "--cyan", gold: "--gold", accent: "--accent", cream: "--cream", ok: "--ok", bad: "--bad" };
    var css = ":root{", c = t.colors || {};
    Object.keys(map).forEach(function (k) { if (c[k]) css += map[k] + ":" + c[k] + " !important;"; });
    if (t.fontFamily) css += "--rv-font:" + t.fontFamily + ";";
    css += "}";
    if (t.fontFamily) css += "body,button,input,textarea,select{font-family:var(--rv-font),system-ui,sans-serif !important}";
    if (t.radius != null) css += ".btn,.glass,.rv-card,.card,.gb-slot,.gf-chip{border-radius:" + Number(t.radius) + "px}";
    if (t.bgImage && themeIsUrl(t.bgImage)) css += "body{background-image:url('" + t.bgImage + "');background-size:cover;background-attachment:fixed}";
    if (t.customCss) css += "\n" + t.customCss;
    st.textContent = css;
    if (t.fontUrl && /^https:\/\/fonts\.googleapis\.com\//.test(t.fontUrl) && !$("rv-theme-font")) {
      var l = document.createElement("link"); l.id = "rv-theme-font"; l.rel = "stylesheet"; l.href = t.fontUrl; document.head.appendChild(l);
    }
    if (t.appName) document.title = t.appName;
    applyThemeDom(t);
    if (!themeObserver && global.MutationObserver) {
      themeObserver = new MutationObserver(function () {
        if (themeBusy) return; clearTimeout(themeTimer);
        themeTimer = setTimeout(function () { applyThemeDom(THEME_CACHE); }, 250);
      });
      themeObserver.observe(document.body, { childList: true, subtree: true });
    }
  }
  if (THEME_CACHE) { try { applyTheme(THEME_CACHE); } catch (e) { /* */ } }
  function startAdminConfigListeners() {
    onDb("app", cloud.db.ref("luckySettings"), "value", function (snap) {
      var v = snap.val() || {};
      LUCKY.enabled = v.enabled === true; LUCKY.gifts = v.gifts || {}; LUCKY.general = v.general || null;
    });
    onDb("app", cloud.db.ref("appConfig/theme"), "value", function (snap) {
      var t = snap.val() || null;
      try { global.localStorage.setItem("rv_theme_cache_v1", JSON.stringify(t)); } catch (e) { /* */ }
      applyTheme(t);
    });
  }

  function giftSheet() {
    try {
      if (!S || !S.me) { toast("\u0627\u0646\u062a\u0638\u0631 \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u062d\u0633\u0627\u0628"); return; }
      if (!getRoom(UI.roomId)) { toast("\u0627\u062f\u062e\u0644 \u063a\u0631\u0641\u0629 \u0623\u0648\u0644\u0627\u064b \u0644\u0625\u0631\u0633\u0627\u0644 \u0647\u062f\u064a\u0629"); return; }
      giftSheetInner();
    } catch (e) {
      try { console.error("[gift-sheet]", e); } catch (e2) { /* */ }
      toast("\u062a\u0639\u0630\u0631 \u0641\u062a\u062d \u0635\u0646\u062f\u0648\u0642 \u0627\u0644\u0647\u062f\u0627\u064a\u0627: " + ((e && e.message) || e));
    }
  }
  /* ===== صندوق الهدايا (تصميم جديد): المستلمون فوق — الأقسام — شبكة الهدايا — شريط الإرسال ===== */
  function ensureGiftSheetStyle() {
    if ($("gx-style")) return;
    var st = document.createElement("style"); st.id = "gx-style";
    st.textContent =
      ".gx{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;max-height:inherit;color:#fff}" +
      ".gx-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px 2px}" +
      ".gx-ttl{font-size:17px;font-weight:900}.gx-to{font-size:12.5px;font-weight:700;color:#9a9aa3}" +
      ".gx-who{display:flex;gap:12px;overflow-x:auto;padding:10px 16px 12px;scrollbar-width:none;flex:0 0 auto}" +
      ".gx-who::-webkit-scrollbar{display:none}" +
      ".gx-p{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:5px;width:58px;background:none;border:0;color:#9a9aa3;font:inherit;font-size:11px;font-weight:700;padding:0;cursor:pointer}" +
      ".gx-p.on{color:#fff}" +
      ".gx-pw{position:relative}" +
      ".gx-pa{width:48px;height:48px;border-radius:50%;overflow:hidden;background:#26262b;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;color:#fff;border:2px solid transparent;opacity:.55;transition:opacity .15s,box-shadow .15s}" +
      ".gx-pa img{width:100%;height:100%;object-fit:cover}" +
      ".gx-p.on .gx-pa{border-color:var(--brand);opacity:1;box-shadow:0 0 0 3px rgba(106,90,205,.38)}" +
      ".gx-chk{position:absolute;bottom:-2px;right:-2px;width:18px;height:18px;border-radius:50%;background:var(--brand);color:#fff;font-size:11px;font-weight:900;display:none;align-items:center;justify-content:center;border:2px solid #0b0b0d}" +
      ".gx-p.on .gx-chk{display:flex}" +
      ".gx-pn{max-width:58px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".gx-tabs{display:flex;gap:8px;padding:10px 16px;overflow-x:auto;scrollbar-width:none;border-top:1px solid rgba(255,255,255,.08);flex:0 0 auto}" +
      ".gx-tabs::-webkit-scrollbar{display:none}" +
      ".gx-tab{flex:0 0 auto;border:0;border-radius:999px;padding:8px 15px;background:#1d1d22;color:#a5a5ad;font:inherit;font-size:14px;font-weight:800;white-space:nowrap}" +
      ".gx-tab.on{background:#fff;color:#0b0b0d}.gx-tab.lk.on{background:linear-gradient(135deg,#34d399,#10b981);color:#04210f}" +
      ".gx-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:4px 12px 12px;overflow-y:auto;flex:1 1 auto;min-height:160px;align-content:start;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y}" +
      ".gx-it{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 4px 8px;border-radius:14px;background:#15151a;border:2px solid transparent;cursor:pointer;text-align:center}" +
      ".gx-it.sel{border-color:var(--brand);background:#1b2236}" +
      ".gx-ic{height:56px;display:flex;align-items:center;justify-content:center;font-size:40px;line-height:1}" +
      ".gx-ic img{max-width:60px;max-height:56px;object-fit:contain}" +
      ".gx-nm{font-size:12px;font-weight:700;color:#cfcfd4;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".gx-pr{font-size:13px;font-weight:800;color:#ffd24a;display:flex;align-items:center;gap:3px}" +
      ".gx-lkb{position:absolute;top:4px;left:5px;font-size:12px}" +
      ".gx-hint{padding:0 16px 8px;font-size:12px;font-weight:700;color:#8fd3ff;text-align:center;flex:0 0 auto}" +
      ".gx-empty{grid-column:1/-1;text-align:center;color:#85858c;padding:36px 12px;font-size:14px;line-height:1.7}" +
      ".gx-foot{display:flex;align-items:center;gap:10px;padding:10px 14px 12px;border-top:1px solid rgba(255,255,255,.08);background:#0b0b0d;flex:0 0 auto}" +
      ".gx-bal{display:flex;align-items:center;gap:6px;background:#1d1d22;border-radius:999px;padding:10px 14px;font-size:15px;font-weight:800;white-space:nowrap}" +
      ".gx-qw{position:relative}" +
      ".gx-q{border:0;border-radius:999px;padding:11px 14px;font:inherit;font-size:15px;font-weight:800;color:#fff;background:#2a2b30;white-space:nowrap}" +
      ".gx-qp{display:none;position:absolute;bottom:54px;right:0;flex-direction:column;gap:2px;background:#2a2b2f;border-radius:14px;padding:6px;min-width:76px;box-shadow:0 10px 30px rgba(0,0,0,.6);z-index:5;max-height:40vh;overflow-y:auto}" +
      ".gx-qp button{border:0;background:none;color:#e5e5ea;font:inherit;font-size:16px;font-weight:800;padding:8px 12px;border-radius:10px}" +
      ".gx-qp button.on{background:var(--brand);color:#fff}" +
      ".gx-send{flex:1;border:0;border-radius:999px;padding:12px 14px;font:inherit;font-size:16px;font-weight:900;color:#0b1020;background:linear-gradient(180deg,#8cb6ff,var(--brand));white-space:nowrap;display:flex;align-items:center;justify-content:center;gap:6px}" +
      ".gx-send:disabled{opacity:.45}.gx-send.low{background:#ef4444;color:#fff}";
    document.head.appendChild(st);
  }

  function giftSheetInner() {
    var r = getRoom(UI.roomId); if (!r) return;
    hideRepeatButton(); ensureGiftFxStyle(); ensureGiftSheetStyle();
    var me = S.me.id, targets = [me]; /* أنت دايماً أول واحد في القائمة — تقدر تبعت لنفسك حتى لو لوحدك في الغرفة */
    getRoomParticipantIds(r).forEach(function (id) { if (id && id !== me && targets.indexOf(id) < 0) targets.push(id); });
    if (UI.giftTarget && targets.indexOf(UI.giftTarget) < 0) targets.push(UI.giftTarget);
    var picked = {};
    picked[(UI.giftTarget && targets.indexOf(UI.giftTarget) >= 0) ? UI.giftTarget : (targets[1] || me)] = true;

    var gifts = getActiveGifts().filter(function (g) { return g && g.id; });
    if (!gifts.length) {
      openSheet("<h3>🎁 صندوق الهدايا</h3><div class='empty'>جاري تحميل الهدايا...</div>");
      pullGiftsFromServer(function () {
        if (getActiveGifts().length && UI.roomId) giftSheetInner();
        else openSheet("<h3>🎁 صندوق الهدايا</h3><div class='empty'>لا توجد هدايا متاحة حالياً.</div>");
      });
      return;
    }

    var TABS = [
      { k: "عادة", t: "🎁 عادية" }, { k: "الحظ", t: "🍀 الحظ", lk: 1 }, { k: "هدايا", t: "💝 هدايا" },
      { k: "فعالية", t: "🎉 فعالية" }, { k: "مشاهير", t: "⭐ مشاهير" }, { k: "VIP", t: "👑 VIP" }
    ];
    function tabOf(g) {
      if (isLuckyGift(g)) return "الحظ";
      var c = String(g.category || "").trim();
      return (c === "هدايا" || c === "فعالية" || c === "مشاهير" || c === "VIP") ? c : "عادة";
    }
    var counts = {}; gifts.forEach(function (g) { var k = tabOf(g); counts[k] = (counts[k] || 0) + 1; });
    var tabs = TABS.filter(function (x) { return x.k === "عادة" || x.k === "الحظ" || counts[x.k]; });
    var tab = counts["عادة"] ? "عادة" : ((tabs.filter(function (x) { return counts[x.k]; })[0] || tabs[0]).k);
    var chosen = null, selQty = 1, qtyOpen = false, busy = false;

    openSheet(
      "<div class='gx'>" +
        "<div class='gx-top'><div class='gx-ttl'>🎁 إرسال هدية</div><div class='gx-to' id='gx-to'></div></div>" +
        "<div class='gx-who' id='gx-who'></div>" +
        "<div class='gx-tabs' id='gx-tabs'></div>" +
        "<div class='gx-grid' id='gx-grid'></div>" +
        "<div class='gx-hint' id='gx-hint'></div>" +
        "<div class='gx-foot'><div class='gx-bal' id='gx-bal'></div>" +
          "<div class='gx-qw'><div class='gx-qp' id='gx-qp'></div><button type='button' class='gx-q' id='gx-q'></button></div>" +
          "<button type='button' class='gx-send' id='gx-send'></button></div>" +
      "</div>");
    $("sheet").classList.add("gift-sheet");

    function pickedList() { return targets.filter(function (t) { return picked[t]; }); }
    function giftOf(id) { return gifts.filter(function (g) { return g.id === id; })[0] || null; }
    function avatarOf(t) {
      var u = resolveLiveUser(t);
      return (u && u.photo) ? "<img src='" + esc(u.photo) + "' alt=''>" : "<span>" + esc(initials(u && u.name)) + "</span>";
    }
    function nameOf(t) {
      if (t === me) return "أنا";
      var n = String((resolveLiveUser(t) || {}).name || "").trim();
      return n ? n.split(/\s+/)[0] : "مستخدم";
    }
    function drawWho() {
      var list = pickedList(), allOn = list.length === targets.length, html = "";
      if (targets.length > 2) html += "<button type='button' class='gx-p" + (allOn ? " on" : "") + "' data-all='1'><div class='gx-pw'><div class='gx-pa'>👥</div><i class='gx-chk'>✓</i></div><div class='gx-pn'>الكل</div></button>";
      html += targets.map(function (t) {
        return "<button type='button' class='gx-p" + (picked[t] ? " on" : "") + "' data-t='" + esc(t) + "'><div class='gx-pw'><div class='gx-pa'>" + avatarOf(t) + "</div><i class='gx-chk'>✓</i></div><div class='gx-pn'>" + esc(nameOf(t)) + "</div></button>";
      }).join("");
      $("gx-who").innerHTML = html;
      $("gx-to").textContent = !list.length ? "اختر مستلم" : (list.length === 1 ? ("إلى: " + (list[0] === me ? "نفسك" : nameOf(list[0]))) : ("إلى: " + list.length + " أشخاص"));
    }
    function drawTabs() {
      $("gx-tabs").innerHTML = tabs.map(function (x) {
        return "<button type='button' class='gx-tab" + (x.lk ? " lk" : "") + (x.k === tab ? " on" : "") + "' data-tab='" + esc(x.k) + "'>" + x.t + "</button>";
      }).join("");
    }
    function drawGrid() {
      var list = gifts.filter(function (g) { return tabOf(g) === tab; });
      var empty = (tab === "الحظ") ? "هدايا الحظ غير متاحة حالياً" : "لا توجد هدايا في هذا القسم";
      $("gx-grid").innerHTML = list.length ? list.map(function (g) {
        var lk = isLuckyGift(g);
        return "<div class='gx-it" + (g.id === chosen ? " sel" : "") + "' data-g='" + esc(g.id) + "'>" + (lk ? "<span class='gx-lkb'>🍀</span>" : "") +
          "<div class='gx-ic'>" + (g.image ? "<img src='" + esc(g.image) + "' alt=''>" : esc(g.e || "🎁")) + "</div>" +
          "<div class='gx-nm'>" + esc(g.n || "") + "</div>" +
          "<div class='gx-pr'>" + fmtCoins(g.p || 0) + " <i class='cn'></i></div></div>";
      }).join("") : "<div class='gx-empty'>" + empty + "</div>";
    }
    function drawFoot() {
      var g = giftOf(chosen), n = pickedList().length, bal = getTotalSpendableCoins();
      var total = g ? Math.max(0, Number(g.p) || 0) * selQty * n : 0;
      $("gx-bal").innerHTML = "<span>" + fmtCoins(bal) + "</span> <i class='cn'></i>";
      $("gx-q").innerHTML = "×" + selQty + " ▾";
      var qp = $("gx-qp"); qp.style.display = qtyOpen ? "flex" : "none";
      qp.innerHTML = [1, 5, 10, 20, 50, 100].map(function (q) { return "<button type='button' class='" + (q === selQty ? "on" : "") + "' data-q='" + q + "'>" + q + "</button>"; }).join("");
      var sb = $("gx-send");
      sb.className = "gx-send" + (g && total > bal ? " low" : "");
      sb.disabled = busy || !g || !n;
      sb.innerHTML = !g ? "اختر هدية" : (!n ? "اختر مستلم" : (total > bal ? "رصيدك غير كافٍ" : "إرسال · " + fmtCoins(total) + " <i class='cn'></i>"));
    }

    $("gx-who").onclick = function (e) {
      var b = e.target.closest && e.target.closest(".gx-p"); if (!b) return;
      if (b.getAttribute("data-all")) { var all = pickedList().length !== targets.length; targets.forEach(function (t) { picked[t] = all; }); }
      else { var t = b.getAttribute("data-t"); picked[t] = !picked[t]; }
      drawWho(); drawFoot();
    };
    $("gx-tabs").onclick = function (e) {
      var b = e.target.closest && e.target.closest(".gx-tab"); if (!b) return;
      tab = b.getAttribute("data-tab"); chosen = null; drawTabs(); drawGrid(); drawFoot();
    };
    $("gx-grid").onclick = function (e) {
      var it = e.target.closest && e.target.closest(".gx-it"); if (!it) return;
      chosen = it.getAttribute("data-g"); drawGrid(); drawFoot();
    };
    $("gx-q").onclick = function () { qtyOpen = !qtyOpen; drawFoot(); };
    $("gx-qp").onclick = function (e) {
      var b = e.target.closest && e.target.closest("[data-q]"); if (!b) return;
      selQty = Number(b.getAttribute("data-q")) || 1; qtyOpen = false; drawFoot();
    };
    $("gx-send").onclick = async function () {
      var list = pickedList();
      if (!chosen || busy || giftBusy) return;
      if (!list.length) { toast("اختر مستلم"); return; }
      busy = true; drawFoot();
      var ok = false;
      try { ok = await sendGiftAction({ roomId: r.id, giftId: chosen, targets: list.slice(), qty: selQty }); }
      finally { busy = false; if (!ok && $("gx-send")) drawFoot(); }
    };
    (function () {
      var pct = S.appSettings && S.appSettings.diamondPct != null ? Number(S.appSettings.diamondPct) : 50;
      if (!(pct >= 0 && pct <= 100)) pct = 50;
      if ($("gx-hint")) $("gx-hint").textContent = "💎 المستلم بياخد " + pct + " ماسة عن كل 100 عملة (الهدايا العادية)";
    })();
    drawWho(); drawTabs(); drawGrid(); drawFoot();
  }

  function renderGiftCup() {
    var list = (S.rooms || []).slice().sort(function (a, b) { return (b.giftTotal || 0) - (a.giftTotal || 0); }).slice(0, 20);
    $("gift-cup-page-content").innerHTML = '<div class="cup-hero"><div class="cup-hero-icon">\ud83c\udfc6</div><div class="cup-hero-title">\u0643\u0623\u0633 \u0627\u0644\u063a\u0631\u0641</div><div class="cup-hero-sub">\u062a\u0631\u062a\u064a\u0628 \u0627\u0644\u063a\u0631\u0641 \u062d\u0633\u0628 \u0627\u0644\u0647\u062f\u0627\u064a\u0627</div></div>' +
      list.map(function (x, i) { return '<div class="cup-rank-row"><span class="cup-rank-number">' + (i < 3 ? ["\ud83e\udd47", "\ud83e\udd48", "\ud83e\udd49"][i] : i + 1) + '</span><b style="flex:1">' + esc(x.name) + '</b><span>' + fmtCoins(x.giftTotal || 0) + ' \ud83e\ude99</span></div>'; }).join("");
  }
  function openGiftCup() { $("gift-cup-page").setAttribute("data-kind", "rooms"); renderGiftCup(); $("gift-cup-page").classList.add("open"); }

  /* كاس الغرفة: ترتيب المستخدمين حسب الهدايا اللي بعتوها جوه الغرفة دي */
  function renderRoomCup() {
    var r = getRoom(UI.roomId), box = $("gift-cup-page-content"); if (!r || !box) return;
    var map = r.giftSenders || {}, me = S.me.id;
    var list = Object.keys(map).map(function (id) { return { id: id, v: Number(map[id]) || 0 }; })
      .filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 50);
    var total = list.reduce(function (a, x) { return a + x.v; }, 0);
    var medals = ["\ud83e\udd47", "\ud83e\udd48", "\ud83e\udd49"];
    var h = '<div class="rc-hero"><div class="rc-ic">\ud83c\udfc6</div><div class="rc-t">كاس ' + esc(r.name || "الغرفة") + '</div>' +
      '<div class="rc-s">أكتر المستخدمين إرسالاً للهدايا داخل الغرفة</div><div class="rc-tot">' + fmtCoins(total) + ' \ud83e\ude99 إجمالي الهدايا</div></div>';
    if (!list.length) { box.innerHTML = h + '<div class="rc-empty">لسه محدش بعت هدية في الغرفة دي \ud83c\udf81<br>ابعت أول هدية وخلّي اسمك يتصدر الكاس!</div>'; return; }
    var top3 = list.slice(0, 3);
    h += '<div class="rc-podium">' + top3.map(function (x, i) {
      var u = resolveLiveUser(x.id);
      return '<div class="rc-pod p' + (i + 1) + '" data-user="' + esc(x.id) + '"><div class="rc-medal">' + medals[i] + '</div>' + avatarHTML(u, "lg") +
        '<b>' + esc(u.name) + '</b><span class="rc-amt">' + fmtCoins(x.v) + ' \ud83e\ude99</span></div>';
    }).join("") + '</div>';
    h += list.slice(3).map(function (x, i) {
      var u = resolveLiveUser(x.id);
      return '<div class="rc-row' + (x.id === me ? ' rc-me' : '') + '" data-user="' + esc(x.id) + '"><span class="rc-n">' + (i + 4) + '</span>' + avatarHTML(u, "sm") +
        '<b>' + esc(u.name) + '</b><span class="rc-amt">' + fmtCoins(x.v) + ' \ud83e\ude99</span></div>';
    }).join("");
    box.innerHTML = h;
    var rows = box.querySelectorAll("[data-user]");
    for (var k = 0; k < rows.length; k++) rows[k].onclick = function () { showUserSheet(this.getAttribute("data-user")); };
  }
  function openRoomCup() { var pg = $("gift-cup-page"); pg.setAttribute("data-kind", "room"); renderRoomCup(); pg.classList.add("open"); }


  /* ===== معلومات الغرفة ===== */
  function openRoomInfo() {
    var r = getRoom(UI.roomId); if (!r) return;
    var me = S.me.id, isOwner = r.owner === me, isMod = isRoomModOrOwner(r, me);
    var owner = resolveLiveUser(r.owner), cc = roomCountryCode(r);
    var topic = r.desc || r.topic || "";
    var banIds = Array.isArray(r.bans) ? r.bans : [];
    var lvl = Math.max(0, Math.floor(Math.log10(1 + Number(r.giftTotal || 0)) * 1.5));
    function row(label, valHtml, id, tap) { return '<div class="ri-row' + (tap ? " tap" : "") + '"' + (id ? ' id="' + id + '"' : "") + '><span class="ri-l">' + label + '</span><span class="ri-v">' + valHtml + (tap ? " <i>\u2039</i>" : "") + "</span></div>"; }
    function html() {
      r = getRoom(UI.roomId) || r;
      topic = r.desc || r.topic || "";
      banIds = Array.isArray(r.bans) ? r.bans : [];
      return '<div class="ri">' +
        '<div class="ri-hero"><div class="ri-cover" id="ri-cover">' + (r.roomPhoto ? '<img src="' + esc(r.roomPhoto) + '" alt="">' : "\ud83c\udf99\ufe0f") + (isMod ? '<button type="button" class="ri-edit" id="ri-photo">\ud83d\udcf7</button>' : "") + '</div>' +
        '<div class="ri-head"><div class="ri-name">' + esc(r.name || "REAL VOICE") + '</div><div class="ri-badges">' +
        '<button type="button" class="ri-b id" id="ri-copy">ID ' + esc(roomDisplayId(r)) + ' \u29c9</button>' +
        '<span class="ri-b">' + flagEmoji(cc) + ' ' + esc(countryName(cc)) + '</span>' +
        '<span class="ri-b">Lv.' + lvl + ' \ud83c\udfe0</span>' + (r.priv ? '<span class="ri-b">\ud83d\udd12 خاصة</span>' : "") + '</div></div></div>' +
        '<div class="ri-stats"><div class="ri-stat"><b>' + count(r) + '</b><span>متواجد الآن</span></div>' +
        '<div class="ri-stat"><b>' + fmtCoins(r.giftTotal || 0) + '</b><span>إجمالي الهدايا</span></div>' +
        '<div class="ri-stat"><b>' + ((r.mods || []).length) + '</b><span>المشرفون</span></div></div>' +
        '<div class="ri-sec-t">التفاصيل</div><div class="ri-card">' +
        row("\ud83d\udc51 صاحب الغرفة", esc(owner.name || "—")) +
        row("\ud83c\udff7\ufe0f اسم الغرفة", '<span class="t">' + esc(r.name || "REAL VOICE") + "</span>", "ri-r-name", isOwner) +
        '<div id="ri-box-name"></div>' +
        row("\ud83d\udcac موضوع الغرفة", '<span class="t">' + esc(topic || "—") + "</span>", "ri-r-desc", isOwner) +
        '<div id="ri-box-desc"></div>' +
        row("\ud83d\udce2 إعلان الغرفة", '<span class="t">' + esc((r.pinned || "—").slice(0, 40)) + "</span>", "ri-r-pin", isMod) +
        '<div id="ri-box-pin"></div></div>' +
        (isOwner ? '<div class="ri-sec-t">الخصوصية</div><div class="ri-card">' +
          '<div class="ri-row"><span class="ri-l">\ud83d\udd12 غرفة خاصة <small style="opacity:.6;font-weight:600">(مخفية من الرئيسية)</small></span><button type="button" class="ri-sw' + (r.priv ? " on" : "") + '" id="ri-priv"></button></div>' +
          row("\ud83d\udd11 كلمة سر الدخول", r.passcode ? "\u2022\u2022\u2022\u2022" : "بدون", "ri-r-pass", true) + '<div id="ri-box-pass"></div></div>' : "") +
        '<div class="ri-sec-t">الأعضاء</div><div class="ri-card">' +
        row("\ud83d\udc65 قائمة المتواجدين", count(r) + " شخص", "ri-members", true) +
        (isMod ? row("\ud83d\udeab قائمة الحظر", banIds.length + " محظور", "ri-bans", true) + '<div id="ri-box-bans"></div>' : "") + '</div></div>';
    }
    function paint() { openSheet(html()); var sh = $("sheet"); sh.classList.add("room-info-sheet"); wire(); }
    function inlineEditor(boxId, rowId, opts) {
      var rowEl = $(rowId); if (!rowEl) return;
      rowEl.onclick = function () {
        var box = $(boxId); if (!box) return;
        if (box.innerHTML) { box.innerHTML = ""; return; }
        box.innerHTML = '<div class="ri-edit-box">' + (opts.multi ? '<textarea id="' + boxId + '-in" rows="3" maxlength="' + opts.max + '"></textarea>' : '<input id="' + boxId + '-in" maxlength="' + opts.max + '" placeholder="' + (opts.ph || "") + '">') +
          '<div class="acts"><button type="button" class="btn sm" id="' + boxId + '-ok">حفظ</button><button type="button" class="btn sm ghost" id="' + boxId + '-no">إلغاء</button></div></div>';
        var inp = $(boxId + "-in"); inp.value = opts.get() || ""; inp.focus();
        $(boxId + "-no").onclick = function () { box.innerHTML = ""; };
        $(boxId + "-ok").onclick = function () {
          var v = clean(inp.value || "").trim();
          if (opts.required && !v) { toast("لا يمكن ترك الحقل فارغاً"); return; }
          Promise.resolve(roomRef(r.id).child(opts.key).set(v)).then(function () { toast("تم الحفظ ✅"); r[opts.key] = v; paint(); }).catch(function () { toast("تعذر الحفظ — تأكد من صلاحياتك"); });
        };
      };
    }
    function wire() {
      var cp = $("ri-copy"); if (cp) cp.onclick = function () { try { navigator.clipboard.writeText(roomDisplayId(r)); } catch (e) { /* */ } toast("تم نسخ ID الغرفة ✅"); };
      var ph = $("ri-photo"); if (ph) ph.onclick = function () { var inp = $("room-photo-input"); if (inp) inp.click(); };
      if (isOwner) {
        inlineEditor("ri-box-name", "ri-r-name", { key: "name", max: 30, required: true, get: function () { return r.name; }, ph: "اسم الغرفة" });
        inlineEditor("ri-box-desc", "ri-r-desc", { key: "desc", max: 80, get: function () { return r.desc || r.topic; }, ph: "موضوع الغرفة" });
        inlineEditor("ri-box-pass", "ri-r-pass", { key: "passcode", max: 12, get: function () { return r.passcode; }, ph: "اتركها فارغة لإلغاء كلمة السر" });
        var pv = $("ri-priv"); if (pv) pv.onclick = function () {
          var nv = !r.priv;
          Promise.resolve(roomRef(r.id).child("priv").set(nv)).then(function () { r.priv = nv; toast(nv ? "الغرفة أصبحت خاصة 🔒" : "الغرفة أصبحت عامة 🌍"); paint(); }).catch(function () { toast("تعذر التغيير"); });
        };
      }
      if (isMod) {
        inlineEditor("ri-box-pin", "ri-r-pin", { key: "pinned", max: 140, multi: true, get: function () { return r.pinned; }, ph: "" });
        var bn = $("ri-bans"); if (bn) bn.onclick = function () {
          var box = $("ri-box-bans"); if (!box) return;
          if (box.innerHTML) { box.innerHTML = ""; return; }
          var ids = Array.isArray((getRoom(UI.roomId) || r).bans) ? (getRoom(UI.roomId) || r).bans : [];
          box.innerHTML = ids.length ? ids.map(function (id) { var u = resolveLiveUser(id); return '<div class="ri-ban">' + avatarHTML(u, "sm") + '<b>' + esc(u.name) + '</b><button type="button" class="btn sm ghost" data-unban="' + esc(id) + '">فك الحظر</button></div>'; }).join("") : '<div class="ri-empty">لا يوجد محظورون ✅</div>';
          var ub = box.querySelectorAll("[data-unban]");
          for (var i = 0; i < ub.length; i++) ub[i].onclick = function () {
            var id = this.getAttribute("data-unban"), el = this.parentNode;
            Promise.resolve(roomRef(r.id).child("bans/" + id).remove()).then(function () { toast("تم فك الحظر ✅"); if (el && el.parentNode) el.parentNode.removeChild(el); }).catch(function () { toast("تعذر فك الحظر"); });
          };
        };
      }
      var m = $("ri-members"); if (m) m.onclick = function () { presenceSheet(); };
    }
    paint();
  }

  function wireRoomExtras() {
    on("room-seats", function (e) { var s = e.target.closest(".seat"); if (s) seatTapped(Number(s.getAttribute("data-seat"))); });
    (function () {
      /* ضغطة = كتم/فك الكتم — ضغطة مطوّلة = التحكم في مستوى الصوت */
      var mb = $("mic-btn"); if (!mb) return;
      var timer = null, longFired = false;
      function clearT() { if (timer) { clearTimeout(timer); timer = null; } }
      mb.addEventListener("pointerdown", function () { longFired = false; clearT(); timer = setTimeout(function () { longFired = true; timer = null; try { if (navigator.vibrate) navigator.vibrate(20); } catch (e) { /* */ } volumeSheet(); }, 480); });
      ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { mb.addEventListener(ev, clearT); });
      mb.addEventListener("contextmenu", function (e) { e.preventDefault(); });
      mb.addEventListener("click", function (e) { if (longFired) { longFired = false; e.preventDefault(); e.stopPropagation(); return; } toggleMic(); });
    })();
    on("room-menu", roomMenuSheet);
    on("room-info-btn", openRoomInfo);
    var tabs = document.getElementById("room-tabs");
    if (tabs && !tabs.__w) {
      tabs.__w = 1;
      tabs.addEventListener("click", function (e) {
        var b = e.target.closest("[data-rtab]"); if (!b) return;
        UI.roomTab = b.getAttribute("data-rtab");
        var all = tabs.querySelectorAll("[data-rtab]");
        for (var i = 0; i < all.length; i++) all[i].classList.toggle("active", all[i] === b);
        renderRoomChat();
        var bx = $("room-chat"); if (bx) bx.scrollTop = bx.scrollHeight;
      });
    }
    on("room-gift-dock", giftSheet);
    on("room-games-dock", function () { toast("\ud83c\udfae \u0627\u0644\u0623\u0644\u0639\u0627\u0628 \u0642\u0631\u064a\u0628\u0627\u064b"); });
    var tbx = document.querySelector(".room-toolbar");
    on("chip-presence", presenceSheet); on("chip-guide", giftGuideSheet);
    on("room-grid-btn", function () { if (tbx) tbx.classList.toggle("show"); });
    if (tbx) tbx.addEventListener("click", function (e) { if (e.target.closest(".room-tool-pill, .dock-ic")) setTimeout(function () { tbx.classList.remove("show"); }, 120); });
    function openInvite() {
      var ids = (S.friends || []).map(function (x) { return x && typeof x === "object" ? x.id || x.uid : x; });
      openSheet("<h3>\ud83d\udc65 \u062f\u0639\u0648\u0629 \u0623\u0635\u062f\u0642\u0627\u0621</h3>" + (ids.length ? ids.map(function (id) { return personRow(id, "\u0627\u0636\u063a\u0637 \u0644\u0644\u062f\u0639\u0648\u0629"); }).join("") : "<div class='empty'>\u0644\u0627 \u064a\u0648\u062c\u062f \u0623\u0635\u062f\u0642\u0627\u0621 \u0628\u0639\u062f</div>"));
      var rows = $("sheet").querySelectorAll("[data-user]");
      for (var i = 0; i < rows.length; i++) rows[i].onclick = function () { inviteFriendToRoom(this.getAttribute("data-user")); closeSheet(); toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u062f\u0639\u0648\u0629 \u2705"); };
    }
    on("room-friends-btn", openInvite); on("room-mail-btn", openInvite);
    on("room-cup-btn", openRoomCup); on("room-cup-top", function () { var b = $("room-cup-btn"); if (b) b.click(); }); on("gift-cup-banner", openGiftCup);
    on("room-cup-strip", openRoomCup);
    on("room-id-chip", function () { var r = getRoom(UI.roomId); if (!r) return; var v = roomDisplayId(r); try { navigator.clipboard.writeText(v); } catch (e) { /* */ } toast("تم نسخ ID الغرفة: " + v + " ✅"); });
    on("gift-cup-back", function () { $("gift-cup-page").classList.remove("open"); });
    on("room-info-top", function () { $("room-info-btn").click(); });
    on("room-chat-btn", function () { var d = $("room-dock-input"); var open = d.style.display === "none"; d.style.display = open ? "flex" : "none"; if (open) $("room-input").focus(); });
    on("room-chat-img", function () {
      var f = this.files && this.files[0], r = getRoom(UI.roomId); if (!f || !r) return; var inp = this;
      readImageFileAsDataUrl(f, 520, 0.6).then(function (d) { pushRoomMsg(r, { uid: S.me.id, from: S.me.id, text: "\ud83d\udcf7", img: d, type: "image" }); inp.value = ""; }).catch(function () { toast("\u062a\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629"); });
    }, "change");
    on("room-photo-btn", function () { var r = getRoom(UI.roomId); if (r && isRoomModOrOwner(r, S.me.id)) $("room-photo-input").click(); else toast("\u0644\u0644\u0645\u0634\u0631\u0641\u064a\u0646 \u0641\u0642\u0637"); });
    on("room-photo-input", function () {
      var f = this.files && this.files[0], r = getRoom(UI.roomId); if (!f || !r) return;
      readImageFileAsDataUrl(f, 800, 0.85).then(function (d) { roomRef(r.id).child("roomPhoto").set(d); toast("\u062a\u0645 \u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u063a\u0644\u0627\u0641 \u2705"); });
    }, "change");
    var openMusicSheet = function () {
      var r = getRoom(UI.roomId); if (!r) return;
      var pl = Array.isArray(r.playlist) && r.playlist.length ? r.playlist : DEFAULT_TRACKS;
      openSheet("<h3>\ud83c\udfb5 \u0627\u0644\u0645\u0648\u0633\u064a\u0642\u0649</h3><div class='actlist'>" + pl.map(function (t, i) { return "<button type='button' data-t='" + i + "'>" + esc(t.cover || "\ud83c\udfb5") + " " + esc(t.title) + "</button>"; }).join("") + "<button class='danger' id='mu-stop' type='button'>\u23f9\ufe0f \u0625\u064a\u0642\u0627\u0641</button></div>");
      var b = $("sheet").querySelectorAll("[data-t]");
      for (var i = 0; i < b.length; i++) b[i].onclick = function () {
        if (!canControlRoomMusic(r)) { toast("\u0644\u0644\u0645\u0634\u0631\u0641\u064a\u0646 \u0641\u0642\u0637"); return; }
        var t = pl[Number(this.getAttribute("data-t"))]; closeSheet();
        setRoomMusicRemote(r.id, { url: t.url, title: t.title, artist: t.artist || "", playing: true, positionSec: 0, updatedAt: now() });
      };
      $("mu-stop").onclick = function () { closeSheet(); if (canControlRoomMusic(r)) setRoomMusicRemote(r.id, { url: "", title: "", artist: "", playing: false, positionSec: 0, updatedAt: now() }); };
    };
    on("room-music", openMusicSheet); global.__rvOpenMusic = openMusicSheet;
    bindYtControls();
    on("raise-hand-btn", function () {
      var r = getRoom(UI.roomId); if (!r) return;
      if (!isRoomModOrOwner(r, S.me.id)) { roomRef(r.id).child("handRequests/" + S.me.id).set(true); toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u0645\u0627\u064a\u0643 \u270b"); return; }
      var hs = r.handRequests || [];
      openSheet("<h3>\u270b \u0637\u0644\u0628\u0627\u062a \u0627\u0644\u0645\u0627\u064a\u0643</h3>" + (hs.length ? hs.map(function (id) { return personRow(id, "\u0627\u0636\u063a\u0637 \u0644\u0644\u0645\u0648\u0627\u0641\u0642\u0629"); }).join("") : "<div class='empty'>\u0644\u0627 \u062a\u0648\u062c\u062f \u0637\u0644\u0628\u0627\u062a</div>"));
      var rows = $("sheet").querySelectorAll("[data-user]");
      for (var i = 0; i < rows.length; i++) rows[i].onclick = async function () {
        var uid2 = this.getAttribute("data-user"), idx = r.seats.findIndex(function (s) { return !s.uid && !s.locked; });
        closeSheet(); if (idx < 0) { toast("\u0644\u0627 \u064a\u0648\u062c\u062f \u0645\u0642\u0639\u062f \u0641\u0627\u0636\u064a"); return; }
        await roomRef(r.id).child("seats/" + idx + "/uid").set(uid2); roomRef(r.id).child("handRequests/" + uid2).remove();
      };
    });
    on("room-presence-btn", presenceSheet);
    on("room-speaker-dock", function () { var b = $("room-speaker-btn"); if (b) b.click(); });
    on("room-speaker-btn", function () { UI.roomSpeakerMuted = !UI.roomSpeakerMuted; applyRoomSpeakerMuteState(); toast(UI.roomSpeakerMuted ? "\u062a\u0645 \u0643\u062a\u0645 \u0627\u0644\u0633\u0645\u0627\u0639\u0629" : "\u062a\u0645 \u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0633\u0645\u0627\u0639\u0629"); });
    on("audio-unlock-btn", function () { resumeAllRemoteAudioTracks(); showAudioUnlockBar(false); });
    var tb = document.querySelector(".room-toolbar");
    if (tb && !$("room-gift-btn")) {
      var b = document.createElement("button");
      b.className = "room-tool-pill"; b.id = "room-gift-btn"; b.type = "button"; b.textContent = "\ud83c\udf81 \u0647\u062f\u064a\u0629";
      b.onclick = giftSheet; tb.insertBefore(b, tb.firstChild);
    }
  }


  /* =====================================================================
   * v38 — واجهات كانت ناقصة (إشعارات، VIP، المحظورون، الإعدادات، تعديل الملف،
   * بحث الأعضاء، صور ودعوات الدردشة الخاصة، تحكم الموسيقى) + تحسينات PWA
   * ===================================================================== */
  function openNotifs() {
    var list = (S.notifs || []).slice(0, 50);
    openSheet("<h3>🔔 الإشعارات</h3>" + (list.length
      ? "<div class='list'>" + list.map(function (n) {
        return "<div class='glass' style='padding:10px 12px'><div>" + esc(n.text) + "</div><div class='meta'>" + esc(dateTimeStr(n.t)) + "</div></div>";
      }).join("") + "</div><button class='btn ghost block' id='nt-clear' type='button'>مسح الكل</button>"
      : "<div class='empty'>لا توجد إشعارات</div>"));
    list.forEach(function (n) { n.read = true; });
    saveLocal(); renderTop();
    if ($("nt-clear")) $("nt-clear").onclick = function () { S.notifs = []; saveLocal(); renderTop(); closeSheet(); };
  }

  function openVipSheet() {
    var lv = getEffectiveVip(S.me), exp = Number(S.me.vipExpiresAt || 0);
    openSheet("<h3>👑 مستويات VIP</h3><div class='notice'>مستواك الحالي: <b>VIP " + lv + "</b>" +
      (lv && exp ? " — ينتهي في " + esc(dateTimeStr(exp)) : "") + "</div><div class='list' style='margin-top:10px'>" +
      VIP_TIERS.map(function (t) {
        return "<div class='glass' style='padding:10px 12px'><b>" + esc(t.badge) + " — " + esc(t.name) + "</b><div class='meta'>" + t.perks.map(esc).join(" • ") + "</div></div>";
      }).join("") + "</div><div class='meta' style='margin-top:8px'>تُمنح عضوية VIP من الإدارة.</div>");
  }

  /* ===== صفحات كاملة لكل أيقونة في حسابي ===== */
  var PGX = { stack: [] };
  var PGX_TITLES = { wealth: "مستوى الثروة", store: "المتجر", bag: "حقيبتي", gifts: "الهدايا المستلمة", friends: "الأصدقاء", followers: "المتابعون", following: "أتابعهم", blocked: "المحظورون", settings: "الإعدادات" };
  var PGX_VIEW = { wealth: "wealth", store: "store", bag: "bag", gifts: "gifts", friends: "social", followers: "social", following: "social", blocked: "blocked", settings: "settings" };
  var PGX_TAB = { wealth: "overview", store: "overview", bag: "bag", gifts: "overview", friends: "friends", followers: "followers", following: "following", blocked: "overview", settings: "overview" };
  var PGX_CATS = { frame: "الإطار", ring: "الخاتم", entry: "الدخولة", ride: "الركوبة", bubble: "إطار الفقاعات", bg: "خلفية الصفحة الشخصية" };
  function pgxSetTab(tab) { UI.pftab = tab; UI.pfSocialLimit = CONFIG.socialPageSize; setTabs("profile-subtabs", "data-pftab", tab); }
  function pgxShow(name) {
    var cat = name.indexOf("cat:") === 0 ? name.slice(4) : null;
    var view = cat ? "storecat" : PGX_VIEW[name];
    pgxSetTab(cat ? (cat === "frame" ? "store" : "overview") : (PGX_TAB[name] || "overview"));
    var views = document.querySelectorAll(".pgx-view");
    for (var i = 0; i < views.length; i++) views[i].classList.toggle("on", views[i].getAttribute("data-view") === view);
    $("pgx-title").textContent = cat ? PGX_CATS[cat] : PGX_TITLES[name];
    if (cat) {
      $("pgx-frame-wrap").classList.toggle("hidden", cat !== "frame");
      $("pgx-empty").classList.toggle("hidden", cat === "frame");
      $("pgx-empty-name").textContent = PGX_CATS[cat];
    }
    if (name === "blocked") renderBlockedPage();
    if (name === "wealth") renderWealthPage();
    var c = $("pgx-coins"), w = $("pf-wallet-coins"); if (c && w) c.textContent = "🪙 " + w.textContent;
    renderProfile();
    $("pgx-body").scrollTop = 0;
  }
  function openPgx(name) { PGX.stack.push(name); $("pgx").classList.add("open"); pgxShow(name); }
  function closePgx() {
    PGX.stack.pop();
    if (PGX.stack.length) { pgxShow(PGX.stack[PGX.stack.length - 1]); return; }
    $("pgx").classList.remove("open"); pgxSetTab("overview"); renderProfile();
  }
  function renderWealthPage() {
    var box = $("pgx-wealth"); if (!box) return;
    var u = resolveLiveUser(S.me.id), xp = Number(u.xp || 0), lv = computeLevelFromXp(xp);
    var fmt = function (n) { return Number(n).toLocaleString("en-US"); };
    var next = lv >= 100 ? null : WEALTH_LV[lv + 1], cur = WEALTH_LV[lv];
    var pct = next ? Math.min(100, Math.max(0, Math.round((xp - cur) / (next - cur) * 100))) : 100;
    var rows = WEALTH_LV.map(function (v, k) {
      return "<tr" + (k === lv ? " class='me'" : "") + "><td>Lv." + k + "</td><td>" + fmt(v) + "</td><td>" + (k >= 100 ? "—" : fmt(WEALTH_LV[k + 1] - v)) + "</td></tr>";
    }).join("");
    box.innerHTML =
      "<div class='wl-card'><div class='wl-top'><b>Lv." + lv + "</b><span>" + fmt(xp) + " ثروة</span></div>" +
      "<div class='wl-bar'><i style='width:" + pct + "%'></i></div>" +
      "<small>" + (next ? "باقي " + fmt(next - xp) + " للوصول إلى Lv." + (lv + 1) : "وصلت لأعلى مستوى 🎉") + "</small></div>" +
      "<h3 class='pgx-h'>ما هو مستوى الثروة؟</h3><p class='wl-p'>نظام نمو يعكس نشاطك ومساهماتك على المنصة. كلما زادت قيمة ثروتك ارتفع مستواك وفتحت امتيازات حصرية.</p>" +
      "<h3 class='pgx-h'>كيف تزيد ثروتك؟</h3><ul class='wl-p'><li>إرسال هدايا الكوينز (باستثناء هدايا الحقيبة).</li><li>شراء العناصر من المتجر.</li></ul>" +
      "<h3 class='pgx-h'>قواعد قيمة الثروة</h3><ul class='wl-p'><li>كل 1 كوينز يتم إنفاقه = 1 من قيمة الثروة.</li><li>هدايا الحظ: كل 10 كوينز يتم إنفاقها = 1 من قيمة الثروة.</li><li>هدايا الحقيبة لا تجمع قيمة الثروة.</li><li>إجمالي المستويات: 100 مستوى.</li></ul>" +
      "<h3 class='pgx-h'>المطلوب للمستوى</h3><div class='wl-wrap'><table class='wl-t'><thead><tr><th>المستوى</th><th>قيمة الثروة</th><th>مطلوب للترقية</th></tr></thead><tbody>" + rows + "</tbody></table></div>";
  }
  function renderBlockedPage() {
    var ids = S.blocked || [], box = $("pgx-blocked-list"); if (!box) return;
    box.innerHTML = ids.length ? ids.map(function (id) {
      var u = resolveLiveUser(id);
      return "<div class='pgx-user'>" + avatarHTML(u, "sm") + "<b>" + esc(u.name) + "</b><button class='btn sm ok' data-unb2='" + esc(id) + "' type='button'>إلغاء الحظر</button></div>";
    }).join("") : "<div class='pgx-emptybox'><i>🚫</i><b>لا يوجد محظورون</b></div>";
    var bs = box.querySelectorAll("[data-unb2]");
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function () { unblockUser(this.getAttribute("data-unb2")).then(renderBlockedPage); };
  }

  function openBlockedSheet() {
    var ids = S.blocked || [];
    openSheet("<h3>🚫 المحظورون (" + ids.length + ")</h3>" + (ids.length ? ids.map(function (id) {
      var u = resolveLiveUser(id);
      return "<div class='glass' style='display:flex;align-items:center;gap:10px;padding:10px;margin-bottom:8px'>" + avatarHTML(u, "sm") +
        "<b style='flex:1'>" + esc(u.name) + "</b><button class='btn sm ok' data-unb='" + esc(id) + "' type='button'>إلغاء الحظر</button></div>";
    }).join("") : "<div class='empty'>لا يوجد محظورون</div>"));
    var bs = $("sheet").querySelectorAll("[data-unb]");
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function () {
      unblockUser(this.getAttribute("data-unb")).then(function () { openBlockedSheet(); });
    };
  }

  function privacySheet() {
    openSheet("<h3>🔒 خصوصية التطبيق</h3><div style='line-height:1.9;font-size:14px'>" +
      "<b>البيانات التي نحفظها:</b> الاسم والصورة والعمر والنبذة ومعرّف الحساب (ID) والبريد المرتبط بتسجيل الدخول، ورصيدك وهداياك ورسائلك داخل التطبيق.<br>" +
      "<b>المايكروفون:</b> يُستخدم فقط أثناء جلوسك على مقعد في غرفة صوتية، ولا يتم تسجيل صوتك أو حفظه.<br>" +
      "<b>ظهورك للآخرين:</b> يمكنك إخفاء نفسك من نتائج البحث من قسم الإعدادات.<br>" +
      "<b>الحظر:</b> يمكنك حظر أي مستخدم فلا يستطيع مراسلتك.<br>" +
      "<b>حذف البيانات:</b> للمساعدة في حذف حسابك تواصل مع إدارة التطبيق.</div>");
  }
  function aboutSheet() {
    openSheet("<h3>ℹ️ معلومات عن التطبيق</h3><div style='line-height:1.9;font-size:14px'>" +
      "<b>الاسم:</b> REAL VOICE<br>" +
      "<b>الإصدار:</b> v38<br>" +
      "<b>الوصف:</b> تطبيق غرف صوتية مباشرة للدردشة مع الأصدقاء، فيه مقاعد صوتية وهدايا ومحفظة وإطارات للصور وحقيبة خاصة بك.<br>" +
      "<b>الدعم:</b> للاستفسارات والمشاكل تواصل مع إدارة التطبيق.</div>");
  }
  function openSettingsSheet() {
    var st = S.settings || {};
    function sw(id, label, checked) { return "<label class='switchrow'><span>" + label + "</span><input type='checkbox' id='" + id + "'" + (checked ? " checked" : "") + "></label>"; }
    openSheet("<h3>⚙️ الإعدادات</h3><div class='actlist'><button id='st-edit' type='button'>✏️ تعديل الملف الشخصي</button></div>" +
      sw("st-notif", "الإشعارات", st.notif !== false) + sw("st-sound", "تنبيهات الإشعارات", st.sound !== false) +
      sw("st-hide", "إخفائي من نتائج البحث", !!st.hideFromSearch) +
      "<div class='actlist'><button class='danger' id='st-out' type='button'>تسجيل الخروج</button></div>");
    function bindSw(id, key) { $(id).onchange = function () { S.settings[key] = this.checked; save(); }; }
    bindSw("st-notif", "notif"); bindSw("st-sound", "sound"); bindSw("st-hide", "hideFromSearch");
    $("st-edit").onclick = editProfileSheet;
    $("st-out").onclick = function () { closeSheet(); signOutApp(); };
  }

  function editProfileSheet() {
    var me = S.me, photo = me.photo || "", cover = me.coverPhoto || "";
    openSheet("<h3>✏️ تعديل الملف الشخصي</h3>" +
      "<div style='display:flex;align-items:center;gap:14px;margin:6px 0'><div class='avatar lg' id='ep-av'></div>" +
      "<div style='display:flex;flex-direction:column;gap:6px'><label class='btn sm ghost' for='ep-photo' style='margin:0;cursor:pointer'>تغيير الصورة</label>" +
      "<label class='btn sm ghost' for='ep-cover' style='margin:0;cursor:pointer'>تغيير الغلاف</label></div></div>" +
      "<input id='ep-photo' type='file' accept='image/*' class='hidden'><input id='ep-cover' type='file' accept='image/*' class='hidden'>" +
      "<label>الاسم</label><input id='ep-name' maxlength='24'><label>نبذة</label><textarea id='ep-bio' rows='3' maxlength='140'></textarea>" +
      "<label>العمر</label><input id='ep-age' type='number' min='10' max='99'>" +
      "<label>الدولة 🌍</label><div class='ep-country'><div class='ep-flag' id='ep-flag'></div><select id='ep-country'>" +
      COUNTRIES.map(function (c) { return "<option value='" + c[0] + "'>" + flagEmoji(c[0]) + "  " + c[1] + "</option>"; }).join("") + "</select></div>" +
      "<button class='btn block' id='ep-save' type='button' style='margin-top:12px'>حفظ</button>");
    $("ep-country").value = me.country || "WW"; $("ep-flag").textContent = flagEmoji($("ep-country").value);
    $("ep-country").onchange = function () { $("ep-flag").textContent = flagEmoji(this.value); };
    $("ep-name").value = me.name || ""; $("ep-bio").value = me.bio || ""; $("ep-age").value = me.age || "";
    function paint() { setAvatarEl($("ep-av"), Object.assign({}, me, { photo: photo })); }
    paint();
    $("ep-photo").onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      readImageFileAsDataUrl(f, 256, 0.7).then(function (d) { photo = d; paint(); }).catch(function (e) { toast(e.message || "تعذر قراءة الصورة"); });
    };
    $("ep-cover").onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      readImageFileAsDataUrl(f, 640, 0.55).then(function (d) { cover = d; toast("تم اختيار الغلاف — اضغط حفظ"); }).catch(function (e) { toast(e.message || "تعذر قراءة الصورة"); });
    };
    $("ep-save").onclick = function () {
      var nm = clean($("ep-name").value || "").trim();
      if (!nm) { toast("اكتب اسمك أولاً"); return; }
      me.name = nm; me.bio = clean($("ep-bio").value || "").trim(); me.age = String($("ep-age").value || "").trim();
      me.photo = photo; me.coverPhoto = cover; me.country = $("ep-country").value || "WW";
      save(); closeSheet(); renderTop(); renderProfile(); toast("تم حفظ الملف الشخصي ✅");
    };
  }

  function renderProfileExtras() {
    if (!S || !S.me) return;
    var u = resolveLiveUser(S.me.id);
    var cov = $("pf-cover");
    if (cov) cov.style.backgroundImage = /^(https?:|data:image\/)/.test(String(u.coverPhoto || "")) ? 'url("' + u.coverPhoto + '")' : "";
    if ($("pf-wallet-coins")) $("pf-wallet-coins").textContent = fmtCoins(getTotalSpendableCoins());
    if ($("pf-lucky-reward-bal")) $("pf-lucky-reward-bal").textContent = fmtCoins(S.me.recipientRewardBalance || 0);

    var rg = u.receivedGifts && typeof u.receivedGifts === "object" ? u.receivedGifts : {}, maps = getGiftMaps(), total = 0;
    var items = Object.keys(rg).map(function (k) {
      var v = rg[k], isObj = v && typeof v === "object";
      var cnt = isObj ? Number(v.count || v.qty || v.n || 0) : Number(v || 0);
      var g = maps.byId[k] || maps.byEmoji[k] || (isObj ? v : null) || {};
      return { e: g.e || g.emoji || "🎁", n: g.n || g.name || "", image: g.image || "", c: cnt };
    }).filter(function (x) { return x.c > 0; });
    items.forEach(function (x) { total += x.c; });
    if ($("pf-gifts-total-badge")) $("pf-gifts-total-badge").textContent = total + " هدية";
    if ($("pf-gifts-grid")) $("pf-gifts-grid").innerHTML = items.length ? items.map(function (x) {
      return "<div class='gift-showcase-item'><span class='gift-showcase-qty'>×" + x.c + "</span><div class='gift-showcase-emoji'>" +
        (x.image ? "<img src='" + esc(x.image) + "' alt=''>" : esc(x.e)) + "</div><div class='gift-showcase-name'>" + esc(x.n) + "</div></div>";
    }).join("") : "<div class='gift-showcase-empty'>لم تستلم هدايا بعد</div>";

    var lg = u.receivedGiftLog && typeof u.receivedGiftLog === "object" ? u.receivedGiftLog : {};
    var rows = Object.keys(lg).map(function (k) { return lg[k]; }).filter(function (x) { return x && typeof x === "object"; })
      .sort(function (a, b) { return (b.t || 0) - (a.t || 0); }).slice(0, 15);
    if ($("pf-gift-senders")) $("pf-gift-senders").innerHTML = rows.length ? rows.map(function (x) {
      var nm = x.fromName || (x.from ? resolveLiveUser(x.from).name : "مستخدم");
      var gname = x.giftName || x.n || x.name || x.e || "هدية", c = Number(x.count || x.qty || 1);
      return "<div class='glass' style='padding:10px 12px;margin-bottom:8px'><b>" + esc(nm) + "</b> أرسل " + esc(gname) + (c > 1 ? " ×" + c : "") +
        (x.t ? "<div class='meta'>" + esc(dateTimeStr(x.t)) + "</div>" : "") + "</div>";
    }).join("") : "<div class='gift-showcase-empty'>لا يوجد سجل بعد</div>";
  }

  /* ===== صفحة البحث عن مستخدم (بالاسم أو ID) ===== */
  function ensureUserSearchPage() {
    if ($("us-page")) return;
    var st = document.createElement("style"); st.id = "us-style";
    st.textContent =
      "#us-page{position:fixed;inset:0;z-index:240;background:var(--bg,#070910);color:var(--text,#fff);display:none;flex-direction:column}" +
      "#us-page.open{display:flex}" +
      ".us-head{display:flex;align-items:center;gap:8px;padding:calc(10px + var(--safe-top,0px)) 12px 10px;background:var(--card,#11172a);border-bottom:1px solid var(--line,rgba(255,255,255,.08))}" +
      ".us-back{width:38px;height:38px;border-radius:50%;border:0;background:var(--card-2,#192034);color:inherit;font-size:18px;font-weight:800;flex:0 0 auto}" +
      ".us-head input{flex:1;min-width:0;height:40px;border-radius:12px;border:1px solid var(--line,rgba(255,255,255,.1));background:var(--card-2,#192034);color:inherit;padding:0 12px;font:inherit;font-size:14px}" +
      ".us-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 12px calc(20px + var(--safe-bot,0px))}" +
      ".us-hint{text-align:center;color:var(--muted,#9aa3b5);font-size:13px;padding:40px 12px;line-height:1.8}";
    document.head.appendChild(st);
    var pg = document.createElement("div"); pg.id = "us-page";
    pg.innerHTML = '<div class="us-head"><button class="us-back" id="us-back" type="button">\u2192</button>' +
      '<input id="us-input" type="search" placeholder="\u0627\u0628\u062d\u062b \u0628\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645 \u0623\u0648 \u0631\u0642\u0645 ID" autocomplete="off" /></div>' +
      '<div class="us-body" id="us-body"></div>';
    document.body.appendChild(pg);
    $("us-back").onclick = closeUserSearch;
    $("us-input").addEventListener("input", renderUserSearch);
  }
  function openUserSearch() {
    ensureUserSearchPage();
    $("us-page").classList.add("open");
    $("us-input").value = "";
    renderUserSearch();
    setTimeout(function () { try { $("us-input").focus(); } catch (e) { /* */ } }, 80);
  }
  function closeUserSearch() {
    var pg = $("us-page"); if (pg) pg.classList.remove("open");
    var inp = $("us-input"); if (inp) inp.blur();
  }
  function renderUserSearch() {
    var box = $("us-body"); if (!box || !S) return;
    var q = ($("us-input").value || "").trim().toLowerCase();
    if (!q) { box.innerHTML = '<div class="us-hint">\ud83d\udd0d \u0627\u0643\u062a\u0628 \u0627\u0633\u0645 \u0623\u064a \u0645\u0633\u062a\u062e\u062f\u0645 \u0623\u0648 \u0631\u0642\u0645 \u0627\u0644\u0640 ID \u0644\u0644\u0628\u062d\u062b \u0639\u0646\u0647</div>'; return; }
    var ids = Object.keys(cloud.usersMap || {}).filter(function (k) {
      if (k === S.me.id || isBlockedEitherWay(k)) return false;
      var u = cloud.usersMap[k] || {};
      if (u.hideFromSearch) return false;
      var sid = String(u.specialId || "");
      return String(u.name || "").toLowerCase().indexOf(q) >= 0 || sid === q || (q.length >= 3 && /^\d+$/.test(q) && sid.indexOf(q) === 0);
    }).slice(0, 30);
    box.innerHTML = ids.length ? ids.map(function (id) { return personRow(id, "ID: " + esc(resolveLiveUser(id).specialId || "\u2014")); }).join("") :
      '<div class="us-hint">\u0644\u0627 \u062a\u0648\u062c\u062f \u0646\u062a\u0627\u0626\u062c</div>';
    var rows = box.querySelectorAll("[data-user]");
    for (var i = 0; i < rows.length; i++) rows[i].onclick = function () { showUserSheet(this.getAttribute("data-user")); };
  }

  function dmPush(msg) {
    var id = UI.dmId;
    if (!id) return false;
    if (UI.isGuest || !cloud.on || !cloud.db) { toast("الرسائل الخاصة تتطلب حساباً مسجلاً"); return false; }
    if (isBlockedEitherWay(id) || !isFriendWith(id)) { toast("لا يمكن إرسال رسالة"); return false; }
    if (!allowActionRateLimit()) return false;
    var m = Object.assign({ from: S.me.id, to: id, status: "sent", read: false, t: now() }, msg);
    cloud.db.ref("dms/" + dmThreadId(S.me.id, id)).push(m).catch(function () { toast("تعذر الإرسال"); });
    cloud.db.ref("userDms/" + S.me.id + "/" + id).set(true).catch(function () { /* */ });
    cloud.db.ref("userDms/" + id + "/" + S.me.id).set(true).catch(function () { /* */ });
    return true;
  }
  function sendDMImage(file) {
    if (!file) return;
    readImageFileAsDataUrl(file, 520, 0.6).then(function (d) { dmPush({ text: "📷", img: d }); })
      .catch(function (e) { toast(e && e.message ? e.message : "تعذر قراءة الصورة"); });
  }

  function musicRoom() { return getRoom(UI.roomId || UI.floatingRoomId); }
  function musicToggle() {
    var r = musicRoom(); if (!r || !r.music || !r.music.url) return;
    if (!canControlRoomMusic(r)) { toast("للمشرفين فقط"); return; }
    var m = r.music;
    setRoomMusicRemote(r.id, { url: m.url, title: m.title || "", artist: m.artist || "", playing: !m.playing, positionSec: computeMusicPositionSec(m), updatedAt: now() });
  }
  function musicSkip() {
    var r = musicRoom(); if (!r || !r.music || !r.music.url) return;
    if (!canControlRoomMusic(r)) { toast("للمشرفين فقط"); return; }
    var pl = Array.isArray(r.playlist) && r.playlist.length ? r.playlist : DEFAULT_TRACKS;
    var idx = pl.findIndex(function (t) { return t.url === r.music.url; });
    var nx = pl[(idx + 1) % pl.length];
    setRoomMusicRemote(r.id, { url: nx.url, title: nx.title, artist: nx.artist || "", playing: true, positionSec: 0, updatedAt: now() });
  }

  function initSwUpdate() {
    if (!("serviceWorker" in navigator)) return;
    var hadController = !!navigator.serviceWorker.controller;
    function show(w) { waitingServiceWorker = w; var b = $("update-app-bar"); if (b) b.classList.remove("hidden"); }
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg) return;
      if (reg.waiting) show(reg.waiting);
      reg.addEventListener("updatefound", function () {
        var nw = reg.installing; if (!nw) return;
        nw.addEventListener("statechange", function () {
          if (nw.state === "installed" && navigator.serviceWorker.controller) show(nw);
        });
      });
    }).catch(function () { /* */ });
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!hadController || global.__rvReloading) return;
      global.__rvReloading = true; location.reload();
    });
  }

  function wireExtras() {
    on("notif-btn", openNotifs);
    on("pf-settings-btn", function () { openPgx("settings"); });
    on("ps-edit", function () { editProfileSheet(); });
    on("ps-privacy", function () { privacySheet(); });
    on("ps-about", function () { aboutSheet(); });
    on("ps-out", function () { signOutApp(); });
    [["ps-notif", "notif"], ["ps-sound", "sound"]].forEach(function (p) {
      on(p[0], function () { S.settings = S.settings || {}; S.settings[p[1]] = this.checked; save(); }, "change");
    });
    on("ps-hide", function () { S.settings = S.settings || {}; S.settings.hideFromSearch = this.checked; save(); }, "change");
    on("pf-vip-btn", openVipSheet); on("pf-vip-row", openVipSheet);
    on("ps-edit-row", function () { var b = $("ps-edit"); if (b) b.click(); });
    on("pf-set-row", function () { openPgx("settings"); });
    (function () {
      var tiles = document.querySelectorAll("[data-pfgo]");
      for (var i = 0; i < tiles.length; i++) tiles[i].onclick = function () { openPgx(this.getAttribute("data-pfgo")); };
      on("pgx-back", closePgx); on("pgx-bag-card", function () { openPgx("bag"); });
      var cats = document.querySelectorAll(".pgx-cat");
      for (var j = 0; j < cats.length; j++) cats[j].onclick = function () { openPgx("cat:" + this.getAttribute("data-cat")); };
    })();
    on("pf-blocked-btn", function () { openPgx("blocked"); });
    on("pf-copy-id", function () {
      try { navigator.clipboard.writeText(String(resolveLiveUser(S.me.id).specialId || "")); toast("تم نسخ الـ ID"); } catch (e) { toast("تعذر النسخ"); }
    });
    [["pf-stat-followers-btn", "followers"], ["pf-stat-following-btn", "following"], ["pf-stat-friends-btn", "friends"]].forEach(function (p) {
      on(p[0], function () { openPgx(p[1]); });
    });
    on("mmini-toggle", musicToggle);
    on("mmini-skip", musicSkip);
    on("mmini-open", function () { if (global.__rvOpenMusic) global.__rvOpenMusic(); });
    on("chat-photo", function () { var i = $("chat-img-input"); if (i) i.click(); });
    on("chat-img-input", function () { var f = this.files && this.files[0]; sendDMImage(f); this.value = ""; }, "change");
    on("chat-emoji", function () {
      var E = "😀😂😍🥰😎🤩😢😡👍👏🙏🔥💖🎉🌹💎👑🎧🎤".match(/./gu) || [];
      openSheet("<h3>😀 إيموجي</h3><div class='emojigrid'>" + E.map(function (x) { return "<button type='button' data-e='" + x + "'>" + x + "</button>"; }).join("") + "</div>");
      var b = $("sheet").querySelectorAll("[data-e]");
      for (var i = 0; i < b.length; i++) b[i].onclick = function () { $("chat-input").value += this.getAttribute("data-e"); closeSheet(); $("chat-input").focus(); };
    });
    on("chat-msgs", function (e) {
      var b = e.target.closest && e.target.closest("[data-join]"); if (!b) return;
      var rid = b.getAttribute("data-join"); closeDM(); openRoom(rid);
    });
  }

  /* =====================================================================
     YouTube watch-party: شاشة فوق + 10 مقاعد تحت، والكل يشوف نفس الفيديو
     الحالة بتتخزن في Firebase: rooms/{id}/yt = {on, videoId, playing, positionSec, updatedAt, by}
     المالك/المشرفين بس هما اللي بيتحكموا، وباقي الناس بيتابعوا تلقائي.
     ===================================================================== */
  var YT_SEATS = 10;
  var yt = { player: null, ready: false, apiLoading: false, cbs: [], videoId: "", roomId: "", offset: 0, offsetBound: false, timer: null, stuck: 0, dragging: false, localMuted: false };

  function ytNow() { return Date.now() + (yt.offset || 0); }
  function ytBindOffset() {
    if (yt.offsetBound || !cloud.db) return;
    yt.offsetBound = true;
    try { cloud.db.ref(".info/serverTimeOffset").on("value", function (s) { yt.offset = Number(s.val()) || 0; }); } catch (e) { /* */ }
  }
  function ytFmt(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function ytParse(input) {
    var s = String(input || "").trim(); if (!s) return null;
    var id = "", m;
    if (/^[\w-]{11}$/.test(s)) id = s;
    else {
      m = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtube-nocookie\.com\/embed\/)([\w-]{11})/i);
      if (m) id = m[1];
    }
    if (!id) return null;
    var start = 0, tm = s.match(/[?&#](?:t|start)=([0-9hms]+)/i);
    if (tm) {
      var t = tm[1], h = t.match(/(\d+)h/i), mi = t.match(/(\d+)m/i), se = t.match(/(\d+)s/i);
      if (h || mi || se) start = (h ? +h[1] * 3600 : 0) + (mi ? +mi[1] * 60 : 0) + (se ? +se[1] : 0);
      else if (/^\d+$/.test(t)) start = +t;
    }
    return { id: id, start: start };
  }
  function ytTarget(st) {
    var base = Math.max(0, Number(st.positionSec) || 0);
    if (!st.playing) return base;
    var ref = Number(st.updatedAt) || ytNow();
    return base + Math.max(0, (ytNow() - ref) / 1000);
  }
  function ytCanControl(r) { return !!r && canControlRoomMusic(r); }

  /* ----- تعديل عدد المقاعد (مع إنزال اللي كان قاعد على مقعد هيتشال) ----- */
  function ytSeatsPatch(r, n) {
    var ups = {}, cur = (r.seats || []).length;
    ups["seatCount"] = n;
    for (var i = cur; i < n; i++) ups["seats/" + i] = { uid: null, locked: false, muted: false, vip: false };
    for (var j = n; j < cur; j++) {
      var s = r.seats[j];
      if (s && s.uid) ups["listeners/" + s.uid] = true;
      ups["seats/" + j] = null;
    }
    return ups;
  }
  function ytStart(r, videoId, startSec) {
    if (!r || !cloud.on || !cloud.db || UI.isGuest) return;
    var wasOn = !!(r.yt && r.yt.on);
    var ups = {}; /* عدد المايكات بيحدده المالك من شريط وضع الغرفة */
    ups["yt"] = { on: true, videoId: videoId, playing: true, positionSec: Math.max(0, Number(startSec) || 0), updatedAt: serverTs(), by: S.me.id };
    roomRef(r.id).update(ups).catch(function () { toast("تعذر تشغيل الفيديو — راجع قواعد Firebase"); });
    /* لو في موسيقى شغالة نوقفها عشان ما تتداخلش مع الفيديو */
    if (r.music && r.music.url && r.music.playing) setRoomMusicRemote(r.id, { url: "", title: "", artist: "", playing: false, positionSec: 0, updatedAt: now() });
  }
  function ytStop(r) {
    if (!r || !cloud.on || !cloud.db) return;
    var ups = {};
    ups["yt"] = null; ups["ytPrevSeatCount"] = null;
    roomRef(r.id).update(ups).catch(function () { toast("تعذر إغلاق وضع اليوتيوب"); });
  }
  function ytWrite(patch) {
    var r = getRoom(UI.roomId);
    if (!r || !r.yt || !ytCanControl(r) || !cloud.on || !cloud.db || UI.isGuest) return;
    var next = Object.assign({}, r.yt, patch);
    next.updatedAt = serverTs(); next.by = S.me.id;
    r.yt = Object.assign({}, next, { updatedAt: ytNow() });
    roomRef(r.id).child("yt").set(next).catch(function () { toast("تعذر تحديث الفيديو — راجع قواعد Firebase"); });
    ytApply(r.yt);
  }

  /* ----- مشغل يوتيوب ----- */
  function ytLoadApi(cb) {
    if (global.YT && global.YT.Player) { cb(); return; }
    yt.cbs.push(cb);
    if (yt.apiLoading) return;
    yt.apiLoading = true;
    var prev = global.onYouTubeIframeAPIReady;
    global.onYouTubeIframeAPIReady = function () {
      try { if (typeof prev === "function") prev(); } catch (e) { /* */ }
      var l = yt.cbs; yt.cbs = [];
      l.forEach(function (f) { try { f(); } catch (e) { /* */ } });
    };
    var sc = document.createElement("script");
    sc.src = "https://www.youtube.com/iframe_api";
    sc.onerror = function () { yt.apiLoading = false; toast("تعذر تحميل مشغل يوتيوب — تأكد من الإنترنت"); };
    document.head.appendChild(sc);
  }
  function ytCreate(videoId, startSec, autoplay) {
    var host = $("yt-player-host"); if (!host) return;
    host.innerHTML = '<div id="yt-player"></div>';
    yt.ready = false; yt.videoId = videoId; yt.player = null;
    ytLoadApi(function () {
      if (yt.videoId !== videoId || !$("yt-player")) return;
      var vars = { controls: 0, disablekb: 1, rel: 0, modestbranding: 1, playsinline: 1, fs: 0, iv_load_policy: 3, start: Math.floor(startSec || 0), autoplay: autoplay ? 1 : 0 };
      if (/^https?:$/.test(location.protocol)) vars.origin = location.origin;
      yt.player = new global.YT.Player("yt-player", {
        width: "100%", height: "100%", videoId: videoId, playerVars: vars,
        events: {
          onReady: function () {
            yt.ready = true;
            var r = getRoom(yt.roomId);
            if (r && r.yt) ytApply(r.yt);
          },
          onStateChange: function (e) {
            var r = getRoom(yt.roomId);
            if (e && e.data === 0 && r && r.yt && r.yt.playing && ytCanControl(r)) {
              var d = 0; try { d = yt.player.getDuration() || 0; } catch (x) { /* */ }
              ytWrite({ playing: false, positionSec: d });
            }
            ytRefreshUi();
          },
          onError: function () {
            var r = getRoom(yt.roomId);
            toast(ytCanControl(r) ? "الفيديو ده مش بيسمح بالتشغيل داخل التطبيقات — جرّب فيديو تاني" : "تعذر تشغيل الفيديو");
          }
        }
      });
    });
  }
  function ytApplyMute() {
    if (!yt.player || !yt.ready) return;
    try {
      var m = !!(UI.roomSpeakerMuted || yt.localMuted);
      if (m && !yt.player.isMuted()) yt.player.mute();
      else if (!m && yt.player.isMuted()) yt.player.unMute();
    } catch (e) { /* */ }
    var b = $("yt-mute"); if (b) b.textContent = (UI.roomSpeakerMuted || yt.localMuted) ? "🔇" : "🔊";
  }
  function ytApply(st) {
    if (!st || !yt.player || !yt.ready) return;
    var target = ytTarget(st), cur = 0, ps = -1, dur = 0;
    try { cur = yt.player.getCurrentTime() || 0; ps = yt.player.getPlayerState(); dur = yt.player.getDuration() || 0; } catch (e) { return; }
    var ended = ps === 0 && dur && target >= dur - 1.5;
    if (!ended && (Math.abs(cur - target) > 2.5 || (!st.playing && Math.abs(cur - target) > 0.8))) { try { yt.player.seekTo(target, true); } catch (e) { /* */ } }
    if (st.playing) { if (!ended && ps !== 1 && ps !== 3) { try { yt.player.playVideo(); } catch (e) { /* */ } } }
    else if (ps === 1 || ps === 3) { try { yt.player.pauseVideo(); } catch (e) { /* */ } }
    ytApplyMute();
  }
  function ytRefreshUi() {
    var r = getRoom(yt.roomId); if (!r || !r.yt || !yt.player || !yt.ready) return;
    var cur = 0, dur = 0, ps = -1;
    try { cur = yt.player.getCurrentTime() || 0; dur = yt.player.getDuration() || 0; ps = yt.player.getPlayerState(); } catch (e) { return; }
    var seek = $("yt-seek");
    if (seek && !yt.dragging) seek.value = dur ? String(Math.round(cur / dur * 1000)) : "0";
    var tm = $("yt-time"); if (tm) tm.textContent = ytFmt(cur) + (dur ? " / " + ytFmt(dur) : "");
    var pl = $("yt-play"); if (pl) pl.textContent = r.yt.playing ? "⏸️" : "▶️";
    /* لو المتصفح منع التشغيل التلقائي نطلّع زر "اضغط للتشغيل" */
    if (r.yt.playing && ps !== 1 && ps !== 3 && ps !== 0) yt.stuck++; else yt.stuck = 0;
    var tap = $("yt-tap"); if (tap) tap.classList.toggle("hidden", yt.stuck < 3);
  }
  function ytTick() {
    var r = getRoom(yt.roomId);
    if (!r || !r.yt || UI.roomId !== r.id) { ytDestroy(); return; }
    if (yt.ready) { ytApply(r.yt); ytRefreshUi(); }
  }
  function ytDestroy() {
    if (yt.timer) { clearInterval(yt.timer); yt.timer = null; }
    if (yt.player) { try { yt.player.destroy(); } catch (e) { /* */ } }
    yt.player = null; yt.ready = false; yt.videoId = ""; yt.roomId = ""; yt.stuck = 0;
    var host = $("yt-player-host"); if (host) host.innerHTML = "";
    var tap = $("yt-tap"); if (tap) tap.classList.add("hidden");
  }
  function ytSync(r) {
    var st = r && r.yt;
    if (!st || !st.on || !st.videoId || UI.roomId !== r.id) { if (yt.player || yt.videoId) ytDestroy(); return; }
    ytBindOffset();
    if (yt.roomId !== r.id) { ytDestroy(); yt.roomId = r.id; }
    if (!yt.videoId) {
      ytCreate(st.videoId, ytTarget(st), st.playing);
    } else if (yt.videoId !== st.videoId) {
      yt.videoId = st.videoId; yt.stuck = 0;
      if (yt.player && yt.ready) {
        try { (st.playing ? yt.player.loadVideoById : yt.player.cueVideoById).call(yt.player, { videoId: st.videoId, startSeconds: ytTarget(st) }); } catch (e) { /* */ }
      } else { ytCreate(st.videoId, ytTarget(st), st.playing); }
    } else ytApply(st);
    if (!yt.timer) yt.timer = setInterval(ytTick, 1000);
  }
  function renderYtStage(r) {
    try { renderRoomModeBar(r); } catch (e) { /* */ }
    var stage = $("yt-stage"); if (!stage) return;
    var on = !!(r && r.yt && r.yt.on && r.yt.videoId);
    stage.classList.toggle("hidden", !on);
    var grid = $("room-seats"); if (grid) grid.classList.toggle("yt-mode", on);
    if (!on) { if (yt.player || yt.videoId) ytDestroy(); return; }
    var ctl = ytCanControl(r);
    ["yt-play", "yt-back", "yt-fwd", "yt-change", "yt-close"].forEach(function (id) { var b = $(id); if (b) b.classList.toggle("hidden", !ctl); });
    var sk = $("yt-seek"); if (sk) sk.disabled = !ctl;
    ytSync(r);
  }


  /* ===================================================================
   * شريط وضع الغرفة: غرفة عادية ⇄ يوتيوب + عدد المايكات (5 / 10 / 20) للمالك
   * + تصغير البروفايلات في الغرفة، وفي وضع اليوتيوب المايكات تصغر والشات يبان
   * =================================================================== */
  var RM_COUNTS = [5, 10, 20];
  function ensureRoomModeStyle() {
    if ($("rv-rm-style")) return;
    var st = document.createElement("style"); st.id = "rv-rm-style";
    st.textContent =
      /* بروفايلات أصغر */
      "#room-view #room-seats{--A:clamp(52px,15.5vw,66px)}" +
      "#room-view #room-seats[data-n=\"3\"],#room-view #room-seats[data-n=\"6\"],#room-view #room-seats[data-n=\"9\"]{--A:clamp(66px,20vw,84px)}" +
      "#room-view #room-seats[data-n=\"4\"],#room-view #room-seats[data-n=\"8\"],#room-view #room-seats[data-n=\"12\"]{--A:clamp(56px,17vw,72px)}" +
      "#room-view #room-seats[data-n=\"5\"],#room-view #room-seats[data-n=\"10\"],#room-view #room-seats[data-n=\"20\"]{grid-template-columns:repeat(5,minmax(0,1fr))!important}" +
      "#room-view #room-seats[data-n=\"5\"]{--A:clamp(54px,16.5vw,68px)}" +
      "#room-view #room-seats[data-n=\"20\"]{--A:clamp(46px,14vw,58px)}" +
      "#room-view #room-seats{padding:8px 8px 2px!important;gap:4px 2px!important}" +
      "#room-view .room-top-thumb{width:44px!important;height:44px!important;flex:0 0 44px!important}" +
      /* وضع اليوتيوب: مايكات صغيرة + الشات يبان */
      "#room-view #room-seats.yt-mode{--A:clamp(40px,12vw,52px);grid-template-columns:repeat(5,minmax(0,1fr))!important;padding:4px 6px 0!important;gap:2px 2px!important}" +
      "#room-view #room-seats.yt-mode[data-n=\"20\"]{--A:clamp(36px,10.5vw,46px);grid-template-columns:repeat(7,minmax(0,1fr))!important}" +
      "#room-view:has(#room-seats.yt-mode) #room-chat{flex:1 1 110px!important;min-height:110px!important}" +
      /* الشريط */
      "#room-view > #room-mode-bar{order:2;display:flex;align-items:center;justify-content:space-between;gap:6px;margin:4px 10px 0;padding:4px 6px;border-radius:14px;background:rgba(120,80,230,.16);border:1px solid rgba(168,125,255,.4);direction:rtl;flex:0 0 auto}" +
      "#room-mode-bar .rmb-seg,#room-mode-bar .rmb-cnt{display:flex;align-items:center;gap:4px}" +
      "#room-mode-bar button{border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.1);color:#fff;font-family:inherit;font-weight:800;font-size:11.5px;padding:5px 9px;border-radius:99px;white-space:nowrap}" +
      "#room-mode-bar button.on{background:linear-gradient(135deg,#7c3aed,#db2777);border-color:transparent;box-shadow:0 0 10px rgba(168,85,247,.6)}" +
      "#room-mode-bar .rmb-cnt{direction:ltr}#room-mode-bar .rmb-cnt span{font-size:13px}" +
      "#room-mode-bar .rmb-cnt button{padding:5px 8px;min-width:30px}";
    document.head.appendChild(st);
  }
  function renderRoomModeBar(r) {
    ensureRoomModeStyle();
    var grid = $("room-seats"); if (!grid || !grid.parentNode) return;
    var bar = $("room-mode-bar");
    var isOwner = !!(r && S && S.me && r.owner === S.me.id), canMode = !!r && ytCanControl(r);
    if (!r || (!canMode && !isOwner)) { if (bar) bar.style.display = "none"; return; }
    if (!bar) {
      bar = document.createElement("div"); bar.id = "room-mode-bar";
      grid.parentNode.insertBefore(bar, grid);
      bar.addEventListener("click", function (e) {
        var b = e.target.closest ? e.target.closest("button") : null; if (!b) return;
        var room = getRoom(UI.roomId); if (!room) return;
        var mode = b.getAttribute("data-rm"), cnt = b.getAttribute("data-cnt");
        if (mode === "normal") { if (room.yt && room.yt.on) ytStop(room); else toast("الغرفة عادية بالفعل"); }
        else if (mode === "yt") openYtSheet();
        else if (cnt) setRoomSeatCount(room, Number(cnt));
      });
    }
    bar.style.display = "flex";
    var on = !!(r.yt && r.yt.on), n = (r.seats || []).length;
    var h = canMode
      ? '<div class="rmb-seg"><button type="button" data-rm="normal" class="' + (on ? "" : "on") + '">🎙️ غرفة عادية</button><button type="button" data-rm="yt" class="' + (on ? "on" : "") + '">▶️ يوتيوب</button></div>'
      : '<div></div>';
    if (isOwner) h += '<div class="rmb-cnt"><span>🎤</span>' + RM_COUNTS.map(function (c) { return '<button type="button" data-cnt="' + c + '" class="' + (c === n ? "on" : "") + '">' + c + '</button>'; }).join("") + '</div>';
    if (bar.getAttribute("data-sig") !== h) { bar.innerHTML = h; bar.setAttribute("data-sig", h); }
  }
  function setRoomSeatCount(r, n) {
    if (!r || !cloud.on || !cloud.db || UI.isGuest || !S.me || r.owner !== S.me.id) { toast("تغيير عدد المايكات لمالك الغرفة فقط"); return; }
    var cur = (r.seats || []).length; if (cur === n) return;
    var kicked = 0; for (var j = n; j < cur; j++) if (r.seats[j] && r.seats[j].uid) kicked++;
    if (kicked && !global.confirm("تقليل المايكات هينزّل " + kicked + " من على المقاعد. متأكد؟")) return;
    roomRef(r.id).update(ytSeatsPatch(r, n)).then(function () { toast("🎤 عدد المايكات بقى " + n); }).catch(function () { toast("تعذر تغيير عدد المايكات — راجع قواعد Firebase"); });
  }

  function openYtSheet() {
    var r = getRoom(UI.roomId); if (!r) return;
    if (!ytCanControl(r)) { toast(r.yt && r.yt.on ? "التحكم في الفيديو للمالك والمشرفين فقط" : "تشغيل اليوتيوب للمالك والمشرفين فقط"); return; }
    var on = !!(r.yt && r.yt.on);
    openSheet("<h3><img src='data:image/webp;base64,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' alt='' style='width:26px;height:auto;vertical-align:middle;margin-inline-end:6px'>يوتيوب</h3><div class='actlist'>" +
      "<input id='yt-url' type='text' dir='ltr' autocomplete='off' autocapitalize='off' placeholder='الصق رابط الفيديو هنا' style='width:100%;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:inherit;font-size:14px;font-family:inherit' />" +
      "<button id='yt-go' type='button'>▶️ " + (on ? "تغيير الفيديو" : "تشغيل في الغرفة") + "</button>" +
      (on ? "<button class='danger' id='yt-off' type='button'>✖ إغلاق وضع اليوتيوب</button>" : "") + "</div>");
    $("yt-go").onclick = function () {
      var p = ytParse($("yt-url").value);
      if (!p) { toast("الرابط ده مش رابط يوتيوب صحيح"); return; }
      closeSheet(); ytStart(getRoom(r.id) || r, p.id, p.start);
    };
    if ($("yt-off")) $("yt-off").onclick = function () { closeSheet(); ytStop(getRoom(r.id) || r); };
  }
  function bindYtControls() {
    on("room-yt", openYtSheet);
    on("yt-change", openYtSheet);
    on("yt-close", function () { var r = getRoom(UI.roomId); if (r && ytCanControl(r)) ytStop(r); });
    on("yt-play", function () {
      var r = getRoom(UI.roomId); if (!r || !r.yt || !ytCanControl(r)) return;
      var cur = 0; try { cur = yt.player ? yt.player.getCurrentTime() : ytTarget(r.yt); } catch (e) { cur = ytTarget(r.yt); }
      ytWrite({ playing: !r.yt.playing, positionSec: cur });
    });
    function jump(d) {
      var r = getRoom(UI.roomId); if (!r || !r.yt || !ytCanControl(r)) return;
      ytWrite({ positionSec: Math.max(0, ytTarget(r.yt) + d), playing: !!r.yt.playing });
    }
    on("yt-back", function () { jump(-10); });
    on("yt-fwd", function () { jump(10); });
    on("yt-seek", function () { yt.dragging = true; }, "input");
    on("yt-seek", function () {
      yt.dragging = false;
      var r = getRoom(UI.roomId); if (!r || !r.yt || !ytCanControl(r) || !yt.player) return;
      var dur = 0; try { dur = yt.player.getDuration() || 0; } catch (e) { /* */ }
      if (dur) ytWrite({ positionSec: Number($("yt-seek").value) / 1000 * dur, playing: !!r.yt.playing });
    }, "change");
    on("yt-mute", function () { yt.localMuted = !yt.localMuted; ytApplyMute(); });
    on("yt-tap", function () {
      var r = getRoom(UI.roomId); yt.stuck = 0; this.classList.add("hidden");
      if (!r || !r.yt || !yt.player) return;
      try { yt.player.seekTo(ytTarget(r.yt), true); yt.player.playVideo(); } catch (e) { /* */ }
    });
  }

  /* الشاشة لا تبدأ إلا بعد تعريف كل المتغيرات والدوال أعلاه */
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  global.__RV_SCRIPT_END = true;

})(typeof window !== "undefined" ? window : globalThis);
