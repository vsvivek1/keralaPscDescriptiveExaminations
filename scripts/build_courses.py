#!/usr/bin/env python3
"""Steps 3-5: map past questions to syllabus topics, rank topics, and build
one study folder per course plus the static website.

Inputs
  data/questions/<slug>.json   (from extract_questions.py)
  content/<slug>.yaml          (hand-written topic notes; optional)
Outputs
  courses/<slug>/STUDY_GUIDE.md, courses/<slug>/topic_frequency.md
  site/                        (static site: index.html, app.js, data/*.json)
"""
import csv, json, re, shutil
from collections import Counter, defaultdict
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent


def pt_text(x):
    return x["p"] if isinstance(x, dict) else x


def pt_more(x):
    return list(x.get("more") or []) if isinstance(x, dict) else []


def ans_fields(a):
    """Answer is markdown text, or {a, steps: [...], more: [...]}."""
    if a is None:
        return {}
    if isinstance(a, str):
        return {"a": a.strip()}
    out = {"a": (a.get("a") or "").strip()}
    if a.get("steps"):
        out["steps"] = [str(x).strip() for x in a["steps"]]
    if a.get("more"):
        out["xm"] = [str(x).strip() for x in a["more"]]
    return out


def syllabus_for(slug):
    """Official syllabus units for a course, if the PSC publishes one."""
    fp = ROOT / "data" / "syllabus" / f"{slug}.json"
    if not fp.exists():
        return {}
    return json.loads(fp.read_text(encoding="utf-8"))


SYL_STOP = set("""and or the of in to for a an with its their from on as by at into
study detailed non basic introduction concepts concept theories theory
modern advanced recent current contemporary general special reference
methods method system systems analysis""".split())


def syl_keywords(title):
    ws = re.findall(r"[A-Za-z][A-Za-z'-]{3,}", title.lower())
    return [w for w in ws if w not in SYL_STOP]


def syllabus_map(slug):
    """Hand-checked unit -> topic names mapping (data/syllabus/_map.yaml)."""
    fp = ROOT / "data" / "syllabus" / "_map.yaml"
    if not fp.exists():
        return {}
    return (yaml.safe_load(fp.read_text(encoding="utf-8")) or {}).get(slug, {}) or {}


def syllabus_coverage(units, topics, by_topic, hand=None):
    """Map each official syllabus unit to the topics that teach it.

    A unit is mapped by the hand-checked map, or by a topic's own `covers:`
    list, or failing both by matching the unit's title keywords against the
    topic name and keywords.
    """
    hand = hand or {}
    names = {t["name"] for t in topics}
    rows = []
    for u in units:
        kw = syl_keywords(u)
        if u in hand:
            tl = [t for t in (hand[u] or []) if t in names]
            rows.append({"unit": u, "topics": tl,
                         "questions": sum(len(by_topic.get(t, [])) for t in tl)})
            continue
        named, matched = [], []
        for t in topics:
            if u in (t.get("covers") or []):
                named.append(t["name"])
                continue
            hay = (t["name"] + " " + " ".join(str(k) for k in (t.get("keywords") or []))).lower()
            if kw and any(w in hay for w in kw):
                matched.append(t["name"])
        tl = named or matched
        nq = sum(len(by_topic.get(t, [])) for t in tl)
        rows.append({"unit": u, "topics": tl, "questions": nq})
    return rows


def glossary_for(slug):
    g = {}
    for f in ("_common", slug):
        fp = ROOT / "content" / "glossary" / f"{f}.yaml"
        if fp.exists():
            g.update(yaml.safe_load(fp.read_text(encoding="utf-8")) or {})
    return g
QDIR = ROOT / "data" / "questions"
CDIR = ROOT / "content"
COURSES = ROOT / "courses"
SITE = ROOT / "site"
WEB = ROOT / "web"  # site template (index.html, app.js, style.css, method.md)

# Spaced-repetition review offsets in days after first study (expanding intervals)
REVIEWS = [1, 3, 7, 14, 30]


def slug(s):
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", s.lower())).strip("-")


def course_meta():
    rows = list(csv.DictReader(open(ROOT / "data" / "descriptive_question_papers.csv", encoding="utf-8")))
    groups = {}
    for line in (ROOT / "COURSES.md").read_text(encoding="utf-8").splitlines():
        m = re.match(r"\|\s*\d+\s*\|\s*(.+?)\s*\|\s*(\d+)\s*\|\s*(.*?)\s*\|$", line)
        if m:
            urls = re.findall(r"https?://\S+?\.pdf", m.group(3))
            groups[m.group(1)] = {"syllabus": urls}
    names = sorted({r["course"] for r in rows if r["course"] != "Shorthand / Reporter skill test"})
    return {n: groups.get(n, {"syllabus": []}) for n in names}


def group_of(name):
    for g in ("Assistant Professor (Teacher Education)", "Assistant Professor", "DIET Lecturer",
              "Music College Lecturer", "Fine Arts College Lecturer", "Music/Fine Arts Lecturer"):
        if name.startswith(g):
            return {"Assistant Professor (Teacher Education)": "Assistant Professor",
                    "Music/Fine Arts Lecturer": "Music & Fine Arts Lecturer",
                    "Music College Lecturer": "Music & Fine Arts Lecturer",
                    "Fine Arts College Lecturer": "Music & Fine Arts Lecturer"}.get(g, g)
    return "Posts (KAS, RFO, DAO, Translators & more)"


def compile_kw(topic):
    pats = []
    for k in topic.get("keywords", []) or []:
        k = str(k).strip()
        if not k:
            continue
        if k == ".":  # catch-all topic for its subject (scores lowest)
            pats.append((re.compile(r"^"), 0.5))
            continue
        # plain words match as whole-word prefixes, case-insensitive
        pats.append((re.compile(k if any(c in k for c in "\\[]()|?*+") else r"(?<!\w)" + re.escape(k), re.I), 1))
    return pats


def assign_subjects(qs, subjects):
    """subjects: [{name, exams: [regex on exam title]}] for courses made of several papers/optionals."""
    for q in qs:
        q["subject"] = None
        for sb in subjects or []:
            if any(re.search(r, q.get("exam") or "", re.I) for r in sb.get("exams", [])):
                q["subject"] = sb["name"]
                break


def other_name(subject):
    return f"{subject}: other questions" if subject else "Other / unmapped"


def map_questions(qs, topics):
    pats = [compile_kw(t) for t in topics]
    by_topic = defaultdict(list)
    for q in qs:
        best, score = None, 0
        for i, ps in enumerate(pats):
            ts = topics[i].get("subject")
            if ts and ts != q.get("subject"):
                continue
            s = sum(w for p, w in ps if p.search(q["text"]))
            if s > score:
                best, score = i, s
        q["topic"] = topics[best]["name"] if best is not None else other_name(q.get("subject"))
        by_topic[q["topic"]].append(q)
    return by_topic


def mindmap_mermaid(name, mm):
    lines = ["```mermaid", "mindmap", f"  root(({clean_mm(name)}))"]
    for br, leaves in (mm or {}).items():
        lines.append(f"    {clean_mm(br)}")
        for lf in leaves or []:
            lines.append(f"      {clean_mm(lf)}")
    lines.append("```")
    return "\n".join(lines)


def clean_mm(s):
    return re.sub(r"[()\[\]{}]", " ", str(s)).strip()


def schedule(topics_ranked, days=30):
    """Learn topics in priority order (2/day), revise on expanding intervals,
    and do a timed, interleaved answer-writing mock every 5th day."""
    plan = defaultdict(list)
    per_day = 2 if len(topics_ranked) > 10 else 1
    day = 1
    learn_days = {}
    queue = list(topics_ranked)
    while queue and day <= days:
        if day % 5 == 0:
            plan[day].append("MOCK: timed answer-writing, 5 past questions mixed from all topics studied so far")
            day += 1
            continue
        for _ in range(per_day):
            if queue:
                t = queue.pop(0)
                learn_days[t] = day
                plan[day].append(f"LEARN: {t} (read notes, draw the mind map from memory, write 1 answer)")
        day += 1
    for t, d in learn_days.items():
        for off in REVIEWS:
            if d + off <= days:
                plan[d + off].append(f"REVISE: {t} (recall points blank-page, then check; flashcards)")
    for d in range(day, days + 1):
        if d % 5 == 0 and not any(x.startswith("MOCK") for x in plan[d]):
            plan[d].append("MOCK: timed answer-writing, 5 past questions mixed from all topics")
    if days not in plan or not any(x.startswith("MOCK") for x in plan[days]):
        plan[days].append("FULL MOCK: one complete past paper under exam time")
    return [{"day": d, "tasks": plan[d]} for d in sorted(plan)]


def build_course(name, meta):
    s = slug(name)
    qs = json.loads((QDIR / f"{s}.json").read_text()) if (QDIR / f"{s}.json").exists() else []
    cf = CDIR / f"{s}.yaml"
    content = yaml.safe_load(cf.read_text(encoding="utf-8")) if cf.exists() else {}
    topics = list(content.get("topics", []) or [])
    for inc in content.get("include", []) or []:
        topics += yaml.safe_load((CDIR / inc).read_text(encoding="utf-8")).get("topics", [])
    syl = syllabus_for(s)
    subjects = content.get("subjects", []) or []
    assign_subjects(qs, subjects)
    by_topic = map_questions(qs, topics) if topics else {"All questions (topics not yet mapped)": qs}
    for q in qs:
        q.setdefault("topic", "All questions (topics not yet mapped)")

    def weight(tn):
        l = by_topic.get(tn, [])
        return (sum(q["marks"] or 4 for q in l), len(l))

    tnames = [t["name"] for t in topics] + [k for k in by_topic if k not in {t["name"] for t in topics}]
    tsub = {t["name"]: t.get("subject") for t in topics}
    for q in qs:
        tsub.setdefault(q["topic"], q.get("subject"))
    sorder = {sb["name"]: i for i, sb in enumerate(subjects)}
    ranked = sorted(tnames, key=lambda t: (-sorder.get(tsub.get(t), -1), not t.endswith(("Other / unmapped", "other questions")), weight(t)), reverse=True)
    papers = sorted({q["paper"] for q in qs})
    years = sorted({q["year"] for q in qs if q.get("year")})
    tmap = {t["name"]: t for t in topics}

    # ---------- markdown study guide ----------
    md = [f"# {name}: study guide", ""]
    md += [f"- **Past papers analysed:** {len(papers)} ({', '.join(years) or '-'})",
           f"- **Past questions extracted:** {len(qs)}",
           f"- **Syllabus:** " + (" ; ".join(syl["source"] for _ in [0]) if syl.get("source") else
                                  (" ; ".join(meta['syllabus']) if meta["syllabus"] else
                                   "not published separately; topics are taken from past papers")),
           ""]
    if content.get("exam_pattern"):
        md += ["## Exam pattern", "", content["exam_pattern"].strip(), ""]
    md += ["## How to use this guide", "",
           "1. Study topics in the order below (most-asked first).",
           "2. For each topic: read the points, close the page, write them from memory, then check (retrieval practice).",
           "3. Redraw the mind map from memory; use the mnemonic for lists.",
           "4. Revise each topic 1, 3, 7, 14 and 30 days after first study (spaced repetition). The schedule below does this for you.",
           "5. Every 5th day, write timed answers to mixed past questions (interleaving + exam rehearsal).",
           "See [METHOD.md](../../METHOD.md) for the science behind this.", ""]
    cov = syllabus_coverage(syl.get("units") or [], topics, by_topic, syllabus_map(s))
    if cov:
        nq0 = sum(1 for r in cov if r["questions"] == 0)
        asked = f"All {len(cov)} units have" if nq0 == 0 else (
            f"{len(cov) - nq0} of the {len(cov)} units have")
        tail = ("" if nq0 == 0 else
                f" **{'1 has' if nq0 == 1 else str(nq0) + ' have'} not**, and {'is' if nq0 == 1 else 'are'}"
                " marked *not yet asked*. Study those too: an unasked unit is overdue, not exempt.")
        md += ["## Official syllabus coverage", "",
               f"The PSC publishes a syllabus for this post ({len(cov)} units). "
               f"{asked} appeared in a past paper;{tail or ' nothing in the syllabus is untested.'}", "",
               "| # | Syllabus unit | Past questions | Notes in this guide |", "|---|---|---|---|"]
        for i, r in enumerate(cov, 1):
            tl = ", ".join(r["topics"]) if r["topics"] else "-"
            nq = r["questions"] if r["questions"] else "*not yet asked*"
            md.append(f"| {i} | {r['unit']} | {nq} | {tl} |")
        md.append("")
        if syl.get("note"):
            md += [f"> {syl['note']}", ""]
    elif syl.get("note"):
        md += ["## Official syllabus coverage", "", f"> {syl['note']}", ""]
    md += ["## Topics ranked by past-paper weight", "", "| Rank | Topic | Questions | Marks |", "|---|---|---|---|"]
    for i, t in enumerate(ranked, 1):
        w = weight(t)
        md.append(f"| {i} | {t} | {w[1]} | {w[0]} |")
    md.append("")
    cur_sub = None
    for i, t in enumerate(ranked, 1):
        td = tmap.get(t, {})
        if subjects and tsub.get(t) != cur_sub:
            cur_sub = tsub.get(t)
            md += [f"# Subject: {cur_sub or 'General'}", ""]
        md += [f"## {i}. {t}", ""]
        if td.get("points"):
            md += ["### Key points", ""] + [f"- {p}" for p in td["points"]] + [""]
        if td.get("mnemonic"):
            md += ["### Mnemonic", "", f"> {td['mnemonic']}", ""]
        if td.get("mindmap"):
            md += ["### Mind map", "", mindmap_mermaid(t, td["mindmap"]), ""]
        for ma in td.get("model_answers", []) or []:
            md += [f"### Model answer: {ma['q']}", "", ma["a"].strip(), ""]
        ql = by_topic.get(t, [])
        if ql:
            md += ["### Past questions (practice)", ""]
            for q in sorted(ql, key=lambda q: q.get("year") or "", reverse=True):
                mk = f" ({q['marks']} marks)" if q["marks"] else ""
                md.append(f"- [{q.get('year')}] {q['text']}{mk}")
            md.append("")
    sched = schedule(ranked)
    scheds = {}
    if subjects:
        for sb in subjects:
            scheds[sb["name"]] = schedule([t for t in ranked if tsub.get(t) == sb["name"]])
        for sn, sc in scheds.items():
            md += [f"## 30-day spaced-repetition schedule: {sn}", ""]
            md += [f"- **Day {d['day']}:** " + "; ".join(d["tasks"]) for d in sc] + [""]
    else:
        md += ["## 30-day spaced-repetition schedule", ""]
        md += [f"- **Day {d['day']}:** " + "; ".join(d["tasks"]) for d in sched] + [""]
    (COURSES / s).mkdir(parents=True, exist_ok=True)
    (COURSES / s / "STUDY_GUIDE.md").write_text("\n".join(md) + "\n", encoding="utf-8")

    # ---------- site json ----------
    af = ROOT / "content" / "answers" / f"{s}.yaml"
    answers = (yaml.safe_load(af.read_text(encoding="utf-8")) or {}) if af.exists() else {}
    for pf in sorted((ROOT / "content" / "answers" / s).glob("*.yaml")):
        for k, v in (yaml.safe_load(pf.read_text(encoding="utf-8")) or {}).items():
            old = answers.get(k)
            # an entry with only steps/more is layered on top of the existing answer text
            if isinstance(v, dict) and not v.get("a") and old is not None:
                base = {"a": old} if isinstance(old, str) else dict(old)
                base.update({kk: vv for kk, vv in v.items() if vv})
                v = base
            answers[k] = v
    explain = {}
    for ef in sorted((ROOT / "content" / "explain").glob("_*.yaml")) + [ROOT / "content" / "explain" / f"{s}.yaml"]:
        if ef.exists():
            explain.update(yaml.safe_load(ef.read_text(encoding="utf-8")) or {})
    for tn, ch in explain.items():
        if tn in tmap and len(ch) != len(tmap[tn].get("points", [])):
            print(f"WARN explain length mismatch: {s} / {tn}")
    data = {
        "name": name, "slug": s, "group": group_of(name),
        "exam_pattern": content.get("exam_pattern", ""),
        "syllabus": ([syl["source"]] if syl.get("source") else meta["syllabus"]),
        "syllabus_note": syl.get("note", ""),
        "syllabus_units": cov,
        "papers": len(papers), "years": years,
        "has_notes": bool(topics),
        "subjects": [sb["name"] for sb in subjects],
        "schedules": scheds,
        "topics": [{
            "name": t, "subject": tsub.get(t), "questions": weight(t)[1], "marks": weight(t)[0],
            "points": [pt_text(x) for x in tmap.get(t, {}).get("points", [])],
            "more": explain.get(t) or [pt_more(x) for x in tmap.get(t, {}).get("points", [])],
            "mnemonic": tmap.get(t, {}).get("mnemonic", ""),
            "mindmap": tmap.get(t, {}).get("mindmap", {}),
            "model_answers": tmap.get(t, {}).get("model_answers", []),
            "past": [dict({"y": q.get("year"), "m": q["marks"], "t": q["text"], "p": q["paper"]}, **ans_fields(answers.get(q.get("id")))) for q in by_topic.get(t, [])],
        } for t in ranked],
        "schedule": sched,
        "glossary": glossary_for(s),
    }
    return data


def main():
    metas = course_meta()
    if SITE.exists():
        shutil.rmtree(SITE)
    shutil.copytree(WEB, SITE)
    (SITE / "data").mkdir(exist_ok=True)
    index = []
    for name, meta in metas.items():
        if name.startswith("_"):
            continue
        d = build_course(name, meta)
        (SITE / "data" / f"{d['slug']}.json").write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
        index.append({k: d[k] for k in ("name", "slug", "group", "papers", "years", "has_notes")}
                     | {"questions": sum(t["questions"] for t in d["topics"]), "topics": len(d["topics"])})
    (SITE / "data" / "index.json").write_text(json.dumps(index, ensure_ascii=False), encoding="utf-8")
    shutil.copy(ROOT / "METHOD.md", SITE / "method.md")
    print(f"{len(index)} courses, {sum(1 for i in index if i['has_notes'])} with notes")


if __name__ == "__main__":
    main()
