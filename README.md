# ITP 141 Reviewer — Final Exam Simulator

A static, offline-capable reviewer for **ITP 141 Systems Administration and Maintenance** (DOrSU BSIT).
It is plain HTML, CSS and JavaScript, with no build step and no backend. Progress is stored in your browser (`localStorage`).

## Features
- **Seven question formats**, mixed together in quick quizzes and mock exams, and all checked automatically:
  - **Multiple choice**: five options (A to E), one correct.
  - **True or False**: decide whether a statement from the materials is true or false.
  - **Enumeration**: list the required commands, steps, components or roles, in order where it matters. Wording variants and small typos are accepted.
  - **Identification**: name the term, command or concept from its description. Not case-sensitive, and small typos are tolerated.
  - **Typing**: type the exact command or syntax. Case-sensitive for Linux and not for PowerShell. Extra spaces and quote style are ignored. Hints point out a missing `sudo`, capitalization or word order.
  - **Matching**: pair commands with functions, roles with responsibilities, terms with definitions.
  - **Short answer**: a brief explanation, graded on the key points it covers. Feedback shows which points you covered and gives a model answer.
- **Lab quizzes** for Laboratory Exercises 2–6. Each lab also has study notes covering the scenario, roles, procedure, key concepts and troubleshooting.
- **Module study guide** for Modules 2–6: study notes condensed from each module handout (key figures, tables, commands and Key Terms), under *Modules → Study notes*.
- **Module quizzes** combine the handout questions with the lab questions mapped to that module. You can also practise the handout questions on their own.
- In practice mode you get **instant feedback**, an explanation, and the source (lab step, or module figure and section).
- **Shuffled** questions and choices on every attempt.
- **Final Mock Examination** (`#/final`): 80 items in 2 hours, in three tests: I Multiple Choice with choices A to E (40 items), II True or False (25 items) and III Matching Type (15 items). True and false answers are balanced on each paper. Items are drawn at random from Modules 1–6 and Labs 2–6 according to a table of specifications. The exam has a countdown timer, the question number, answered and flagged counts, a progress bar, a question navigator grouped by test, flagging (button or **F**) and a review screen for unanswered and flagged items. It warns you at 30, 10, 5 and 1 minutes left and submits automatically at 0:00. An exam in progress survives a page refresh. After you submit, you get your score, a breakdown by test, module, source and category, your weakest areas, and the correct answer, explanation and source for every item.
- **Custom exam**: a timed, balanced sample across chosen labs and module handouts, with a question palette and a full review after you submit.
- **Mistakes**: practise only the questions you last answered wrong.
- A **dashboard** and **progress** page with mastery per lab, module and category, plus your attempt history. Progress can be exported as JSON.
- Black, white and gray design, responsive, with a dark mode. Keyboard: `1–4`/`A–D` to answer, `Enter`/`→` for the next question.

## Content sources
Every question, answer and explanation comes from the uploaded course materials. Each one cites its source.
- **Lab worksheets 2–6**: 389 questions (288 multiple choice, 101 in the other formats), plus 63 True or False statements.
- **Module 2–6 handouts** (text, figures, Key Terms): 356 questions (218 multiple choice, 138 in the other formats), plus 63 True or False statements.
- 871 questions in total.
- Every multiple-choice item has five options. The fifth option (E) is a wrong answer taken from the same source as its question: another role, command, value, file or step that appears there.
- Each True or False statement restates a fact from the cited source (true) or a misconception that the source corrects (false). The explanation gives the fact.
- The **Module 1 handout** and the **Lab 1, 7 and 8 worksheets** were not provided. Module 1 covers only the Module 1 tools the labs use, and nothing has been invented to fill the gaps. The *Bash Intermediate* topic is excluded from the exam, as announced.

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
registry.js     question registry: QB.add (multiple choice), QB.addX (other formats), QB.addTF, QB.fifth
check.js        automatic answer checking for enumeration, identification, typing, matching, short answer
meta.js         course, category and lab metadata + lab study notes
modules.js      module titles + module study notes (from the handouts)
final.js        Final Mock Examination: blueprint (80 items / 120 min), sampler, save/restore
tf.js           True or False statements (labs and module handouts)
e-choices.js    fifth choice (E) for every multiple-choice item
q-lab2..6.js    lab multiple-choice banks
x-lab2..6.js    lab enumeration / identification / typing / matching / short-answer banks
q-mod2..6.js    module-handout multiple-choice banks
x-mod2..6.js    module-handout banks in the other five formats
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
- Handout questions use the source id `modN` (for example `QB.add("mod5", 5, [...])`). The ids are listed in `HANDOUTS` in `modules.js`.
- When the Module 1 handout is available, add `q-mod1.js` / `x-mod1.js`, add `1` to the `HANDOUTS` list, add `notes` to Module 1 in `modules.js`, and include the files in `index.html`.
