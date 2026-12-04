"""Build data/papers.json from the publication list in Margo Hurlocker's CV.

Usage:  pdftotext -layout cv.pdf cv.txt  &&  python3 scripts/import_cv.py cv.txt
Reads the section "Articles Published in Refereed Journals" (and, flagged as consortium papers, "Publications where I
am listed within the corporate authorship"). Manuscripts under review are skipped. A star after a name in the CV marks
a mentored student; those names are kept in `trainee_authors`.
Hand edits to tags/summary/abstract in an existing data/papers.json are kept (matched on id).
"""
import json, re, sys, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
lines = Path(sys.argv[1]).read_text().split("\n")


def find(pat, start=0):
    for i in range(start, len(lines)):
        if re.search(pat, lines[i]):
            return i
    raise SystemExit("section not found: " + pat)


i_art = find(r"Articles Published in Refereed Journals")
i_corp = find(r"Publications where I am listed within the corporate authorship", i_art)
i_end = find(r"Other Scholarly Works", i_corp)


def entries(a, b):
    """An entry starts on a line with no indent and ends at the next such line that opens with 'Surname, I.'"""
    out, cur = [], []
    for ln in lines[a + 1:b]:
        if not ln.strip() or "\f" in ln and not ln.strip("\f").strip():
            continue
        ln = ln.replace("\f", "")
        if not ln.startswith(" ") and re.match(r"[A-Z][\w'’\-]+(?: [A-Z][\w'’\-]+)?,? [A-Z]\.", ln) and cur:
            out.append(cur); cur = []
        cur.append(ln.strip())
    if cur:
        out.append(cur)
    res = []
    for e in out:
        s = ""
        for ln in e:
            s += ln if s.endswith("-") else (" " if s else "") + ln   # a DOI, page range or hyphenated name broken across lines
        res.append(re.sub(r"\s+", " ", s).strip())
    return res


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]", "", s.lower())


STOP = {"a", "an", "the", "of", "in", "on", "and", "for", "to", "is", "are", "with", "by", "from", "at", "as", "do", "does", "can", "what", "who", "when"}


def parse_authors(a):
    """-> (authors as 'Surname, I. I.', trainees). Team names ('& Harm Reduction Research Team') are kept whole."""
    a = a.replace("Norms & Prevalence", "Norms and Prevalence").replace(" & ", ", ").replace(",,", ",").replace("Zeigler Hill", "Zeigler-Hill").replace("Viadurri", "Vidaurri")
    a = re.sub(r"\b([A-Z][a-z]+) ((?:[A-Z]\. ?)+),", r"\1, \2,", a)             # "Schumacher J. A.," -> "Schumacher, J. A.,"
    a = re.sub(r"\b([A-Z])\.([A-Z])\b", r"\1. \2", a)                       # "M.B." -> "M. B."
    a = re.sub(r"([A-Z]\.)\s*([A-Z][a-z])", r"\1, \2", a)                   # "H.R Villarosa" / "J. A. Williams" -> split
    a = re.sub(r"\b(Hoover), (Prince)", r"\1, S. M., \2", a)                # initials missing in the CV
    toks = [t.strip() for t in a.split(",") if t.strip()]
    out, trainees, i = [], [], 0
    while i < len(toks):
        sur = toks[i]
        if i + 1 < len(toks) and re.fullmatch(r"(?:[A-Z]\.?\s*){1,4}\*?", toks[i + 1]):
            star = "*" in toks[i + 1] or "*" in sur
            ini = re.sub(r"([A-Z])\.?\s*", r"\1. ", toks[i + 1].replace("*", "")).strip()
            name = f"{sur.replace('*', '').strip()}, {ini}"
            out.append(name)
            if star:
                trainees.append(name)
            i += 2
        else:
            out.append(sur.replace("*", "").strip().rstrip("."))
            i += 1
    return out, trainees


ME = re.compile(r"^(Villarosa-Hurlocker|Villarosa|Hurlocker), M\.( C\.)?$")


def short(a):
    if "," not in a:
        return a
    if ME.match(a):
        return "Hurlocker MC"          # published as Villarosa (to 2017), Villarosa-Hurlocker (2017-2022) and Hurlocker
    sur, ini = a.split(",", 1)
    return f"{sur.strip()} {re.sub(r'[^A-Z]', '', ini)}"


# entries the generic parser cannot read correctly (typos or unusual punctuation in the CV)
OVERRIDES = {
    "hurlocker2024opioid": {"title": "Opioid protective behavioral strategies scale (OPBSS): Development and psychometric evaluation"},
    "berry2022relations": {"title": "Relations between higher- and lower-order alcohol and cannabis expectancies and simultaneous use frequency among undergraduate dual users", "journal": "Addiction Research & Theory"},
    "maisto2024alcohol": {"journal": "Alcohol, Clinical and Experimental Research"},
    "villarosahurlocker2019latent": {"year": 2020, "date": "2020"},   # Addictive Behaviors vol. 104 is the May 2020 volume
}


def parse(t, corporate):
    m = re.search(r"\(\s*((?:19|20)\d\d)\s*\)\.?", t)
    year = int(m.group(1))
    authors, trainees = parse_authors(t[:m.start()].strip().rstrip(".").strip())
    rest = t[m.end():].strip()
    doi = re.search(r"doi\.org/(?:doi/)?(10\.\d{4,9}/\S+)", rest) or re.search(r"psycnet\.apa\.org/doi/(10\.\d{4,9}/\S+)", rest)
    doi = doi.group(1).rstrip(".") if doi else None
    body = re.split(r"\s*https?://", rest)[0].strip()
    parts = re.split(r"(?<=[.?!])\s+(?=[A-Z“\"])", body)
    tail = parts[-1] if len(parts) > 1 else ""
    title = " ".join(parts[:-1]) if len(parts) > 1 else body
    journal = vol = issue = pages = None
    mj = re.match(r"(.+?),\s*(\d+)\s*(?:\(([^)]+)\))?\s*,?\s*([\w\-–]+)?\.?$", tail)
    if mj:
        journal, vol, issue, pages = mj.group(1), mj.group(2), mj.group(3), mj.group(4)
    else:
        journal = tail.rstrip(".").strip() or None
    title = title.strip()
    if not title.endswith("?"):
        title = title.rstrip(".").strip()
    words = [w for w in re.findall(r"[A-Za-z0-9]+", title.lower().replace("’s", "").replace("'s", "")) if w not in STOP]
    pid = f"{slug(authors[0].split(',')[0])}{year}{slug(words[0]) if words else ''}"
    sh = [short(a) for a in authors if not re.search(r"Team\b", a)]   # study teams stay in `authors` but are not people in the co-author network
    cit = f"{', '.join(sh)}. {title}{'' if title.endswith('?') else '.'} {journal or ''}. {year}"
    if vol:
        cit += f";{vol}{'(' + issue + ')' if issue else ''}{':' + pages if pages else ''}"
    cit += "." + (f" doi:{doi}" if doi else "")
    r = {
        "id": pid, "title": title, "authors": authors, "authors_short": sh, "authors_truncated": False,
        "trainee_authors": trainees, "year": year, "date": f"{year}", "status": "published", "kind": "article",
        "journal": journal, "journal_full": journal, "volume": vol, "issue": issue, "pages": pages,
        "doi": doi, "pmid": None, "pmcid": None, "openalex_id": None,
        "abstract": "", "abstract_source": None, "cited_by_count": None, "oa_url": None, "landing_url": None,
        "keywords": [], "links": [{"type": "publisher", "label": "Publisher", "url": "https://doi.org/" + doi}] if doi else [],
        "has_pdf": False, "citation": cit, "citation_original": t.replace("*", ""), "commentaries": [],
        "tags": {}, "summary": "", "key_finding": "", "free_keywords": [], "date_added": "", "source": "cv-2024",
    }
    if corporate:
        r["note"] = "Consortium paper: Margo Hurlocker is an author as a member of the named study team."
        r["consortium"] = True
    return r


recs = [parse(e, False) for e in entries(i_art, i_corp)] + [parse(e, True) for e in entries(i_corp, i_end)]
seen = {}
for r in recs:
    ov = OVERRIDES.get(r["id"], {})
    r.update(ov)
    if "journal" in ov:
        r["journal_full"] = ov["journal"]
    base, n = r["id"], 2
    while r["id"] in seen:
        r["id"] = f"{base}{n}"; n += 1
    seen[r["id"]] = r
out = ROOT / "data" / "papers.json"
if out.exists():
    old = {r["id"]: r for r in json.load(open(out))}
    for r in recs:
        o = old.get(r["id"])
        if o and o.get("source") == r["source"]:
            for k in ("tags", "tag_source", "summary", "key_finding", "free_keywords", "abstract", "abstract_source", "cited_by_count", "oa_url", "openalex_id", "date_added", "pmid", "pmcid", "landing_url", "enriched"):
                if o.get(k):
                    r[k] = o[k]
    recs += [o for o in old.values() if o.get("source") != "cv-2024" and o["id"] not in seen]   # papers added later by the daily search
json.dump(recs, open(out, "w"), ensure_ascii=False, indent=1)
from collections import Counter
print(len(recs), "records;", sum(1 for r in recs if r.get("consortium")), "consortium; no journal:", [r["id"] for r in recs if not r["journal"]], "; doi:", sum(1 for r in recs if r["doi"]), "; trainee-authored:", sum(1 for r in recs if r["trainee_authors"]))
