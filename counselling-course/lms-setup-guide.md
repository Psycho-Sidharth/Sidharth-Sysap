# LMS Setup Guide (Moodle / Canvas)

This guide explains how to load the course into a learning management system. All content is plain Markdown, so it can be pasted into LMS pages or converted to HTML, PDF or DOCX (for example with `pandoc file.md -o file.html`).

## 1. Course shell

| LMS element | Moodle | Canvas |
|---|---|---|
| Course | Course "Certificate in University Counselling Practice", Topics format | Course with Modules view as home page |
| Each module | One **Topic / Section** per module (plus "Programme Information" and "Capstone") | One **Module** per module |
| Syllabus | Page resource from `README.md` | Syllabus tool from `README.md` |
| Calendar | Calendar events from `delivery-calendar.md` | Calendar events / Assignments with due dates |

## 2. Mapping files to LMS activities

| Repository file | Moodle activity | Canvas item | Completion rule |
|---|---|---|---|
| `module-0X/README.md` | Page ("Module syllabus") | Page | View |
| `lessons/session-NN-*.md` | **Lesson** or **Book** (one chapter per section: content, slides, activities) | Page | View + knowledge check |
| Knowledge check inside each lesson | Quiz (ungraded, 4–5 Qs) or Lesson questions | Practice Quiz | Attempt |
| Discussion forum prompt inside each lesson | **Forum** (Standard forum for general use) | Discussion | Post + reply to 2 peers |
| Slide deck outline inside each lesson | Build slides from the outline; upload as File (PDF) | File | View |
| `case-studies.md` | Page or Book; use in face-to-face sessions | Page | View |
| `role-plays.md` | File (facilitator) hidden from students, plus learner briefs as Page | Page (unpublished for facilitator) | — |
| `assessments/quiz.gift.txt` | **Question bank → Import → GIFT**, then Quiz (20 Qs, 30 min, 2 attempts, highest grade) | Convert via Moodle export to QTI, or build in New Quizzes using `quiz.md` | Pass grade 70% |
| `assessments/written-assignment.md` | **Assignment** (file submission, Turnitin optional), rubric via Advanced grading → Rubric | Assignment + Rubric | Submit + grade ≥ 70 |
| `assessments/practical-assessment.md` | Assignment (offline), examiner enters grade; checklist via Marking guide | Assignment (no submission) + Rubric | Grade ≥ 70 |
| `mentorship.md` | Page + Assignment "Mentorship log & competency sign-off" | Page + Assignment | Mentor-graded Complete |
| `handouts/*.md` | Folder resource (export to PDF) | Files folder | — |
| `references.md` | Page (or Reading List plugin) | Page | — |

## 3. Importing GIFT quizzes into Moodle

1. Course → **Question bank → Import**.
2. File format: **GIFT format**. Upload `module-0X-*/assessments/quiz.gift.txt`.
3. Choose or create a category named after the module (e.g. "M4 Depression & Anxiety").
4. Click **Import**, check the preview, and **Continue**.
5. Add a **Quiz** activity to the module section → **Add → from question bank** → select all 20 questions.
6. Recommended settings: time limit 30 min; 2 attempts; grading method highest grade; grade to pass 70%; shuffle answers; review options showing feedback after the attempt is closed.

## 4. Completion tracking and certificate

1. Enable **Completion tracking** (course settings).
2. Set activity completion as in Section 2.
3. **Course completion** requires: all module quizzes passed, all assignments graded ≥ 70, all practical assessments graded ≥ 70, mentorship sign-off for all six modules, and the capstone passed.
4. Use the **Custom certificate** plugin (Moodle) or Canvas Credentials/Badgr to issue the certificate, recording "150 hours CPD: 120 instructional + 30 supervised mentorship".
5. Optional: issue a **badge** for each module.

## 5. Recommended gradebook structure

```
Course total (pass/fail gate)
├── Module 1  (Quiz 30% | Written 30% | Practical 40%)  pass ≥ 70
├── Module 2  ...
├── Module 3  ...
├── Module 4  ...
├── Module 5  ...
├── Module 6  ...
├── Mentorship (6 × Complete/Incomplete)
└── Capstone  (OSCE /160 → %, Case presentation /100)
```

## 6. Accessibility and safety

- Convert slide outlines into decks with alt text, high-contrast themes and captions for recorded lectures.
- Put a **content note** at the top of Module 3 and Module 5 lessons and on the abuse-related lessons in Module 6. Distressing material may affect learners, so link the staff Employee Assistance Programme and local helplines.
- Pin a "Support for learners" page with the counselling cell head's contact details and the escalation procedure.
- Keep role-play facilitator notes and actor scripts hidden from learners.
- Restrict access to Modules 4–6 until Module 3 is complete (Moodle: Restrict access → Activity completion).

## 7. Converting the materials

```bash
# Example: convert every lesson to standalone HTML for upload
for f in counselling-course/*/lessons/*.md; do pandoc "$f" -s -o "${f%.md}.html"; done
```

```bash
# Example: build a printable PDF handbook for one module (requires a LaTeX engine)
pandoc counselling-course/module-04-depression-anxiety/README.md counselling-course/module-04-depression-anxiety/lessons/*.md -o module-04-handbook.pdf
```
