#!/usr/bin/env python3
"""Download Kerala PSC descriptive question papers, extract text (OCR when the
PDF has no text layer) and write one markdown file per paper, grouped by course.

Usage: python scripts/fetch_papers.py [--only "Course A;Course B"]
Needs: pdftotext, pdftoppm, tesseract (+ language packs) on PATH.
"""
import os as _os; _os.environ.setdefault("OMP_THREAD_LIMIT", "1")
import argparse, csv, json, os, re, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV = ROOT / "data" / "descriptive_question_papers.csv"
OUT = ROOT / "courses"
SKIP = {"Shorthand / Reporter skill test"}

# extra OCR languages by keyword in course name (eng+mal always used)
LANG_HINTS = {
    "tamil": "tam", "kannada": "kan", "hindi": "hin", "urdu": "urd",
    "arabic": "ara", "sanskrit": "san", "islamic": "ara",
}

def slug(s):
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", s.lower())).strip("-")

def fetch(url, dest):
    if dest.exists() and dest.stat().st_size > 1000:
        return
    # curl (not urllib): the site rejects urllib requests with 403
    for i in range(4):
        r = subprocess.run(["curl", "-sSfL", "--max-time", "180", "-A", "Mozilla/5.0",
                            "-o", str(dest), url], capture_output=True, text=True)
        if r.returncode == 0 and dest.stat().st_size > 1000:
            return
        time.sleep(3 * (i + 1))
    raise RuntimeError(f"download failed: {r.stderr.strip()[:150]}")

def text_layer(pdf):
    r = subprocess.run(["pdftotext", "-layout", str(pdf), "-"], capture_output=True, text=True)
    return r.stdout

def pages(pdf):
    r = subprocess.run(["pdfinfo", str(pdf)], capture_output=True, text=True)
    m = re.search(r"Pages:\s+(\d+)", r.stdout)
    return int(m.group(1)) if m else 1

def ocr(pdf, langs):
    out = []
    with tempfile.TemporaryDirectory() as td:
        subprocess.run(["pdftoppm", "-r", "300", "-png", str(pdf), f"{td}/p"], check=True)
        for img in sorted(Path(td).glob("p-*.png"), key=lambda p: int(re.findall(r"\d+", p.stem)[-1])):
            r = subprocess.run(["tesseract", str(img), "-", "-l", langs, "--psm", "4"],
                               capture_output=True, text=True)
            out.append(r.stdout)
    return "\n\f".join(out)

def looks_garbled(t):
    # legacy-font Malayalam PDFs give ASCII junk; flag low ratio of real words
    words = re.findall(r"\S+", t)
    if not words:
        return True
    good = sum(1 for w in words if re.fullmatch(r"[A-Za-z][a-z]{2,}[.,;:?)]*", w))
    indic = len(re.findall(r"[ऀ-෿]", t))
    return good / len(words) < 0.25 and indic < 200

def clean(t):
    t = t.replace("\f", "\n\n---\n\n")
    lines = [l.rstrip() for l in t.splitlines()]
    out, blank = [], 0
    for l in lines:
        if not l.strip():
            blank += 1
            if blank > 1:
                continue
        else:
            blank = 0
        out.append(l)
    return "\n".join(out).strip()

def paper_name(r):
    # unique per CSV row: year + row no + short exam title
    return f"{r['year']}-{int(r['no']):03d}-{slug(r['exam_post'])[:50].strip('-')}"

def process(r, pdfdir):
    course = r["course"]
    cdir = OUT / slug(course); cdir.mkdir(parents=True, exist_ok=True)
    name = paper_name(r)
    pdf = pdfdir / f"{int(r['no']):03d}.pdf"
    entry = {"no": int(r["no"]), "course": course, "year": r["year"], "exam": r["exam_post"],
             "file": f"{slug(course)}/{name}.md", "url": r["pdf_url"]}
    try:
        fetch(r["pdf_url"], pdf)
        np = pages(pdf)
        t = text_layer(pdf)
        method = "pdf text layer"
        if len(t.strip()) < 150 * np or looks_garbled(t):
            langs = "eng+mal"
            for k, v in LANG_HINTS.items():
                if k in course.lower() and v not in langs:
                    langs += "+" + v
            t2 = ocr(pdf, langs)
            if len(t2.strip()) > len(t.strip()) * 0.5 or looks_garbled(t):
                t, method = t2, f"OCR (tesseract {langs})"
        entry.update(status="ok" if len(t.strip()) > 200 else "empty",
                     method=method, pages=np, chars=len(t.strip()))
    except Exception as e:
        t, method = "", "failed"
        entry.update(status="failed", error=str(e)[:200])
    md = [
        "---",
        f"course: \"{course}\"",
        f"exam: \"{r['exam_post'].replace(chr(34), chr(39))}\"",
        f"year: {r['year']}",
        f"exam_date: \"{r['date_of_test']}\"",
        f"category_no: \"{r['category_no']}\"",
        f"qp_code: \"{r['qp_code']}\"",
        f"source_pdf: {r['pdf_url']}",
        f"extracted_by: \"{method}\"",
        "---",
        "",
        f"# {r['exam_post']} ({r['year']})",
        "",
        f"- **Course:** {course}",
        f"- **Exam:** {r['exam_post']}",
        f"- **Year:** {r['year']}" + (f" (exam date {r['date_of_test']})" if r['date_of_test'] else ""),
        f"- **Category no:** {r['category_no'] or '-'} | **QP code:** {r['qp_code'] or '-'}",
        f"- **Source PDF:** {r['pdf_url']}",
        f"- **Text extracted by:** {method} (OCR text is raw; check the PDF for formulas and diagrams)",
        "",
        "## Questions",
        "",
    ]
    md += ["```text", clean(t), "```"] if t.strip() else ["_Text could not be extracted; see the source PDF._"]
    (cdir / f"{name}.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print(json.dumps({k: entry[k] for k in ("no", "status", "file")}, ensure_ascii=False), flush=True)
    return entry

def write_indexes(log):
    by = {}
    for e in log:
        by.setdefault(e["course"], []).append(e)
    rows = []
    for course, es in sorted(by.items()):
        es.sort(key=lambda e: (-int(e["year"]), e["no"]))
        ok = sum(e["status"] == "ok" for e in es)
        lines = [f"# {course}: past descriptive question papers", "",
                 f"{len(es)} papers, {ok} with extracted text.", "",
                 "| Year | Exam | Questions | Text | PDF |", "|---|---|---|---|---|"]
        for e in es:
            fn = e["file"].split("/", 1)[1]
            lines.append(f"| {e['year']} | {e['exam']} | [{fn}]({fn}) | {e.get('method', e['status'])} | [pdf]({e['url']}) |")
        (OUT / slug(course) / "README.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
        rows.append(f"| [{course}]({slug(course)}/README.md) | {len(es)} | {ok} |")
    (OUT / "README.md").write_text("\n".join([
        "# Past descriptive question papers by course", "",
        "One folder per course. Each paper is a markdown file tagged (front matter) with course, exam, year, category and QP code.", "",
        "| Course | Papers | With text |", "|---|---|---|"] + rows) + "\n", encoding="utf-8")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default=os.environ.get("ONLY_COURSES", ""))
    ap.add_argument("--pdf-dir", default=str(ROOT / ".pdfcache"))
    ap.add_argument("--jobs", type=int, default=3)
    a = ap.parse_args()
    only = {c.strip() for c in a.only.split(";") if c.strip()}
    pdfdir = Path(a.pdf_dir); pdfdir.mkdir(parents=True, exist_ok=True)
    rows = [r for r in csv.DictReader(open(CSV, encoding="utf-8")) if r["course"] not in SKIP]
    if only:
        rows = [r for r in rows if r["course"] in only]
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(a.jobs) as ex:
        log = list(ex.map(lambda r: process(r, pdfdir), rows))
    logf = ROOT / "data" / "extraction_log.json"
    old = []
    if only and logf.exists():
        old = [e for e in json.loads(logf.read_text()) if e["course"] not in only]
    log = sorted(old + log, key=lambda e: e["no"])
    logf.write_text(json.dumps(log, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    write_indexes(log)

if __name__ == "__main__":
    main()
