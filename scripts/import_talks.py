"""Build data/media.json (the Talks page) from the presentation lists in Margo Hurlocker's CV.

Usage:  pdftotext -layout cv.pdf cv.txt  &&  python3 scripts/import_talks.py cv.txt
Sections read: Invited Presentations, Paper Presentations, Poster Presentations. The "Refereed Abstracts" list repeats
posters that were also printed in a journal supplement, so it is skipped.
"""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
lines = Path(sys.argv[1]).read_text().replace("\f", "").split("\n")
FIX = [("Scwhebel", "Schwebel"), ("stuents", "students"), ("Research Society on. Alcohol,", "Research Society on Alcohol,"), ("Hernandez-Vallant.*", "Hernandez-Vallant, A."), ("problems:Dual", "problems: Dual"), ("Whitley*, R. B.", "Whitley, R. B.")]

def find(pat, start=0):
    for i in range(start, len(lines)):
        if re.match(pat, lines[i]):
            return i
    raise SystemExit("section not found: " + pat)

def entries(a, b):
    out, cur = [], []
    for ln in lines[a + 1:b]:
        if not ln.strip():
            continue
        if not ln.startswith(" ") and cur:
            out.append(cur); cur = []
        cur.append(ln.strip())
    if cur:
        out.append(cur)
    res = []
    for e in out:
        s = ""
        for ln in e:
            s += ln if s.endswith("-") and not s.endswith(" -") else (" " if s else "") + ln
        for x, y in FIX:
            s = s.replace(x, y)
        res.append(re.sub(r"\s+", " ", s).replace("*", "").strip())
    return res

i_inv = find(r"Invited Presentations"); i_pap = find(r"Paper Presentations", i_inv); i_pos = find(r"Poster Presentations", i_pap); i_end = find(r"Contributed \(un-refereed\)", i_pos)
items = []
for e in entries(i_inv, i_pap):
    parts = [p.strip() for p in e.rstrip(".").split(";")]
    y = int(re.search(r"(19|20)\d\d", parts[-1]).group(0))
    items.append({"section": "Invited presentations", "title": parts[0], "detail": " · ".join(parts[1:]), "year": y, "url": None})
MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December"
for sec, a, b in (("Symposium papers", i_pap, i_pos), ("Posters and workshops", i_pos, i_end)):
    for e in entries(a, b):
        m = re.search(rf"\((?:((?:19|20)\d\d), ({MONTHS})|({MONTHS}), ((?:19|20)\d\d))\)\.?", e)
        if m:
            year, month = int(m.group(1) or m.group(4)), m.group(2) or m.group(3)
            authors, rest = e[:m.start()].strip().rstrip(","), e[m.end():].strip()
        else:   # "Villarosa, M. C., Bodie, B. Are you Significant? ... January 20, 2012."
            mm = re.match(r"((?:[A-Z][\w\-]+, (?:[A-Z]\. ?)+,? ?)+)(.*)", e)
            authors, rest = mm.group(1).strip().rstrip(","), mm.group(2)
            year, month = int(re.findall(r"((?:19|20)\d\d)", e)[-1]), re.findall(MONTHS, e)[-1]
        k = re.search(r"\s(Paper (?:presented|accepted)|Poster(?: abstract)? (?:presented|submitted)|Abstract (?:presented|accepted)|Continuing Education Workshop|Oral Presentation)", rest)
        title, venue = rest[:k.start()].strip(), rest[k.start():].strip()
        title = title if title.endswith("?") else title.rstrip(".")
        venue = re.sub(r"^(Paper|Poster abstract|Poster|Abstract) (presented|accepted for presentation|submitted) (as part of the symposium |at the |to the )?", lambda g: {"as part of the symposium ": "Symposium ", None: ""}.get(g.group(3), ""), venue)
        venue = venue[0].upper() + venue[1:]
        items.append({"section": sec, "title": title, "detail": f"{authors.rstrip('.')}. {venue.rstrip('.')} · {month} {year}", "year": year, "url": None})
out = {"note": "From the curriculum vitae of June 2024.", "items": items}
json.dump(out, open(ROOT / "data" / "media.json", "w"), ensure_ascii=False, indent=1)
from collections import Counter
print(len(items), Counter(i["section"] for i in items))
