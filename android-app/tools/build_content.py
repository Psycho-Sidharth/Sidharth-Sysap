"""Turn the course Markdown in ../counselling-course into the app's bundled data.

Writes app/src/main/assets/course.json with:
  modules    – number, title, hours, overview
  pages      – every Markdown page (id, module, group, title, markdown)
  explainers – page id -> slides [{title, bullets, notes}] parsed from each lesson's
               "Slide deck outline" section; the app narrates these as explainer videos
  quizzes    – module number -> 20 questions parsed from assessments/quiz.gift.txt

Run from the android-app folder:  python3 tools/build_content.py
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
COURSE = os.path.join(os.path.dirname(APP), "counselling-course")
OUT = os.path.join(APP, "app", "src", "main", "assets", "course.json")

sys.path.insert(0, os.path.join(COURSE, "viewer"))


def clean(s):
    s = re.sub(r"\*\*|__|`", "", s)
    s = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)
    return s.strip()


# ---------- pages (same rules as the web viewer) ----------
def load_pages():
    import importlib.util
    spec = importlib.util.spec_from_file_location("viewer_build", os.path.join(COURSE, "viewer", "build.py"))
    mod = importlib.util.module_from_spec(spec)
    cwd = os.getcwd()
    try:
        spec.loader.exec_module(mod)  # also refreshes the web viewer's files
    finally:
        os.chdir(cwd)
    return mod.modules, mod.pages


# ---------- explainer slides ----------
def slide_section(md):
    m = re.search(r"^##\s+[^\n]*[Ss]lide[^\n]*\n(.*?)(?=^##\s|\Z)", md, re.S | re.M)
    return m.group(1) if m else ""


def split_items(cell):
    parts = re.split(r";\s*|<br\s*/?>|\s+·\s+", cell)
    return [clean(p) for p in parts if clean(p)]


def parse_slides(md):
    sec = slide_section(md)
    slides = []
    rows = [l for l in sec.splitlines() if l.strip().startswith("|")]
    if len(rows) >= 3:
        head = [clean(c).lower() for c in rows[0].strip().strip("|").split("|")]
        def col(*names):
            for i, h in enumerate(head):
                if any(n in h for n in names):
                    return i
            return None
        ti, bi, ni = col("title", "slide"), col("bullet", "content", "key point"), col("note", "speaker")
        if ti == 0 and len(head) > 1 and head[0] in ("#", "slide", "no", "no."):
            ti = col("title") or 1
        for r in rows[2:]:
            cells = [c.strip() for c in r.strip().strip("|").split("|")]
            if ti is None or ti >= len(cells):
                continue
            slides.append({
                "title": clean(cells[ti]),
                "bullets": split_items(cells[bi]) if bi is not None and bi < len(cells) else [],
                "notes": clean(cells[ni]) if ni is not None and ni < len(cells) else "",
            })
    else:
        cur = None
        for line in sec.splitlines():
            h = re.match(r"^\s*(?:\*\*|###\s*)(?:Slide\s*)?(\d+)\s*[—–:\-.]*\s*(.*?)(?:\*\*)?\s*$", line)
            if h and (line.lstrip().startswith("**") or line.lstrip().startswith("###")):
                cur = {"title": clean(h.group(2)) or f"Slide {h.group(1)}", "bullets": [], "notes": ""}
                slides.append(cur)
                continue
            if cur is None:
                continue
            n = re.match(r"^\s*[*_]*\s*Speaker notes?\s*[*_]*\s*:?\s*[*_]*\s*(.*)", line, re.I)
            if n:
                cur["notes"] = clean(n.group(1).strip("*_ "))
                continue
            b = re.match(r"^\s*[-*•]\s+(.*)", line)
            if b:
                cur["bullets"].append(clean(b.group(1)))
    return [s for s in slides if s["title"]]


# ---------- quizzes (Moodle GIFT) ----------
def unescape(s):
    return re.sub(r"\\([~=#{}:])", r"\1", s).strip()


def parse_gift(text):
    text = "\n".join(l for l in text.splitlines() if not l.strip().startswith("//") and not l.startswith("$CATEGORY"))
    out = []
    # a question: optional ::title::, stem, { answers }
    for m in re.finditer(r"(?:::(.*?)::)?((?:[^{}\\]|\\.)*?)\{((?:[^{}\\]|\\.)*)\}", text, re.S):
        stem = re.sub(r"^\s*::.*?::\s*", "", unescape(m.group(2)), flags=re.S).strip()
        body = m.group(3)
        general = ""
        gm = re.search(r"(?<!\\)####(.*)$", body, re.S)
        if gm:
            general = unescape(gm.group(1))
            body = body[:gm.start()]
        opts = []
        for am in re.finditer(r"(?<!\\)([=~])((?:[^=~\\]|\\.)*)", body, re.S):
            raw = am.group(2)
            fb = ""
            parts = re.split(r"(?<!\\)#", raw, maxsplit=1)
            if len(parts) == 2:
                raw, fb = parts
            opts.append({"text": unescape(raw), "correct": am.group(1) == "=", "feedback": unescape(fb)})
        opts = [o for o in opts if o["text"]]
        if stem and len(opts) >= 2 and sum(o["correct"] for o in opts) == 1:
            out.append({
                "question": stem,
                "options": [o["text"] for o in opts],
                "answer": next(i for i, o in enumerate(opts) if o["correct"]),
                "feedback": [o["feedback"] for o in opts],
                "explanation": general or next(o["feedback"] for o in opts if o["correct"]),
            })
    return out


def takeaways(md):
    m = re.search(r"^##\s+[^\n]*(?:takeaway|key points|summary)[^\n]*\n(.*?)(?=^##\s|\Z)", md, re.S | re.M | re.I)
    if not m:
        return []
    items = [clean(re.sub(r"^\s*(?:[-*•]|\d+[.)])\s+", "", l)) for l in m.group(1).splitlines()
             if re.match(r"^\s*(?:[-*•]|\d+[.)])\s+", l)]
    return [i for i in items if i][:6]


def main():
    modules, pages = load_pages()
    explainers, quizzes = {}, {}
    for p in pages:
        if p["group"] == "Lessons":
            s = parse_slides(p["md"])
            t = takeaways(p["md"])
            if t:
                s.append({"title": "Key takeaways", "bullets": t, "notes": ""})
            if s:
                explainers[p["id"]] = s
    for d in sorted(x for x in os.listdir(COURSE) if x.startswith("module-0")):
        n = int(d[7:9])
        with open(os.path.join(COURSE, d, "assessments", "quiz.gift.txt"), encoding="utf-8") as f:
            quizzes[str(n)] = parse_gift(f.read())
    for m in modules:
        readme = next(p["md"] for p in pages if p["id"] == f"m{m['n']}")
        sec = re.search(r"^##\s+(?:Module\s+)?(?:overview|description)[^\n]*\n(.*?)(?=^##\s|\Z)", readme, re.S | re.M | re.I)
        m["overview"] = clean(" ".join(sec.group(1).split())) if sec else ""
    lessons = [p for p in pages if p["group"] == "Lessons"]
    missing = [p["id"] for p in lessons if p["id"] not in explainers]
    data = {"modules": modules, "pages": pages, "explainers": explainers, "quizzes": quizzes}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)
    print(f"{len(pages)} pages, {len(explainers)}/{len(lessons)} lessons with explainer slides,",
          ", ".join(f"M{k}: {len(v)} questions" for k, v in quizzes.items()))
    if missing:
        print("lessons without slides:", missing)
    print(os.path.getsize(OUT) // 1024, "KB ->", OUT)


if __name__ == "__main__":
    main()
