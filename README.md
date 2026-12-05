# ITP 141 Reviewer — Final Exam Simulator

A static, offline-capable reviewer for **ITP 141 Systems Administration and Maintenance** (DOrSU BSIT).
It is plain HTML, CSS and JavaScript, with no build step and no backend. Progress is stored in your browser (`localStorage`).

## Features
- **Lab quizzes** for Laboratory Exercises 2–6. Each lab also has study notes covering the scenario, roles, procedure, key concepts and troubleshooting.
- **Module quizzes**. The questions are grouped by the module topic each lab is built on.
- Questions are 4-choice multiple choice with one correct answer. You get **instant feedback**, an explanation, and the source section of the lab.
- **Shuffled** questions and choices on every attempt.
- **Exam mode**: a timed, balanced sample across all labs, with a question palette and a full review after you submit.
- **Mistakes**: practise only the questions you last answered wrong.
- A **dashboard** and **progress** page with mastery per lab, module and category, plus your attempt history. Progress can be exported as JSON.
- Black, white and gray design, responsive, with a dark mode. Keyboard: `1–4`/`A–D` to answer, `Enter`/`→` for the next question.

## Content sources
Every question, answer and explanation is taken from the uploaded laboratory worksheets for **Labs 2, 3, 4, 5 and 6**, together with the module topics and figures those labs cite.
- 288 questions in total.
- **Modules 5–6 and Lab 1** handouts were not available, so they are shown as *not yet loaded* rather than filled with invented questions.

## Run locally
Open `index.html` directly in a browser. Or serve the folder:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Deploy with GitHub Pages
1. Push this repository to GitHub.
2. Go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**.
3. Select branch `main` and folder `/ (root)`, then save.
4. The site is published at `https://<user>.github.io/review/`. The `.nojekyll` file makes Pages serve the files as they are.

## Structure
```
index.html            app shell
css/styles.css        monochrome theme (light/dark)
js/data/registry.js   QB.add(lab, module, items) question registry
js/data/meta.js       course, module, category and lab metadata + study notes
js/data/q-lab2..6.js  question banks
js/store.js           localStorage progress store
js/app.js             router, quiz/exam engine, dashboard, progress
```

## Adding questions
Add items to a `q-*.js` file. Each item has this shape:

```js
[category, question, [correct, distractor1, distractor2, distractor3], explanation, source, { m: moduleOverride }]
```

- The **correct answer is always listed first**. Choices are shuffled at runtime.
- Categories: `roles`, `commands`, `functions`, `syntax`, `procedure`, `concepts`, `troubleshooting`.
- Wrap inline code in `{{ }}` inside the question or the explanation.
- When a Module 5 or 6 handout becomes available, add a `q-module5.js` file, include it in `index.html`, and set `available: true` for that module in `meta.js`.
