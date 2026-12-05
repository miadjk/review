# ITP 141 Reviewer — Final Exam Simulator

A static, offline-capable reviewer for **ITP 141 Systems Administration and Maintenance** (DOrSU BSIT).
It is plain HTML, CSS and JavaScript, with no build step and no backend. Progress is stored in your browser (`localStorage`).

## Features
- **Six question formats**, mixed together in quick quizzes and mock exams, and all checked automatically:
  - **Multiple choice**: four options, one correct.
  - **Enumeration**: list the required commands, steps, components or roles, in order where it matters. Wording variants and small typos are accepted.
  - **Identification**: name the term, command or concept from its description. Not case-sensitive, and small typos are tolerated.
  - **Typing**: type the exact command or syntax. Case-sensitive for Linux and not for PowerShell. Extra spaces and quote style are ignored. Hints point out a missing `sudo`, capitalization or word order.
  - **Matching**: pair commands with functions, roles with responsibilities, terms with definitions.
  - **Short answer**: a brief explanation, graded on the key points it covers. Feedback shows which points you covered and gives a model answer.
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
- 389 questions in total: 288 multiple choice and 101 in the other five formats.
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
All files sit in the repository root, so they can be uploaded straight to GitHub.
```
index.html      app shell
styles.css      monochrome theme (light/dark)
registry.js     question registry: QB.add (multiple choice) and QB.addX (other formats)
check.js        automatic answer checking for enumeration, identification, typing, matching, short answer
meta.js         course, module, category and lab metadata + study notes
q-lab2..6.js    multiple-choice banks
x-lab2..6.js    enumeration / identification / typing / matching / short-answer banks
store.js        localStorage progress store
app.js          router, quiz/exam engine, dashboard, progress
```

## Adding questions
Multiple-choice items go in a `q-*.js` file. Each item has this shape:

```js
[category, question, [correct, distractor1, distractor2, distractor3], explanation, source, { m: moduleOverride }]
```

- The **correct answer is always listed first**. Choices are shuffled at runtime.
- Categories: `roles`, `commands`, `functions`, `syntax`, `procedure`, `concepts`, `troubleshooting`.
- Wrap inline code in `{{ }}` inside the question or the explanation.
- Other formats go in an `x-*.js` file through `QB.addX(lab, module, items)`. The comment at the top of `registry.js` documents the fields for each format (`enum`, `ident`, `type`, `match`, `short`).
- When a Module 5 or 6 handout becomes available, add `q-module5.js` / `x-module5.js` files, include them in `index.html`, and set `available: true` for that module in `meta.js`.
