/*
 * Question registry.
 *
 * Multiple choice — QB.add(labId, defaultModule, items)
 *   Item: [category, question, [correct, wrong1, wrong2, wrong3], explanation, sourceRef, opts]
 *   The correct answer is ALWAYS written first; choices are shuffled at runtime.
 *   opts (optional): { m: <module number override> }
 *
 * Other formats — QB.addX(labId, defaultModule, items)
 *   Every item is an object with t (type), cat, q, exp, src and optional m (module override):
 *   enum  : items: [[answer, ...accepted variants], ...], need (default: all), ordered (default false)
 *   ident : a: [accepted terms]               (case-insensitive, small typos tolerated)
 *   type  : a: [accepted exact commands], ci  (case-sensitive unless ci: true)
 *   match : pairs: [[left, right], ...]
 *   short : keys: [{ k: label, any: [phrases] }], need, model (model answer)
 *
 * True or False — QB.addTF(labId, defaultModule, items)
 *   Item: { cat, q (a statement), a: true|false, exp, src, m? }
 *
 * Fifth choices — QB.fifth({ id: "text" }) adds a fifth (wrong) option to multiple-choice items,
 * so every multiple-choice item offers choices A to E.
 *
 * Text inside {{ ... }} in a question or explanation is rendered as inline code.
 */
window.QTYPES = {
  mc: "Multiple choice",
  enum: "Enumeration",
  ident: "Identification",
  type: "Typing",
  match: "Matching",
  tf: "True or False",
  short: "Short answer",
};

window.QB = {
  questions: [],
  add(lab, module, items) {
    items.forEach((it, i) => {
      const [cat, q, choices, exp, src, opts] = it;
      this.questions.push({
        id: `${lab}-${String(i + 1).padStart(3, "0")}`,
        t: "mc",
        lab,
        module: (opts && opts.m) || module,
        cat,
        q,
        choices,
        exp,
        src,
      });
    });
  },
  addTF(lab, module, items) {
    items.forEach((it, i) => {
      this.questions.push(Object.assign({}, it, {
        id: `${lab}-tf${String(i + 1).padStart(2, "0")}`,
        t: "tf",
        lab,
        module: it.m || module,
        // correct answer first, as for multiple choice
        choices: it.a ? ["True", "False"] : ["False", "True"],
      }));
    });
  },
  fifth(map) {
    Object.entries(map).forEach(([id, text]) => {
      const q = this.questions.find((x) => x.id === id);
      if (!q || q.t !== "mc") throw new Error(`fifth(): no multiple-choice item ${id}`);
      if (q.choices.length < 5) q.choices.push(text);
    });
  },
  addX(lab, module, items) {
    items.forEach((it, i) => {
      if (!QTYPES[it.t]) throw new Error(`Unknown question type ${it.t} in ${lab}`);
      this.questions.push(Object.assign({}, it, {
        id: `${lab}-x${String(i + 1).padStart(2, "0")}`,
        lab,
        module: it.m || module,
      }));
    });
  },
};
