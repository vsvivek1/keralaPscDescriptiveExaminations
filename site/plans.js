/* PSC Mains Prep course fee (Vivek, 2026-12-02): each exam's full course is ₹299, paid once.
   Before paying, the two most-asked topics are open in full. Paid courses are stored with
   tier "premium" (the old top plan), so earlier code paths keep working. The server (api/) holds the course
   files and sends only what the plan includes. Loaded before app.js; app.js calls the
   functions here (getCourse, tabOpen, lockedTab, lockNote, tPlans, tMistakes, tReport,
   onQuizMiss, afterCheck). */

const PLAN_LABEL = { basic: "Basic", standard: "Standard", premium: "Full course" };
const COURSE_FEE = 299;
const PLAN_RANK = { basic: 1, standard: 2, premium: 3 };
/** Everything the full course opens. */
const COURSE_HAS = [
  "Notes, memory tricks and mind maps for every topic",
  "Model answers and step-by-step solutions for every past question",
  "Quiz game and flashcards",
  "Timed answer-writing practice, 30-day plan and Mistakes list",
  "AI marks your written answers (20 a day)",
  "Every past question paper and your progress report",
];
/** Tabs that need the full course. Learn and Plans are open to everyone. */
const TAB_NEED = { quiz: "premium", cards: "premium", practice: "premium", plan: "premium", mistakes: "premium", questions: "premium", report: "premium" };
const planAtLeast = (tier, need) => !!tier && PLAN_RANK[tier] >= PLAN_RANK[need];

const courseCache = {};
/** One exam's course from the server, with `tier` set to the learner's plan (null before paying). */
function getCourse(slug) {
  if (!courseCache[slug])
    courseCache[slug] = fetch(`/api/course?slug=${encodeURIComponent(slug)}`, { credentials: "same-origin" }).then(async (r) => {
      if (!r.ok) {
        delete courseCache[slug];
        throw new Error("Could not load this exam. Check your connection and try again.");
      }
      return r.json();
    });
  return courseCache[slug];
}
const tabOpen = (tab, full) => !TAB_NEED[tab] || planAtLeast(full.tier, TAB_NEED[tab]);

let cfgP = null;
const getConfig = () => (cfgP ||= fetch("/api/config").then((r) => r.json()).catch(() => ({})));
const getMe = (slug) => fetch(`/api/me${slug ? `?slug=${encodeURIComponent(slug)}` : ""}`, { credentials: "same-origin" }).then((r) => r.json()).catch(() => ({}));
async function post(path, data) {
  const r = await fetch(path, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data || {}) });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out.error || "Something went wrong. Please try again.");
  return out;
}
function loadScript(src) {
  return new Promise((ok, no) => {
    if (document.querySelector(`script[src="${src}"]`)) return ok();
    const s = document.createElement("script");
    s.src = src; s.async = true; s.onload = () => ok(); s.onerror = () => no(new Error("Could not load. Check your connection."));
    document.body.appendChild(s);
  });
}

/* ---------- sign-in ---------- */

/** A Google sign-in button in `el`; signing in reloads the page with the learner's plans. */
async function signInButton(el) {
  const cfg = await getConfig();
  if (!cfg.googleClientId) { el.innerHTML = `<p class="muted">Sign-in opens soon.</p>`; return; }
  await loadScript("https://accounts.google.com/gsi/client");
  google.accounts.id.initialize({
    client_id: cfg.googleClientId,
    callback: async (r) => {
      try { await post("/api/login", { credential: r.credential }); location.reload(); }
      catch (e) { toast(e.message); }
    },
  });
  google.accounts.id.renderButton(el, { theme: "outline", size: "large", text: "continue_with", shape: "pill" });
}

async function accountPill() {
  const b = document.getElementById("hud-acct");
  if (!b) return;
  const me = await getMe();
  b.textContent = me.email ? `👤 ${me.email.split("@")[0]}` : "👤 Sign in";
  b.title = me.email || "Sign in to buy a course and keep it on every device";
  b.onclick = () => accountView(me);
}
function accountView(me) {
  const plans = Object.entries(me.plans || {});
  $app.innerHTML = `<a class="back" href="#/">← All exams</a><h1>${me.email ? "Your account" : "Sign in"}</h1>
    ${me.email
      ? `<p>Signed in as <b>${esc(me.email)}</b>.</p>
        ${plans.length ? `<h3>Your courses</h3><ul>${plans.map(([s, t]) => `<li><a href="#/c/${esc(s)}/topics">${esc(s.replace(/-/g, " "))}</a>: ${PLAN_LABEL[t]}</li>`).join("")}</ul>` : `<p class="muted">No courses yet. Open an exam and tap 💎 Unlock ₹299.</p>`}
        <button class="btn o" id="out">Sign out</button>`
      : `<p>Sign in with Google to buy a course. It stays with your Google account on every device.</p><div id="gsi"></div>`}`;
  const out = g$("out");
  if (out) out.onclick = async () => { await post("/api/logout"); location.hash = "#/"; location.reload(); };
  const gsi = g$("gsi");
  if (gsi) signInButton(gsi);
}

/* ---------- plans and paying ---------- */

/** The ₹299 full course for this exam, with a sign-in or pay button. */
async function plansPanel(el, slug, heading) {
  el.innerHTML = `<p class="muted">Loading…</p>`;
  const [me, cfg] = await Promise.all([getMe(slug), getConfig()]);
  if (me.tier === "premium") {
    el.innerHTML = `<div class="fc center"><div style="font-size:56px">💎</div><div class="q">You have the full course for this exam.</div><p class="muted">Everything is open. Thank you!</p></div>`;
    return;
  }
  const p = (me.onSale || [])[0] || { tier: "premium", pay: COURSE_FEE };
  el.innerHTML = `${heading ? `<h2>${esc(heading)}</h2>` : ""}
    <div class="plans"><div class="plan best">
      <h3>Full course<span class="tagb">One-time</span></h3>
      <div class="price">₹${p.pay} <small>once</small></div>
      <ul>${COURSE_HAS.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      <p class="muted">Pay once. No subscription. Open till you pass, with free updates.</p>
      ${me.email ? `<button class="btn" data-buy="${p.tier}" ${cfg.paymentsReady ? "" : "disabled"}>Unlock full course · ₹${p.pay}</button>` : ""}
    </div></div>
    ${me.email ? (cfg.paymentsReady ? `<p class="muted">Paid through Razorpay: UPI, card or netbanking. Your payment details go to Razorpay, never to us.</p>` : `<p class="muted">Payments open soon.</p>`) : `<p><b>Sign in to buy the course.</b> It stays with your Google account.</p><div id="gsi-plan"></div>`}
    <p id="payerr" class="muted" role="alert"></p>`;
  const gsi = g$("gsi-plan");
  if (gsi) signInButton(gsi);
  el.querySelectorAll("[data-buy]").forEach((b) => (b.onclick = () => buyPlan(slug, b.dataset.buy, b)));
}

async function buyPlan(slug, tier, btn) {
  const err = g$("payerr");
  btn.disabled = true;
  try {
    const o = await post("/api/checkout", { slug, tier });
    await loadScript("https://checkout.razorpay.com/v1/checkout.js");
    const rzp = new Razorpay({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: o.currency,
      name: "PSC Mains Prep", description: o.description, prefill: { email: o.email }, theme: { color: "#6c4cf1" },
      modal: { ondismiss: () => (btn.disabled = false) },
      handler: async (r) => {
        try {
          await post("/api/verify", r);
          delete courseCache[slug];
          confetti(); toast("🎉 Full course is open");
          setTimeout(() => location.reload(), 900);
        } catch (e) { err.textContent = e.message; btn.disabled = false; }
      },
    });
    rzp.on("payment.failed", () => { err.textContent = "Payment failed. You were not charged. Please try again."; btn.disabled = false; });
    rzp.open();
  } catch (e) {
    err.textContent = e.message; btn.disabled = false;
  }
}

/* ---------- tabs ---------- */

function tPlans(el, c) { plansPanel(el, c.slug, `Full course: ${c.name}`); }
function lockedTab(el, c, _maxM, tab) { plansPanel(el, c.slug, `${TABS[tab].replace(/^\S+\s/, "")} comes with the full course`); }
const lockNote = (slug) => `<p class="lock">🔒 Notes, model answers and memory tricks for this topic come with the full course. <a href="#/c/${esc(slug)}/plans">Unlock for ₹${COURSE_FEE} once</a></p>`;

/** Quiz questions the learner missed, kept to try again on the Mistakes tab (full course). */
function onQuizMiss(slug, it) {
  const k = "miss:" + slug, list = store.get(k, []);
  if (!list.some((x) => x.q === it.q && x.body === it.body && x.a === it.a)) list.push({ q: it.q, body: it.body, a: it.a, tip: it.tip || "" });
  store.set(k, list.slice(-60));
}
function tMistakes(el, c) {
  const k = "miss:" + c.slug, list = store.get(k, []);
  if (!list.length) { el.innerHTML = `<div class="fc center"><div style="font-size:56px">🎯</div><div class="q">No mistakes saved.</div><p class="muted">Quiz questions you miss come here, so you can try them again.</p></div>`; return; }
  el.innerHTML = `<p class="muted">${list.length} quiz questions you missed. Say the answer out loud, then reveal it. Tap <b>Got it now</b> to clear one.</p>` +
    list.map((m, i) => `<div class="fc" style="margin-bottom:10px"><div class="y t">${esc(m.q)}</div>${m.body ? `<div class="q" style="margin-top:6px">${esc(m.body)}</div>` : ""}
      <details><summary>👀 Show answer</summary><p><b>${esc(m.a)}</b></p>${m.tip ? `<p class="muted">${esc(m.tip)}</p>` : ""}</details>
      <button class="btn g" data-ok="${i}">Got it now ⭐ +5</button></div>`).join("");
  el.querySelectorAll("[data-ok]").forEach((b) => (b.onclick = () => { list.splice(+b.dataset.ok, 1); store.set(k, list); addXP(5, "mistake fixed"); tMistakes(el, c); }));
}

/** Full course: one page with how the learner is doing on this exam. */
function tReport(el, c) {
  const done = store.get("done:" + c.slug, {}), log = store.get("prac:" + c.slug, {}), srs = store.get("srs:" + c.slug, {});
  const plan = store.get("plan:" + c.slug, { start: null, done: {} }), miss = store.get("miss:" + c.slug, []);
  const nd = c.topics.filter((t) => done[t.name]).length;
  const rates = Object.values(log), avg = rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : null;
  const weak = c.topics.filter((t) => t.past.some((q) => log[q.t] === 0)).slice(0, 5);
  const todo = c.topics.filter((t) => !done[t.name]).slice(0, 5);
  el.innerHTML = `<p class="muted">Your progress on ${esc(c.name)}, from this device.</p>
    <div class="rep">
      <div class="stat">✅ Topics learned<b>${nd}/${c.topics.length}</b></div>
      <div class="stat">✍️ Answers written<b>${rates.length}</b></div>
      <div class="stat">🎯 Answer score<b>${avg == null ? "–" : `${Math.round(avg * 50)}%`}</b></div>
      <div class="stat">🃏 Flashcards started<b>${Object.keys(srs).length}</b></div>
      <div class="stat">🗓️ Plan days done<b>${Object.values(plan.done || {}).filter(Boolean).length}/${(c.schedule || []).length}</b></div>
      <div class="stat">🏆 Quiz best<b>${store.get("quizbest:" + c.slug, 0)}</b></div>
      <div class="stat">🔁 Mistakes to fix<b>${miss.length}</b></div>
      <div class="stat">🔥 Streak · ⭐ XP<b>${streak()} · ${game.xp}</b></div>
    </div>
    ${weak.length ? `<h3>Needs work</h3><p class="muted">Topics where you marked an answer "Missed most".</p><ul>${weak.map((t) => `<li>${esc(t.name)}</li>`).join("")}</ul>` : ""}
    ${todo.length ? `<h3>Next to learn</h3><p class="muted">The most asked topics you have not finished.</p><ol>${todo.map((t) => `<li>${esc(t.name)} <span class="muted">(${t.marks} marks asked)</span></li>`).join("")}</ol>` : `<p>🎉 Every topic learned.</p>`}`;
}

/** After "Check my answer" in Write answers: AI marks (full course), or a pointer to it. */
async function afterCheck(keyEl, q, c, written) {
  const box = document.createElement("div");
  keyEl.prepend(box);
  if (!planAtLeast(c.tier, "premium")) {
    box.innerHTML = `<p class="lock">✨ <b>AI marking</b>: get examiner-style marks and the top fixes for your answer. <a href="#/c/${esc(c.slug)}/plans">Comes with the full course</a></p>`;
    return;
  }
  box.innerHTML = `<button class="btn yl" id="aim">✨ Mark my answer with AI</button><div id="aiout"></div>`;
  g$("aim").onclick = async () => {
    const out = g$("aiout"), btn = g$("aim");
    if ((written || "").trim().length < 40) { out.innerHTML = `<p class="muted">Write a little more first, then ask for marks.</p>`; return; }
    btn.disabled = true; out.innerHTML = `<p class="muted">Marking…</p>`;
    try {
      const r = await post("/api/mark", { slug: c.slug, question: q.t, marks: q.m || null, answer: written, points: q.topic.points || [] });
      out.innerHTML = `<h3>✨ AI marks</h3><div class="aimark">${esc(r.feedback)}</div><p class="muted">${r.left} AI marks left today. AI can be wrong: check with the model answer.</p>`;
    } catch (e) { out.innerHTML = `<p class="muted">${esc(e.message)}</p>`; btn.disabled = false; }
  };
}

window.addEventListener("load", accountPill);
