/* ITP 141 Reviewer — single-page app (no build step, no backend). */
(function () {
  "use strict";

  const $app = document.getElementById("app");
  const ALL = QB.questions;
  const labById = Object.fromEntries(LABS.map((l) => [l.id, l]));

  // ---------- helpers ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /** Escape, then turn {{ code }} into <code>. */
  const fmt = (s) => esc(s).replace(/\{\{([\s\S]+?)\}\}(?!\})/g, (_, c) => `<code>${c}</code>`);
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const pctBar = (pct, label) => `
    <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" ${label ? `aria-label="${esc(label)}"` : ""}>
      <span style="width:${pct}%"></span>
    </div>`;
  const byLab = (id) => ALL.filter((q) => q.lab === id);
  const byModule = (n) => ALL.filter((q) => q.module === n);
  const labName = (id) => `Lab ${labById[id].num}`;
  const daysToExam = () => {
    const exam = new Date(COURSE.exam.date + "T00:00:00");
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((exam - today) / 86400000);
  };
  const fmtTime = (sec) => {
    const m = Math.floor(sec / 60), s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // ---------- session ----------
  let session = null;
  let timerHandle = null;

  function buildItems(questions) {
    return shuffle(questions).map((q) => {
      const order = shuffle(q.choices.map((text, i) => ({ text, correct: i === 0 })));
      return { q, order, picked: null };
    });
  }

  function startSession({ title, questions, mode = "practice", timeLimitMin = 0, back = "#/" }) {
    if (!questions.length) return;
    clearInterval(timerHandle);
    session = {
      title, mode, back,
      items: buildItems(questions),
      idx: 0,
      startedAt: Date.now(),
      timeLimit: timeLimitMin * 60,
      finished: false,
      source: questions,
    };
    if (location.hash === "#/quiz") render();
    else location.hash = "#/quiz";
  }

  function finishSession() {
    if (!session || session.finished) return;
    clearInterval(timerHandle);
    session.finished = true;
    session.elapsed = Math.round((Date.now() - session.startedAt) / 1000);
    // In exam mode, answers are recorded only on submit.
    if (session.mode === "exam") {
      session.items.forEach((it) => {
        if (it.picked !== null) Store.record(it.q.id, it.order[it.picked].correct);
        else Store.record(it.q.id, false);
      });
    }
    const score = session.items.filter((it) => it.picked !== null && it.order[it.picked].correct).length;
    session.score = score;
    Store.addHistory({
      date: new Date().toISOString(),
      title: session.title,
      mode: session.mode,
      score,
      total: session.items.length,
      elapsed: session.elapsed,
    });
    if (location.hash === "#/results") render();
    else location.hash = "#/results";
  }

  // ---------- views ----------
  function viewDashboard() {
    const m = Store.mastery(ALL);
    const d = daysToExam();
    const wrong = Store.get().wrong.filter((id) => ALL.some((q) => q.id === id)).length;
    const hist = Store.get().history.slice(0, 5);
    const countdown = d > 0 ? `${d} day${d === 1 ? "" : "s"} to go` : d === 0 ? "Today. Good luck!" : "Exam date has passed";

    return `
      <section class="hero">
        <div>
          <p class="eyebrow">${esc(COURSE.code)} · ${esc(COURSE.title)}</p>
          <h1>Final exam reviewer</h1>
          <p class="muted">${esc(COURSE.exam.label)}<br>Coverage: ${esc(COURSE.coverage)}.</p>
        </div>
        <div class="countdown">
          <span class="big">${d > 0 ? d : "—"}</span>
          <span>${esc(countdown)}</span>
        </div>
      </section>

      <section class="stats">
        <div class="stat"><span class="num">${ALL.length}</span><span>questions</span></div>
        <div class="stat"><span class="num">${m.seen}</span><span>attempted</span></div>
        <div class="stat"><span class="num">${m.pct}%</span><span>mastered</span></div>
        <div class="stat"><span class="num">${wrong}</span><span>to re-practise</span></div>
      </section>

      <section class="actions">
        <a class="btn primary" href="#/exam">Start mock exam</a>
        <button class="btn" data-act="quick">Quick 20 (mixed)</button>
        <a class="btn" href="#/mistakes">Practise mistakes${wrong ? ` (${wrong})` : ""}</a>
      </section>

      <h2 class="section-title">Laboratory exercises <span class="tag">exam focus</span></h2>
      <div class="grid">${LABS.map(labCard).join("")}</div>

      <h2 class="section-title">Modules</h2>
      <div class="grid">${MODULES.map(moduleCard).join("")}</div>

      ${hist.length ? `
      <h2 class="section-title">Recent attempts</h2>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Quiz</th><th>Mode</th><th>Score</th><th>When</th></tr></thead>
        <tbody>${hist.map(historyRow).join("")}</tbody>
      </table></div>` : ""}
    `;
  }

  function historyRow(h) {
    const pct = Math.round((h.score / h.total) * 100);
    return `<tr><td>${esc(h.title)}</td><td>${h.mode === "exam" ? "Exam" : "Practice"}</td>
      <td><strong>${h.score}/${h.total}</strong> <span class="muted">(${pct}%)</span></td>
      <td class="muted">${new Date(h.date).toLocaleString()}</td></tr>`;
  }

  function labCard(l) {
    const qs = byLab(l.id);
    const m = Store.mastery(qs);
    return `
      <a class="card" href="#/lab/${l.id}">
        <div class="card-head"><span class="pill">Lab ${l.num}</span><span class="muted small">${esc(l.week)} · Module ${l.module}</span></div>
        <h3>${esc(l.title)}</h3>
        <p class="muted small">${qs.length} questions · ${m.seen} attempted</p>
        ${pctBar(m.pct, `Lab ${l.num} mastery`)}
        <p class="small mastery">${m.pct}% mastered</p>
      </a>`;
  }

  function moduleCard(mod) {
    const qs = byModule(mod.id);
    const m = Store.mastery(qs);
    if (!mod.available) {
      return `<div class="card disabled" aria-disabled="true">
        <div class="card-head"><span class="pill ghost">${esc(mod.title)}</span></div>
        <h3>${esc(mod.subtitle)}</h3>
        <p class="muted small">${esc(mod.note)}</p></div>`;
    }
    return `
      <a class="card" href="#/module/${mod.id}">
        <div class="card-head"><span class="pill">${esc(mod.title)}</span></div>
        <h3>${esc(mod.subtitle)}</h3>
        <p class="muted small">${qs.length} questions · ${m.seen} attempted</p>
        ${pctBar(m.pct, `${mod.title} mastery`)}
        <p class="small mastery">${m.pct}% mastered</p>
      </a>`;
  }

  function viewLabs() {
    return `<h1>Laboratory exercises</h1>
      <p class="muted">Each lab has questions on roles, commands, command functions, syntax, procedure, concepts and troubleshooting. Labs 2–6 are covered. The Lab 1 worksheets haven't been provided yet.</p>
      <div class="grid">${LABS.map(labCard).join("")}</div>`;
  }

  function viewModules() {
    return `<h1>Modules</h1>
      <p class="muted">Module quizzes pull the lab questions mapped to each module's topics. Modules 5 and 6 appear once their materials are added.</p>
      <div class="grid">${MODULES.map(moduleCard).join("")}</div>`;
  }

  function categoryRows(qs, scope) {
    return Object.entries(CATEGORIES).map(([key, label]) => {
      const sub = qs.filter((q) => q.cat === key);
      if (!sub.length) return "";
      const m = Store.mastery(sub);
      return `<div class="cat-row">
        <div class="cat-info"><strong>${esc(label)}</strong><span class="muted small">${sub.length} questions · ${m.pct}% mastered</span>${pctBar(m.pct, label)}</div>
        <button class="btn sm" data-act="cat" data-scope="${scope}" data-cat="${key}">Practise</button>
      </div>`;
    }).join("");
  }

  function viewLab(id, tab) {
    const l = labById[id];
    if (!l) return viewNotFound();
    const qs = byLab(id);
    const m = Store.mastery(qs);
    const wrong = Store.get().wrong.filter((w) => w.startsWith(id + "-")).length;

    const header = `
      <a class="back" href="#/labs">← All labs</a>
      <p class="eyebrow">Laboratory Exercise ${l.num} · ${esc(l.week)} · ${l.points} pts</p>
      <h1>${esc(l.title)}</h1>
      <p class="muted">${esc(l.topic)}<br>${esc(l.platform)}</p>
      <div class="tabs" role="tablist">
        <a role="tab" href="#/lab/${id}" class="${tab !== "notes" ? "active" : ""}">Practice</a>
        <a role="tab" href="#/lab/${id}/notes" class="${tab === "notes" ? "active" : ""}">Study notes</a>
      </div>`;

    if (tab === "notes") {
      return `${header}<article class="notes"><p class="lead"><strong>Purpose:</strong> ${esc(l.purpose)}</p>${l.notes}</article>
        <div class="actions"><button class="btn primary" data-act="lab-all" data-lab="${id}">Practise all ${qs.length} questions</button></div>`;
    }

    return `${header}
      <div class="panel purpose"><strong>Why this lab matters:</strong> ${esc(l.purpose)}</div>
      <div class="stats">
        <div class="stat"><span class="num">${qs.length}</span><span>questions</span></div>
        <div class="stat"><span class="num">${m.seen}</span><span>attempted</span></div>
        <div class="stat"><span class="num">${m.pct}%</span><span>mastered</span></div>
        <div class="stat"><span class="num">${wrong}</span><span>to re-practise</span></div>
      </div>
      <div class="actions">
        <button class="btn primary" data-act="lab-all" data-lab="${id}">Practise all (${qs.length})</button>
        <button class="btn" data-act="lab-quick" data-lab="${id}">Quick 15</button>
        ${wrong ? `<button class="btn" data-act="lab-wrong" data-lab="${id}">Retry my mistakes (${wrong})</button>` : ""}
        <a class="btn ghost" href="#/lab/${id}/notes">Read study notes</a>
      </div>
      <h2 class="section-title">By category</h2>
      <div class="cat-list">${categoryRows(qs, "lab:" + id)}</div>`;
  }

  function viewModule(n) {
    const mod = MODULES.find((x) => x.id === n);
    if (!mod) return viewNotFound();
    if (!mod.available) {
      return `<a class="back" href="#/modules">← All modules</a><h1>${esc(mod.title)}</h1>
        <div class="panel">${esc(mod.note)}</div>`;
    }
    const qs = byModule(n);
    const m = Store.mastery(qs);
    const labs = [...new Set(qs.map((q) => q.lab))].sort();
    return `
      <a class="back" href="#/modules">← All modules</a>
      <p class="eyebrow">${esc(mod.title)}</p>
      <h1>${esc(mod.subtitle)}</h1>
      <p class="muted">${esc(mod.note)}</p>
      <div class="stats">
        <div class="stat"><span class="num">${qs.length}</span><span>questions</span></div>
        <div class="stat"><span class="num">${m.seen}</span><span>attempted</span></div>
        <div class="stat"><span class="num">${m.pct}%</span><span>mastered</span></div>
      </div>
      <div class="actions">
        <button class="btn primary" data-act="mod-all" data-mod="${n}">Practise all (${qs.length})</button>
        <button class="btn" data-act="mod-quick" data-mod="${n}">Quick 20</button>
      </div>
      <p class="small muted">Drawn from: ${labs.map((id) => `<a href="#/lab/${id}">${labName(id)}</a>`).join(", ")}</p>
      <h2 class="section-title">By category</h2>
      <div class="cat-list">${categoryRows(qs, "mod:" + n)}</div>`;
  }

  function viewExamSetup() {
    return `
      <h1>Mock examination</h1>
      <p class="muted">A full simulation across every lab and module question. Answers are hidden until you submit, there's a timer, and you can move between questions freely.</p>
      <form class="panel form" id="exam-form">
        <fieldset>
          <legend>Coverage</legend>
          ${LABS.map((l) => `<label class="check"><input type="checkbox" name="lab" value="${l.id}" checked> Lab ${l.num}: ${esc(l.title)} <span class="muted small">(${byLab(l.id).length})</span></label>`).join("")}
        </fieldset>
        <div class="row">
          <label>Number of questions
            <select name="count">
              <option value="30">30</option>
              <option value="50" selected>50</option>
              <option value="75">75</option>
              <option value="100">100</option>
              <option value="0">All available</option>
            </select>
          </label>
          <label>Time limit
            <select name="time">
              <option value="0">No limit</option>
              <option value="30">30 minutes</option>
              <option value="60" selected>60 minutes</option>
              <option value="90">90 minutes</option>
              <option value="120">120 minutes</option>
            </select>
          </label>
        </div>
        <p class="small muted">Questions are spread evenly across the selected labs, then shuffled along with their answer choices.</p>
        <button class="btn primary" type="submit">Begin exam</button>
      </form>`;
  }

  function viewMistakes() {
    const ids = Store.get().wrong;
    const qs = ALL.filter((q) => ids.includes(q.id));
    if (!qs.length) {
      return `<h1>Mistakes</h1><div class="panel">No mistakes to review yet. Any question you get wrong lands here until you answer it correctly.</div>
        <div class="actions"><a class="btn primary" href="#/labs">Practise a lab</a></div>`;
    }
    const groups = LABS.map((l) => ({ l, n: qs.filter((q) => q.lab === l.id).length })).filter((g) => g.n);
    return `<h1>Mistakes</h1>
      <p class="muted">${qs.length} question${qs.length === 1 ? "" : "s"} you last answered incorrectly. Answer one correctly and it leaves this list.</p>
      <div class="actions"><button class="btn primary" data-act="wrong-all">Practise all mistakes (${qs.length})</button></div>
      <div class="cat-list">${groups.map((g) => `<div class="cat-row"><div class="cat-info"><strong>Lab ${g.l.num}</strong><span class="muted small">${esc(g.l.title)} · ${g.n} to fix</span></div>
        <button class="btn sm" data-act="lab-wrong" data-lab="${g.l.id}">Practise</button></div>`).join("")}</div>`;
  }

  function viewProgress() {
    const st = Store.get();
    const rows = LABS.map((l) => {
      const qs = byLab(l.id);
      const m = Store.mastery(qs);
      const cats = Object.keys(CATEGORIES).map((c) => {
        const sub = qs.filter((q) => q.cat === c);
        return sub.length ? Store.mastery(sub).pct : null;
      });
      return `<tr><td><a href="#/lab/${l.id}">Lab ${l.num}</a></td><td>${m.seen}/${m.total}</td><td>${m.pct}%</td>
        ${cats.map((p) => `<td class="heat" data-v="${p === null ? "" : Math.round(p / 25)}">${p === null ? "—" : p + "%"}</td>`).join("")}</tr>`;
    }).join("");
    const total = Store.mastery(ALL);
    return `
      <h1>Progress</h1>
      <div class="stats">
        <div class="stat"><span class="num">${total.seen}/${total.total}</span><span>attempted</span></div>
        <div class="stat"><span class="num">${total.pct}%</span><span>mastered overall</span></div>
        <div class="stat"><span class="num">${st.history.length}</span><span>quizzes taken</span></div>
      </div>
      ${pctBar(total.pct, "Overall mastery")}
      <h2 class="section-title">Mastery by lab and category</h2>
      <div class="table-wrap"><table class="table heatmap">
        <thead><tr><th>Lab</th><th>Seen</th><th>Mastered</th>${Object.values(CATEGORIES).map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
        <tbody>${rows}</tbody></table></div>
      <h2 class="section-title">Quiz history</h2>
      ${st.history.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Quiz</th><th>Mode</th><th>Score</th><th>When</th></tr></thead>
        <tbody>${st.history.map(historyRow).join("")}</tbody></table></div>` : `<p class="muted">No quizzes taken yet.</p>`}
      <h2 class="section-title">Data</h2>
      <div class="actions">
        <button class="btn" data-act="export">Export progress (JSON)</button>
        <button class="btn danger" data-act="reset">Reset all progress</button>
      </div>`;
  }

  // ----- quiz -----
  function viewQuiz() {
    if (!session) return `<div class="panel">No active quiz. <a href="#/">Go to dashboard</a></div>`;
    if (session.finished) { location.hash = "#/results"; return ""; }
    const it = session.items[session.idx];
    const n = session.items.length;
    const exam = session.mode === "exam";
    const answered = it.picked !== null;
    const reveal = !exam && answered;
    const answeredCount = session.items.filter((x) => x.picked !== null).length;
    const correctSoFar = session.items.filter((x) => x.picked !== null && x.order[x.picked].correct).length;

    const choices = it.order.map((c, i) => {
      let cls = "choice";
      if (exam && it.picked === i) cls += " selected";
      if (reveal) {
        if (c.correct) cls += " correct";
        else if (it.picked === i) cls += " wrong";
        else cls += " dim";
      }
      return `<button class="${cls}" data-act="pick" data-i="${i}" ${reveal ? "disabled" : ""}>
        <span class="key">${"ABCD"[i]}</span><span class="txt">${esc(c.text)}</span>
        ${reveal && c.correct ? '<span class="mark" aria-label="correct">✓</span>' : ""}
        ${reveal && !c.correct && it.picked === i ? '<span class="mark" aria-label="incorrect">✗</span>' : ""}
      </button>`;
    }).join("");

    const correct = reveal && it.order[it.picked].correct;
    const feedback = reveal ? `
      <div class="feedback ${correct ? "ok" : "bad"}" role="status">
        <strong>${correct ? "Correct." : "Incorrect."}</strong>
        ${correct ? "" : `<span>The answer is: <em>${esc(it.order.find((c) => c.correct).text)}</em></span>`}
        <p>${fmt(it.q.exp)}</p>
        <p class="src">Source: ${esc(it.q.src)}</p>
      </div>` : "";

    const palette = exam ? `<div class="palette" aria-label="Question navigator">${session.items.map((x, i) =>
      `<button class="${i === session.idx ? "cur" : ""} ${x.picked !== null ? "done" : ""}" data-act="goto" data-i="${i}">${i + 1}</button>`).join("")}</div>` : "";

    const nav = exam ? `
      <div class="quiz-nav">
        <button class="btn" data-act="prev" ${session.idx === 0 ? "disabled" : ""}>← Previous</button>
        ${session.idx < n - 1 ? `<button class="btn primary" data-act="next">Next →</button>` : ""}
        <button class="btn ${session.idx === n - 1 ? "primary" : ""}" data-act="submit">Submit exam (${answeredCount}/${n})</button>
      </div>` : `
      <div class="quiz-nav">
        <button class="btn ghost" data-act="quit">End quiz</button>
        ${answered ? `<button class="btn primary" data-act="next">${session.idx < n - 1 ? "Next question →" : "See results"}</button>` : `<span class="muted small">Choose an answer (keys 1–4 or A–D)</span>`}
      </div>`;

    return `
      <div class="quiz">
        <div class="quiz-top">
          <div><p class="eyebrow">${esc(session.title)}</p>
            <p class="small muted">Question ${session.idx + 1} of ${n}${exam ? "" : ` · Score ${correctSoFar}/${answeredCount}`}</p></div>
          ${session.timeLimit ? `<div class="timer" id="timer">${fmtTime(Math.max(0, session.timeLimit - Math.round((Date.now() - session.startedAt) / 1000)))}</div>` : ""}
        </div>
        ${pctBar(Math.round(((session.idx + (answered ? 1 : 0)) / n) * 100), "Quiz progress")}
        <div class="q-meta"><span class="pill">${labName(it.q.lab)}</span><span class="pill ghost">${esc(CATEGORIES[it.q.cat])}</span></div>
        <h2 class="question">${fmt(it.q.q)}</h2>
        <div class="choices">${choices}</div>
        ${feedback}
        ${nav}
        ${palette}
      </div>`;
  }

  function viewResults() {
    if (!session || !session.finished) return `<div class="panel">No results yet. <a href="#/">Go to dashboard</a></div>`;
    const n = session.items.length;
    const pct = Math.round((session.score / n) * 100);
    const wrongItems = session.items.filter((it) => it.picked === null || !it.order[it.picked].correct);
    const cats = {};
    session.items.forEach((it) => {
      const c = it.q.cat;
      cats[c] = cats[c] || { t: 0, ok: 0 };
      cats[c].t++;
      if (it.picked !== null && it.order[it.picked].correct) cats[c].ok++;
    });
    const verdict = pct >= 90 ? "Excellent, you're exam-ready on this set." : pct >= 75 ? "Good work. Review the misses below." : pct >= 50 ? "Getting there. Re-read the study notes and retry your mistakes." : "Start with the study notes, then retry.";

    const review = session.items.map((it, i) => {
      const ok = it.picked !== null && it.order[it.picked].correct;
      const your = it.picked === null ? "(no answer)" : it.order[it.picked].text;
      const right = it.order.find((c) => c.correct).text;
      return `<details class="review ${ok ? "ok" : "bad"}" ${ok ? "" : "open"}>
        <summary><span class="mark">${ok ? "✓" : "✗"}</span> ${i + 1}. ${fmt(it.q.q)}</summary>
        <div class="review-body">
          ${ok ? "" : `<p><strong>Your answer:</strong> ${esc(your)}</p>`}
          <p><strong>Correct answer:</strong> ${esc(right)}</p>
          <p>${fmt(it.q.exp)}</p>
          <p class="src">${labName(it.q.lab)} · ${esc(CATEGORIES[it.q.cat])} · ${esc(it.q.src)}</p>
        </div></details>`;
    }).join("");

    return `
      <p class="eyebrow">${esc(session.title)} · ${session.mode === "exam" ? "Exam" : "Practice"} results</p>
      <section class="result-hero">
        <div class="score-ring" style="--p:${pct}"><span>${pct}%</span></div>
        <div>
          <h1>${session.score} / ${n} correct</h1>
          <p class="muted">${verdict}</p>
          <p class="small muted">Time: ${fmtTime(session.elapsed)}</p>
        </div>
      </section>
      <div class="actions">
        <button class="btn primary" data-act="retry">Retake (reshuffled)</button>
        ${wrongItems.length ? `<button class="btn" data-act="retry-wrong">Retry the ${wrongItems.length} missed</button>` : ""}
        <a class="btn ghost" href="${session.back}">Back</a>
      </div>
      <h2 class="section-title">By category</h2>
      <div class="cat-list">${Object.entries(cats).map(([c, v]) => {
        const p = Math.round((v.ok / v.t) * 100);
        return `<div class="cat-row"><div class="cat-info"><strong>${esc(CATEGORIES[c])}</strong><span class="muted small">${v.ok}/${v.t} correct</span>${pctBar(p, CATEGORIES[c])}</div></div>`;
      }).join("")}</div>
      <h2 class="section-title">Answer review</h2>
      <div class="review-list">${review}</div>`;
  }

  function viewNotFound() {
    return `<h1>Not found</h1><p><a href="#/">Back to dashboard</a></p>`;
  }

  // ---------- router ----------
  function route() {
    const h = location.hash.replace(/^#\/?/, "");
    const parts = h.split("/").filter(Boolean);
    const [a, b, c] = parts;
    let nav = a || "home";
    let html;
    if (!a) html = viewDashboard();
    else if (a === "labs") html = viewLabs();
    else if (a === "lab") { html = viewLab(b, c); nav = "labs"; }
    else if (a === "modules") html = viewModules();
    else if (a === "module") { html = viewModule(Number(b)); nav = "modules"; }
    else if (a === "exam") html = viewExamSetup();
    else if (a === "mistakes") html = viewMistakes();
    else if (a === "progress") html = viewProgress();
    else if (a === "quiz") { html = viewQuiz(); nav = ""; }
    else if (a === "results") { html = viewResults(); nav = ""; }
    else html = viewNotFound();
    return { html, nav };
  }

  function render() {
    const { html, nav } = route();
    $app.innerHTML = html;
    document.querySelectorAll(".nav a").forEach((el) => el.classList.toggle("active", el.dataset.nav === nav));
    document.querySelector(".nav").classList.remove("open");
    if (location.hash === "#/quiz" && session && session.timeLimit && !session.finished) startTimer();
  }

  function startTimer() {
    clearInterval(timerHandle);
    timerHandle = setInterval(() => {
      if (!session || session.finished) return clearInterval(timerHandle);
      const left = session.timeLimit - Math.round((Date.now() - session.startedAt) / 1000);
      const el = document.getElementById("timer");
      if (el) { el.textContent = fmtTime(Math.max(0, left)); el.classList.toggle("low", left <= 300); }
      if (left <= 0) { alert("Time is up! Your exam will be submitted."); finishSession(); }
    }, 1000);
  }

  // ---------- actions ----------
  function scopeQuestions(scope) {
    const [kind, val] = scope.split(":");
    return kind === "lab" ? byLab(val) : byModule(Number(val));
  }

  function pickAnswer(i) {
    if (!session || session.finished) return;
    const it = session.items[session.idx];
    if (session.mode === "exam") { it.picked = i; render(); return; }
    if (it.picked !== null) return;
    it.picked = i;
    Store.record(it.q.id, it.order[i].correct);
    render();
    const fb = document.querySelector(".feedback");
    if (fb) fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function next() {
    if (!session) return;
    if (session.idx < session.items.length - 1) { session.idx++; render(); window.scrollTo(0, 0); }
    else if (session.mode !== "exam") finishSession();
  }

  function examSample(labIds, count) {
    const pools = labIds.map((id) => shuffle(byLab(id)));
    const total = pools.reduce((s, p) => s + p.length, 0);
    if (!count || count >= total) return pools.flat();
    // Round-robin across labs for balanced coverage.
    const out = [];
    let i = 0;
    while (out.length < count) {
      const p = pools[i % pools.length];
      if (p.length) out.push(p.pop());
      i++;
    }
    return out;
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]");
    if (!t) return;
    const act = t.dataset.act;
    switch (act) {
      case "pick": pickAnswer(Number(t.dataset.i)); break;
      case "next": next(); break;
      case "prev": if (session.idx > 0) { session.idx--; render(); } break;
      case "goto": session.idx = Number(t.dataset.i); render(); break;
      case "submit": {
        const un = session.items.filter((x) => x.picked === null).length;
        if (!un || confirm(`${un} question(s) unanswered. Submit anyway?`)) finishSession();
        break;
      }
      case "quit": if (confirm("End this quiz now? Answered questions are already saved.")) finishSession(); break;
      case "quick": startSession({ title: "Quick 20 · All labs", questions: shuffle(ALL).slice(0, 20) }); break;
      case "lab-all": { const id = t.dataset.lab; startSession({ title: `${labName(id)} · All questions`, questions: byLab(id), back: `#/lab/${id}` }); break; }
      case "lab-quick": { const id = t.dataset.lab; startSession({ title: `${labName(id)} · Quick 15`, questions: shuffle(byLab(id)).slice(0, 15), back: `#/lab/${id}` }); break; }
      case "lab-wrong": {
        const id = t.dataset.lab, w = Store.get().wrong;
        startSession({ title: `${labName(id)} · Mistakes`, questions: byLab(id).filter((q) => w.includes(q.id)), back: `#/lab/${id}` });
        break;
      }
      case "wrong-all": { const w = Store.get().wrong; startSession({ title: "All mistakes", questions: ALL.filter((q) => w.includes(q.id)), back: "#/mistakes" }); break; }
      case "mod-all": { const n = Number(t.dataset.mod); startSession({ title: `Module ${n} · All questions`, questions: byModule(n), back: `#/module/${n}` }); break; }
      case "mod-quick": { const n = Number(t.dataset.mod); startSession({ title: `Module ${n} · Quick 20`, questions: shuffle(byModule(n)).slice(0, 20), back: `#/module/${n}` }); break; }
      case "cat": {
        const qs = scopeQuestions(t.dataset.scope).filter((q) => q.cat === t.dataset.cat);
        const [kind, val] = t.dataset.scope.split(":");
        const name = kind === "lab" ? labName(val) : `Module ${val}`;
        startSession({ title: `${name} · ${CATEGORIES[t.dataset.cat]}`, questions: qs, back: kind === "lab" ? `#/lab/${val}` : `#/module/${val}` });
        break;
      }
      case "retry": startSession({ title: session.title, questions: session.source, mode: session.mode, timeLimitMin: session.timeLimit / 60, back: session.back }); break;
      case "retry-wrong": {
        const qs = session.items.filter((it) => it.picked === null || !it.order[it.picked].correct).map((it) => it.q);
        startSession({ title: `${session.title} · Missed`, questions: qs, back: session.back });
        break;
      }
      case "export": {
        const blob = new Blob([Store.export()], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "itp141-progress.json";
        a.click();
        URL.revokeObjectURL(a.href);
        break;
      }
      case "reset": if (confirm("Erase all saved progress and history?")) { Store.reset(); render(); } break;
    }
  });

  document.addEventListener("submit", (e) => {
    if (e.target.id !== "exam-form") return;
    e.preventDefault();
    const f = new FormData(e.target);
    const labs = f.getAll("lab");
    if (!labs.length) { alert("Select at least one lab."); return; }
    const count = Number(f.get("count"));
    const time = Number(f.get("time"));
    const qs = examSample(labs, count);
    startSession({ title: `Mock exam · ${qs.length} questions`, questions: qs, mode: "exam", timeLimitMin: time, back: "#/exam" });
  });

  document.addEventListener("keydown", (e) => {
    if (location.hash !== "#/quiz" || !session || session.finished) return;
    if (e.target.matches("input, select, textarea")) return;
    const k = e.key.toLowerCase();
    const map = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };
    if (k in map) { pickAnswer(map[k]); e.preventDefault(); }
    else if (k === "enter" || k === "arrowright") {
      const it = session.items[session.idx];
      if (session.mode === "exam" || it.picked !== null) { next(); e.preventDefault(); }
    } else if (k === "arrowleft" && session.mode === "exam" && session.idx > 0) { session.idx--; render(); }
  });

  // nav + theme
  document.querySelector(".nav-toggle").addEventListener("click", (e) => {
    const nav = document.querySelector(".nav");
    nav.classList.toggle("open");
    e.currentTarget.setAttribute("aria-expanded", nav.classList.contains("open"));
  });
  const applyTheme = (t) => document.documentElement.setAttribute("data-theme", t);
  applyTheme(Store.get().theme);
  document.querySelector(".theme-toggle").addEventListener("click", () => {
    const t = Store.get().theme === "dark" ? "light" : "dark";
    Store.setTheme(t);
    applyTheme(t);
  });

  window.addEventListener("hashchange", render);
  window.addEventListener("beforeunload", (e) => {
    if (session && !session.finished && session.mode === "exam") { e.preventDefault(); e.returnValue = ""; }
  });
  render();
})();
