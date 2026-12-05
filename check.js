/* Automatic answer checking for the non-multiple-choice formats. Pure functions, no DOM. */
(function (root) {
  "use strict";

  const straightQuotes = (s) => String(s).replace(/[‘’`]/g, "'").replace(/[“”]/g, '"');

  /** General text: lower-case, straight quotes, single spaces, no trailing punctuation. */
  const norm = (s) => straightQuotes(s).toLowerCase().replace(/\s+/g, " ").trim().replace(/[.;,!]+$/, "");

  /** Terms: like norm, but drop leading articles and most punctuation. Keeps / . - _ @ % + : * # $ for paths and commands. */
  const normTerm = (s) => norm(s)
    .replace(/^(the|a|an)\s+/, "")
    .replace(/[^a-z0-9/._\-@%+:*#$= ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  /** Commands: straight quotes, ' and " treated alike, single spaces, no trailing semicolon. Case is kept. */
  const normCmd = (s) => straightQuotes(s).replace(/"/g, "'").replace(/\s+/g, " ").trim().replace(/;$/, "").trim();

  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  /** Tolerate one typo in words of 6+ characters, two in 12+. */
  const typoOk = (a, b) => {
    const len = Math.max(a.length, b.length);
    const allowed = len >= 12 ? 2 : len >= 6 ? 1 : 0;
    return allowed > 0 && lev(a, b) <= allowed;
  };

  const NUMS = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10" };
  const STOP = new Set(["of", "the", "a", "an", "and", "&", "to", "in", "on", "for", "with"]);
  /** Significant words, with number words turned into digits. */
  const words = (s) => normTerm(s).split(" ").map((w) => NUMS[w] || w).filter((w) => w && !STOP.has(w));
  /** All significant words of `alt` appear in `input` (alt must have 2+ words). */
  const allWords = (input, alt) => {
    const aw = words(alt);
    if (aw.length < 2) return false;
    const iw = new Set(words(input));
    return aw.every((w) => iw.has(w));
  };

  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  /** Does `hay` contain `needle` as whole word(s)? */
  const hasWords = (hay, needle) => needle.length >= 3 && new RegExp(`(^|[^a-z0-9])${escRe(needle)}($|[^a-z0-9])`).test(hay);

  function termMatches(input, accepted) {
    const a = normTerm(input);
    if (!a) return false;
    return accepted.some((alt) => {
      const b = normTerm(alt);
      if (a === b || typoOk(a, b)) return true;
      // Allow a couple of extra words around the term ("the masked state").
      return hasWords(a, b) && words(a).length <= words(b).length + 2;
    });
  }

  /** Identification: one term. */
  function ident(q, resp) {
    return { ok: termMatches(resp || "", q.a) };
  }

  /** Typing: exact command. Gives a hint when the answer is close. */
  function typing(q, resp) {
    const raw = normCmd(resp || "");
    if (!raw) return { ok: false, hint: "" };
    const fold = (s) => (q.ci ? s.toLowerCase() : s);
    const answers = q.a.map(normCmd);
    if (answers.some((x) => fold(x) === fold(raw))) return { ok: true };
    const lower = raw.toLowerCase();
    const noSudo = (s) => s.replace(/^sudo /, "");
    let hint = "";
    if (!q.ci && answers.some((x) => x.toLowerCase() === lower)) hint = "Check the capitalization: Linux commands, options and paths are case-sensitive.";
    else if (answers.some((x) => noSudo(x).toLowerCase() === noSudo(lower))) {
      hint = answers.some((x) => x.startsWith("sudo ")) && !raw.startsWith("sudo ") ? "Almost: this command needs sudo." : "Almost: this command shouldn't be run with sudo.";
    } else {
      const toks = (s) => s.toLowerCase().split(" ").sort().join(" ");
      if (answers.some((x) => toks(x) === toks(raw))) hint = "The right pieces, but in the wrong order.";
      else if (answers.some((x) => typoOk(x.toLowerCase(), lower))) hint = "Very close. Look for a small typo.";
    }
    return { ok: false, hint };
  }

  /** Enumeration: each response can satisfy at most one required item. */
  function enumerate(q, resps) {
    const need = q.need || q.items.length;
    const used = new Set();
    const hits = (resps || []).map((r, idx) => {
      const a = normTerm(r || "");
      if (!a) return -1;
      const candidates = q.ordered ? [idx] : q.items.map((_, i) => i);
      for (const gi of candidates) {
        if (gi >= q.items.length || used.has(gi)) continue;
        const ok = q.items[gi].some((alt) => {
          const b = normTerm(alt);
          return a === b || typoOk(a, b) || hasWords(a, b) || allWords(a, alt);
        });
        if (ok) { used.add(gi); return gi; }
      }
      return -1;
    });
    return { ok: used.size >= need, hits, count: used.size, need };
  }

  /** Matching: picks[i] is the chosen right-hand text for left item i. */
  function match(q, picks) {
    const rows = q.pairs.map(([, right], i) => (picks || [])[i] === right);
    const count = rows.filter(Boolean).length;
    return { ok: count === q.pairs.length, rows, count, need: q.pairs.length };
  }

  /** Short answer: count the key points the answer mentions. */
  function short(q, text) {
    const t = norm(text || "");
    const hits = q.keys.map((key) => key.any.some((p) => t.includes(norm(p))));
    const count = hits.filter(Boolean).length;
    const need = q.need || q.keys.length;
    return { ok: t.length > 0 && count >= need, hits, count, need };
  }

  root.Check = { norm, normTerm, normCmd, lev, ident, typing, enumerate, match, short };
})(typeof window !== "undefined" ? window : globalThis);
