import os
from pathlib import Path

# local runs: pick up secrets from a gitignored .env (KEY=value lines); CI uses repository secrets
_env = Path(__file__).resolve().parent.parent / ".env"
if _env.exists():
    for line in _env.read_text().splitlines():
        if "=" in line and not line.startswith("#"):
            k, v = line.split("=", 1); os.environ.setdefault(k.strip(), v.strip())

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
PAPERS = DATA / "papers.json"            # the bibliography (curated; every record is shown)
CANDIDATES = DATA / "candidates.json"    # daily-search finds awaiting approval (auto-tagged, shown in a queue)
SCREENED = DATA / "screened.json"        # everything the daily search has already looked at
SITE = ROOT / "site"
SITE_DATA = SITE / "data"

SITE_URL = (os.environ.get("HURLOCKER_SITE_URL") or "https://kentkiehl.github.io/hurlocker-site").rstrip("/")
CONTACT_EMAIL = os.environ.get("HURLOCKER_CONTACT_EMAIL", "")
TOOL_NAME = "hurlocker-site"
NCBI_API_KEY = os.environ.get("NCBI_API_KEY")
OPENALEX_API_KEY = os.environ.get("OPENALEX_API_KEY")

# Whose papers to look for. OpenAlex author IDs are the most reliable handle; PubMed uses an author + affiliation query.
OPENALEX_AUTHOR_IDS = [a for a in (os.environ.get("HURLOCKER_OPENALEX_AUTHORS") or "A5043793631").split(",") if a]  # Margo C. Hurlocker: set the HURLOCKER_OPENALEX_AUTHORS repository variable (find the id at openalex.org); default is her OpenAlex author id
# She has published as Villarosa MC (to 2017), Villarosa-Hurlocker MC (2017-2022) and Hurlocker MC; the daily search only needs the current forms.
PUBMED_QUERY = '(Hurlocker MC[Author]) OR (Villarosa-Hurlocker MC[Author])'
LAB_AUTHOR_SURNAMES = {"hurlocker", "villarosa-hurlocker"}

# News: Google News RSS queries about the lab and its work
NEWS_QUERIES = ['"Margo Hurlocker"', '"Hurlocker" "University of New Mexico" addiction', '"BHIP Lab" "New Mexico"']
FEED_CAP = 24
