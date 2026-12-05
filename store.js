/* Persistent progress store (localStorage, client-side only). */
(function () {
  const KEY = "itp141-reviewer-v1";
  const empty = () => ({ q: {}, wrong: [], history: [], theme: "light" });

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return empty();
      const data = Object.assign(empty(), JSON.parse(raw));
      return data;
    } catch (e) {
      return empty();
    }
  }

  let state = load();
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or disabled */ }
  };

  window.Store = {
    get: () => state,

    /** Record one answer. */
    record(id, correct) {
      const s = state.q[id] || { seen: 0, correct: 0, last: null };
      s.seen += 1;
      if (correct) s.correct += 1;
      s.last = correct ? 1 : 0;
      state.q[id] = s;
      const idx = state.wrong.indexOf(id);
      if (!correct && idx === -1) state.wrong.push(id);
      if (correct && idx !== -1) state.wrong.splice(idx, 1);
      save();
    },

    addHistory(entry) {
      state.history.unshift(entry);
      state.history = state.history.slice(0, 100);
      save();
    },

    setTheme(t) { state.theme = t; save(); },

    reset() {
      const theme = state.theme;
      state = empty();
      state.theme = theme;
      save();
    },

    export() { return JSON.stringify(state, null, 2); },

    /** Mastery = share of questions in the set whose LAST answer was correct. */
    mastery(questions) {
      if (!questions.length) return { seen: 0, mastered: 0, total: 0, pct: 0 };
      let seen = 0, mastered = 0;
      questions.forEach((q) => {
        const s = state.q[q.id];
        if (s) { seen++; if (s.last === 1) mastered++; }
      });
      return { seen, mastered, total: questions.length, pct: Math.round((mastered / questions.length) * 100) };
    },
  };
})();
