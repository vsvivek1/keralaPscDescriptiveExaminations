#!/usr/bin/env python3
"""Split each OCR'd paper (courses/<course>/<paper>.md) into numbered questions.

Writes data/questions/<course>.json: [{id, paper, year, exam, n, marks, text}]
Heuristic: a question starts at a line beginning with a number 1-60 followed by
'.', ')' or ':' (OCR often reads '.' as ',' too). Marks like '(5 Marks)'.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
COURSES = ROOT / "courses"
OUT = ROOT / "data" / "questions"

FRONT = re.compile(r"^---\n(.*?)\n---\n", re.S)
QSTART = re.compile(r"^[\s_~«»/\-•.]{0,6}(\d{1,2})\s*[.,:;)]\s*(?=\S)(.*)$")
MARKS = re.compile(r"[\(\[\{]\s*(\d{1,2})\s*(?:marks?|mark|മാർക്ക്|മാര്‍ക്ക്)\s*[\)\]\}]?", re.I)
NOISE = re.compile(r"^\s*(\d{2,3}/\d{2,4}|---|\d{1,2}|Time\s*:.*|Total\s+Number.*|Max\.?\s*Marks.*)\s*$", re.I)


INSTR = re.compile(r"answer booklet|omr|bar ?code|register number|ball ?point pen|outside the margin|rough work|question cum|booklet|instructions? to (the )?candidates|p\.?t\.?o", re.I)


def meta(md):
    m = FRONT.match(md)
    d = {}
    if m:
        for line in m.group(1).splitlines():
            k, _, v = line.partition(":")
            d[k.strip()] = v.strip().strip('"')
    return d


def body(md):
    m = re.search(r"```text\n(.*?)\n```", md, re.S)
    return m.group(1) if m else ""


def split(text):
    a = split_numbered(text)
    nm = len(MARKS.findall(text))
    if nm >= 5 and len(a) < 0.6 * nm:
        b = split_by_marks(text)
        if len(b) > len(a):
            return b
    return a


def strip_lead(t):
    # OCR junk + stray question numbers at the start, e.g. "J 1. ", "V11. ", "a3; 14. ao. 16. "
    prev = None
    while prev != t:
        prev = t
        t = re.sub(r"^(?:[^\sA-Za-z]{1,4}|[A-Za-z]{1,2}(?=\s*\d)|[a-z]{1,2}[.;:])?\s*\d{0,2}\s*[.,;:]?\s+(?=\S)", "", t, count=1) if re.match(r"^\S{1,4}\s+\d{1,2}\s*[.,;:]|^\S{0,4}\d{1,2}\s*[.,;:]\s", t) else t.strip()
        t = re.sub(r"^[^\w(“‘\"']{1,3}\s*", "", t).strip()
    return t


def split_by_marks(text):
    """Fallback when question numbers were lost in OCR: each question ends with '(n Marks)'."""
    out, buf, n = [], [], 0
    for line in text.splitlines():
        if NOISE.match(line):
            continue
        buf.append(line.strip())
        if MARKS.search(line):
            n += 1
            t = re.sub(r"\s+", " ", " ".join(buf)).strip()
            t = re.sub(r"^[^A-Za-z\u0D00-\u0D7F\u0900-\u0DFF\u0600-\u06FF]*\d{0,2}\s*[.,:;)]?\s*", "", t)
            buf = []
            mk = MARKS.findall(t)
            t2 = strip_lead(MARKS.sub("", t).strip(" .;"))
            if len(t2) >= 12:
                marks = int(mk[-1]) if mk and 0 < int(mk[-1]) <= 40 else None
                en, ml = split_lang(t2)
                out.append({"n": n, "marks": marks, "text": (en or t2)[:1500], "ml": ml[:1500]})
    return out


def split_numbered(text):
    qs, cur, expect = [], None, 1
    for line in text.splitlines():
        if NOISE.match(line):
            continue
        m = QSTART.match(line)
        if m:
            n = int(m.group(1))
            # accept the next number (or a small jump caused by OCR misses)
            if expect <= n <= expect + 3 or (cur is None and n <= 3):
                if cur:
                    qs.append(cur)
                cur = {"n": n, "lines": [m.group(2)]}
                expect = n + 1
                continue
        if cur is not None:
            cur["lines"].append(line.strip())
    if cur:
        qs.append(cur)
    out = []
    for q in qs:
        t = re.sub(r"\s+", " ", " ".join(l for l in q["lines"] if l)).strip()
        mk = MARKS.findall(t)
        t2 = strip_lead(MARKS.sub("", t).strip(" .;"))
        if len(t2) < 12:
            continue
        marks = int(mk[-1]) if mk and 0 < int(mk[-1]) <= 40 else None
        en, ml = split_lang(t2)
        out.append({"n": q["n"], "marks": marks, "text": (en or t2)[:1500], "ml": ml[:1500]})
    return out


ML = re.compile(r"[\u0D00-\u0D7F]")


def split_lang(t):
    """English question first, Malayalam translation after (bilingual papers).
    Returns (english, malayalam-or-''); garbled OCR of the translation is dropped."""
    m = ML.search(t)
    if not m:
        return t, ""
    # back up to the start of the word / junk run before the first Malayalam char
    en = t[:m.start()]
    # drop trailing junk tokens (OCR of legacy-font Malayalam): words with no vowels or mixed case noise
    toks = en.split()
    while toks and not re.search(r"[?.)]$", toks[-1]) and (re.fullmatch(r"[A-Z0-9,;:'’\"\-_.£%]+", toks[-1]) or re.search(r"[a-z][A-Z]|[A-Z]{2,}[a-z]", toks[-1])):
        toks.pop()
    en = " ".join(toks).strip()
    ml = t[m.start():].strip()
    ratio = len(ML.findall(ml)) / max(1, len(re.sub(r"\s", "", ml)))
    if ratio < 0.6:
        ml = ""
    if len(en) < 12:  # Malayalam-only question
        return t if ratio >= 0.6 else t, ""
    return en, ml


def norm(t):
    return re.sub(r"[^a-z0-9]", "", t.lower())[:35]


def quality(q):
    w = q["text"].split()
    good = sum(1 for x in w if re.fullmatch(r"[A-Za-z][a-z]+[.,;:?’'”)]*|[a-z]{1,3}|\d+[.,]?", x))
    return good / max(1, len(w)) * 1000 + len(q.get("ml", ""))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    summary = {}
    for cdir in sorted(p for p in COURSES.iterdir() if p.is_dir()):
        allq = []
        for f in sorted(cdir.glob("*.md")):
            if f.name == "README.md":
                continue
            md = f.read_text(encoding="utf-8")
            m = meta(md)
            for q in [x for x in split(body(md)) if not INSTR.search(x["text"][:200])]:
                q.update(id=f"{f.stem[:8]}-q{q['n']}", paper=f.stem, year=m.get("year"), exam=m.get("exam"), exam_date=m.get("exam_date"))
                allq.append(q)
        # language versions of one paper (e.g. KAS Kannada / Malayalam): keep the
        # best-OCR version, take only question numbers it lacks from the others
        sib = {}
        for q in allq:
            k = (q.get("exam_date"), re.sub(r"\b(kannada|malayalam|tamil)\b", "", (q.get("exam") or "").lower()))
            sib.setdefault(k, {}).setdefault(q["paper"], []).append(q)
        keep = []
        for k, ps in sib.items():
            if len(ps) == 1 or not k[0]:
                keep += [q for l in ps.values() for q in l]
                continue
            order = sorted(ps, key=lambda p: -sum(quality(q) for q in ps[p]) / len(ps[p]))
            have = set()
            for p in order:
                for q in ps[p]:
                    if q["n"] not in have:
                        have.add(q["n"])
                        if p != order[0]:
                            q["also"] = [order[0]]
                        keep.append(q)
        allq = keep
        # same paper is often published twice (two QP codes / series): dedupe
        seen = {}
        for q in allq:
            k = norm(q["text"])
            if len(k) < 20:
                k = q["id"]
            if k in seen:
                o = seen[k]
                if quality(q) > quality(o):
                    # the cleaner copy (real Malayalam text, so English not interleaved with junk)
                    q["also"] = o.get("also", []) + [o["paper"]]
                    q["marks"] = q["marks"] or o["marks"]
                    seen[k] = q
                else:
                    o.setdefault("also", []).append(q["paper"])
                    o["marks"] = o["marks"] or q["marks"]
            else:
                seen[k] = q
        allq = list(seen.values())
        (OUT / f"{cdir.name}.json").write_text(json.dumps(allq, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        summary[cdir.name] = len(allq)
    print(json.dumps(summary, indent=1))


if __name__ == "__main__":
    main()
