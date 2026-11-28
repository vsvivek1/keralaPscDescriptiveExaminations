#!/usr/bin/env python3
"""Download Kerala PSC descriptive question papers, extract text (OCR when the
PDF has no text layer) and write one markdown file per paper, grouped by course.

Usage: python scripts/fetch_papers.py [--only "Course A;Course B"]
Needs: pdftotext, pdftoppm, tesseract (+ language packs) on PATH.
"""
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
    last = None
    for i in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=120) as r:
                dest.write_bytes(r.read())
            return
        except Exception as e:  # noqa
            last = e
            time.sleep(3 * (i + 1))
    raise last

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

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default=os.environ.get("ONLY_COURSES", ""))
    ap.add_argument("--pdf-dir", default=str(ROOT / ".pdfcache"))
    a = ap.parse_args()
    only = {c.strip() for c in a.only.split(";") if c.strip()}
    pdfdir = Path(a.pdf_dir); pdfdir.mkdir(parents=True, exist_ok=True)
    rows = [r for r in csv.DictReader(open(CSV, encoding="utf-8")) if r["course"] not in SKIP]
    if only:
        rows = [r for r in rows if r["course"] in only]
    log = []
    for r in rows:
        course = r["course"]
        cdir = OUT / slug(course); cdir.mkdir(parents=True, exist_ok=True)
        qp = (r["qp_code"] or r["no"]).replace("/", "-")
        name = f"{r['year']}-qp-{qp}"
        pdf = pdfdir / f"{name}-{slug(course)[:40]}.pdf"
        entry = {"course": course, "file": f"{slug(course)}/{name}.md", "url": r["pdf_url"]}
        try:
            fetch(r["pdf_url"], pdf)
            np = pages(pdf)
            t = text_layer(pdf)
            method = "pdf text layer"
            if len(t.strip()) < 150 * np or looks_garbled(t):
                langs = "eng+mal"
                for k, v in LANG_HINTS.items():
                    if k in course.lower():
                        langs += "+" + v
                t2 = ocr(pdf, langs)
                if len(t2.strip()) > len(t.strip()) * 0.5 or looks_garbled(t):
                    t, method = t2, f"OCR (tesseract {langs})"
            entry.update(status="ok", method=method, pages=np, chars=len(t.strip()))
        except Exception as e:
            t, method = "", "failed"
            entry.update(status="failed", error=str(e)[:200])
        md = [
            f"# {r['exam_post']}",
            "",
            f"- **Course:** {course}",
            f"- **Year:** {r['year']}",
            f"- **Exam date:** {r['date_of_test']}",
            f"- **Category no:** {r['category_no']}",
            f"- **Question paper code:** {r['qp_code']}",
            f"- **Source PDF:** {r['pdf_url']}",
            f"- **Text extracted by:** {method}",
            "",
            "## Questions",
            "",
            "```text" if t else "_Text could not be extracted; see the source PDF._",
        ]
        if t:
            md += [clean(t), "```"]
        (cdir / f"{name}.md").write_text("\n".join(md) + "\n", encoding="utf-8")
        log.append(entry)
        print(json.dumps(entry, ensure_ascii=False), flush=True)
    logf = ROOT / "data" / "extraction_log.json"
    old = []
    if only and logf.exists():
        old = [e for e in json.loads(logf.read_text()) if e["course"] not in only]
    logf.write_text(json.dumps(old + log, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
