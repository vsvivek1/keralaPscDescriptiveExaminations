/* PSC Mains Prep: static single-page app. Data in /data/*.json. */
const $app = document.getElementById("app");
const cache = {};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const md = s => (window.marked ? marked.parse(String(s || "")) : esc(s));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
async function getJSON(p) { if (!cache[p]) cache[p] = fetch(p).then(r => r.json()); return cache[p]; }

window.addEventListener("hashchange", route);
route();

async function route() {
  const h = location.hash.replace(/^#\/?/, "");
  window.scrollTo(0, 0);
  if (h === "method") return method();
  const m = h.match(/^c\/([^/]+)(?:\/(\w+))?/);
  if (m) return course(m[1], m[2] || "topics");
  return home();
}

async function home() {
  const idx = await getJSON("/data/index.json");
  const groups = {};
  idx.forEach(c => (groups[c.group] ||= []).push(c));
  const totQ = idx.reduce((a, c) => a + c.questions, 0), totP = idx.reduce((a, c) => a + c.papers, 0);
  $app.innerHTML = `
  <section class="hero">
    <h1>Kerala PSC descriptive exam courses</h1>
    <p class="muted">One course per post, built from PSC's own past descriptive papers. Topics are ranked by how often PSC asks them; each comes with key points, a mind map, mnemonics, model answers, spaced-repetition flashcards and timed answer practice. <a href="#/method">How the method works</a>.</p>
    <div class="stats"><span class="stat"><b>${idx.length}</b> courses</span><span class="stat"><b>${totP}</b> past papers</span><span class="stat"><b>${totQ}</b> past questions</span></div>
  </section>
  <input class="search" id="q" placeholder="Search a post or subject (e.g. KAS, Forest, DIET English)">
  <div id="list"></div>`;
  const draw = f => {
    document.getElementById("list").innerHTML = Object.entries(groups).map(([g, cs]) => {
      const l = cs.filter(c => !f || c.name.toLowerCase().includes(f));
      if (!l.length) return "";
      return `<h2>${esc(g)} <span class="muted" style="font-size:14px">(${l.length})</span></h2><div class="grid">${l.map(c => `
        <a class="card" href="#/c/${c.slug}"><div class="t">${esc(c.name)}</div>
        <div class="s">${c.papers} paper${c.papers === 1 ? "" : "s"} · ${c.questions} questions · ${c.years.join(", ")}</div>
        <div style="margin-top:6px">${c.has_notes ? `<span class="badge">notes + answers</span>` : `<span class="badge w">question bank</span>`}</div></a>`).join("")}</div>`;
    }).join("") || `<p class="muted">No match.</p>`;
  };
  draw("");
  document.getElementById("q").oninput = e => draw(e.target.value.toLowerCase().trim());
}

async function method() {
  const t = await fetch("/method.md").then(r => r.text());
  $app.innerHTML = `<div class="md">${md(t)}</div>`;
}

const TABS = { topics: "Topics & notes", practice: "Answer practice", cards: "Flashcards", plan: "30-day plan", questions: "All past questions" };

async function course(slug, tab) {
  const full = await getJSON(`/data/${slug}.json`);
  let c = full, subSel = "";
  if (full.subjects && full.subjects.length) {
    const cur = store.get("sub:" + slug, full.subjects[0]);
    const sel = full.subjects.includes(cur) ? cur : full.subjects[0];
    c = { ...full, topics: full.topics.filter(t => t.subject === sel), schedule: full.schedules[sel] || full.schedule };
    subSel = `<p><label>Paper / optional subject: <select id="subsel" style="font-size:16px;padding:6px;border-radius:8px">${full.subjects.map(s => `<option ${s === sel ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></label></p>`;
  }
  const maxM = Math.max(1, ...c.topics.map(t => t.marks));
  const head = `<a href="#/">← All courses</a>
    <h1>${esc(c.name)}</h1>
    <div class="stats"><span class="stat">${c.papers} past papers (${c.years.join(", ")})</span><span class="stat">${full.topics.reduce((a, t) => a + t.questions, 0)} questions</span><span class="stat">${full.topics.length} topics</span>
    ${c.syllabus.map((u, i) => `<a class="stat" href="${esc(u)}" target="_blank" rel="noopener">Syllabus${c.syllabus.length > 1 ? " " + (i + 1) : ""} PDF</a>`).join("")}</div>
    ${c.exam_pattern ? `<p class="muted">${esc(c.exam_pattern)}</p>` : ""}
    ${subSel}
    <div class="tabs">${Object.entries(TABS).map(([k, v]) => `<button class="${k === tab ? "on" : ""}" onclick="location.hash='#/c/${slug}/${k}'">${v}</button>`).join("")}</div>
    <div id="tab"></div>`;
  $app.innerHTML = head;
  const ss = document.getElementById("subsel");
  if (ss) ss.onchange = () => { store.set("sub:" + slug, ss.value); course(slug, tab); };
  const el = document.getElementById("tab");
  ({ topics: tTopics, practice: tPractice, cards: tCards, plan: tPlan, questions: tQuestions })[tab](el, c, maxM);
}

function mindmap(name, mm) {
  const br = Object.entries(mm || {});
  if (!br.length) return "";
  return `<h3>Mind map</h3><div class="mm"><div class="root">${esc(name)}</div><div class="br">${br.map(([b, ls]) => `<div class="b"><b>${esc(b)}</b>${(ls || []).map(l => `<span>• ${esc(l)}</span>`).join("")}</div>`).join("")}</div></div>`;
}

function tTopics(el, c, maxM) {
  if (!c.has_notes) el.innerHTML = `<p class="mn">Notes for this course are being written. Meanwhile use the ranked past questions below with the answer-writing method in <a href="#/method">Method</a>.</p>`;
  el.innerHTML += c.topics.map((t, i) => `
  <details class="topic" ${i === 0 ? "open" : ""}>
    <summary><span><b>${i + 1}. ${esc(t.name)}</b><div class="bar"><i style="width:${(100 * t.marks / maxM).toFixed(0)}%"></i></div></span>
      <span class="r">${t.questions} Qs · ${t.marks} marks</span></summary>
    <div class="in">
      ${t.points.length ? `<h3>Key points</h3><ul>${t.points.map(p => `<li>${md(p).replace(/^<p>|<\/p>\s*$/g, "")}</li>`).join("")}</ul>` : ""}
      ${t.mnemonic ? `<h3>Mnemonic</h3><div class="mn">${esc(t.mnemonic)}</div>` : ""}
      ${mindmap(t.name, t.mindmap)}
      ${t.model_answers.map(a => `<h3>Model answer: ${esc(a.q)}</h3><div class="ans">${md(a.a)}</div>`).join("")}
      ${t.past.length ? `<h3>Past questions</h3><ul class="qlist">${t.past.map(q => `<li><span class="y">${esc(q.y)}${q.m ? ` · ${q.m} marks` : ""}</span> ${esc(q.t)}</li>`).join("")}</ul>` : ""}
    </div>
  </details>`).join("");
}

function tQuestions(el, c) {
  const all = c.topics.flatMap(t => t.past.map(q => ({ ...q, topic: t.name })));
  const byP = {};
  all.forEach(q => (byP[q.p] ||= []).push(q));
  el.innerHTML = Object.entries(byP).sort((a, b) => b[0].localeCompare(a[0])).map(([p, qs]) => `
    <h3>${esc(p.replace(/^(\d{4})-\d{3}-/, "$1 · ").replace(/-/g, " "))}</h3>
    <ol class="qlist">${qs.map(q => `<li>${esc(q.t)} <span class="y">${q.m ? q.m + " marks · " : ""}${esc(q.topic)}</span></li>`).join("")}</ol>`).join("");
}

/* ---------- timed answer practice (retrieval + deliberate practice) ---------- */
function tPractice(el, c) {
  const pool = c.topics.flatMap(t => t.past.map(q => ({ ...q, topic: t })));
  if (!pool.length) { el.innerHTML = "<p>No questions extracted.</p>"; return; }
  const log = store.get("prac:" + c.slug, {});
  let timer = null;
  const pick = () => {
    // weight by topic marks (most-asked first) and by low self-ratings
    const w = pool.map(q => (q.topic.marks + 1) * (log[q.t] == null ? 2 : 3 - log[q.t]));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
    return pool[0];
  };
  const show = q => {
    clearInterval(timer);
    const mins = Math.max(3, Math.round((q.m || 5) * 1.5));
    let left = mins * 60;
    el.innerHTML = `<p class="muted">Write a full answer from memory, as in the exam. Time guide: ${mins} min (about 1.5 min per mark).</p>
      <div class="fc"><div class="y">${esc(q.y)} · ${esc(q.topic.name)}${q.m ? " · " + q.m + " marks" : ""}</div><div class="q">${esc(q.t)}</div>
      <p><span class="timer" id="tm"></span></p>
      <textarea id="ta" placeholder="Intro (define) → points with examples → diagram/table → conclusion"></textarea>
      <div><button class="btn" id="rv">Check against key points</button><button class="btn o" id="nx">Skip / next</button></div>
      <div id="key"></div></div>`;
    const tm = document.getElementById("tm");
    const tick = () => { tm.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; if (left-- <= 0) { clearInterval(timer); tm.textContent = "Time up"; } };
    tick(); timer = setInterval(tick, 1000);
    document.getElementById("nx").onclick = () => show(pick());
    document.getElementById("rv").onclick = () => {
      clearInterval(timer);
      const t = q.topic;
      document.getElementById("key").innerHTML = `
        ${t.points.length ? `<h3>Key points to cover</h3><ul>${t.points.map(p => `<li>${md(p).replace(/^<p>|<\/p>\s*$/g, "")}</li>`).join("")}</ul>` : `<p class="muted">No notes yet for this topic: check your answer against your textbook.</p>`}
        ${t.mnemonic ? `<div class="mn">${esc(t.mnemonic)}</div>` : ""}
        ${t.model_answers.map(a => `<details><summary>Model answer: ${esc(a.q)}</summary><div class="ans">${md(a.a)}</div></details>`).join("")}
        <h3>How well did you answer?</h3>
        ${["Missed most", "Got half", "Nailed it"].map((l, i) => `<button class="btn ${i < 2 ? "o" : ""}" data-r="${i}">${l}</button>`).join("")}`;
      el.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { log[q.t] = +b.dataset.r; store.set("prac:" + c.slug, log); show(pick()); });
    };
  };
  show(pick());
}

/* ---------- flashcards with spaced repetition (SM-2 lite) ---------- */
function makeCards(c) {
  const cards = [];
  c.topics.forEach(t => {
    if (t.points.length) cards.push({ id: "p:" + t.name, q: `Recall the key points of: ${t.name}`, a: "<ul>" + t.points.map(p => `<li>${md(p).replace(/^<p>|<\/p>\s*$/g, "")}</li>`).join("") + "</ul>" });
    if (t.mnemonic) cards.push({ id: "m:" + t.name, q: `What does the mnemonic stand for? (${t.name})`, a: esc(t.mnemonic) });
    Object.entries(t.mindmap || {}).forEach(([b, ls]) => ls && ls.length && cards.push({ id: "b:" + t.name + ":" + b, q: `${t.name}: list the parts of "${b}"`, a: "<ul>" + ls.map(l => `<li>${esc(l)}</li>`).join("") + "</ul>" }));
    t.past.slice(0, 6).forEach(q => cards.push({ id: "q:" + q.t.slice(0, 80), q: `Outline an answer: ${q.t}`, a: t.points.length ? "<p>Cover:</p><ul>" + t.points.slice(0, 6).map(p => `<li>${md(p).replace(/^<p>|<\/p>\s*$/g, "")}</li>`).join("") + "</ul>" : "<p>Plan: definition → 4–6 points with examples → conclusion. Check with your textbook.</p>" }));
  });
  return cards;
}
function tCards(el, c) {
  const key = "srs:" + c.slug, st = store.get(key, {}), cards = makeCards(c);
  const today = Math.floor(Date.now() / 864e5);
  const due = () => cards.filter(k => !st[k.id] || st[k.id].due <= today);
  const next = () => {
    const d = due();
    const learned = cards.filter(k => st[k.id]).length;
    if (!d.length) { el.innerHTML = `<div class="fc"><div class="q">All caught up for today 🎉</div><p class="muted">${learned}/${cards.length} cards started. Come back tomorrow; cards return on expanding intervals (1 → 3 → 7 → 14 → 30+ days).</p></div>`; return; }
    const k = d.find(x => st[x.id]) || d[0];
    el.innerHTML = `<p class="muted">${d.length} due · ${learned}/${cards.length} started. Say or write the answer before revealing.</p>
      <div class="fc"><div class="q">${esc(k.q)}</div><div id="a" style="display:none;margin-top:12px">${k.a}</div>
      <div id="b1"><button class="btn" id="show">Show answer</button></div>
      <div id="b2" style="display:none">${["Again", "Hard", "Good", "Easy"].map((l, i) => `<button class="btn ${i < 2 ? "o" : ""}" data-g="${i}">${l}</button>`).join("")}</div></div>`;
    const g$ = id => document.getElementById(id);
    g$("show").onclick = () => { g$("a").style.display = "block"; g$("b1").style.display = "none"; g$("b2").style.display = "block"; };
    el.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
      const g = +b.dataset.g, s = st[k.id] || { iv: 0, ef: 2.5 };
      if (g === 0) { s.iv = 0; s.ef = Math.max(1.3, s.ef - 0.2); }
      else { s.iv = s.iv === 0 ? (g === 3 ? 3 : 1) : s.iv === 1 ? (g === 1 ? 2 : 3) : Math.round(s.iv * (g === 1 ? 1.2 : s.ef + (g === 3 ? 0.3 : 0))); s.ef = Math.max(1.3, s.ef + (g - 2) * 0.1); }
      s.due = today + s.iv; st[k.id] = s; store.set(key, st); next();
    });
  };
  next();
}

/* ---------- 30-day plan ---------- */
function tPlan(el, c) {
  const key = "plan:" + c.slug, st = store.get(key, { start: null, done: {} });
  const draw = () => {
    const today = st.start ? Math.floor((Date.now() - st.start) / 864e5) + 1 : null;
    el.innerHTML = `<p class="muted">Most-asked topics first; each topic is revised 1, 3, 7, 14 and 30 days after you learn it, with a mixed timed mock every 5th day.</p>
      ${st.start ? `<p>Started ${new Date(st.start).toLocaleDateString()} · today is <b>day ${today}</b>. <button class="btn o" id="rs">Restart</button></p>` : `<button class="btn" id="go">Start the plan today</button>`}
      ${c.schedule.map(d => `<div class="day ${st.done[d.day] ? "done" : ""}" ${today === d.day ? 'style="border-color:var(--accent)"' : ""}>
        <input type="checkbox" data-d="${d.day}" ${st.done[d.day] ? "checked" : ""}><div class="d">Day ${d.day}</div><div>${d.tasks.map(esc).join("<br>")}</div></div>`).join("")}`;
    const go = document.getElementById("go"), rs = document.getElementById("rs");
    if (go) go.onclick = () => { st.start = Date.now(); store.set(key, st); draw(); };
    if (rs) rs.onclick = () => { st.start = Date.now(); st.done = {}; store.set(key, st); draw(); };
    el.querySelectorAll("[data-d]").forEach(b => b.onchange = () => { st.done[b.dataset.d] = b.checked; store.set(key, st); draw(); });
  };
  draw();
}
