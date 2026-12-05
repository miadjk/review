/* Final Mock Examination: blueprint, sampler and persistence.
 *
 * 80 items, 120 minutes, four test types (20 each): Multiple Choice, Identification,
 * Enumeration and Matching. Items are drawn from every module (1–6) and every lab
 * (2–6) that has been loaded, so the exam covers the whole course. The Bash
 * Intermediate topic was not loaded into the question bank, so it cannot appear.
 */
window.FINAL = {
  title: "ITP 141 Final Mock Examination",
  minutes: 120,
  total: 80,
  // Test order on the paper, when questions are grouped by type.
  tests: [
    { t: "mc", roman: "I", name: "Multiple Choice", directions: "Choose the best answer. Each item is worth 1 point." },
    { t: "ident", roman: "II", name: "Identification", directions: "Identify the term, command, file or concept being described. Spelling is checked with small typos tolerated." },
    { t: "enum", roman: "III", name: "Enumeration", directions: "List the required items. Where the question says \"in order\", the order counts. An item is correct only when every required answer is correct." },
    { t: "match", roman: "IV", name: "Matching Type", directions: "Match each item on the left with the correct item on the right. An item is correct only when every pair is correct." },
  ],
  /* Items per module and test type (sums: 20 per type, 80 in total).
   * Module 4 carries the most weight: three labs (4, 5, 6) and three topics. */
  quota: {
    1: { mc: 3, ident: 1, enum: 1, match: 1 },
    2: { mc: 3, ident: 3, enum: 3, match: 3 },
    3: { mc: 3, ident: 3, enum: 3, match: 3 },
    4: { mc: 5, ident: 6, enum: 6, match: 6 },
    5: { mc: 3, ident: 3, enum: 3, match: 3 },
    6: { mc: 3, ident: 4, enum: 4, match: 4 },
  },
  storageKey: "itp141-final-exam-v1",
};

(function () {
  const rand = (n) => Math.floor(Math.random() * n);
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  /**
   * Draw the 80 questions. Within each module and type, picks alternate between the
   * sources (each lab worksheet and the module handout), and prefer categories used
   * least so far, so roles, commands, functions, syntax, procedure, concepts and
   * troubleshooting are all represented.
   */
  FINAL.sample = function (all) {
    const types = FINAL.tests.map((x) => x.t);
    const used = new Set();
    const catUse = {};
    const picked = [];

    function take(pool, k) {
      const out = [];
      const bySrc = {};
      shuffle(pool).forEach((q) => { if (!used.has(q.id)) (bySrc[q.lab] = bySrc[q.lab] || []).push(q); });
      let srcs = shuffle(Object.keys(bySrc));
      let i = 0;
      while (out.length < k && srcs.some((s) => bySrc[s].length)) {
        const s = srcs[i % srcs.length];
        i++;
        const list = bySrc[s];
        if (!list.length) continue;
        // least-used category first (random tie-break: the list is already shuffled)
        let best = 0;
        list.forEach((q, j) => { if ((catUse[q.cat] || 0) < (catUse[list[best].cat] || 0)) best = j; });
        const q = list.splice(best, 1)[0];
        used.add(q.id);
        catUse[q.cat] = (catUse[q.cat] || 0) + 1;
        out.push(q);
      }
      return out;
    }

    types.forEach((t) => {
      const want = Object.values(FINAL.quota).reduce((s, m) => s + (m[t] || 0), 0);
      const got = [];
      Object.entries(FINAL.quota).forEach(([mod, m]) => {
        got.push(...take(all.filter((q) => q.t === t && q.module === Number(mod)), m[t] || 0));
      });
      // A thin pool in one module is topped up from the rest of the course.
      if (got.length < want) got.push(...take(all.filter((q) => q.t === t), want - got.length));
      picked.push(...got);
    });
    return picked;
  };

  /** Order the paper: Test I–IV with shuffled items inside each, or fully mixed. */
  FINAL.arrange = function (qs, grouped) {
    if (!grouped) return shuffle(qs);
    return FINAL.tests.flatMap((x) => shuffle(qs.filter((q) => q.t === x.t)));
  };

  FINAL.testOf = (t) => FINAL.tests.find((x) => x.t === t);

  // ---------- persistence: an exam in progress survives a refresh ----------
  FINAL.save = function (session) {
    if (!session || !session.final) return;
    try {
      if (session.finished) { localStorage.removeItem(FINAL.storageKey); return; }
      localStorage.setItem(FINAL.storageKey, JSON.stringify({
        startedAt: session.startedAt,
        timeLimit: session.timeLimit,
        grouped: session.grouped,
        idx: session.idx,
        items: session.items.map((it) => ({
          id: it.q.id,
          order: it.order ? it.order.map((c) => it.q.choices.indexOf(c.text)) : undefined,
          picked: it.picked,
          left: it.left,
          rights: it.rights,
          resp: it.resp,
          flag: !!it.flag,
        })),
      }));
    } catch (e) { /* storage full or disabled */ }
  };

  FINAL.load = function (byId) {
    try {
      const raw = localStorage.getItem(FINAL.storageKey);
      if (!raw) return null;
      const d = JSON.parse(raw);
      const items = d.items.map((s) => {
        const q = byId[s.id];
        if (!q) throw new Error("missing question " + s.id);
        const it = { q, done: false, res: null, resp: s.resp, flag: s.flag };
        if (q.t === "mc") { it.order = s.order.map((i) => ({ text: q.choices[i], correct: i === 0 })); it.picked = s.picked; }
        if (q.t === "match") { it.left = s.left; it.rights = s.rights; }
        return it;
      });
      return { startedAt: d.startedAt, timeLimit: d.timeLimit, grouped: d.grouped, idx: d.idx || 0, items };
    } catch (e) {
      localStorage.removeItem(FINAL.storageKey);
      return null;
    }
  };

  FINAL.clear = () => { try { localStorage.removeItem(FINAL.storageKey); } catch (e) { /* ignore */ } };
})();
