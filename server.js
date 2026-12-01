/* REAL VOICE server — endpoints: GET /  |  POST /rtc-token  |  POST /initWallet  |  POST /sendGift */
const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");
const { RtcTokenBuilder, RtcRole } = require("agora-token");

const need = (k) => { if (!process.env[k]) console.error("[env] المتغير ناقص: " + k); return process.env[k]; };

/* الطريقة الأسهل: متغير واحد FIREBASE_SERVICE_ACCOUNT يحتوي محتوى ملف الـ JSON كاملاً.
   أو الطريقة القديمة: FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY */
function loadCredential() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    try {
      const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      return {
        projectId: sa.project_id || sa.projectId,
        clientEmail: sa.client_email || sa.clientEmail,
        privateKey: String(sa.private_key || sa.privateKey || "").replace(/\\n/g, "\n"),
      };
    } catch (e) { console.error("[env] FIREBASE_SERVICE_ACCOUNT ليس JSON صالحاً:", e.message); }
  }
  return {
    projectId: need("FIREBASE_PROJECT_ID"),
    clientEmail: need("FIREBASE_CLIENT_EMAIL"),
    privateKey: (need("FIREBASE_PRIVATE_KEY") || "").replace(/\\n/g, "\n"),
  };
}
admin.initializeApp({
  credential: admin.credential.cert(loadCredential()),
  databaseURL: process.env.FIREBASE_DATABASE_URL || "https://real-voice-aec71-default-rtdb.firebaseio.com",
});
const db = admin.database();
const INITIAL_COINS = Math.max(0, Number(process.env.INITIAL_COINS || 0));

const app = express();
app.use(cors({ origin: true, methods: ["GET", "POST", "OPTIONS"], allowedHeaders: ["Content-Type", "Authorization"] }));
app.use(express.json({ limit: "900kb" })); /* سكرين التحويل مضغوط من التطبيق */

/* ---------- auth ---------- */
async function auth(req, res, next) {
  try {
    const h = String(req.headers.authorization || "");
    const t = h.startsWith("Bearer ") ? h.slice(7) : "";
    if (!t) return res.status(401).json({ ok: false, error: "غير مصرح — سجل الدخول أولاً" });
    req.uid = (await admin.auth().verifyIdToken(t)).uid;
    next();
  } catch (e) { res.status(401).json({ ok: false, error: "جلسة غير صالحة — أعد تسجيل الدخول" }); }
}

/* ---------- helpers ---------- */
function readWallet(w) {
  const o = (w && typeof w === "object") ? w : { balance: Number(w || 0) };
  return Object.assign({}, o, {
    balance: Math.max(0, Number(o.balance != null ? o.balance : (o.coins || 0)) || 0),
    senderBonusBalance: Math.max(0, Number(o.senderBonusBalance || 0) || 0),
    recipientRewardBalance: Math.max(0, Number(o.recipientRewardBalance || 0) || 0),
    diamonds: Math.max(0, Number(o.diamonds || 0) || 0),
  });
}
/* يرجّع نسخة محفظة جديدة بعد تعديل حقول معينة (ويشيل حقل coins القديم) */
function patchWallet(w, patch) {
  const o = Object.assign({}, (w && typeof w === "object") ? w : {}, readWallet(w), patch);
  delete o.coins;
  return o;
}
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

/* ---------- إعدادات من app_settings (تتعدل من لوحة التحكم) ---------- */
async function getSetting(key, def) {
  try { const v = (await db.ref("app_settings/" + key).once("value")).val(); return v == null ? def : v; } catch (e) { return def; }
}
const DEFAULT_PACKAGES = [
  { id: "p50", coins: 50000, price: 50 }, { id: "p100", coins: 100000, price: 100 },
  { id: "p250", coins: 250000, price: 250 }, { id: "p500", coins: 500000, price: 500 },
  { id: "p1000", coins: 1000000, price: 1000 }, { id: "p2500", coins: 2500000, price: 2500 },
];
async function getPackages() {
  const v = await getSetting("topupPackages", null);
  const arr = Array.isArray(v) ? v : (v && typeof v === "object" ? Object.values(v) : []);
  const list = arr.filter((p) => p && Number(p.coins) > 0 && Number(p.price) > 0)
    .map((p, i) => ({ id: String(p.id || ("p" + i)), coins: Math.floor(Number(p.coins)), price: Number(p.price) }));
  return list.length ? list : DEFAULT_PACKAGES;
}

/* ---------- خصم/رد رصيد (الرصيد أولاً ثم رصيد المكافآت) ---------- */
async function spend(uid, price) {
  let enough = true, usedMain = 0, usedBonus = 0;
  const r = await db.ref("economy/wallets/" + uid).transaction((w) => {
    enough = true; usedMain = 0; usedBonus = 0;
    if (w === null) return null; /* أول استدعاء من الكاش — Firebase هيعيد بالقيمة الحقيقية */
    const cur = readWallet(w);
    if (cur.balance + cur.senderBonusBalance < price) { enough = false; return; }
    usedMain = Math.min(cur.balance, price); usedBonus = price - usedMain;
    return patchWallet(w, { balance: cur.balance - usedMain, senderBonusBalance: cur.senderBonusBalance - usedBonus });
  });
  if (!r.committed || !enough || !r.snapshot.exists()) return { ok: false };
  return { ok: true, main: usedMain, bonus: usedBonus, wallet: readWallet(r.snapshot.val()) };
}
async function refund(uid, parts) {
  await db.ref("economy/wallets/" + uid).transaction((w) => {
    const cur = readWallet(w);
    return patchWallet(w, { balance: cur.balance + parts.main, senderBonusBalance: cur.senderBonusBalance + parts.bonus });
  });
}
function adminOnly(req, res, next) {
  db.ref("users/" + req.uid + "/isAdmin").once("value").then((s) => {
    if (s.val() === true) return next();
    res.status(403).json({ ok: false, error: "للأدمن فقط" });
  }).catch(() => res.status(500).json({ ok: false, error: "تعذر التحقق من الصلاحية" }));
}
const audit = (e) => db.ref("adminAuditLogs").push(Object.assign({ createdAt: Date.now() }, e)).catch(() => {});

app.get("/", (_req, res) => res.json({ ok: true, service: "real-voice", version: "2026-12-01-frames", routes: ["/rtc-token (GET/POST)", "/initWallet", "/sendGift", "/convertDiamonds", "/buyFrame", "/topupRequest", "/admin/approveTopup", "/admin/rejectTopup"] }));

/* ---------- Agora token ---------- */
function buildRtc(req, res, body, forceAudience) {
  try {
    const appId = process.env.AGORA_APP_ID, cert = process.env.AGORA_APP_CERTIFICATE;
    if (!appId || !cert) { console.error("[rtc-token] AGORA_APP_ID / AGORA_APP_CERTIFICATE ناقصين في Railway"); return res.status(500).json({ ok: false, error: "إعدادات Agora ناقصة في السيرفر" }); }
    const channelName = String((body && body.channelName) || "").trim();
    const uid = Number((body && body.uid) || 0) >>> 0;
    if (!channelName) return res.status(400).json({ ok: false, error: "channelName مطلوب" });
    const role = (forceAudience || (body && body.role) === "audience") ? RtcRole.SUBSCRIBER : RtcRole.PUBLISHER;
    const ttl = 6 * 3600, exp = Math.floor(Date.now() / 1000) + ttl;
    const token = RtcTokenBuilder.buildTokenWithUid(appId, cert, channelName, uid, role, exp, exp);
    return res.json({ ok: true, token, appId, uid, channelName, expiresIn: ttl });
  } catch (e) { console.error("[rtc-token]", e); return res.status(500).json({ ok: false, error: "فشل إنشاء تصريح الصوت" }); }
}
/* GET: للضيوف أو لو فشل الـ POST — بدون تسجيل دخول يُعطى دور مستمع فقط */
app.get("/rtc-token", async (req, res) => {
  let isUser = false;
  try {
    const h = String(req.headers.authorization || ""); const t = h.startsWith("Bearer ") ? h.slice(7) : "";
    if (t) { await admin.auth().verifyIdToken(t); isUser = true; }
  } catch (e) { /* ضيف */ }
  buildRtc(req, res, req.query, !isUser);
});
app.post("/rtc-token", auth, (req, res) => buildRtc(req, res, req.body, false));
/* ---------- wallet init ---------- */
/* قائمة الهدايا لكل المستخدمين (يقرأها السيرفر بصلاحيات الأدمن فلا تعتمد على قواعد القراءة) */
app.post("/gifts", auth, async (_req, res) => {
  try { res.json({ ok: true, gifts: (await db.ref("gifts").once("value")).val() || {} }); }
  catch (e) { res.status(500).json({ ok: false, error: "تعذر تحميل الهدايا" }); }
});

app.post("/initWallet", auth, async (req, res) => {
  try {
    const ref = db.ref("economy/wallets/" + req.uid);
    const r = await ref.transaction((w) => (w == null ? { balance: INITIAL_COINS, senderBonusBalance: 0, recipientRewardBalance: 0, diamonds: 0 } : w));
    const w = readWallet(r.snapshot.val());
    res.json({ ok: true, balance: w.balance, senderBonusBalance: w.senderBonusBalance, recipientRewardBalance: w.recipientRewardBalance, diamonds: w.diamonds });
  } catch (e) { console.error("[initWallet]", e); res.status(500).json({ ok: false, error: "تعذر تجهيز المحفظة" }); }
});

/* ---------- send normal gift ----------
   - مسموح الإرسال لأي حد (ولنفسك كمان).
   - المرسل بيتخصم منه السعر كامل.
   - المستلم بياخد "ماسات" بنسبة diamondPct من السعر (الافتراضي 50%) بدل العملات.
   - لو أي خطوة فشلت بعد الخصم بنرجّع الفلوس للمرسل. */
app.post("/sendGift", auth, async (req, res) => {
  let spent = null, done = false; const from = req.uid;
  try {
    const roomId = String((req.body && req.body.roomId) || "");
    const to = String((req.body && req.body.toUid) || "");
    const giftId = String((req.body && req.body.giftId) || "");
    if (!roomId || !to || !giftId) return res.status(400).json({ ok: false, error: "بيانات الهدية ناقصة" });

    const g = (await db.ref("gifts/" + giftId).once("value")).val();
    if (!g || g.active === false) return res.status(404).json({ ok: false, error: "الهدية غير متاحة" });
    const price = Math.floor(Number(g.p != null ? g.p : g.price));
    if (!Number.isFinite(price) || price <= 0) { console.error("[sendGift] سعر غير صالح للهدية " + giftId, g); return res.status(400).json({ ok: false, error: "سعر الهدية غير صالح" }); }
    const isLuckyG = g.type === "lucky" || !!(g.luck && g.luck.enabled);
    const gName = String(g.n || g.name || "هدية"), gEmoji = String(g.e || g.emoji || "🎁");

    /* لا تشترط وجود ملف عام منفصل عند الإرسال للنفس؛ قد يكون الحساب
       مسجلاً ومحفظته مهيأة بينما publicProfiles لم يكتمل إنشاؤه بعد.
       أما إرسال الهدايا للآخرين فيظل مشروطاً بوجود المستلم كما كان. */
    if (to !== from) {
      const toExists = (await db.ref("publicProfiles/" + to).once("value")).exists() || (await db.ref("economy/wallets/" + to).once("value")).exists();
      if (!toExists) return res.status(404).json({ ok: false, error: "المستلم غير موجود" });
    }

    spent = await spend(from, price);
    if (!spent.ok) return res.status(402).json({ ok: false, code: "INSUFFICIENT", error: "رصيدك غير كافٍ لإرسال هذه الهدية" });

    const pct = clamp(Number(await getSetting("diamondPct", 50)), 0, 100);
    const diamonds = Math.floor(price * pct / 100);
    if (diamonds > 0) await db.ref("economy/wallets/" + to).transaction((w) => patchWallet(w, { diamonds: readWallet(w).diamonds + diamonds }));
    done = true; /* من هنا الفلوس اتحركت بشكل سليم */

    const fromName = (await db.ref("publicProfiles/" + from + "/name").once("value")).val() || "";
    await Promise.allSettled([
      db.ref("users/" + to + "/receivedGifts/" + giftId).transaction((c) => { const n = (c && typeof c === "object") ? Number(c.count || 0) : Number(c || 0); return n + 1; }),
      db.ref("users/" + to + "/charm").transaction((c) => (Number(c) || 0) + price),
      /* نسخة عامة من حائط الهدايا والجاذبية: عشان باقي المستخدمين يشوفوها في ملف المستلم */
      db.ref("publicProfiles/" + to + "/receivedGifts/" + giftId).transaction((c) => { const n = (c && typeof c === "object") ? Number(c.count || 0) : Number(c || 0); return n + 1; }),
      db.ref("publicProfiles/" + to + "/charm").transaction((c) => (Number(c) || 0) + price),
      /* قيمة الثروة للمرسل: 1 كوينز = 1 ثروة (هدايا الحظ كل 10 = 1) */
      db.ref("users/" + from + "/xp").transaction((c) => (Number(c) || 0) + (isLuckyG ? Math.floor(price / 10) : price)),
      db.ref("publicProfiles/" + from + "/xp").transaction((c) => (Number(c) || 0) + (isLuckyG ? Math.floor(price / 10) : price)),
      db.ref("users/" + to + "/receivedGiftLog").push({ from, fromName: String(fromName), giftId, giftName: gName, e: gEmoji, count: 1, price, t: admin.database.ServerValue.TIMESTAMP }),
      db.ref("economy/transactions").push({ type: "gift", from, to, roomId, giftId, price, diamonds, pct, t: admin.database.ServerValue.TIMESTAMP }),
    ]);
    /* شريط الهدية العام: بيظهر فوق في كل الغرف والرئيسية عند كل المستخدمين (لا يؤثر على نجاح الإرسال لو فشل) */
    try {
      const minP = Math.max(0, Number(await getSetting("giftBannerMin", 0)) || 0);
      if (price >= minP) {
        const [fp, tp] = await Promise.all([db.ref("publicProfiles/" + from).once("value"), db.ref("publicProfiles/" + to).once("value")]);
        const F = fp.val() || {}, T = tp.val() || {};
        const bref = db.ref("giftBanners").push();
        await bref.set({
          from, to, roomId,
          fromName: String(F.name || fromName || ""), fromSid: String(F.specialId || ""), fromPhoto: String(F.photo || ""),
          toName: String(T.name || ""), toSid: String(T.specialId || ""),
          giftId, n: gName, e: gEmoji, img: String(g.gifUrl || g.image || ""), p: price,
          t: admin.database.ServerValue.TIMESTAMP
        });
        setTimeout(() => { bref.remove().catch(() => {}); }, 60000);
      }
    } catch (be) { console.error("[sendGift] banner", be); }
    res.json({ ok: true, balance: spent.wallet.balance, senderBonusBalance: spent.wallet.senderBonusBalance, price, giftId, diamonds });
  } catch (e) {
    console.error("[sendGift]", e);
    if (spent && spent.ok && !done) { try { await refund(from, spent); } catch (r) { console.error("[sendGift] فشل الرد!", from, spent, r); } }
    res.status(500).json({ ok: false, error: "تعذر إرسال الهدية" });
  }
});

/* ---------- تحويل الماسات إلى عملات ---------- */
app.post("/convertDiamonds", auth, async (req, res) => {
  try {
    const amount = Math.floor(Number(req.body && req.body.amount));
    if (!(amount > 0)) return res.status(400).json({ ok: false, error: "اكتب عدد الماسات" });
    const rate = Number(await getSetting("diamondToCoin", 0.5));
    if (!(rate > 0)) return res.status(400).json({ ok: false, error: "التحويل متوقف حالياً" });
    const gained = Math.floor(amount * rate);
    let enough = true;
    const r = await db.ref("economy/wallets/" + req.uid).transaction((w) => {
      enough = true;
      if (w === null) return null;
      const cur = readWallet(w);
      if (cur.diamonds < amount) { enough = false; return; }
      return patchWallet(w, { diamonds: cur.diamonds - amount, balance: cur.balance + gained });
    });
    if (!r.committed || !enough || !r.snapshot.exists()) return res.status(402).json({ ok: false, code: "INSUFFICIENT", error: "رصيد الماسات غير كافٍ" });
    const w = readWallet(r.snapshot.val());
    db.ref("economy/transactions").push({ type: "convert", uid: req.uid, diamonds: amount, coins: gained, t: admin.database.ServerValue.TIMESTAMP }).catch(() => {});
    res.json({ ok: true, balance: w.balance, diamonds: w.diamonds, gained });
  } catch (e) { console.error("[convertDiamonds]", e); res.status(500).json({ ok: false, error: "تعذر التحويل" }); }
});


/* ---------- تحويل العملات إلى ماسات ---------- */
app.post("/exchangeCoinsToDiamonds", auth, async (req, res) => {
  try {
    const amount = Math.floor(Number(req.body && req.body.amount));
    if (!(amount > 0)) return res.status(400).json({ ok: false, error: "حدد عدد العملات" });
    const pctRaw = Number(await getSetting("diamondPct", 50));
    const pct = Math.max(0, Math.min(100, Number.isFinite(pctRaw) ? pctRaw : 50));
    if (!(pct > 0)) return res.status(400).json({ ok: false, error: "استبدال العملات متوقف حالياً" });
    const gained = Math.floor(amount * pct / 100);
    if (!(gained > 0)) return res.status(400).json({ ok: false, error: "المبلغ صغير جداً للاستبدال" });
    let enough = true;
    const r = await db.ref("economy/wallets/" + req.uid).transaction((w) => {
      enough = true;
      if (w === null) return null;
      const cur = readWallet(w);
      if (cur.balance + cur.senderBonusBalance < amount) { enough = false; return; }
      const usedMain = Math.min(cur.balance, amount);
      const usedBonus = amount - usedMain;
      return patchWallet(w, { balance: cur.balance - usedMain, senderBonusBalance: cur.senderBonusBalance - usedBonus, diamonds: cur.diamonds + gained });
    });
    if (!r.committed || !enough || !r.snapshot.exists())
      return res.status(402).json({ ok: false, code: "INSUFFICIENT", error: "رصيد العملات غير كافٍ" });
    const w = readWallet(r.snapshot.val());
    db.ref("economy/transactions").push({ type: "coin_to_diamond", uid: req.uid, coins: amount, diamonds: gained, t: admin.database.ServerValue.TIMESTAMP }).catch(() => {});
    res.json({ ok: true, balance: w.balance, diamonds: w.diamonds, gained });
  } catch (e) { console.error("[exchangeCoinsToDiamonds]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ الاستبدال" }); }
});

/* ---------- شراء إطار من المتجر ---------- */
app.post("/buyFrame", auth, async (req, res) => {
  let spent = null, done = false; const uid = req.uid;
  try {
    const frameId = String((req.body && req.body.frameId) || "");
    if (!frameId) return res.status(400).json({ ok: false, error: "الإطار غير محدد" });
    const f = (await db.ref("profileFrames/catalog/" + frameId).once("value")).val();
    if (!f || f.forSale !== true || f.active === false || !f.imageUrl) return res.status(404).json({ ok: false, error: "الإطار غير متاح للشراء" });
    const price = Math.floor(Number(f.price));
    if (!Number.isFinite(price) || price < 0) return res.status(400).json({ ok: false, error: "سعر الإطار غير صالح" });
    const owned = (await db.ref("users/" + uid + "/profileFrames/" + frameId).once("value")).val();
    if (owned && (!Number(owned.expiresAt) || Number(owned.expiresAt) > Date.now())) return res.status(409).json({ ok: false, error: "أنت تملك هذا الإطار بالفعل" });

    let wallet = null;
    if (price > 0) {
      spent = await spend(uid, price);
      if (!spent.ok) return res.status(402).json({ ok: false, code: "INSUFFICIENT", error: "رصيدك غير كافٍ لشراء هذا الإطار" });
      wallet = spent.wallet;
    }
    const days = Math.max(0, Number(f.days || 0));
    const grant = { id: frameId, name: String(f.name || "إطار"), imageUrl: String(f.imageUrl), expiresAt: days ? Date.now() + days * 86400000 : 0, grantedAt: Date.now(), source: "store", price };
    await db.ref("users/" + uid + "/profileFrames/" + frameId).set(grant);
    done = true;
    if (price > 0) { db.ref("users/" + uid + "/xp").transaction((c) => (Number(c) || 0) + price).catch(() => {}); db.ref("publicProfiles/" + uid + "/xp").transaction((c) => (Number(c) || 0) + price).catch(() => {}); }
    db.ref("economy/transactions").push({ type: "frame", uid, frameId, price, t: admin.database.ServerValue.TIMESTAMP }).catch(() => {});
    res.json({ ok: true, balance: wallet ? wallet.balance : undefined, frame: grant });
  } catch (e) {
    console.error("[buyFrame]", e);
    if (spent && spent.ok && !done) { try { await refund(uid, spent); } catch (r) { console.error("[buyFrame] فشل الرد!", uid, spent, r); } }
    res.status(500).json({ ok: false, error: "تعذر شراء الإطار" });
  }
});

/* ---------- شحن العملات: طلب من المستخدم ---------- */
app.post("/topupRequest", auth, async (req, res) => {
  try {
    const uid = req.uid;
    const packageId = String((req.body && req.body.packageId) || "");
    const shot = String((req.body && req.body.screenshot) || "");
    const pkg = (await getPackages()).find((p) => p.id === packageId);
    if (!pkg) return res.status(400).json({ ok: false, error: "الباقة غير موجودة" });
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(shot) || shot.length > 750000) return res.status(400).json({ ok: false, error: "ارفع صورة التحويل (واضحة وبحجم أصغر)" });
    const mine = (await db.ref("userTopups/" + uid).once("value")).val() || {};
    const pending = Object.values(mine).filter((x) => x && x.status === "pending").length;
    if (pending >= 3) return res.status(429).json({ ok: false, error: "عندك 3 طلبات قيد المراجعة — انتظر الرد عليها" });
    const name = (await db.ref("publicProfiles/" + uid + "/name").once("value")).val() || "";
    const ref = db.ref("topups").push();
    const meta = { uid, name: String(name), packageId: pkg.id, coins: pkg.coins, price: pkg.price, status: "pending", createdAt: Date.now() };
    await ref.set(meta);
    await db.ref("topupShots/" + ref.key).set(shot);
    await db.ref("userTopups/" + uid + "/" + ref.key).set({ coins: pkg.coins, price: pkg.price, status: "pending", createdAt: meta.createdAt });
    res.json({ ok: true, id: ref.key });
  } catch (e) { console.error("[topupRequest]", e); res.status(500).json({ ok: false, error: "تعذر إرسال الطلب" }); }
});

/* ---------- شحن العملات: موافقة/رفض الأدمن ---------- */
async function decideTopup(req, res, approve) {
  try {
    const id = String((req.body && req.body.id) || "");
    if (!id) return res.status(400).json({ ok: false, error: "رقم الطلب ناقص" });
    const tr = await db.ref("topups/" + id).transaction((t) => {
      if (t === null) return null;
      if (t.status !== "pending") return;
      return Object.assign({}, t, { status: approve ? "approved" : "rejected", decidedBy: req.uid, decidedAt: Date.now() });
    });
    if (!tr.committed) return res.status(409).json({ ok: false, error: "الطلب اتعالج قبل كده أو غير موجود" });
    const t = tr.snapshot.val();
    if (approve) {
      try {
        await db.ref("economy/wallets/" + t.uid).transaction((w) => patchWallet(w, { balance: readWallet(w).balance + Number(t.coins) }));
      } catch (e) {
        await db.ref("topups/" + id + "/status").set("pending").catch(() => {});
        throw e;
      }
    }
    await db.ref("userTopups/" + t.uid + "/" + id + "/status").set(approve ? "approved" : "rejected").catch(() => {});
    audit({ adminUid: req.uid, action: approve ? "approveTopup" : "rejectTopup", targetUid: t.uid, delta: approve ? Number(t.coins) : 0, note: "طلب شحن " + t.price + " جنيه" });
    res.json({ ok: true, status: approve ? "approved" : "rejected" });
  } catch (e) { console.error("[decideTopup]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
}
app.post("/admin/approveTopup", auth, adminOnly, (req, res) => decideTopup(req, res, true));
app.post("/admin/rejectTopup", auth, adminOnly, (req, res) => decideTopup(req, res, false));

/* أي مسار غير موجود يرجّع JSON بدل صفحة HTML */
app.use((req, res) => res.status(404).json({ ok: false, error: "المسار غير موجود: " + req.method + " " + req.path }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("REAL VOICE server on :" + PORT));
