# Counselling Practice LMS — Android app

An Android Studio project that turns the **Certificate in University Counselling Practice** (six modules: 120 h of instruction and 30 h of mentorship) into a learning app. It has:

- **Learner accounts.** New users create an account with their full name, email, profession, institution and password. Accounts are kept on the device, and passwords are stored as salted PBKDF2-SHA256 hashes.
- **LMS structure.** A dashboard shows overall progress and six module cards. Each module has its syllabus, lessons, practice (case studies, role-plays), assessments, mentorship, handouts and references. All 173 pages of the course are bundled offline.
- **Explainer videos for all 56 lessons.** Each lesson has a narrated explainer built from its slide outline and key takeaways. The device's text-to-speech voice reads each slide aloud, and the slides animate in with a progress bar, play/pause, skip, mute and speed controls. If the device has no voice installed, the slides advance on a timer and the text on screen serves as captions. Finishing an explainer marks the lesson complete.
- **Recorded videos (optional).** You can attach your own MP4 or streaming video to any page (see below). The app then shows a **Watch video** button that plays it with ExoPlayer.
- **Progress tracking.** Learners mark pages complete and progress is saved per user.
- **Module quizzes.** Each module has a 20-question quiz (120 in total). Questions and options are shuffled, feedback appears after every answer, and the pass mark is 70%.
- **Course certification exam.**
  - Unlocks only when every lesson is complete and all six module quizzes are passed.
  - 60 questions: 10 drawn at random from each module.
  - 90-minute timer, no feedback until the exam is submitted, pass mark 70%.
  - Results are broken down by module, followed by a full review.
- **Certificate.**
  - Passing the exam issues a certificate with a unique ID.
  - The learner sees it on screen and can save or share it as an A4 PDF.
- **Search and profile.** Search covers the whole course. The profile page shows quiz and exam history and has a sign-out option.

## Open it in Android Studio

1. Install **Android Studio** (Ladybug 2024.2 or newer).
2. Choose **File › Open** and select this `android-app` folder.
3. Let Gradle sync. The first sync downloads Gradle 8.11.1, the Android Gradle Plugin 8.7.3 and the libraries.
4. Pick an emulator or a phone running Android 8.0 or later (API 26+) and press **Run**.

To build from the command line:

```bash
./gradlew assembleDebug
```

The APK is written to `app/build/outputs/apk/debug/app-debug.apk`.

On a fresh emulator, create an account and open any lesson. Tap **Play explainer** to hear it.

## Project layout

```
android-app/
├── app/src/main/
│   ├── assets/course.json      ← the whole course (generated, ~1.9 MB)
│   ├── assets/videos.json      ← optional recorded videos per page
│   ├── java/org/counsellingcell/lms/
│   │   ├── data/   Course.kt (content), Database.kt (Room), Auth.kt (accounts)
│   │   └── ui/     screens: auth, home/module, page, explainer, video, quiz/exam, certificate, profile
│   └── res/        icon, theme, file-provider paths
└── tools/build_content.py      ← rebuilds course.json from ../counselling-course
```

## Updating the course content

The app reads `app/src/main/assets/course.json`, which is generated from the Markdown in `../counselling-course`. After editing any lesson, quiz or handout, run this from the repository root:

```bash
python3 android-app/tools/build_content.py
```

The script:

- collects every page;
- turns each lesson's *Slide deck outline* and *Key takeaways* into explainer slides;
- parses each module's Moodle GIFT quiz (`assessments/quiz.gift.txt`) into the question bank.

Then rebuild the app.

## Adding recorded videos

Narrated explainers work out of the box. To add a real recorded video (for example, a filmed role-play demonstration) to a page, either:

- **Bundle the file:** put it in `app/src/main/assets/videos/<page-id>.mp4`. It is detected automatically.
- **Stream it:** add an entry to `app/src/main/assets/videos.json`:

  ```json
  { "m3-session-03-verbal-deescalation": "https://your-server.example/videos/deescalation.mp4" }
  ```

Page ids are `m<module>-<file name without .md>`, for example `m5-session-06-safety-planning-means-safety`. A module's syllabus page is just `m5`. Any MP4 or HLS (`.m3u8`) URL that ExoPlayer can play will work. Large bundled videos make the APK bigger, so streaming is better for more than a few minutes of video.

## Accounts: what to know before you deploy

- Accounts and progress are stored **only on the device**, in a Room/SQLite database. This works for a single-device pilot or a shared tablet in the counselling cell.
- It does not sync between phones, and there is no password reset.
- For institution-wide use, connect a backend, for example Firebase Authentication and Firestore, or your university's single sign-on. The places to change are `data/Auth.kt` (`AuthRepository`) and `ui/AppViewModel.kt`. The screens can stay as they are.
- Exam questions come from the same bank as the module quizzes. For a high-stakes exam, add a separate question pool to `course.json`. The capstone OSCE and mentorship hours are still assessed in person, as described in `counselling-course/capstone-assessment.md`.

## Changing names and branding

- App name: `app/src/main/res/values/strings.xml`.
- Colours: `ui/theme/Theme.kt`.
- Name of the issuing body and certificate wording: the constants at the top of `ui/CertificateScreen.kt` (`ISSUER`, `COURSE_NAME`, `COURSE_SCOPE`).
- Package id: `applicationId` in `app/build.gradle.kts`.
