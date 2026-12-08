/* ITP 141 Reviewer — single-page app (no build step, no backend). */
(function () {
  "use strict";

  const $app = document.getElementById("app");
  const ALL = QB.questions;
  // Question sources: the lab worksheets plus the module handouts.
  const SOURCES = [...LABS, ...(window.HANDOUTS || [])];
  const labById = Object.fromEntries(SOURCES.map((l) => [l.id, l]));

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
  const labName = (id) => (labById[id].handout ? `Module ${labById[id].num} handout` : `Lab ${labById[id].num}`);
  /** Where a source lives: a lab page, or a module page for handout questions. */
  const srcHref = (id) => (labById[id].handout ? `#/module/${labById[id].module}` : `#/lab/${id}`);
  const daysToExam = () => {
    const exam = new Date(COURSE.exam.date + "T00:00:00");
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((exam - today) / 86400000);
  };
  const fmtTime = (sec) => {
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const mm = String(m).padStart(2, "0"), ss = String(s).padStart(2, "0");
    return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  };

  // ---------- question formats ----------
  const typeName = (t) => QTYPES[t] || t;
  const filled = (v) => String(v || "").trim().length > 0;
  const isChoice = (q) => q.t === "mc" || q.t === "tf";

  function buildItem(q) {
    const it = { q, done: false, res: null, resp: "" };
    if (q.t === "mc") { it.order = shuffle(q.choices.map((text, i) => ({ text, correct: i === 0 }))); it.picked = null; }
    else if (q.t === "tf") { it.order = ["True", "False"].map((text) => ({ text, correct: text === q.choices[0] })); it.picked = null; }
    else if (q.t === "enum") it.resp = Array(q.need || q.items.length).fill("");
    else if (q.t === "match") {
      it.left = shuffle(q.pairs.map((_, i) => i));
      it.rights = shuffle([...new Set(q.pairs.map((p) => p[1]))]);
      it.resp = Array(q.pairs.length).fill("");
    }
    return it;
  }

  function answered(it) {
    if (isChoice(it.q)) return it.picked !== null;
    if (Array.isArray(it.resp)) return it.resp.some(filled);
    return filled(it.resp);
  }

  function grade(it) {
    const q = it.q;
    let r;
    switch (q.t) {
      case "mc": case "tf": r = { ok: it.picked !== null && it.order[it.picked].correct }; break;
      case "enum": r = Check.enumerate(q, it.resp); break;
      case "match": r = Check.match(q, it.resp); break;
      case "ident": r = Check.ident(q, it.resp); break;
      case "type": r = Check.typing(q, it.resp); break;
      case "short": r = Check.short(q, it.resp); break;
    }
    it.res = r;
    return r;
  }

  const isOk = (it) => !!(it.res && it.res.ok);

  // ---------- session ----------
  let session = null;
  let timerHandle = null;

  function buildItems(questions) {
    return shuffle(questions).map(buildItem);
  }

  function startSession({ title, questions, mode = "practice", timeLimitMin = 0, back = "#/", keepOrder = false }) {
    if (!questions.length) return;
    clearInterval(timerHandle);
    session = {
      title, mode, back,
      items: keepOrder ? questions.map(buildItem) : buildItems(questions),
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
    // In exam mode, answers are graded and recorded only on submit.
    if (session.mode === "exam") {
      session.items.forEach((it) => { grade(it); it.done = true; Store.record(it.q.id, isOk(it)); });
    }
    const score = session.items.filter(isOk).length;
    session.score = score;
    if (session.final) FINAL.clear();
    Store.addHistory({
      date: new Date().toISOString(),
      title: session.title,
      mode: session.final ? "final" : session.mode,
      score,
      total: session.items.length,
      elapsed: session.elapsed,
    });
    if (location.hash === "#/results") render();
    else location.hash = "#/results";
  }

  /**
   * Balanced sample: round-robin across labs, and within each lab round-robin across
   * question formats, so every format shows up in quick quizzes and mock exams.
   */
  function mixedSample(questions, count, types) {
    const allowed = types && types.length ? questions.filter((q) => types.includes(q.t)) : questions.slice();
    const labs = [...new Set(allowed.map((q) => q.lab))];
    const perLab = labs.map((lab) => {
      const byType = Object.keys(QTYPES).map((t) => shuffle(allowed.filter((q) => q.lab === lab && q.t === t))).filter((p) => p.length);
      const out = [];
      let i = 0;
      while (byType.some((p) => p.length)) {
        const p = byType[i % byType.length];
        if (p.length) out.push(p.pop());
        i++;
      }
      return out;
    });
    const total = allowed.length;
    const want = !count || count >= total ? total : count;
    const out = [];
    let i = 0;
    while (out.length < want) {
      const p = perLab[i % perLab.length];
      if (p.length) out.push(p.shift());
      i++;
    }
    return shuffle(out);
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

      <p class="formats">${Object.entries(QTYPES).map(([t, label]) => `<button class="pill ghost" data-act="qtype" data-scope="all:" data-t="${t}" title="Practise ${esc(label)} questions">${esc(label)} · ${ALL.filter((q) => q.t === t).length}</button>`).join("")}</p>

      <section class="actions">
        <a class="btn primary" href="#/final">Final mock exam · 80 items · 2 h</a>
        <a class="btn" href="#/exam">Custom mock exam</a>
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
    return `<tr><td>${esc(h.title)}</td><td>${h.mode === "final" ? "Final mock" : h.mode === "exam" ? "Exam" : "Practice"}</td>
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
        <div class="card-head"><span class="pill">${esc(mod.title)}</span><span class="muted small">${esc(mod.weeks || "")}</span></div>
        <h3>${esc(mod.subtitle)}</h3>
        <p class="muted small">${qs.length} questions · ${m.seen} attempted${mod.notes ? " · study notes" : ""}</p>
        ${pctBar(m.pct, `${mod.title} mastery`)}
        <p class="small mastery">${m.pct}% mastered</p>
      </a>`;
  }

  function viewLabs() {
    return `<h1>Laboratory exercises</h1>
      <p class="muted">Each lab has questions on roles, commands, command functions, syntax, procedure, concepts and troubleshooting, in six formats: multiple choice, enumeration, identification, typing, matching and short answer. Labs 2–6 are covered. The Lab 1, 7 and 8 worksheets haven't been provided yet.</p>
      <div class="grid">${LABS.map(labCard).join("")}</div>`;
  }

  function viewModules() {
    return `<h1>Modules</h1>
      <p class="muted">Each module has study notes condensed from its handout, plus questions from the handout and from the labs mapped to it. The Module 1 handout hasn't been provided, so Module 1 covers only the Module 1 tools the labs use.</p>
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
    if (l.handout) return viewModule(l.module, tab);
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
        <button class="btn" data-act="lab-quick" data-lab="${id}">Quick 15 (mixed formats)</button>
        ${wrong ? `<button class="btn" data-act="lab-wrong" data-lab="${id}">Retry my mistakes (${wrong})</button>` : ""}
        <a class="btn ghost" href="#/lab/${id}/notes">Read study notes</a>
      </div>
      <div class="two-col">
        <div><h2 class="section-title">By question type</h2>
          <div class="cat-list">${typeRows(qs, "lab:" + id)}</div></div>
        <div><h2 class="section-title">By category</h2>
          <div class="cat-list">${categoryRows(qs, "lab:" + id)}</div></div>
      </div>`;
  }

  function viewModule(n, tab) {
    const mod = MODULES.find((x) => x.id === n);
    if (!mod) return viewNotFound();
    if (!mod.available) {
      return `<a class="back" href="#/modules">← All modules</a><h1>${esc(mod.title)}</h1>
        <div class="panel">${esc(mod.note)}</div>`;
    }
    const qs = byModule(n);
    const m = Store.mastery(qs);
    const srcs = [...new Set(qs.map((q) => q.lab))].sort((a, b) => (labById[b].handout ? 1 : 0) - (labById[a].handout ? 1 : 0) || a.localeCompare(b));
    const hasNotes = !!mod.notes;
    const header = `
      <a class="back" href="#/modules">← All modules</a>
      <p class="eyebrow">${esc(mod.title)}${mod.weeks ? ` · ${esc(mod.weeks)}` : ""}${mod.labs ? ` · ${esc(mod.labs)}` : ""}</p>
      <h1>${esc(mod.subtitle)}</h1>
      <p class="muted">${esc(mod.note)}</p>
      ${hasNotes ? `<div class="tabs" role="tablist">
        <a role="tab" href="#/module/${n}" class="${tab !== "notes" ? "active" : ""}">Practice</a>
        <a role="tab" href="#/module/${n}/notes" class="${tab === "notes" ? "active" : ""}">Study notes</a>
      </div>` : ""}`;

    if (tab === "notes" && hasNotes) {
      return `${header}<article class="notes">${mod.notes}</article>
        <div class="actions"><button class="btn primary" data-act="mod-all" data-mod="${n}">Practise all ${qs.length} questions</button>
        ${labById["mod" + n] ? `<button class="btn" data-act="lab-all" data-lab="mod${n}">Handout questions only (${byLab("mod" + n).length})</button>` : ""}</div>`;
    }

    return `${header}
      <div class="stats">
        <div class="stat"><span class="num">${qs.length}</span><span>questions</span></div>
        <div class="stat"><span class="num">${m.seen}</span><span>attempted</span></div>
        <div class="stat"><span class="num">${m.pct}%</span><span>mastered</span></div>
      </div>
      <div class="actions">
        <button class="btn primary" data-act="mod-all" data-mod="${n}">Practise all (${qs.length})</button>
        <button class="btn" data-act="mod-quick" data-mod="${n}">Quick 20 (mixed formats)</button>
        ${labById["mod" + n] ? `<button class="btn" data-act="lab-all" data-lab="mod${n}">Handout questions only (${byLab("mod" + n).length})</button>` : ""}
        ${hasNotes ? `<a class="btn ghost" href="#/module/${n}/notes">Read study notes</a>` : ""}
      </div>
      <p class="small muted">Drawn from: ${srcs.map((id) => labById[id].handout ? `the ${esc(mod.title)} handout (${byLab(id).length})` : `<a href="#/lab/${id}">${labName(id)}</a> (${qs.filter((q) => q.lab === id).length})`).join(", ")}</p>
      <div class="two-col">
        <div><h2 class="section-title">By question type</h2>
          <div class="cat-list">${typeRows(qs, "mod:" + n)}</div></div>
        <div><h2 class="section-title">By category</h2>
          <div class="cat-list">${categoryRows(qs, "mod:" + n)}</div></div>
      </div>`;
  }

  function viewExamSetup() {
    return `
      <h1>Custom mock examination</h1>
      <div class="panel final-callout"><strong>Preparing for December 10?</strong> Take the <a href="#/final">Final Mock Examination</a>: 80 items, 2 hours, Multiple Choice (A–E), True or False and Matching Type, covering Modules 1–6 and every lab. Use this page to build your own shorter practice exams.</div>
      <p class="muted">A full simulation across every lab and module handout, mixing all six question formats. Answers are hidden until you submit, there's a timer, and you can move between questions freely.</p>
      <form class="panel form" id="exam-form">
        <fieldset>
          <legend>Coverage</legend>
          ${LABS.map((l) => `<label class="check"><input type="checkbox" name="lab" value="${l.id}" checked> Lab ${l.num}: ${esc(l.title)} <span class="muted small">(${byLab(l.id).length})</span></label>`).join("")}
          ${(window.HANDOUTS || []).map((h) => `<label class="check"><input type="checkbox" name="lab" value="${h.id}" checked> Module ${h.num} handout: ${esc(h.title)} <span class="muted small">(${byLab(h.id).length})</span></label>`).join("")}
        </fieldset>
        <fieldset>
          <legend>Question types</legend>
          <div class="check-grid">${Object.entries(QTYPES).map(([t, label]) => `<label class="check"><input type="checkbox" name="qtype" value="${t}" checked> ${esc(label)} <span class="muted small">(${ALL.filter((q) => q.t === t).length})</span></label>`).join("")}</div>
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
        <p class="small muted">Questions are spread evenly across the selected labs, handouts and question types, then shuffled. Typed, enumeration, matching and short answers are checked automatically when you submit.</p>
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
    const groups = SOURCES.map((l) => ({ l, n: qs.filter((q) => q.lab === l.id).length })).filter((g) => g.n);
    return `<h1>Mistakes</h1>
      <p class="muted">${qs.length} question${qs.length === 1 ? "" : "s"} you last answered incorrectly. Answer one correctly and it leaves this list.</p>
      <div class="actions"><button class="btn primary" data-act="wrong-all">Practise all mistakes (${qs.length})</button></div>
      <div class="cat-list">${groups.map((g) => `<div class="cat-row"><div class="cat-info"><strong>${labName(g.l.id)}</strong><span class="muted small">${esc(g.l.title)} · ${g.n} to fix</span></div>
        <button class="btn sm" data-act="lab-wrong" data-lab="${g.l.id}">Practise</button></div>`).join("")}</div>`;
  }

  function viewProgress() {
    const st = Store.get();
    const rows = SOURCES.map((l) => {
      const qs = byLab(l.id);
      const m = Store.mastery(qs);
      const cats = Object.keys(CATEGORIES).map((c) => {
        const sub = qs.filter((q) => q.cat === c);
        return sub.length ? Store.mastery(sub).pct : null;
      });
      return `<tr><td><a href="${srcHref(l.id)}">${labName(l.id)}</a></td><td>${m.seen}/${m.total}</td><td>${m.pct}%</td>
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
      <h2 class="section-title">Mastery by lab, handout and category</h2>
      <div class="table-wrap"><table class="table heatmap">
        <thead><tr><th>Source</th><th>Seen</th><th>Mastered</th>${Object.values(CATEGORIES).map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
        <tbody>${rows}</tbody></table></div>
      <h2 class="section-title">Mastery by question type</h2>
      <div class="cat-list">${typeRows(ALL, "all:")}</div>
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
  const markOf = (ok) => (ok ? '<span class="mark" aria-label="correct">✓</span>' : '<span class="mark" aria-label="incorrect">✗</span>');

  /** The input area for the current item. `reveal` shows the graded state. */
  function answerArea(it, reveal, exam) {
    const q = it.q;
    const dis = reveal ? "disabled" : "";
    switch (q.t) {
      case "mc": case "tf":
        return `<div class="choices ${q.t === "tf" ? "tf" : ""}">${it.order.map((c, i) => {
          let cls = "choice";
          if (exam && it.picked === i) cls += " selected";
          if (reveal) {
            if (c.correct) cls += " correct";
            else if (it.picked === i) cls += " wrong";
            else cls += " dim";
          }
          return `<button class="${cls}" data-act="pick" data-i="${i}" ${dis}>
            <span class="key">${"ABCDE"[i]}</span><span class="txt">${esc(c.text)}</span>
            ${reveal && c.correct ? markOf(true) : ""}${reveal && !c.correct && it.picked === i ? markOf(false) : ""}
          </button>`;
        }).join("")}</div>`;
      case "ident":
        return `<label class="answer-label" for="ans">Your answer</label>
          <input id="ans" class="answer-input ${reveal ? (isOk(it) ? "is-ok" : "is-bad") : ""}" data-resp="text" value="${esc(it.resp)}" placeholder="Type the term, command or concept" autocomplete="off" autocapitalize="off" spellcheck="false" ${dis}>`;
      case "type":
        return `<label class="answer-label" for="ans">Type it exactly${q.ci ? " (not case-sensitive)" : " (case-sensitive)"}</label>
          <div class="prompt-wrap"><span class="prompt" aria-hidden="true">${q.ci ? "PS&gt;" : "$"}</span>
          <input id="ans" class="answer-input mono ${reveal ? (isOk(it) ? "is-ok" : "is-bad") : ""}" data-resp="text" value="${esc(it.resp)}" placeholder="command" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${dis}></div>`;
      case "short":
        return `<label class="answer-label" for="ans">Your answer (a few sentences)</label>
          <textarea id="ans" class="answer-input" data-resp="text" rows="4" placeholder="Explain in your own words" ${dis}>${esc(it.resp)}</textarea>
          ${reveal ? "" : `<p class="small muted">Checked for the key points; wording can vary. Ctrl+Enter to check.</p>`}`;
      case "enum": {
        const hits = reveal && it.res ? it.res.hits : [];
        return `<p class="answer-label">${q.ordered ? "In order" : "Any order"} · ${it.resp.length} answer${it.resp.length === 1 ? "" : "s"}</p>
          <ol class="enum-list">${it.resp.map((v, i) => `<li>
            <input class="answer-input ${reveal ? (hits[i] >= 0 ? "is-ok" : "is-bad") : ""}" data-resp="enum" data-i="${i}" value="${esc(v)}" aria-label="Answer ${i + 1}" autocomplete="off" autocapitalize="off" spellcheck="false" ${dis}>
            ${reveal ? markOf(hits[i] >= 0) : ""}</li>`).join("")}</ol>`;
      }
      case "match": {
        const rows = reveal && it.res ? it.res.rows : [];
        return `<p class="answer-label">Choose the match for each item</p>
          <div class="match-list">${it.left.map((pi) => `<div class="match-row ${reveal ? (rows[pi] ? "is-ok" : "is-bad") : ""}">
            <div class="match-left">${fmt(q.pairs[pi][0])}</div>
            <select data-resp="match" data-i="${pi}" aria-label="Match for ${esc(q.pairs[pi][0])}" ${dis}>
              <option value="">Choose…</option>
              ${it.rights.map((r) => `<option ${it.resp[pi] === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
            </select>
            ${reveal ? markOf(rows[pi]) : ""}</div>`).join("")}</div>`;
      }
    }
    return "";
  }

  /** What the correct answer is, plus any partial-credit detail. */
  function solutionHtml(it) {
    const q = it.q, r = it.res || {};
    switch (q.t) {
      case "mc": case "tf": return `<p><strong>Answer:</strong> ${esc(it.order.find((c) => c.correct).text)}</p>`;
      case "ident": {
        const also = q.a.slice(1, 4);
        return `<p><strong>Answer:</strong> ${esc(q.a[0])}${also.length ? ` <span class="muted small">(also accepted: ${also.map(esc).join(", ")})</span>` : ""}</p>`;
      }
      case "type": return `${r.hint ? `<p class="hint">${esc(r.hint)}</p>` : ""}<p><strong>Answer:</strong></p><pre><code>${esc(q.a[0])}</code></pre>${q.a.length > 1 ? `<p class="small muted">Also accepted: ${q.a.slice(1).map((x) => `<code>${esc(x)}</code>`).join(" ")}</p>` : ""}`;
      case "enum": {
        const got = new Set((r.hits || []).filter((h) => h >= 0));
        return `<p><strong>${r.count || 0} of ${r.need} required</strong>${q.ordered ? " (order matters)" : ""}:</p>
          <ol class="key-list">${q.items.map((g, i) => `<li class="${got.has(i) ? "hit" : "miss"}">${got.has(i) ? "✓" : "○"} ${esc(g[0])}</li>`).join("")}</ol>`;
      }
      case "match": return `<p><strong>${r.count || 0} of ${q.pairs.length} pairs correct:</strong></p>
          <ul class="key-list">${q.pairs.map((p, i) => `<li class="${r.rows && r.rows[i] ? "hit" : "miss"}">${r.rows && r.rows[i] ? "✓" : "○"} ${fmt(p[0])} → ${esc(p[1])}</li>`).join("")}</ul>`;
      case "short": return `<p><strong>Key points: ${r.count || 0} of ${q.keys.length} covered</strong> (${r.need} needed)</p>
          <ul class="key-list">${q.keys.map((k, i) => `<li class="${r.hits && r.hits[i] ? "hit" : "miss"}">${r.hits && r.hits[i] ? "✓" : "○"} ${esc(k.k)}</li>`).join("")}</ul>
          <p><strong>Model answer:</strong> ${esc(q.model)}</p>`;
    }
    return "";
  }

  function verdictLabel(it) {
    if (isOk(it)) return "Correct.";
    const r = it.res || {};
    if (["enum", "match", "short"].includes(it.q.t) && r.count > 0) return "Partially correct.";
    return answered(it) ? "Incorrect." : "No answer.";
  }

  function yourAnswerText(it) {
    const q = it.q;
    if (!answered(it)) return "(no answer)";
    if (isChoice(q)) return it.order[it.picked].text;
    if (q.t === "enum") return it.resp.filter(filled).join(" · ");
    if (q.t === "match") return q.pairs.map((p, i) => `${p[0].replace(/\{\{|\}\}/g, "")} → ${it.resp[i] || "—"}`).join(" · ");
    return it.resp;
  }

  function viewQuiz() {
    if (!session) return `<div class="panel">No active quiz. <a href="#/">Go to dashboard</a></div>`;
    if (session.finished) { location.hash = "#/results"; return ""; }
    if (session.final) return viewFinalQuestion();
    const it = session.items[session.idx];
    const n = session.items.length;
    const exam = session.mode === "exam";
    const reveal = !exam && it.done;
    const answeredCount = session.items.filter(exam ? answered : (x) => x.done).length;
    const correctSoFar = session.items.filter((x) => x.done && isOk(x)).length;
    const isMc = isChoice(it.q);

    const feedback = reveal ? `
      <div class="feedback ${isOk(it) ? "ok" : "bad"}" role="status">
        <strong>${verdictLabel(it)}</strong>
        ${isOk(it) && isMc ? "" : solutionHtml(it)}
        <p>${fmt(it.q.exp)}</p>
        <p class="src">Source: ${esc(it.q.src)}</p>
      </div>` : "";

    const palette = exam ? `<div class="palette" aria-label="Question navigator">${session.items.map((x, i) =>
      `<button class="${i === session.idx ? "cur" : ""} ${answered(x) ? "done" : ""}" data-act="goto" data-i="${i}" title="${esc(typeName(x.q.t))}">${i + 1}</button>`).join("")}</div>` : "";

    let practiceAction;
    if (it.done) practiceAction = `<button class="btn primary" data-act="next">${session.idx < n - 1 ? "Next question →" : "See results"}</button>`;
    else if (isMc) practiceAction = `<span class="muted small">Choose an answer (keys 1–4 or A–D)</span>`;
    else practiceAction = `<span class="btn-group"><button class="btn ghost" data-act="reveal">Show answer</button><button class="btn primary" data-act="check">Check answer</button></span>`;

    const nav = exam ? `
      <div class="quiz-nav">
        <button class="btn" data-act="prev" ${session.idx === 0 ? "disabled" : ""}>← Previous</button>
        ${session.idx < n - 1 ? `<button class="btn primary" data-act="next">Next →</button>` : ""}
        <button class="btn ${session.idx === n - 1 ? "primary" : ""}" data-act="submit" id="submit-btn">Submit exam (${answeredCount}/${n})</button>
      </div>` : `
      <div class="quiz-nav">
        <button class="btn ghost" data-act="quit">End quiz</button>
        ${practiceAction}
      </div>`;

    return `
      <div class="quiz">
        <div class="quiz-top">
          <div><p class="eyebrow">${esc(session.title)}</p>
            <p class="small muted">Question ${session.idx + 1} of ${n}${exam ? "" : ` · Score ${correctSoFar}/${answeredCount}`}</p></div>
          ${session.timeLimit ? `<div class="timer" id="timer">${fmtTime(Math.max(0, session.timeLimit - Math.round((Date.now() - session.startedAt) / 1000)))}</div>` : ""}
        </div>
        ${pctBar(Math.round(((session.idx + (it.done ? 1 : 0)) / n) * 100), "Quiz progress")}
        <div class="q-meta"><span class="pill">${typeName(it.q.t)}</span><span class="pill ghost">${labName(it.q.lab)}</span><span class="pill ghost">${esc(CATEGORIES[it.q.cat])}</span></div>
        <h2 class="question">${fmt(it.q.q)}</h2>
        ${answerArea(it, reveal, exam)}
        ${feedback}
        ${nav}
        ${palette}
      </div>`;
  }

  function breakdown(items, keyFn, labelFn) {
    const g = {};
    items.forEach((it) => {
      const k = keyFn(it);
      g[k] = g[k] || { t: 0, ok: 0 };
      g[k].t++;
      if (isOk(it)) g[k].ok++;
    });
    return Object.entries(g).map(([k, v]) => {
      const p = Math.round((v.ok / v.t) * 100);
      return `<div class="cat-row"><div class="cat-info"><strong>${esc(labelFn(k))}</strong><span class="muted small">${v.ok}/${v.t} correct</span>${pctBar(p, labelFn(k))}</div></div>`;
    }).join("");
  }

  function viewResults() {
    if (!session || !session.finished) return `<div class="panel">No results yet. <a href="#/">Go to dashboard</a></div>`;
    if (session.final) return viewFinalResults();
    const n = session.items.length;
    const pct = Math.round((session.score / n) * 100);
    const wrongItems = session.items.filter((it) => !isOk(it));
    const verdict = pct >= 90 ? "Excellent, you're exam-ready on this set." : pct >= 75 ? "Good work. Review the misses below." : pct >= 50 ? "Getting there. Re-read the study notes and retry your mistakes." : "Start with the study notes, then retry.";

    const review = session.items.map((it, i) => {
      const ok = isOk(it);
      return `<details class="review ${ok ? "ok" : "bad"}" ${ok ? "" : "open"}>
        <summary><span class="mark">${ok ? "✓" : "✗"}</span> ${i + 1}. <span class="pill ghost tiny">${typeName(it.q.t)}</span> ${fmt(it.q.q)}</summary>
        <div class="review-body">
          ${ok && isChoice(it.q) ? "" : `<p><strong>Your answer:</strong> ${esc(yourAnswerText(it))}</p>`}
          ${it.res ? `<p><strong>${verdictLabel(it)}</strong></p>` : ""}
          ${solutionHtml(it)}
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
      <div class="two-col">
        <div><h2 class="section-title">By question type</h2>
          <div class="cat-list">${breakdown(session.items, (it) => it.q.t, typeName)}</div></div>
        <div><h2 class="section-title">By category</h2>
          <div class="cat-list">${breakdown(session.items, (it) => it.q.cat, (c) => CATEGORIES[c])}</div></div>
      </div>
      <h2 class="section-title">Answer review</h2>
      <div class="review-list">${review}</div>`;
  }


  // ---------- Final Mock Examination ----------
  const plain = (s) => String(s).replace(/\{\{|\}\}/g, "");
  const excerpt = (s, n = 120) => { const t = plain(s); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
  const timeLeft = () => Math.max(0, session.timeLimit - Math.round((Date.now() - session.startedAt) / 1000));

  function startFinal(grouped) {
    clearInterval(timerHandle);
    const qs = FINAL.arrange(FINAL.sample(ALL), grouped);
    session = {
      title: FINAL.title, mode: "exam", final: true, grouped, back: "#/final",
      items: qs.map(buildItem), idx: 0, startedAt: Date.now(), timeLimit: FINAL.minutes * 60,
      finished: false, source: qs, warned: {}, reviewFilter: "all", resultFilter: "all",
    };
    FINAL.save(session);
    location.hash = "#/quiz";
  }

  function finalPartStart(t) {
    return session.items.findIndex((x) => x.q.t === t);
  }

  function viewFinalIntro() {
    const inProgress = session && session.final && !session.finished;
    const q = FINAL.quota;
    const mods = Object.keys(q);
    const tot = (t) => mods.reduce((s, m) => s + q[m][t], 0);
    const past = Store.get().history.filter((h) => h.mode === "final").slice(0, 5);
    return `
      <p class="eyebrow">${esc(COURSE.code)} · ${esc(COURSE.title)}</p>
      <h1>Final Mock Examination</h1>
      <p class="muted">A full-length simulation of the final examination. ${esc(COURSE.exam.label)}.</p>
      ${inProgress ? `<div class="panel exam-resume"><strong>An examination is in progress.</strong> ${fmtTime(timeLeft())} remaining, ${session.items.filter(answered).length} of ${session.items.length} answered. The clock keeps running while you are away.
        <div class="actions"><a class="btn primary" href="#/quiz">Resume examination</a><button class="btn ghost" data-act="final-abandon">Abandon and discard it</button></div></div>` : ""}
      <div class="stats">
        <div class="stat"><span class="num">${FINAL.total}</span><span>items</span></div>
        <div class="stat"><span class="num">${FINAL.minutes / 60} h</span><span>time limit</span></div>
        <div class="stat"><span class="num">${FINAL.tests.length}</span><span>test types</span></div>
        <div class="stat"><span class="num">10</span><span>sources</span></div>
      </div>
      <h2 class="section-title">Coverage</h2>
      <p>${esc(COURSE.coverage)}. Items are drawn from the Module 2–6 handouts, the Laboratory Exercise 2–6 worksheets, and the Module 1 tools used in those labs. Every item cites its source in the answer key.</p>
      <h2 class="section-title">Table of specifications</h2>
      <div class="table-wrap"><table class="table tos">
        <thead><tr><th>Module</th>${FINAL.tests.map((x) => `<th>Test ${x.roman}<br><span class="muted small">${esc(x.name)}</span></th>`).join("")}<th>Total</th></tr></thead>
        <tbody>${mods.map((m) => {
          const mod = MODULES.find((x) => x.id === Number(m));
          const row = FINAL.tests.map((x) => q[m][x.t]);
          return `<tr><td><strong>Module ${m}</strong><br><span class="muted small">${esc(mod ? mod.subtitle : "")}</span></td>${row.map((v) => `<td>${v}</td>`).join("")}<td><strong>${row.reduce((a, b) => a + b, 0)}</strong></td></tr>`;
        }).join("")}
        <tr class="tos-total"><td><strong>Total</strong></td>${FINAL.tests.map((x) => `<td><strong>${tot(x.t)}</strong></td>`).join("")}<td><strong>${FINAL.total}</strong></td></tr></tbody>
      </table></div>
      <p class="small muted">Inside each module, items alternate between the lab worksheets and the module handout, and spread across roles, commands, command functions, syntax, procedures, concepts and troubleshooting. Each attempt draws a new random paper.</p>
      <h2 class="section-title">Instructions</h2>
      <ol class="exam-rules">
        ${FINAL.tests.map((x) => `<li><strong>Test ${x.roman}. ${esc(x.name)}.</strong> ${esc(x.directions)}</li>`).join("")}
        <li>The <strong>2-hour countdown</strong> starts when you begin. It keeps running if you leave the page or refresh, and your answers are kept.</li>
        <li>Move freely between items with <strong>Previous / Next</strong> or the question navigator. <strong>Flag</strong> any item you want to revisit.</li>
        <li>Use <strong>Review answers</strong> to see every unanswered and flagged item before you submit.</li>
        <li>No answers are shown during the examination. When time runs out, the examination is <strong>submitted automatically</strong>.</li>
        <li>After submitting, you get your score, a performance summary, and the correct answer with an explanation for every item.</li>
      </ol>
      <form class="panel form" id="final-form">
        <label class="check"><input type="checkbox" name="grouped" checked> Arrange the paper by test type (Test I to III), like a printed exam. Items are shuffled inside each test. Untick to mix all types in random order.</label>
        <button class="btn primary" type="submit" ${inProgress ? "disabled" : ""}>Begin examination</button>
        ${inProgress ? `<p class="small muted">Finish or abandon the examination in progress first.</p>` : ""}
      </form>
      ${past.length ? `<h2 class="section-title">Previous attempts</h2>
      <div class="table-wrap"><table class="table"><thead><tr><th>Score</th><th>Time used</th><th>Date</th></tr></thead>
      <tbody>${past.map((h) => `<tr><td><strong>${h.score}/${h.total}</strong> <span class="muted">(${Math.round((h.score / h.total) * 100)}%)</span></td><td>${fmtTime(h.elapsed || 0)}</td><td class="muted">${new Date(h.date).toLocaleString()}</td></tr>`).join("")}</tbody></table></div>` : ""}`;
  }

  function examBar() {
    const n = session.items.length;
    const ans = session.items.filter(answered).length;
    const flg = session.items.filter((x) => x.flag).length;
    const left = timeLeft();
    return `
      <div class="exam-bar">
        <div class="exam-id"><strong>${esc(FINAL.title)}</strong><span class="small muted">Modules 1–6 · Labs 2–6 · ${n} items · ${FINAL.minutes} minutes</span></div>
        <div class="exam-clock"><span class="small muted">Time remaining</span><span class="timer ${left <= 300 ? "low" : ""}" id="timer" role="timer" aria-live="off">${fmtTime(left)}</span></div>
      </div>
      <div class="exam-progress">
        <span class="small"><strong id="ans-count">${ans}</strong> of ${n} answered · <strong id="flag-count">${flg}</strong> flagged</span>
        <span class="small muted">${Math.round((ans / n) * 100)}% complete</span>
      </div>
      ${pctBar(Math.round((ans / n) * 100), "Examination progress")}`;
  }

  function finalPalette() {
    const btn = (x, i) => `<button class="${i === session.idx ? "cur" : ""} ${answered(x) ? "done" : ""} ${x.flag ? "flag" : ""}" data-act="goto" data-i="${i}" aria-label="Question ${i + 1}${answered(x) ? ", answered" : ", unanswered"}${x.flag ? ", flagged" : ""}">${i + 1}</button>`;
    const groups = session.grouped
      ? FINAL.tests.map((x) => {
          const idx = session.items.map((it, i) => (it.q.t === x.t ? i : -1)).filter((i) => i >= 0);
          return idx.length ? `<p class="palette-head">Test ${x.roman} · ${esc(x.name)} <span class="muted">(${idx[0] + 1}–${idx[idx.length - 1] + 1})</span></p><div class="palette">${idx.map((i) => btn(session.items[i], i)).join("")}</div>` : "";
        }).join("")
      : `<div class="palette">${session.items.map(btn).join("")}</div>`;
    return `<section class="navigator" aria-label="Question navigator">
      <div class="nav-head"><strong>Question navigator</strong>
        <span class="legend"><span class="lg done"></span>Answered <span class="lg"></span>Unanswered <span class="lg flag"></span>Flagged <span class="lg cur"></span>Current</span></div>
      ${groups}</section>`;
  }

  function viewFinalQuestion() {
    const it = session.items[session.idx];
    const n = session.items.length;
    const test = FINAL.testOf(it.q.t);
    const first = session.grouped && finalPartStart(it.q.t) === session.idx;
    return `
      <div class="quiz final-exam">
        ${examBar()}
        ${session.grouped ? `<div class="test-head ${first ? "first" : ""}"><strong>Test ${test.roman}. ${esc(test.name)}</strong>${first ? `<p class="small muted">${esc(test.directions)}</p>` : ""}</div>` : ""}
        <div class="exam-q">
          <div class="exam-q-head">
            <span class="q-no">Question ${session.idx + 1} <span class="muted">of ${n}</span></span>
            <span class="q-tags">${session.grouped ? "" : `<span class="pill ghost">${esc(test.name)}</span>`}<span class="pill ghost">1 pt</span></span>
            <button class="btn sm flag-btn ${it.flag ? "on" : ""}" data-act="flag" aria-pressed="${!!it.flag}">${it.flag ? "⚑ Flagged" : "⚐ Flag for review"}</button>
          </div>
          <h2 class="question">${fmt(it.q.q)}</h2>
          ${answerArea(it, false, true)}
        </div>
        <div class="quiz-nav">
          <button class="btn" data-act="prev" ${session.idx === 0 ? "disabled" : ""}>← Previous</button>
          <button class="btn ghost" data-act="final-review">Review answers</button>
          ${session.idx < n - 1 ? `<button class="btn primary" data-act="next">Next →</button>` : `<button class="btn primary" data-act="final-review">Finish: review &amp; submit</button>`}
        </div>
        ${finalPalette()}
      </div>`;
  }

  function viewFinalReview() {
    if (!session || !session.final) { location.hash = "#/final"; return ""; }
    if (session.finished) { location.hash = "#/results"; return ""; }
    const n = session.items.length;
    const un = session.items.filter((x) => !answered(x)).length;
    const fl = session.items.filter((x) => x.flag).length;
    const f = session.reviewFilter || "all";
    const rows = session.items.map((it, i) => ({ it, i })).filter(({ it }) =>
      f === "all" || (f === "unanswered" && !answered(it)) || (f === "flagged" && it.flag) || (f === "answered" && answered(it)));
    const tab = (k, label, c) => `<button class="btn sm ${f === k ? "primary" : "ghost"}" data-act="review-filter" data-f="${k}">${label} (${c})</button>`;
    return `
      <div class="quiz final-exam">
        ${examBar()}
        <h1>Review your answers</h1>
        <p class="muted">Check every item before you submit. Select a question to go back to it. Answers cannot be changed after submission.</p>
        <div class="stats">
          <div class="stat"><span class="num">${n - un}</span><span>answered</span></div>
          <div class="stat"><span class="num">${un}</span><span>unanswered</span></div>
          <div class="stat"><span class="num">${fl}</span><span>flagged</span></div>
        </div>
        <div class="btn-group filters">${tab("all", "All", n)}${tab("unanswered", "Unanswered", un)}${tab("flagged", "Flagged", fl)}${tab("answered", "Answered", n - un)}</div>
        <div class="review-table">${rows.length ? rows.map(({ it, i }) => {
          const t = FINAL.testOf(it.q.t);
          return `<button class="review-row ${answered(it) ? "" : "empty"}" data-act="final-goto" data-i="${i}">
            <span class="rr-no">${i + 1}</span>
            <span class="rr-test">Test ${t.roman}</span>
            <span class="rr-q">${esc(excerpt(it.q.q))}</span>
            <span class="rr-status">${answered(it) ? "Answered" : "Unanswered"}${it.flag ? " · ⚑" : ""}</span>
          </button>`;
        }).join("") : `<p class="muted">Nothing here.</p>`}</div>
        ${un ? `<div class="panel">You have <strong>${un} unanswered</strong> item${un === 1 ? "" : "s"}. Unanswered items score zero.</div>` : ""}
        <div class="quiz-nav">
          <button class="btn" data-act="final-back">← Return to question ${session.idx + 1}</button>
          <button class="btn primary" data-act="final-submit">Submit examination</button>
        </div>
      </div>`;
  }

  function finalSubmit() {
    const n = session.items.length;
    const un = session.items.filter((x) => !answered(x)).length;
    const fl = session.items.filter((x) => x.flag).length;
    const msg = `Submit the examination now?\n\nAnswered: ${n - un} of ${n}\nUnanswered: ${un}\nFlagged: ${fl}\nTime remaining: ${fmtTime(timeLeft())}\n\nYou cannot change your answers after submitting.`;
    if (confirm(msg)) finishSession();
  }

  function toast(text) {
    const el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "alert");
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 7000);
  }

  function viewFinalResults() {
    const items = session.items;
    const n = items.length;
    const pct = Math.round((session.score / n) * 100);
    const un = items.filter((x) => !answered(x));
    const partial = items.filter((x) => !isOk(x) && x.res && x.res.count > 0 && ["enum", "match"].includes(x.q.t));
    const wrong = items.filter((x) => answered(x) && !isOk(x));
    const f = session.resultFilter || "all";

    const groupStats = (keyFn) => {
      const g = {};
      items.forEach((it) => { const k = keyFn(it); g[k] = g[k] || { t: 0, ok: 0 }; g[k].t++; if (isOk(it)) g[k].ok++; });
      return g;
    };
    const rows = (g, labelFn, hrefFn) => Object.entries(g).map(([k, v]) => {
      const p = Math.round((v.ok / v.t) * 100);
      return `<div class="cat-row"><div class="cat-info"><strong>${hrefFn ? `<a href="${hrefFn(k)}">${esc(labelFn(k))}</a>` : esc(labelFn(k))}</strong><span class="muted small">${v.ok}/${v.t} correct · ${p}%</span>${pctBar(p, labelFn(k))}</div></div>`;
    }).join("");
    const byTest = groupStats((it) => it.q.t);
    const byMod = groupStats((it) => it.q.module);
    const bySrc = groupStats((it) => it.q.lab);
    const byCat = groupStats((it) => it.q.cat);
    const testOrder = {};
    FINAL.tests.forEach((x) => { if (byTest[x.t]) testOrder[x.t] = byTest[x.t]; });
    const modOrder = {};
    Object.keys(byMod).sort((a, b) => a - b).forEach((k) => { modOrder[k] = byMod[k]; });

    // Weakest areas (by module and by category), lowest score first.
    const weak = [
      ...Object.entries(byMod).map(([k, v]) => ({ label: `Module ${k}`, href: MODULES.find((m) => m.id === Number(k) && m.notes) ? `#/module/${k}/notes` : `#/module/${k}`, p: v.ok / v.t, v })),
      ...Object.entries(byCat).map(([k, v]) => ({ label: CATEGORIES[k], href: null, p: v.ok / v.t, v })),
    ].filter((w) => w.v.t >= 3 && w.p < 1).sort((a, b) => a.p - b.p).slice(0, 4);

    const verdict = pct >= 90 ? "Excellent. You are well prepared across the course." : pct >= 75 ? "Good. Review the items you missed and your weakest areas below." : pct >= 50 ? "Fair. Re-read the study notes for your weakest modules, then take a new paper." : "Needs work. Start with the study notes for each module, then retake the examination.";

    const shown = items.map((it, i) => ({ it, i })).filter(({ it }) =>
      f === "all" || (f === "incorrect" && answered(it) && !isOk(it)) || (f === "unanswered" && !answered(it)) || (f === "flagged" && it.flag) || (f === "correct" && isOk(it)));
    const tab = (k, label, c) => `<button class="btn sm ${f === k ? "primary" : "ghost"}" data-act="result-filter" data-f="${k}">${label} (${c})</button>`;
    const review = shown.map(({ it, i }) => {
      const ok = isOk(it);
      const t = FINAL.testOf(it.q.t);
      return `<details class="review ${ok ? "ok" : "bad"}" ${ok ? "" : "open"}>
        <summary><span class="mark">${ok ? "✓" : "✗"}</span> ${i + 1}. <span class="pill ghost tiny">Test ${t.roman} · ${esc(t.name)}</span>${it.flag ? ` <span class="pill ghost tiny">⚑ flagged</span>` : ""} ${fmt(it.q.q)}</summary>
        <div class="review-body">
          <p><strong>Your answer:</strong> ${esc(yourAnswerText(it))}</p>
          <p><strong>${verdictLabel(it)}</strong></p>
          ${solutionHtml(it)}
          <p><strong>Explanation:</strong> ${fmt(it.q.exp)}</p>
          <p class="src">${labName(it.q.lab)} · Module ${it.q.module} · ${esc(CATEGORIES[it.q.cat])} · ${esc(it.q.src)}</p>
        </div></details>`;
    }).join("");

    return `
      <p class="eyebrow">${esc(FINAL.title)} · Result</p>
      ${session.autoSubmitted ? `<div class="panel exam-resume"><strong>Time expired.</strong> The examination was submitted automatically when the 2-hour limit was reached.</div>` : ""}
      <section class="result-hero">
        <div class="score-ring" style="--p:${pct}"><span>${pct}%</span></div>
        <div>
          <h1>${session.score} / ${n}</h1>
          <p class="muted">${verdict}</p>
          <p class="small muted">Time used: ${fmtTime(Math.min(session.elapsed, session.timeLimit))} of ${fmtTime(session.timeLimit)} · ${new Date(session.startedAt).toLocaleString()}</p>
        </div>
      </section>
      <div class="stats">
        <div class="stat"><span class="num">${session.score}</span><span>correct</span></div>
        <div class="stat"><span class="num">${wrong.length}</span><span>incorrect</span></div>
        <div class="stat"><span class="num">${un.length}</span><span>unanswered</span></div>
        <div class="stat"><span class="num">${partial.length}</span><span>partly right (0 pts)</span></div>
      </div>
      <div class="actions">
        <button class="btn primary" data-act="final-new">Take a new paper</button>
        ${session.score < n ? `<button class="btn" data-act="retry-wrong">Practise the ${n - session.score} missed items</button>` : ""}
        <a class="btn ghost" href="#/">Dashboard</a>
      </div>
      <h2 class="section-title">Performance summary</h2>
      <div class="two-col">
        <div><h3 class="sub-title">By test</h3><div class="cat-list">${rows(testOrder, (t) => { const x = FINAL.testOf(t); return `Test ${x.roman} · ${x.name}`; })}</div>
          <h3 class="sub-title">By module</h3><div class="cat-list">${rows(modOrder, (k) => { const m = MODULES.find((x) => x.id === Number(k)); return `Module ${k}${m ? " · " + m.subtitle.replace(/^Topics? [\d–]+ · /, "") : ""}`; }, (k) => `#/module/${k}`)}</div></div>
        <div><h3 class="sub-title">By category</h3><div class="cat-list">${rows(byCat, (c) => CATEGORIES[c])}</div>
          <h3 class="sub-title">By source</h3><div class="cat-list">${rows(bySrc, (id) => labName(id), (id) => srcHref(id))}</div></div>
      </div>
      ${weak.length ? `<h2 class="section-title">Focus your review on</h2>
        <ul class="focus-list">${weak.map((w) => `<li>${w.href ? `<a href="${w.href}">${esc(w.label)}</a>` : `<strong>${esc(w.label)}</strong>`}: ${w.v.ok}/${w.v.t} correct (${Math.round(w.p * 100)}%)</li>`).join("")}</ul>` : ""}
      <h2 class="section-title">Answer key and explanations</h2>
      <div class="btn-group filters">${tab("all", "All", n)}${tab("incorrect", "Incorrect", wrong.length)}${tab("unanswered", "Unanswered", un.length)}${tab("flagged", "Flagged", items.filter((x) => x.flag).length)}${tab("correct", "Correct", session.score)}</div>
      <div class="review-list">${review || `<p class="muted">Nothing here.</p>`}</div>`;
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
    else if (a === "module") { html = viewModule(Number(b), c); nav = "modules"; }
    else if (a === "exam") html = viewExamSetup();
    else if (a === "final") html = viewFinalIntro();
    else if (a === "final-review") { html = viewFinalReview(); nav = "final"; }
    else if (a === "mistakes") html = viewMistakes();
    else if (a === "progress") html = viewProgress();
    else if (a === "quiz") { html = viewQuiz(); nav = session && session.final ? "final" : ""; }
    else if (a === "results") { html = viewResults(); nav = session && session.final ? "final" : ""; }
    else html = viewNotFound();
    return { html, nav };
  }

  function render() {
    let { html, nav } = route();
    const live = session && session.final && !session.finished;
    if (live && !["#/quiz", "#/final-review"].includes(location.hash)) {
      html = `<div class="exam-banner"><span><strong>Final mock exam in progress</strong> · <span id="banner-timer">${fmtTime(timeLeft())}</span> left</span><a class="btn sm primary" href="#/quiz">Return to exam</a></div>` + html;
    }
    $app.innerHTML = html;
    document.querySelectorAll(".nav a").forEach((el) => el.classList.toggle("active", el.dataset.nav === nav));
    document.querySelector(".nav").classList.remove("open");
    if (live) FINAL.save(session);
    if (session && session.timeLimit && !session.finished && (live || location.hash === "#/quiz")) startTimer();
  }

  function startTimer() {
    clearInterval(timerHandle);
    timerHandle = setInterval(() => {
      if (!session || session.finished) return clearInterval(timerHandle);
      const left = session.timeLimit - Math.round((Date.now() - session.startedAt) / 1000);
      const el = document.getElementById("timer");
      if (el) { el.textContent = fmtTime(Math.max(0, left)); el.classList.toggle("low", left <= 300); }
      const bt = document.getElementById("banner-timer");
      if (bt) bt.textContent = fmtTime(Math.max(0, left));
      if (session.final) {
        if (left <= 0) { session.autoSubmitted = true; finishSession(); toast("Time is up. Your examination was submitted automatically."); return; }
        [[1800, "30 minutes remaining."], [600, "10 minutes remaining."], [300, "5 minutes remaining. Review your unanswered items."], [60, "1 minute remaining."]].forEach(([s, msg]) => {
          if (left <= s && left > s - 5 && !session.warned[s]) { session.warned[s] = true; toast(msg); }
        });
        return;
      }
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
    if (!isChoice(it.q) || i >= it.order.length) return;
    if (session.mode === "exam") { it.picked = i; render(); return; }
    if (it.done) return;
    it.picked = i;
    submitCurrent();
  }

  /** Practice mode: grade the current item, record it and show feedback. */
  function submitCurrent(giveUp) {
    const it = session.items[session.idx];
    if (it.done) return;
    if (!giveUp && !answered(it)) {
      const el = document.querySelector("[data-resp]");
      if (el) { el.focus(); el.classList.add("shake"); setTimeout(() => el.classList.remove("shake"), 400); }
      return;
    }
    grade(it);
    it.done = true;
    Store.record(it.q.id, isOk(it));
    render();
    const fb = document.querySelector(".feedback");
    if (fb) fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function next() {
    if (!session) return;
    if (session.idx < session.items.length - 1) { session.idx++; render(); window.scrollTo(0, 0); focusAnswer(); }
    else if (session.mode !== "exam") finishSession();
  }

  function focusAnswer() {
    const el = document.querySelector("input[data-resp]:not(:disabled), textarea[data-resp]:not(:disabled)");
    if (el && window.matchMedia("(min-width: 760px)").matches) el.focus();
  }

  function typeRows(qs, scope) {
    return Object.entries(QTYPES).map(([t, label]) => {
      const sub = qs.filter((q) => q.t === t);
      if (!sub.length) return "";
      const m = Store.mastery(sub);
      return `<div class="cat-row">
        <div class="cat-info"><strong>${esc(label)}</strong><span class="muted small">${sub.length} questions · ${m.pct}% mastered</span>${pctBar(m.pct, label)}</div>
        <button class="btn sm" data-act="qtype" data-scope="${scope}" data-t="${t}">Practise</button>
      </div>`;
    }).join("");
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]");
    if (!t) return;
    const act = t.dataset.act;
    switch (act) {
      case "pick": pickAnswer(Number(t.dataset.i)); break;
      case "check": submitCurrent(false); break;
      case "reveal": submitCurrent(true); break;
      case "next": next(); break;
      case "prev": if (session.idx > 0) { session.idx--; render(); } break;
      case "goto": session.idx = Number(t.dataset.i); render(); if (session.final) window.scrollTo(0, 0); break;
      case "flag": {
        const it = session.items[session.idx];
        it.flag = !it.flag;
        render();
        break;
      }
      case "final-review": location.hash = "#/final-review"; break;
      case "final-back": location.hash = "#/quiz"; break;
      case "final-goto": session.idx = Number(t.dataset.i); location.hash = "#/quiz"; window.scrollTo(0, 0); break;
      case "final-submit": finalSubmit(); break;
      case "review-filter": session.reviewFilter = t.dataset.f; render(); break;
      case "result-filter": session.resultFilter = t.dataset.f; render(); break;
      case "final-new": location.hash = "#/final"; break;
      case "final-abandon":
        if (confirm("Discard the examination in progress? Your answers will be lost and it will not be scored.")) {
          clearInterval(timerHandle); FINAL.clear(); session = null; render();
        }
        break;
      case "submit": {
        const un = session.items.filter((x) => !answered(x)).length;
        if (!un || confirm(`${un} question(s) unanswered. Submit anyway?`)) finishSession();
        break;
      }
      case "quit": if (confirm("End this quiz now? Answered questions are already saved.")) finishSession(); break;
      case "quick": startSession({ title: "Quick 20 · All labs and modules, mixed formats", questions: mixedSample(ALL, 20), keepOrder: true }); break;
      case "lab-all": { const id = t.dataset.lab; startSession({ title: `${labName(id)} · All questions`, questions: byLab(id), back: srcHref(id) }); break; }
      case "lab-quick": { const id = t.dataset.lab; startSession({ title: `${labName(id)} · Quick 15`, questions: mixedSample(byLab(id), 15), back: `#/lab/${id}`, keepOrder: true }); break; }
      case "lab-wrong": {
        const id = t.dataset.lab, w = Store.get().wrong;
        startSession({ title: `${labName(id)} · Mistakes`, questions: byLab(id).filter((q) => w.includes(q.id)), back: srcHref(id) });
        break;
      }
      case "wrong-all": { const w = Store.get().wrong; startSession({ title: "All mistakes", questions: ALL.filter((q) => w.includes(q.id)), back: "#/mistakes" }); break; }
      case "mod-all": { const n = Number(t.dataset.mod); startSession({ title: `Module ${n} · All questions`, questions: byModule(n), back: `#/module/${n}` }); break; }
      case "mod-quick": { const n = Number(t.dataset.mod); startSession({ title: `Module ${n} · Quick 20`, questions: mixedSample(byModule(n), 20), back: `#/module/${n}`, keepOrder: true }); break; }
      case "cat":
      case "qtype": {
        const [kind, val] = t.dataset.scope.split(":");
        const base = kind === "all" ? ALL : scopeQuestions(t.dataset.scope);
        const qs = act === "cat" ? base.filter((q) => q.cat === t.dataset.cat) : base.filter((q) => q.t === t.dataset.t);
        const name = kind === "all" ? "Everything" : kind === "lab" ? labName(val) : `Module ${val}`;
        const label = act === "cat" ? CATEGORIES[t.dataset.cat] : typeName(t.dataset.t);
        const back = kind === "all" ? "#/progress" : kind === "lab" ? srcHref(val) : `#/module/${val}`;
        startSession({ title: `${name} · ${label}`, questions: qs, back });
        break;
      }
      case "retry": startSession({ title: session.title, questions: session.source, mode: session.mode, timeLimitMin: session.timeLimit / 60, back: session.back }); break;
      case "retry-wrong": {
        const qs = session.items.filter((it) => !isOk(it)).map((it) => it.q);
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

  // Keep typed answers in the session as the user types (no re-render, so focus stays put).
  function syncResponse(e) {
    const el = e.target;
    if (!el.matches || !el.matches("[data-resp]") || !session || session.finished) return;
    const it = session.items[session.idx];
    const kind = el.dataset.resp;
    if (kind === "text") it.resp = el.value;
    else it.resp[Number(el.dataset.i)] = el.value;
    if (session.mode === "exam") {
      const cur = document.querySelector(".palette .cur");
      if (cur) cur.classList.toggle("done", answered(it));
      const btn = document.getElementById("submit-btn");
      if (btn) btn.textContent = `Submit exam (${session.items.filter(answered).length}/${session.items.length})`;
      const ac = document.getElementById("ans-count");
      if (ac) ac.textContent = session.items.filter(answered).length;
      if (session.final) FINAL.save(session);
    }
  }
  document.addEventListener("input", syncResponse);
  document.addEventListener("change", syncResponse);

  document.addEventListener("submit", (e) => {
    if (e.target.id === "final-form") {
      e.preventDefault();
      if (session && session.final && !session.finished) return;
      const grouped = new FormData(e.target).get("grouped") === "on";
      if (confirm(`Begin the ${FINAL.title}?\n\n${FINAL.total} items · ${FINAL.minutes} minutes.\nThe timer starts now and submits automatically when it reaches zero.`)) startFinal(grouped);
      return;
    }
    if (e.target.id !== "exam-form") return;
    e.preventDefault();
    const f = new FormData(e.target);
    const labs = f.getAll("lab");
    const types = f.getAll("qtype");
    if (!labs.length) { alert("Select at least one lab or module."); return; }
    if (!types.length) { alert("Select at least one question type."); return; }
    const count = Number(f.get("count"));
    const time = Number(f.get("time"));
    const qs = mixedSample(ALL.filter((q) => labs.includes(q.lab)), count, types);
    if (!qs.length) { alert("No questions match those choices."); return; }
    startSession({ title: `Mock exam · ${qs.length} questions`, questions: qs, mode: "exam", timeLimitMin: time, back: "#/exam", keepOrder: true });
  });

  document.addEventListener("keydown", (e) => {
    if (location.hash !== "#/quiz" || !session || session.finished) return;
    const it = session.items[session.idx];
    const exam = session.mode === "exam";
    const k = e.key.toLowerCase();
    if (e.target.matches("input, textarea, select")) {
      // Enter checks (practice) or moves on (exam). In a textarea, use Ctrl/Cmd+Enter.
      const isArea = e.target.matches("textarea");
      if (k === "enter" && (!isArea || e.ctrlKey || e.metaKey)) {
        if (e.target.matches("select")) return;
        e.preventDefault();
        if (exam) next();
        else if (!it.done) submitCurrent(false);
        else next();
      }
      return;
    }
    if (session.final && k === "f") { it.flag = !it.flag; render(); e.preventDefault(); return; }
    const map = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, a: 0, b: 1, c: 2, d: 3, e: 4 };
    if (isChoice(it.q) && k in map) { pickAnswer(map[k]); e.preventDefault(); }
    else if (k === "enter" || k === "arrowright") {
      if (exam || it.done) { next(); e.preventDefault(); }
    } else if (k === "arrowleft" && exam && session.idx > 0) { session.idx--; render(); }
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

  // Resume a Final Mock Examination that was in progress before a refresh.
  (function restoreFinal() {
    const byId = Object.fromEntries(ALL.map((q) => [q.id, q]));
    const saved = FINAL.load(byId);
    if (!saved) return;
    session = Object.assign({
      title: FINAL.title, mode: "exam", final: true, back: "#/final", finished: false,
      source: saved.items.map((x) => x.q), warned: {}, reviewFilter: "all", resultFilter: "all",
    }, saved);
    const left = session.timeLimit - Math.round((Date.now() - session.startedAt) / 1000);
    if (left <= 0) {
      session.autoSubmitted = true;
      finishSession();
    }
  })();

  window.addEventListener("hashchange", render);
  window.addEventListener("beforeunload", (e) => {
    if (session && !session.finished && session.mode === "exam") { e.preventDefault(); e.returnValue = ""; }
  });
  render();
})();
