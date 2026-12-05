/*
 * Question registry.
 * Each lab file calls QB.add(labId, defaultModule, items).
 * Item format: [category, question, [correct, wrong1, wrong2, wrong3], explanation, sourceRef, opts]
 *  - The correct answer is ALWAYS written first; choices are shuffled at runtime.
 *  - opts (optional): { m: <module number override> }
 *  - Text inside {{ ... }} is rendered as inline code.
 */
window.QB = {
  questions: [],
  add(lab, module, items) {
    items.forEach((it, i) => {
      const [cat, q, choices, exp, src, opts] = it;
      this.questions.push({
        id: `${lab}-${String(i + 1).padStart(3, "0")}`,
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
};
