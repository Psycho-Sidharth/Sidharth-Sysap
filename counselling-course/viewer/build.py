"""Build viewer/content.json from the course Markdown files.

Run from anywhere:  python3 counselling-course/viewer/build.py
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "viewer", "content.json")

COURSE = [
    ("README.md", "syllabus", "Master syllabus"),
    ("delivery-calendar.md", "calendar", "Delivery calendar"),
    ("mentorship-programme.md", "mentoring", "Mentorship programme"),
    ("capstone-assessment.md", "capstone", "Capstone assessment"),
    ("lms-setup-guide.md", "lms-guide", "LMS setup guide"),
]
GROUPS = [  # (group label, predicate on relative path inside module)
    ("Overview", lambda p: p == "README.md"),
    ("Lessons", lambda p: p.startswith("lessons/")),
    ("Practice", lambda p: p in ("case-studies.md", "role-plays.md")),
    ("Assessment", lambda p: p.startswith("assessments/")),
    ("Mentorship", lambda p: p == "mentorship.md"),
    ("Handouts", lambda p: p.startswith("handouts/")),
    ("References", lambda p: p == "references.md"),
]
FIXED = {"README.md": "Module syllabus", "case-studies.md": "Case studies",
         "role-plays.md": "Role-plays", "mentorship.md": "Mentorship (5 h)",
         "references.md": "References", "assessments/quiz.md": "Quiz (20 MCQs)",
         "assessments/quiz.gift.txt": "Quiz: Moodle GIFT file",
         "assessments/written-assignment.md": "Written assignment",
         "assessments/practical-assessment.md": "Practical assessment (OSCE)"}


def title_of(text, fallback):
    for line in text.splitlines():
        m = re.match(r"#\s+(.+)", line)
        if m:
            t = re.sub(r"[*_`]", "", m.group(1)).strip()
            t = re.sub(r"^(Module \d+\s*[·:,-]\s*)?(Session \d+\s*[·:\-–—]\s*)", r"\2", t)
            return t
    return fallback


pages, modules = [], []
for path, pid, title in COURSE:
    with open(os.path.join(ROOT, path), encoding="utf-8") as f:
        pages.append({"id": pid, "mod": 0, "group": "Course", "title": title,
                      "path": path, "md": f.read()})

for d in sorted(x for x in os.listdir(ROOT) if x.startswith("module-0")):
    n = int(d[7:9])
    files = []
    for base, _, names in os.walk(os.path.join(ROOT, d)):
        for name in names:
            if name.endswith((".md", ".txt")):
                files.append(os.path.relpath(os.path.join(base, name), os.path.join(ROOT, d)))
    with open(os.path.join(ROOT, d, "README.md"), encoding="utf-8") as f:
        readme = f.read()
    mtitle = re.sub(r"^Module \d+:\s*", "", title_of(readme, d))
    hrs = re.search(r"Instructional hours:\*\*\s*(\d+)", readme)
    modules.append({"n": n, "title": mtitle, "hours": int(hrs.group(1)) if hrs else 0})
    for label, pred in GROUPS:
        order = ["assessments/quiz.md", "assessments/quiz.gift.txt",
                 "assessments/written-assignment.md", "assessments/practical-assessment.md"]
        for rel in sorted((p for p in files if pred(p)),
                          key=lambda p: (order.index(p) if p in order else 9, p)):
            with open(os.path.join(ROOT, d, rel), encoding="utf-8") as f:
                text = f.read()
            stem = os.path.splitext(os.path.basename(rel))[0].replace(".gift", "-gift")
            pid = f"m{n}" if rel == "README.md" else f"m{n}-{stem}"
            pid = re.sub(r"[^a-z0-9-]", "-", pid.lower())
            if rel.endswith(".txt"):
                text = "```\n" + text + "\n```"
            t = FIXED.get(rel) or title_of(text, stem)
            if label == "Handouts":
                t = re.sub(r"^(Handout\s*\w*\s*[:·\-–—]\s*)", "", t)
            pages.append({"id": pid, "mod": n, "group": label, "title": t,
                          "path": f"{d}/{rel}", "md": text})

ids = [p["id"] for p in pages]
assert len(ids) == len(set(ids)), "duplicate page ids"
with open(OUT, "w", encoding="utf-8") as f:
    json.dump({"modules": modules, "pages": pages}, f, ensure_ascii=False)
print(len(pages), "pages,", os.path.getsize(OUT) // 1024, "KB ->", OUT)

# Self-contained single page (no fetch, no separate scripts): viewer/dist/index.html
here = os.path.join(ROOT, "viewer")
with open(os.path.join(here, "index.html"), encoding="utf-8") as f:
    html = f.read()
with open(os.path.join(here, "marked.umd.js"), encoding="utf-8") as f:
    lib = f.read().replace("</script", "<\\/script")
blob = json.dumps({"modules": modules, "pages": pages}, ensure_ascii=False).replace("</", "<\\/")
html = html.replace('<script src="marked.umd.js"></script>',
                    f'<script id="course-data" type="application/json">{blob}</script>\n<script>{lib}</script>')
os.makedirs(os.path.join(here, "dist"), exist_ok=True)
with open(os.path.join(here, "dist", "index.html"), "w", encoding="utf-8") as f:
    f.write(html)
print("single page:", os.path.getsize(os.path.join(here, "dist", "index.html")) // 1024, "KB")
