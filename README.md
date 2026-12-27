# Shri Parshvanath Darshan — Multilingual Spiritual Web App

A mobile-friendly, interactive, trilingual (**Gujarati default**, **Hindi**, **English**) Shwetambar Jain spiritual learning web application based on two YouTube videos by Manish Shah (`@ManishShah108`).

## Features
- **Accessible Reading Controls:** Header **A− / A+** buttons adjust text size across the entire app (saved automatically in the browser).
- **Video Links (External Only):** Direct links opening in YouTube with short briefs:
  - [Paush Dashami Katha & 5 Formulas for Moksha](https://youtu.be/6-yfB53FjSQ)
  - [10 Bhavas of Bhagwan Parshvanath & Conquering Anger](https://youtu.be/8nfmyIf8e44)
- **Randomized Quizzes (30 Questions Each):**
  - 30 objective questions for Video 1 and 30 for Video 2 (60 total, 100% in Gujarati, Hindi, and English).
  - Balanced mix of video facts and logical reasoning / life application across difficulty levels — **zero labels** shown on questions.
  - Both question order and option order shuffle freshly every attempt.
  - Immediate feedback with detailed explanation after every answer, plus review of missed answers and best-score tracking (`localStorage`).
- **Game 1 (Kids) — Virtue Catch (`સદ્ગુણ પકડો`):** Bright interactive game where kids tap floating good virtues (Forgiveness, Kindness, Truth, Navkar) and skip harmful habits (Anger, Greed, Lies), with Easy/Fun speeds and gentle encouragement.
- **Game 2 (Elders) — Peaceful Sacred Match (`શાંત સ્મરણ જોડી`):** Calm, untimed, large-print matching game with 3 rotating sets (10 Bhavas, Paush Dashami, Kalyanakas), an `A+` larger-text toggle, gentle hint glow, spiritual notes on each match, and daily calm reflections.

## Folder Structure
Upload **only the contents of this `app/` folder** to your GitHub repository root (no `.mp4` or `.wav` documentary build files needed — total size is under 300 KB):
- `index.html`
- `styles.css`
- `js/audio.js`, `js/ui-data.js`, `js/quiz1-data.js`, `js/quiz2-data.js`, `js/games.js`, `js/app.js`
- `images/video1_cover.jpg`, `images/video2_cover.jpg`

## Deploy on GitHub Pages
1. Create a new public repository on GitHub (e.g. `parshvanath-darshan`).
2. Upload all files inside this `app/` folder to the **root** of the `main` branch (so `index.html` is at the top level).
3. Go to **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to `Deploy from a branch`, choose branch `main` and folder `/ (root)`, then click **Save**.
5. After 1–2 minutes, GitHub will show your live link (`https://<your-username>.github.io/<repo-name>/`).
