/*
 * Shared server code for PSC Mains Prep's course fee.
 *
 * One plan per exam: the full course for a one-time ₹299 (Vivek, 2026-12-02;
 * this replaced the Basic/Standard/Premium plans of 2026-11-29). Paid courses are
 * stored with tier "premium", so older rows and checks keep working. Sign-in is Google; payments go through Razorpay; plans
 * live in Postgres (DATABASE_URL). Course files stay in /data but are served
 * only through /api/course, which leaves out what the learner's plan does not
 * include. Files starting with "_" in api/ are not routes on Vercel.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

export const TIERS = ["basic", "standard", "premium"];
export const LABEL = { basic: "Basic", standard: "Standard", premium: "Full course" };
/** The only plan on sale: the full course. */
export const ON_SALE = ["premium"];
export const COURSE_FEE = 299;
const RANK = { basic: 1, standard: 2, premium: 3 };

/** Every exam costs the same: ₹299 once for the full course. */
export const pricesFor = () => ({ premium: COURSE_FEE });

export const atLeast = (tier, need) => !!tier && RANK[tier] >= RANK[need];
export const isTier = (t) => TIERS.includes(t);

/** Rupees for `to`, or null if it is not on sale or the learner already has it. */
export function charge(prices, owned, to) {
  if (!ON_SALE.includes(to) || prices[to] == null) return null;
  if (owned && RANK[to] <= RANK[owned]) return null;
  return prices[to];
}

/** Topics anyone can open in full before paying (the two most asked). */
export const FREE_TOPICS = 2;

/* ---------- data ---------- */

// Course files sit in ../data next to api/. Resolve from this file, not the working
// directory: on Vercel the function's cwd is not the project root.
const DATA = fileURLToPath(new URL("../data/", import.meta.url));
let index = null;
export async function courseIndex() {
  if (!index) index = JSON.parse(await readFile(path.join(DATA, "index.json"), "utf8"));
  return index;
}
export async function validSlug(slug) {
  return typeof slug === "string" && /^[a-z0-9-]{1,120}$/.test(slug) && (await courseIndex()).some((c) => c.slug === slug);
}
export async function loadCourse(slug) {
  return JSON.parse(await readFile(path.join(DATA, `${slug}.json`), "utf8"));
}

/**
 * The course as this plan sees it. Without a plan: the first topics in full,
 * the rest as names and question texts only (no notes, answers or model answers).
 */
export function forPlan(course, tier) {
  if (tier) return course;
  return {
    ...course,
    topics: course.topics.map((t, i) =>
      i < FREE_TOPICS
        ? t
        : {
            ...t,
            locked: true,
            points: [],
            more: [],
            mnemonic: "",
            mindmap: {},
            model_answers: [],
            past: t.past.map(({ y, m, t: text, p }) => ({ y, m, t: text, p })),
          },
    ),
  };
}

/* ---------- database ---------- */

let pool = null;
export function db() {
  if (!process.env.DATABASE_URL) throw new HttpError(503, "Plans are not set up yet.");
  if (!pool) {
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL);
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3, ssl: local ? false : { rejectUnauthorized: false } });
  }
  return pool;
}

let ready = null;
/** Tables for plans, orders and AI marking, made on first use. Safe to run many times. */
export function ensureSchema() {
  ready ||= db().query(`
    create table if not exists mains_orders (
      order_id text primary key, email text not null, slug text not null, tier text not null,
      amount_paise integer not null, status text not null default 'created', created_at timestamptz not null default now());
    create table if not exists mains_purchases (
      payment_id text primary key, email text not null, slug text not null, tier text not null,
      order_id text not null, amount_paise integer not null, created_at timestamptz not null default now());
    create index if not exists mains_purchases_email_slug on mains_purchases (email, slug);
    create table if not exists mains_marks (
      email text not null, day date not null, n integer not null default 0, primary key (email, day));
  `).catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

/** The highest plan this email bought for the exam, or null. Pending orders are checked with Razorpay first. */
export async function tierOf(email, slug) {
  if (!email) return null;
  await ensureSchema();
  await settlePending(email);
  const { rows } = await db().query("select tier from mains_purchases where email = $1 and slug = $2", [email, slug]);
  let best = null;
  for (const r of rows) if (isTier(r.tier) && (!best || RANK[r.tier] > RANK[best])) best = r.tier;
  return best;
}

/** Every exam's plan for this email: { slug: tier }. */
export async function plansOf(email) {
  if (!email) return {};
  await ensureSchema();
  await settlePending(email);
  const { rows } = await db().query("select slug, tier from mains_purchases where email = $1", [email]);
  const out = {};
  for (const r of rows) if (isTier(r.tier) && (!out[r.slug] || RANK[r.tier] > RANK[out[r.slug]])) out[r.slug] = r.tier;
  return out;
}

/* ---------- Razorpay ---------- */

const rzpReady = () => !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
export const paymentsReady = rzpReady;

async function rzp(method, pathname, body) {
  if (!rzpReady()) throw new HttpError(503, "Payments open soon.");
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch(`https://api.razorpay.com/v1${pathname}`, {
    method,
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Razorpay ${pathname} failed: ${res.status} ${JSON.stringify(data).slice(0, 300)}`);
  return data;
}
export const createOrder = (body) => rzp("POST", "/orders", body);

export function signatureValid(orderId, paymentId, signature) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !orderId || !paymentId || typeof signature !== "string") return false;
  return sameText(createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex"), signature);
}

/**
 * Save a paid order as a plan. Our own order row (made at checkout) says who,
 * which exam and which plan; the payment must match its amount. Captures an
 * authorized payment. Safe to call twice. Returns true when the plan is saved.
 */
export async function recordOrder(orderId) {
  await ensureSchema();
  const { rows } = await db().query("select * from mains_orders where order_id = $1", [orderId]);
  const o = rows[0];
  if (!o) return false;
  const { items } = await rzp("GET", `/orders/${encodeURIComponent(orderId)}/payments`);
  let pay = (items || []).find((p) => p.status === "captured") || (items || []).find((p) => p.status === "authorized");
  if (!pay || pay.amount !== o.amount_paise || pay.currency !== "INR") return false;
  if (pay.status === "authorized") pay = await rzp("POST", `/payments/${encodeURIComponent(pay.id)}/capture`, { amount: pay.amount, currency: "INR" });
  if (pay.status !== "captured") return false;
  await db().query(
    "insert into mains_purchases (payment_id, email, slug, tier, order_id, amount_paise) values ($1, $2, $3, $4, $5, $6) on conflict do nothing",
    [pay.id, o.email, o.slug, o.tier, o.order_id, pay.amount],
  );
  await db().query("update mains_orders set status = 'paid' where order_id = $1", [orderId]);
  return true;
}

/** Orders from the last two days that never reached /api/verify (closed tab, lost network): ask Razorpay once more. */
async function settlePending(email) {
  if (!rzpReady()) return;
  const { rows } = await db().query(
    "select order_id from mains_orders where email = $1 and status = 'created' and created_at > now() - interval '2 days' order by created_at desc limit 3",
    [email],
  );
  for (const r of rows) await recordOrder(r.order_id).catch((e) => console.error("mains: could not settle order", r.order_id, e.message));
}

/* ---------- sign-in session (signed cookie) ---------- */

const COOKIE = "mains_session";
const DAYS = 60;
const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new HttpError(503, "Sign-in is not set up yet.");
  return s;
};
const sign = (v) => createHmac("sha256", secret()).update(v).digest("base64url");
function sameText(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export function setSession(res, email) {
  const v = Buffer.from(JSON.stringify({ e: email, x: Date.now() + DAYS * 864e5 })).toString("base64url");
  res.setHeader("Set-Cookie", `${COOKIE}=${v}.${sign(v)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DAYS * 86400}`);
}
export function clearSession(res) {
  res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
}
/** The signed-in email, or null. */
export function sessionEmail(req) {
  const raw = (req.headers.cookie || "").split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  if (!raw || !process.env.SESSION_SECRET) return null;
  const [v, s] = raw.slice(COOKIE.length + 1).split(".");
  if (!v || !s || !sameText(sign(v), s)) return null;
  try {
    const { e, x } = JSON.parse(Buffer.from(v, "base64url").toString());
    return typeof e === "string" && x > Date.now() ? e : null;
  } catch {
    return null;
  }
}

/** Check a Google Identity Services ID token and return its verified email. */
export async function googleEmail(credential) {
  const id = process.env.GOOGLE_CLIENT_ID;
  if (!id) throw new HttpError(503, "Sign-in is not set up yet.");
  if (typeof credential !== "string" || credential.length > 5000) throw new HttpError(400, "Sign-in failed.");
  const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
  const t = await res.json().catch(() => ({}));
  if (!res.ok || t.aud !== id || !["accounts.google.com", "https://accounts.google.com"].includes(t.iss) || t.email_verified !== "true" || !t.email) {
    throw new HttpError(401, "Sign-in failed. Please try again.");
  }
  return String(t.email).toLowerCase();
}

/* ---------- responses ---------- */

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Run a route: JSON out, readable errors, no caching. */
export function route(methods, fn) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!methods.includes(req.method)) return res.status(405).json({ error: "Method not allowed." });
    // Cross-site POSTs are refused; the cookie is SameSite=Lax as well.
    if (req.method === "POST" && req.headers.origin && req.headers.host && new URL(req.headers.origin).host !== req.headers.host) {
      return res.status(403).json({ error: "Not allowed." });
    }
    try {
      const out = await fn(req, res);
      if (!res.headersSent) res.status(200).json(out ?? {});
    } catch (e) {
      if (e instanceof HttpError) return res.status(e.status).json({ error: e.message });
      console.error("mains api:", e);
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  };
}

export const body = (req) => (req.body && typeof req.body === "object" ? req.body : {});
