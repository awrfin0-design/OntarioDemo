/* Every title in the app, Title Case: each word starts with a capital. Works on headings that type themselves in
   (one letter per span) and on headings that change later. Names and typed-in fields are left alone. */
(() => {
  const SEL = 'h1,h2,h3,h4,.lu-kicker,.lu-name,.sec h3,.ns-k,.fin-k';
  const SKIP = 'input,textarea,.hello-name,[data-no-tc]';
  const START = /[\s("“'‘\-\/]/;
  function fix(h) {
    if (h.closest('[data-no-tc]')) return;
    const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => (n.nodeType === 1 ? n : n.parentElement).closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let prev = ' ', pp = ' ', n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 1) { if (n.tagName === 'BR' || getComputedStyle(n).display === 'block') prev = ' '; continue; }   // a new line starts a new word
      const t = n.nodeValue; let out = '';
      // a letter after an apostrophe inside a word stays small: Let's, not Let'S
      for (const ch of t) { const inWord = /['’]/.test(prev) && /\p{L}/u.test(pp); out += START.test(prev) && !inWord && /\p{Ll}/u.test(ch) ? ch.toUpperCase() : ch; pp = prev; prev = ch; }
      if (out !== t) n.nodeValue = out;
    }
  }
  const all = root => { (root.matches && root.matches(SEL) ? [root] : []).concat([...(root.querySelectorAll ? root.querySelectorAll(SEL) : [])]).forEach(fix); };
  all(document.body);
  let busy = false;
  new MutationObserver(ms => {
    if (busy) return; busy = true;
    const seen = new Set();
    for (const m of ms) { const el = m.target.nodeType === 3 ? m.target.parentElement : m.target; if (!el) continue; const h = el.closest && el.closest(SEL); if (h) seen.add(h); else if (m.addedNodes.length) m.addedNodes.forEach(x => x.nodeType === 1 && all(x)); }
    seen.forEach(fix); busy = false;
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
})();
