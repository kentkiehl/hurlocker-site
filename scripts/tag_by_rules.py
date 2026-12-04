"""First-pass keyword tagging of data/papers.json from titles and journal names.

Records imported from the CV have no abstracts, so this pass uses simple title rules. It only fills records whose tags
are empty or were written by this script (tag_source == "rules"); hand edits and LLM tags are left alone.
"""
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
P = ROOT / "data" / "papers.json"
TOPIC = {
 "alcohol": r"alcohol|drink|audit\b|usaudit|pregam|sbirt",
 "cannabis": r"cannabis|marijuana",
 "opioids_pain": r"opioid|naloxone|overdose|chronic pain|\bpain\b",
 "stimulants": r"stimulant",
 "college_students": r"college|student|undergraduate|young adult|underage",
 "anxiety": r"anxiety|negative evaluation|evaluation fears",
 "depression_distress": r"depress|distress|suicid|mental health|psychopathology|negative affect|well-being",
 "ptsd_veterans": r"ptsd|posttraumatic|trauma|veteran|military",
 "pbs": r"protective (behavioral )?strateg|harm reduction|safer",
 "motives_context": r"motive|expectanc|positive (drinking )?consequences|social benefits|drinking context|use context|peer influence|coping|disengagement|drinking games|housing|delaying gratification|mindfulness",
 "mi": r"motivational interviewing|\bmi\b|change talk|sbirt",
 "treatment_services": r"treatment|recovery|quality.of.life|intake|medications? for|mechanisms? of|to mechanism|client|healing|(?<!dis)engagement",
 "equity": r"racial|ethnic|discriminat|african american|lgbt|sexual health|privilege|social determinants|gender",
 "workforce_training": r"training|burnout|leader|health profession|counselling psychology students|science and practice|employee",
}
APPROACH = {
 "psychometrics": r"scale|questionnaire|psychometric|factor structure|measurement invariance|validity|validat|receiver operating|screening|checklist|symptom measure|item order|assessment tools|short-form",
 "person_centered": r"latent profile|profiles|person-centered|latent structure",
 "mediation": r"mediat|moderat|indirect",
 "longitudinal": r"trajector|growth model|parallel process|before and after|change in",
 "trial": r"trial|intervention be manualized|(?<!self-)efficac|effectiveness|following a pure",
 "implementation": r"implementation|feasibility|hybrid design",
 "synthesis": r"systematic review|cross-discipline review",
}
TEAM = r"study team|research team|snap team|multisite"

def tag(r):
    tt = r["title"].lower()
    topic = [k for k, p in TOPIC.items() if re.search(p, tt)]
    appr = [k for k, p in APPROACH.items() if re.search(p, tt)]
    if re.search(TEAM, " ".join(r.get("authors") or []).lower() + " " + tt):
        appr.append("multisite")
        if "college_students" not in topic:
            topic.append("college_students")
    if not topic:
        topic.append("treatment_services")
    if "study protocol" in tt or "design protocol" in tt: ty = "protocol"
    elif "synthesis" in appr: ty = "review"
    else: ty = "empirical"
    if not appr and ty == "empirical":
        appr.append("survey")
    return {"topic": topic[:6], "approach": appr[:4], "type": [ty]}

recs = json.load(open(P)); n = 0
for r in recs:
    if not r.get("tags") or r.get("tag_source") == "rules":
        r["tags"] = tag(r); r["tag_source"] = "rules"; n += 1
json.dump(recs, open(P, "w"), ensure_ascii=False, indent=1)
from collections import Counter
for ax in ("topic", "approach", "type"):
    print(ax, Counter(v for r in recs for v in r["tags"].get(ax, [])).most_common())
print("tagged", n, "of", len(recs))
