/* PSC Mains Prep: static single-page app. Data in /data/*.json. */
const $app = document.getElementById("app");
const cache = {};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const md = s => (window.marked ? marked.parse(String(s || "")) : esc(s));
const mdi = s => md(s).replace(/^<p>|<\/p>\s*$/g, "");
const plain = s => String(s || "").replace(/\*\*|__|`/g, "");
const g$ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
async function getJSON(p) { if (!cache[p]) cache[p] = fetch(p).then(r => r.json()); return cache[p]; }
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const HUES = ["var(--c0)", "var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)"];
const PASTEL = HUES;

/* ---------- icons ---------- */
const ICONS = [[/kas|administ/i, "🏛️"], [/forest/i, "🌳"], [/account/i, "🧮"], [/planning/i, "📊"], [/translat|heritage/i, "🔤"], [/information|public relation/i, "📰"], [/agronom/i, "🌾"], [/clerk/i, "🗂️"],
  [/math/i, "➗"], [/statist/i, "📈"], [/physic/i, "⚛️"], [/chemis/i, "🧪"], [/zoolog/i, "🦋"], [/botan|life science|natural/i, "🌿"], [/biotech/i, "🧬"], [/geograph/i, "🌍"], [/histor/i, "🏺"], [/econom/i, "💹"], [/commerce|business/i, "💼"],
  [/politic|public admin/i, "⚖️"], [/law/i, "📜"], [/psycholog/i, "🧠"], [/sociolog|social/i, "🤝"], [/philosoph/i, "🤔"], [/electronic|technolog/i, "💡"], [/home science/i, "🏠"], [/tourism/i, "✈️"], [/physical education/i, "🏃"],
  [/mohiniyattam|bharath|dance/i, "💃"], [/kathakali/i, "🎭"], [/mridangam|chenda/i, "🥁"], [/violin/i, "🎻"], [/veena/i, "🪕"], [/vocal|music/i, "🎵"], [/sculpture/i, "🗿"], [/art|paint|drawing/i, "🎨"],
  [/english/i, "🅰️"], [/malayalam/i, "📖"], [/hindi|sanskrit|tamil|kannada|urdu|arabic/i, "✍️"], [/education|teacher|diet/i, "🎓"]];
const icon = n => (ICONS.find(([r]) => r.test(n)) || [0, "📘"])[1];
const hueOf = s => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 6; };

/* ---------- game: XP, levels, streak ---------- */
const dayN = () => Math.floor((Date.now() + 5.5 * 36e5) / 864e5);
const game = store.get("game", { xp: 0, days: {} });
const level = xp => Math.floor(xp / 100) + 1;
function streak() { let s = 0, d = dayN(); if (!game.days[d]) d--; while (game.days[d]) { s++; d--; } return s; }
function hud(bump) {
  const a = g$("hud-streak"), b = g$("hud-xp");
  a.textContent = "🔥 " + streak(); b.textContent = "⭐ " + game.xp;
  if (bump) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
}
let toastT;
function toast(t) { const el = g$("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 1600); }
function addXP(n, why) {
  const before = level(game.xp), first = !game.days[dayN()];
  game.xp += n; game.days[dayN()] = 1; store.set("game", game); hud(true);
  if (level(game.xp) > before) { toast(`🎉 Level ${level(game.xp)}!`); confetti(); }
  else if (first) toast(`🔥 ${streak()}-day streak · +${n} XP`);
  else toast(`+${n} XP${why ? " · " + why : ""}`);
}
function confetti() {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const c = g$("confetti"), x = c.getContext("2d"); c.width = innerWidth; c.height = innerHeight;
  const cols = ["#6c4cf1", "#ff5d8f", "#ffc93c", "#22c58b", "#2ea8ff", "#ff8a3d"];
  const ps = Array.from({ length: 120 }, () => ({ x: innerWidth / 2, y: innerHeight * .35, vx: (Math.random() - .5) * 16, vy: Math.random() * -14 - 3, s: Math.random() * 8 + 4, c: cols[Math.floor(Math.random() * 6)], r: Math.random() * 6 }));
  let f = 0;
  (function step() {
    x.clearRect(0, 0, c.width, c.height);
    ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .45; p.r += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6); x.restore(); });
    if (++f < 110) requestAnimationFrame(step); else x.clearRect(0, 0, c.width, c.height);
  })();
}

window.addEventListener("hashchange", route);
hud(); route();

async function route() {
  const h = location.hash.replace(/^#\/?/, "");
  window.scrollTo(0, 0);
  if (h === "method") return method();
  const m = h.match(/^c\/([^/]+)(?:\/(\w+))?/);
  if (m) return course(m[1], m[2] || "topics");
  return home();
}

const SHORT = g => g.replace(/\s*\(.*/, "").replace("Music & Fine Arts Lecturer", "Music & Arts");
async function home() {
  const idx = await getJSON("/data/index.json");
  const groups = [...new Set(idx.map(c => c.group))];
  const totQ = idx.reduce((a, c) => a + c.questions, 0), totP = idx.reduce((a, c) => a + c.papers, 0);
  const lv = level(game.xp), recent = store.get("recent", []).map(s => idx.find(c => c.slug === s)).filter(Boolean);
  const greet = game.xp ? `Welcome back. <span>Next level</span> is waiting.` : `Crack the PSC mains, <span>one level at a time</span>`;
  $app.innerHTML = `
  <section class="hero">
    
    <h1>${greet}</h1>
    <p>Pick your exam. Learn the topics PSC asks most, play quiz rounds, flip cards and write timed answers. Every step earns ⭐ points.</p>
    <div class="stats"><span class="stat"><b>${idx.length}</b> exams</span><span class="stat"><b>${totP}</b> real papers</span><span class="stat"><b>${totQ.toLocaleString()}</b> past questions</span></div>
  </section>
  <div class="lvl"><span class="badge-lvl">Level ${lv}</span><div class="meter"><i style="width:${game.xp % 100}%"></i></div><b>${100 - game.xp % 100} ⭐ to level ${lv + 1}</b></div>
  ${recent.length ? `<h2>▶️ Keep going</h2><div class="grid">${recent.map(card).join("")}</div>` : ""}
  <h2>🎒 Choose your exam</h2>
  <input class="search" id="q" placeholder="🔎 Search: KAS, Forest, DIET English, Violin…">
  <div class="chips"><button class="chip on" data-g="">All</button>${groups.map(g => `<button class="chip" data-g="${esc(g)}">${esc(SHORT(g))}</button>`).join("")}</div>
  <div id="list"></div>`;
  let f = "", grp = "";
  const draw = () => {
    g$("list").innerHTML = groups.filter(g => !grp || g === grp).map(g => {
      const l = idx.filter(c => c.group === g && (!f || c.name.toLowerCase().includes(f)));
      return l.length ? `<h2>${esc(SHORT(g))} <span class="muted" style="font-size:15px">${l.length}</span></h2><div class="grid">${l.map(card).join("")}</div>` : "";
    }).join("") || `<p class="box">🙈 Nothing matches. Try another word.</p>`;
  };
  draw();
  g$("q").oninput = e => { f = e.target.value.toLowerCase().trim(); draw(); };
  document.querySelectorAll(".chip").forEach(b => b.onclick = () => { grp = b.dataset.g; document.querySelectorAll(".chip").forEach(x => x.classList.toggle("on", x === b)); draw(); });
}
function card(c) {
  const done = Object.keys(store.get("done:" + c.slug, {})).length, pct = c.topics ? Math.min(100, Math.round(100 * done / c.topics)) : 0;
  const short = c.name.replace(/^(Assistant Professor|DIET Lecturer|Music College Lecturer|Fine Arts College Lecturer|Music\/Fine Arts Lecturer)\s*-\s*/, "");
  return `<a class="card" href="#/c/${c.slug}" style="--hue:${PASTEL[hueOf(c.slug)]}">
    ${pct === 100 ? `<span class="tag">🏆 done</span>` : pct ? `<span class="tag">${pct}%</span>` : ""}
    <div class="ic">${icon(c.name)}</div><div class="cb"><div class="t">${esc(short)}</div>
    <span class="ctag">${esc(SHORT(c.group || "Kerala PSC"))}</span>
    <div class="s">${c.topics} topics · ${c.questions} questions</div>
    <div class="prog"><i style="width:${pct}%;background:var(--g)"></i></div></div></a>`;
}

async function method() {
  const t = await fetch("/method.md").then(r => r.text());
  $app.innerHTML = `<a class="back" href="#/">← Home</a><div class="md" style="margin-top:10px">${md(t)}</div>`;
}

const TABS = { topics: "📚 Learn", quiz: "🎮 Quiz game", cards: "🃏 Flashcards", practice: "✍️ Write answers", plan: "🗓️ 30-day plan", mistakes: "🔁 Mistakes", questions: "📝 Past questions", report: "📊 My report", plans: "💎 Unlock ₹299" };

async function course(slug, tab) {
  // Through the server: it leaves out what the learner's plan does not include (plans.js).
  const full = await getCourse(slug);
  setGloss(full.glossary);
  store.set("recent", [slug, ...store.get("recent", []).filter(s => s !== slug)].slice(0, 3));
  let c = full, subSel = "";
  if (full.subjects && full.subjects.length) {
    const cur = store.get("sub:" + slug, full.subjects[0]);
    const sel = full.subjects.includes(cur) ? cur : full.subjects[0];
    c = { ...full, topics: full.topics.filter(t => t.subject === sel), schedule: full.schedules[sel] || full.schedule };
    subSel = `<p><label><b>Paper / subject:</b> <select id="subsel">${full.subjects.map(s => `<option ${s === sel ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></label></p>`;
  }
  if (!TABS[tab]) tab = "topics";
  const maxM = Math.max(1, ...c.topics.map(t => t.marks));
  const done = store.get("done:" + slug, {}), nd = full.topics.filter(t => done[t.name]).length;
  $app.innerHTML = `<a class="back" href="#/">← All exams</a>
    <div class="chead" style="--hue:${PASTEL[hueOf(slug)]}"><div class="ic">${icon(c.name)}</div><div><h1>${esc(c.name)}</h1></div></div>
    <div class="stats"><span class="stat">📄 ${c.papers} papers (${c.years.join(", ")})</span><span class="stat">❓ ${full.topics.reduce((a, t) => a + t.questions, 0)} questions</span><span class="stat">✅ ${nd}/${full.topics.length} topics done</span>${(na => na ? `<span class="stat">🏅 ${na} answers</span>` : "")(full.topics.reduce((a, t) => a + t.past.filter(q => q.a || q.steps).length, 0))}
    ${c.syllabus.map((u, i) => `<a class="stat" href="${esc(u)}" target="_blank" rel="noopener">📑 Official syllabus${c.syllabus.length > 1 ? " " + (i + 1) : ""}</a>`).join("")}</div>
    ${c.exam_pattern ? `<p class="muted">${esc(c.exam_pattern)}</p>` : ""}
    ${subSel}
    <div class="tabs">${Object.entries(TABS).map(([k, v]) => `<button class="${k === tab ? "on" : ""}" onclick="location.hash='#/c/${slug}/${k}'">${v}</button>`).join("")}</div>
    <div id="tab"></div>`;
  const ss = g$("subsel");
  if (ss) ss.onchange = () => { store.set("sub:" + slug, ss.value); course(slug, tab); };
  // Each tab opens from its plan up (plans.js); a locked tab shows the plans instead.
  (tabOpen(tab, full) ? ({ topics: tTopics, quiz: tQuiz, practice: tPractice, cards: tCards, plan: tPlan, questions: tQuestions, mistakes: tMistakes, report: tReport, plans: tPlans })[tab] : lockedTab)(g$("tab"), c, maxM, tab);
}

function mindmap(name, mm) {
  const br = Object.entries(mm || {});
  if (!br.length) return "";
  return `<h3>🗺️ Mind map</h3><div class="mm"><div class="root">${esc(name)}</div><div class="stem"></div><div class="br">${br.map(([b, ls], i) => `<div class="b" style="--bh:${HUES[i % 6]}"><b>${esc(b)}</b>${(ls || []).map(l => `<span>• ${esc(l)}</span>`).join("")}</div>`).join("")}</div></div>`;
}
const XLAB = ["Explain more", "Go deeper", "Show an example", "One more level"];
const XTAG = ["In simple words", "Deeper", "Example", "Even deeper"];
// chain: each tap reveals the next level of explanation
const chain = more => more && more.length ? `<div class="xm" data-xm='${esc(JSON.stringify(more))}'></div><button class="xbtn" data-xb>💡 ${XLAB[0]}</button>` : "";
const stepsBox = steps => `<div class="steps" data-steps='${esc(JSON.stringify(steps))}'></div><div class="stepbar"><button class="btn" data-sb>Next step ▶</button><span class="dots">${steps.map(() => "<i></i>").join("")}</span><button class="xbtn" data-sall>Show all steps</button></div>`;
const ansBody = q => `${q.a ? md(q.a) : ""}${q.steps ? stepsBox(q.steps) : ""}${chain(q.xm)}`;
document.addEventListener("click", e => {
  const xb = e.target.closest("[data-xb]");
  if (xb) { const box = xb.previousElementSibling, more = JSON.parse(box.dataset.xm), i = box.children.length;
    box.insertAdjacentHTML("beforeend", `<div class="lv"><b class="tag">${XTAG[Math.min(i, 3)]}</b>${md(more[i])}</div>`); glossify(box.lastElementChild);
    if (i === 0) addXP(2, "curious");
    if (i + 1 >= more.length) xb.remove(); else xb.textContent = "💡 " + XLAB[Math.min(i + 1, 3)]; return; }
  const sb = e.target.closest("[data-sb],[data-sall]");
  if (sb) { const bar = sb.closest(".stepbar"), box = bar.previousElementSibling, steps = JSON.parse(box.dataset.steps);
    const upto = sb.hasAttribute("data-sall") ? steps.length : box.children.length + 1;
    for (let i = box.children.length; i < upto; i++) { box.insertAdjacentHTML("beforeend", `<div class="step">${md(steps[i])}</div>`); glossify(box.lastElementChild); }
    bar.querySelectorAll(".dots i").forEach((d, i) => d.classList.toggle("on", i < box.children.length));
    if (box.children.length >= steps.length) { bar.querySelector("[data-sb]").textContent = "✓ Solved"; bar.querySelector("[data-sb]").disabled = true; bar.querySelector("[data-sall]").remove(); }
    return; }
});
/* ---------- glossary: dotted terms show an explanation on hover or tap ---------- */
let GLOSS = {}, GRE = null;
function setGloss(g) { GLOSS = {}; Object.entries(g || {}).forEach(([k, v]) => GLOSS[k.toLowerCase()] = [k, v]);
  const keys = Object.keys(g || {}).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  GRE = keys.length ? new RegExp("(?<![\\p{L}\\p{N}])(" + keys.join("|") + ")(?![\\p{L}\\p{N}])", "giu") : null; }
function glossify(root) {
  if (!GRE || !root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest(".term,button,summary,select,textarea,a,h1,.tabs,.y,.nlab,.tag,[data-nog]") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  nodes.forEach(n => { GRE.lastIndex = 0; if (!GRE.test(n.nodeValue)) return; GRE.lastIndex = 0;
    const f = document.createDocumentFragment(); let last = 0, m, s = n.nodeValue;
    while ((m = GRE.exec(s))) { f.append(s.slice(last, m.index)); const sp = document.createElement("span"); sp.className = "term"; sp.tabIndex = 0; sp.textContent = m[0]; sp.dataset.k = m[0].toLowerCase(); f.append(sp); last = m.index + m[0].length; }
    f.append(s.slice(last)); n.replaceWith(f); });
}
const $tip = () => g$("tip");
function showTip(el) { const g = GLOSS[el.dataset.k]; if (!g) return; const t = $tip(); t.innerHTML = `<b>${esc(g[0])}</b>${esc(g[1])}`; t.hidden = false;
  const r = el.getBoundingClientRect(), w = Math.min(300, innerWidth - 24); t.style.width = w + "px";
  t.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + scrollX + "px"; t.style.top = r.bottom + scrollY + 8 + "px"; }
document.addEventListener("mouseover", e => { const t = e.target.closest && e.target.closest(".term"); if (t) showTip(t); });
document.addEventListener("mouseout", e => { if (e.target.closest && e.target.closest(".term")) $tip().hidden = true; });
document.addEventListener("focusin", e => { const t = e.target.closest && e.target.closest(".term"); if (t) showTip(t); });
document.addEventListener("click", e => { const t = e.target.closest(".term"); if (t) { e.preventDefault(); showTip(t); } else $tip().hidden = true; });
new MutationObserver(() => { clearTimeout(window._gt); window._gt = setTimeout(() => glossify(g$("tab")), 30); }).observe($app, { childList: true, subtree: true });
const ansBox = q => (q.a || q.steps) ? `<details class="qa"><summary>👀 ${q.steps ? "Solve step by step" : "Show answer"}</summary><div class="ans">${ansBody(q)}</div></details>` : "";
const qli = q => `<li><span class="y">${esc(q.y)}</span>${q.m ? `<span class="y t">${q.m} marks</span>` : ""} ${esc(q.t)}${ansBox(q)}</li>`;

/* ---------- official syllabus coverage: every unit PSC lists, and what teaches it ---------- */
function sylBox(c) {
  const u = c.syllabus_units || [];
  if (!u.length) return "";
  const cold = u.filter(r => !r.questions).length;
  const head = cold
    ? `<b>${cold}</b> of the <b>${u.length}</b> units have never been asked in a past paper. An unasked unit is overdue, not exempt.`
    : `All <b>${u.length}</b> units have appeared in a past paper at least once.`;
  return `<details class="syl"><summary>📑 Official syllabus coverage <span class="r">${u.length - cold}/${u.length} units already asked</span></summary>
    <div class="in"><p class="muted">${head}</p>
    ${c.syllabus_note ? `<p class="muted">${esc(c.syllabus_note)}</p>` : ""}
    <ol class="sylu">${u.map(r => `<li class="${r.questions ? "" : "cold"}"><b>${esc(r.unit)}</b>
      <span class="r">${r.questions ? r.questions + " past question" + (r.questions > 1 ? "s" : "") : "not yet asked"}</span>
      ${r.topics.length ? `<span class="st">${r.topics.map(t => `<a href="#/c/${c.slug}/topics">${esc(t)}</a>`).join(" · ")}</span>` : ""}</li>`).join("")}</ol></div></details>`;
}

function tTopics(el, c, maxM) {
  const key = "done:" + c.slug, done = store.get(key, {});
  const n = c.topics.length, H = 96, nextI = c.topics.findIndex(t => !done[t.name]);
  const pos = c.topics.map((t, i) => ({ x: 50 + 27 * Math.sin(i * 1.15), y: 60 + i * H }));
  const d = (upto) => pos.slice(0, upto).map((p, i) => i ? `S ${p.x * 5.6} ${p.y - H / 2} ${p.x * 5.6} ${p.y}` : `M ${p.x * 5.6} ${p.y}`).join(" ");
  const nd = c.topics.filter(t => done[t.name]).length;
  const map = `<div class="map" style="height:${n * H + 30}px"><svg viewBox="0 0 560 ${n * H + 30}" preserveAspectRatio="none"><path d="${d(n)}"/>${nd > 1 ? `<path class="go" d="${d(Math.max(nd, 1))}"/>` : ""}</svg>
    ${c.topics.map((t, i) => `<button class="node ${done[t.name] ? "done" : i === nextI ? "next" : ""}" data-n="${i}" style="left:${pos[i].x}%;top:${pos[i].y}px;--hue:${HUES[i % 6]}" aria-label="${esc(t.name)}">${done[t.name] ? "✓" : i + 1}</button>
      <div class="nlab ${pos[i].x > 50 ? "l" : ""}" style="top:${pos[i].y}px;${pos[i].x > 50 ? `right:${100 - pos[i].x + 9}%` : `left:${pos[i].x + 9}%`}">${esc(t.name)}<small>${t.marks} marks asked</small></div>`).join("")}</div>`;
  el.innerHTML = `<p class="muted">Your level map. Level 1 is the topic PSC asks most. Tap a level to open it, then tap <b>I learned this</b> to earn ⭐ 15.</p>${map}${sylBox(c)}<h2>All levels</h2>` + c.topics.map((t, i) => `
  <details class="topic ${done[t.name] ? "done" : ""}" style="--hue:${HUES[i % 6]};scroll-margin-top:70px">
    <summary><span class="num">${done[t.name] ? "✓" : i + 1}</span><span class="tt"><b>${esc(t.name)}</b>
      <span class="r">${t.questions} past questions · ${t.marks} marks</span><div class="bar"><i style="width:${(100 * t.marks / maxM).toFixed(0)}%"></i></div></span></summary>
    <div class="in">
      ${t.locked ? lockNote(c.slug) : ""}
      ${t.points.length ? `<h3>⚡ Key points</h3><ul class="pts">${t.points.map((p, j) => `<li>${mdi(p)}${chain((t.more || [])[j])}</li>`).join("")}</ul>` : ""}
      ${t.mnemonic ? `<h3></h3><div class="mn">${esc(t.mnemonic)}</div>` : ""}
      ${mindmap(t.name, t.mindmap)}
      ${t.model_answers.map(a => `<h3>🏅 Model answer: ${esc(a.q)}</h3><div class="ans">${md(a.a)}</div>`).join("")}
      ${t.past.length ? `<h3>📝 What PSC asked</h3><ul class="qlist">${t.past.map(qli).join("")}</ul>` : ""}
      <button class="btn ${done[t.name] ? "o" : "g"}" data-t="${esc(t.name)}">${done[t.name] ? "✓ Learned (tap to undo)" : "I learned this ⭐ +15"}</button>
    </div>
  </details>`).join("");
  el.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { const dts = el.querySelectorAll("details.topic"); dts.forEach((x, i) => x.open = i === +b.dataset.n); dts[+b.dataset.n].scrollIntoView({ behavior: "smooth", block: "start" }); });
  el.querySelectorAll("[data-t]").forEach(b => b.onclick = () => {
    const n = b.dataset.t;
    if (done[n]) delete done[n]; else { done[n] = 1; addXP(15, "topic learned"); if (c.topics.every(t => done[t.name])) confetti(); }
    store.set(key, done); const y = scrollY; course(c.slug, "topics").then(() => scrollTo(0, y));
  });
}

function tQuestions(el, c) {
  const all = c.topics.flatMap(t => t.past.map(q => ({ ...q, topic: t.name })));
  const byP = {};
  all.forEach(q => (byP[q.p] ||= []).push(q));
  el.innerHTML = `<p class="muted">Every question from the real papers, newest first.</p>` + Object.entries(byP).sort((a, b) => b[0].localeCompare(a[0])).map(([p, qs]) => `
    <h3>📄 ${esc(p.replace(/^(\d{4})-\d{3}-/, "$1 · ").replace(/-/g, " "))}</h3>
    <ul class="qlist">${qs.map(q => `<li>${q.m ? `<span class="y">${q.m} marks</span>` : ""}<span class="y t">${esc(q.topic)}</span> ${esc(q.t)}${ansBox(q)}</li>`).join("")}</ul>`).join("");
}

/* ---------- quiz game (retrieval practice with instant feedback) ---------- */
function quizItems(c) {
  const items = [], ts = c.topics.filter(t => t.points.length);
  ts.forEach(t => {
    if (ts.length >= 3) t.points.forEach(p => { const s = plain(p); if (s.length > 25) items.push({ q: "Which topic is this fact from?", body: s.length > 230 ? s.slice(0, 230) + "…" : s, a: t.name, pool: ts.map(x => x.name), tip: t.mnemonic }); });
    const br = Object.entries(t.mindmap || {}).filter(([, l]) => l && l.length);
    if (br.length >= 2) br.forEach(([b, ls]) => { const others = br.filter(([x]) => x !== b).flatMap(([, l]) => l); ls.forEach(l => items.push({ q: `${t.name}: which one belongs under "${b}"?`, body: "", a: l, pool: [l, ...others], tip: `${b}: ${ls.join(", ")}` })); });
  });
  return items;
}
function tQuiz(el, c) {
  const items = quizItems(c);
  if (items.length < 4) { el.innerHTML = `<div class="fc">Not enough notes here for a quiz yet. Try 🃏 Flashcards.</div>`; return; }
  const best = store.get("quizbest:" + c.slug, 0);
  const start = () => {
    const round = shuffle(items).slice(0, 10); let i = 0, score = 0, lives = 3, combo = 0;
    const show = () => {
      if (i >= round.length || lives <= 0) return end();
      const it = round[i], opts = shuffle([it.a, ...shuffle([...new Set(it.pool)].filter(x => x !== it.a)).slice(0, 3)]);
      el.innerHTML = `<div class="quiz-top"><span>Question ${i + 1}/${round.length}</span><span>${"❤️".repeat(lives)}${"🖤".repeat(3 - lives)}</span><span>${combo > 1 ? `🔥 x${combo} · ` : ""}⭐ ${score}</span></div>
        <div class="fc"><div class="y t">${esc(it.q)}</div>${it.body ? `<div class="q" style="margin-top:8px">${esc(it.body)}</div>` : ""}
        <div class="opts">${opts.map(o => `<button class="opt">${esc(o)}</button>`).join("")}</div><div id="fb"></div></div>`;
      el.querySelectorAll(".opt").forEach(b => b.onclick = () => {
        if (el.querySelector(".ok,.no")) return;
        const right = b.textContent === it.a;
        el.querySelectorAll(".opt").forEach(x => { if (x.textContent === it.a) x.classList.add("ok"); });
        if (right) { combo++; score += 10 + Math.min(combo - 1, 4) * 2; } else { b.classList.add("no"); combo = 0; lives--; onQuizMiss(c.slug, it); }
        g$("fb").innerHTML = `<p><b>${right ? "✅ Correct!" : "❌ Not this time."}</b> ${it.tip ? `<span class="muted">${esc(it.tip)}</span>` : ""}</p><button class="btn" id="nx">${i + 1 >= round.length || lives <= 0 ? "See result" : "Next →"}</button>`;
        g$("nx").onclick = () => { i++; show(); }; g$("nx").focus();
      });
    };
    const end = () => {
      const stars = lives <= 0 ? (score >= 40 ? 1 : 0) : score >= 100 ? 3 : score >= 60 ? 2 : 1;
      if (score) addXP(Math.round(score / 2), "quiz round");
      if (score > best) store.set("quizbest:" + c.slug, score);
      if (stars === 3) confetti();
      el.innerHTML = `<div class="fc center"><div class="stars">${"⭐".repeat(stars)}${"☆".repeat(3 - stars)}</div>
        <div class="q">${lives <= 0 ? "Out of hearts!" : stars === 3 ? "Superstar!" : "Round done!"}</div>
        <p class="big">Score ${score}${score > best ? " · 🏆 new best!" : best ? " · best " + best : ""}</p>
        <button class="btn" id="again">Play again 🎮</button><button class="btn o" onclick="location.hash='#/c/${c.slug}/topics'">Revise notes 📚</button></div>`;
      g$("again").onclick = () => tQuiz(el, c);
    };
    show();
  };
  el.innerHTML = `<div class="fc center"><div style="font-size:64px">🎮</div><div class="q">10 quick questions. 3 hearts.</div>
    <p class="muted">Answer in a row for combo points. ${best ? `Your best: <b>${best}</b>.` : ""}</p><button class="btn yl" id="go">Start round ▶</button></div>`;
  g$("go").onclick = start;
}

/* ---------- timed answer practice (retrieval + deliberate practice) ---------- */
function tPractice(el, c) {
  const pool = c.topics.flatMap(t => t.past.map(q => ({ ...q, topic: t })));
  if (!pool.length) { el.innerHTML = "<p>No questions extracted.</p>"; return; }
  const log = store.get("prac:" + c.slug, {});
  let timer = null;
  const pick = () => {
    const w = pool.map(q => (q.topic.marks + 1) * (log[q.t] == null ? 2 : 3 - log[q.t]));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
    return pool[0];
  };
  const show = q => {
    clearInterval(timer);
    const mins = Math.max(3, Math.round((q.m || 5) * 1.5));
    let left = mins * 60;
    el.innerHTML = `<p class="muted">A real PSC question. Write the full answer from memory before the clock runs out (${mins} min).</p>
      <div class="fc"><div><span class="y">${esc(q.y)}</span>${q.m ? `<span class="y">${q.m} marks</span>` : ""}<span class="y t">${esc(q.topic.name)}</span></div><div class="q" style="margin:8px 0">${esc(q.t)}</div>
      <p><span class="timer" id="tm"></span></p>
      <textarea id="ta" placeholder="Start with a definition → give points with examples → add a diagram or table → end with a conclusion"></textarea>
      <div><button class="btn" id="rv">Check my answer</button><button class="btn o" id="nx">Another question</button></div>
      <div id="key"></div></div>`;
    const tm = g$("tm");
    const tick = () => { if (!tm.isConnected) return clearInterval(timer); tm.textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; if (left-- <= 0) { clearInterval(timer); tm.textContent = "⏰ Time up"; } };
    tick(); timer = setInterval(tick, 1000);
    g$("nx").onclick = () => show(pick());
    g$("rv").onclick = () => {
      clearInterval(timer);
      const t = q.topic;
      g$("key").innerHTML = `
        ${(q.a || q.steps) ? `<h3>🏅 Model answer</h3><div class="ans">${ansBody(q)}</div>` : ""}
        ${t.points.length ? `<h3>⚡ Points a good answer covers</h3><ul class="pts">${t.points.map(p => `<li>${mdi(p)}</li>`).join("")}</ul>` : `<p class="muted">No notes yet for this topic: check your answer against your textbook.</p>`}
        ${t.mnemonic ? `<h3></h3><div class="mn">${esc(t.mnemonic)}</div>` : ""}
        ${t.model_answers.map(a => `<details><summary>🏅 Model answer: ${esc(a.q)}</summary><div class="ans">${md(a.a)}</div></details>`).join("")}
        <h3>How did it go?</h3>
        ${[["😕 Missed most", "r"], ["🙂 Got half", "yl"], ["😎 Nailed it", "g"]].map(([l, k], i) => `<button class="btn ${k}" data-r="${i}">${l}</button>`).join("")}`;
      afterCheck(g$("key"), q, c, g$("ta").value);
      el.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { log[q.t] = +b.dataset.r; store.set("prac:" + c.slug, log); addXP(10 + 5 * +b.dataset.r, "answer written"); show(pick()); });
    };
  };
  show(pick());
}

/* ---------- flashcards with spaced repetition (SM-2 lite) ---------- */
function makeCards(c) {
  const cards = [];
  c.topics.forEach(t => {
    if (t.points.length) cards.push({ id: "p:" + t.name, q: `Recall the key points of: ${t.name}`, a: `<ul class="pts">` + t.points.map(p => `<li>${mdi(p)}</li>`).join("") + "</ul>" });
    if (t.mnemonic) cards.push({ id: "m:" + t.name, q: `What is the memory trick for: ${t.name}?`, a: `<div class="mn">${esc(t.mnemonic)}</div>` });
    Object.entries(t.mindmap || {}).forEach(([b, ls]) => ls && ls.length && cards.push({ id: "b:" + t.name + ":" + b, q: `${t.name}: name the parts of "${b}"`, a: `<ul class="pts">` + ls.map(l => `<li>${esc(l)}</li>`).join("") + "</ul>" }));
    t.past.slice(0, 6).forEach(q => cards.push({ id: "q:" + q.t.slice(0, 80), q: `Plan an answer: ${q.t}`, a: t.points.length ? `<p>Cover:</p><ul class="pts">` + t.points.slice(0, 6).map(p => `<li>${mdi(p)}</li>`).join("") + "</ul>" : "<p>Plan: definition → 4–6 points with examples → conclusion. Check with your textbook.</p>" }));
  });
  return cards;
}
function tCards(el, c) {
  const key = "srs:" + c.slug, st = store.get(key, {}), cards = makeCards(c);
  const today = dayN();
  const due = () => cards.filter(k => !st[k.id] || st[k.id].due <= today);
  const next = () => {
    const d = due();
    const learned = cards.filter(k => st[k.id]).length;
    if (!d.length) { el.innerHTML = `<div class="fc center"><div style="font-size:64px">🎉</div><div class="q">All done for today!</div><p class="muted">${learned}/${cards.length} cards started. Cards come back after 1, 3, 7, 14 and 30 days, just before you would forget them.</p></div>`; return; }
    const k = d.find(x => st[x.id]) || d[0];
    el.innerHTML = `<div class="quiz-top"><span>🃏 ${d.length} cards left today</span><span class="muted">${learned}/${cards.length} started</span></div>
      <div class="fc"><div class="q">${esc(k.q)}</div><div id="a" style="display:none;margin-top:14px">${k.a}</div>
      <div id="b1"><p class="muted">Say it out loud first, then flip.</p><button class="btn yl" id="show">Flip card 🔄</button></div>
      <div id="b2" style="display:none"><h3>How well did you know it?</h3>${[["😵 Forgot", "r"], ["😬 Hard", "o"], ["🙂 Good", "g"], ["😎 Easy", ""]].map(([l, k2], i) => `<button class="btn ${k2}" data-g="${i}">${l}</button>`).join("")}</div></div>`;
    g$("show").onclick = () => { g$("a").style.display = "block"; g$("b1").style.display = "none"; g$("b2").style.display = "block"; };
    el.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
      const g = +b.dataset.g, s = st[k.id] || { iv: 0, ef: 2.5 };
      if (g === 0) { s.iv = 0; s.ef = Math.max(1.3, s.ef - 0.2); }
      else { s.iv = s.iv === 0 ? (g === 3 ? 3 : 1) : s.iv === 1 ? (g === 1 ? 2 : 3) : Math.round(s.iv * (g === 1 ? 1.2 : s.ef + (g === 3 ? 0.3 : 0))); s.ef = Math.max(1.3, s.ef + (g - 2) * 0.1); }
      s.due = today + s.iv; st[k.id] = s; store.set(key, st); if (g) addXP(3 + g, "card"); next();
    });
  };
  next();
}

/* ---------- 30-day plan ---------- */
function tPlan(el, c) {
  const key = "plan:" + c.slug, st = store.get(key, { start: null, done: {} });
  const draw = () => {
    const today = st.start ? Math.floor((Date.now() - st.start) / 864e5) + 1 : null;
    const nd = Object.values(st.done).filter(Boolean).length;
    el.innerHTML = `<p class="muted">Most-asked topics come first. Each topic comes back 1, 3, 7, 14 and 30 days later, with a mixed mock test every 5th day. Tick a day to earn ⭐ 20.</p>
      ${st.start ? `<p><b>Day ${today}</b> of 30 · ${nd} days done <button class="btn o" id="rs">Restart</button></p><div class="meter" style="margin-bottom:12px"><i style="width:${Math.round(100 * nd / c.schedule.length)}%"></i></div>` : `<button class="btn yl" id="go">Start my 30 days today 🚀</button>`}
      ${c.schedule.map(d => `<label class="day ${st.done[d.day] ? "done" : ""} ${today === d.day ? "now" : ""}">
        <input type="checkbox" data-d="${d.day}" ${st.done[d.day] ? "checked" : ""}><div class="d">Day ${d.day}</div><div>${d.tasks.map(esc).join("<br>")}</div></label>`).join("")}`;
    const go = g$("go"), rs = g$("rs");
    if (go) go.onclick = () => { st.start = Date.now(); store.set(key, st); draw(); };
    if (rs) rs.onclick = () => { st.start = Date.now(); st.done = {}; store.set(key, st); draw(); };
    el.querySelectorAll("[data-d]").forEach(b => b.onchange = () => { st.done[b.dataset.d] = b.checked; store.set(key, st); if (b.checked) addXP(20, "day done"); const y = scrollY; draw(); scrollTo(0, y); });
  };
  draw();
}
