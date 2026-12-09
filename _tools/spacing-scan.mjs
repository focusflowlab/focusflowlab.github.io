// Spacing scan: measures the real vertical gaps on every page type at 360, 768, 1280 and 1600px
// and flags any gap that is not on the spacing scale (the --flow-* tokens in assets/site.css).
// Gaps are measured between what you can see: text line boxes, images, controls and anything with a
// background, border or shadow. Empty padding and empty min-height boxes count as gap, as a reader sees it.
// Categories:  section = between top-level blocks of <main> (and main to footer)
//              head    = heading to the thing under it      text = paragraph/list to paragraph/list
//              block   = text to tool, tool to tool, stacked blocks inside a section
//              card    = inner top/bottom space of a card or panel     tight = label to field, tag to title, note under a form
//              rule    = a divider line or hero-wash edge that is not in the middle of its gap
// Run (preview server on :8765, puppeteer-core in $TEMP/hmtools):
//   cp _tools/spacing-scan.mjs $TEMP/hmtools/ && node $TEMP/hmtools/spacing-scan.mjs [out.json] [shotDir]
// Prints SPACING: OK when nothing is off the scale.
import puppeteer from 'puppeteer-core';
import { existsSync, writeFileSync, mkdirSync } from 'fs';

const PAGES = {
  home: '/', 'hub study-plan': '/study-plan/', 'hub tools': '/tools/', 'hub guides': '/guides/', 'hub planners': '/planners/',
  'plan (generated)': '/study-plan/gre/', 'plan nclex (hand)': '/study-plan/nclex/', 'plan mcat (hand)': '/study-plan/mcat/',
  tool: '/tools/exam-countdown/', 'tool schedule': '/tools/study-schedule-maker/', guide: '/guides/active-recall-notes/',
  'planner detail': '/planners/ati-teas-4-week-planner/', 'planner bundle': '/planners/all-exam-planners-bundle/',
  about: '/about/', privacy: '/privacy.html', terms: '/terms.html', 'exam facts': '/exam-facts/', app: '/app/',
  embed: '/embed/exam-countdown/', '404': '/404.html',
};
const WIDTHS = [360, 768, 1280, 1600];
const TOL = 2; // px either side of a scale value
const [outFile, shotDir] = process.argv.slice(2);
const SHOTS = { 'plan nclex (hand)': [1600, 360], 'hub study-plan': [1600, 360], home: [1280], 'planner detail': [1280], guide: [768] };

const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const browser = await puppeteer.launch({ executablePath: exe, headless: 'new' });
const results = [];
let flags = 0;

for (const width of WIDTHS) {
  for (const [type, path] of Object.entries(PAGES)) {
    const p = await browser.newPage();
    await p.setViewport({ width, height: 900 });
    await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await p.goto('http://localhost:8765' + path, { waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {});
    await p.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((e) => e.classList.add('is-in')));
    const r = await p.evaluate((TOL) => {
      const css = getComputedStyle(document.documentElement);
      // the tokens if the page has them; otherwise (an older build) the same scale written out, so a before-run is comparable
      const w = innerWidth, def = { '--flow-section': w <= 640 ? 48 : w <= 960 ? 64 : 80, '--flow-block': w <= 640 ? 24 : w <= 960 ? 32 : 40, '--flow-head': 16, '--flow-text': 16, '--flow-card': 24, '--flow-tight': 8 };
      const tok = (n) => parseFloat(css.getPropertyValue(n)) || def[n];
      const scale = { section: [tok('--flow-section')], head: [tok('--flow-head')], text: [tok('--flow-text')], block: [tok('--flow-block')], tight: [tok('--flow-tight')], card: [tok('--flow-card'), tok('--flow-block')] };
      const SKIP = '.skip, .visually-hidden, .kit-trap, .hub-float, .daily-print, script, style, template, noscript';
      const shown = (e) => { if (e.matches(SKIP) || e.closest('details:not([open]) > :not(summary)')) return false; const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || s.position === 'fixed') return false; const b = e.getBoundingClientRect(); return b.width > 0 || b.height > 0 || s.display === 'contents'; };
      const transparent = (c) => !c || c === 'transparent' || /rgba?\(.*,\s*0\)$/.test(c) || /\/ 0\)$/.test(c);
      const chrome = (e) => { const s = getComputedStyle(e); return !transparent(s.backgroundColor) || s.backgroundImage !== 'none' || s.boxShadow !== 'none' || ['Left', 'Right'].some((k) => parseFloat(s['border' + k + 'Width']) > 0 && !transparent(s['border' + k + 'Color'])) ; };
      const edge = (e) => { const s = getComputedStyle(e); return { top: parseFloat(s.borderTopWidth) > 0 && !transparent(s.borderTopColor), bottom: parseFloat(s.borderBottomWidth) > 0 && !transparent(s.borderBottomColor) }; };
      const REPLACED = /^(IMG|SVG|VIDEO|IFRAME|CANVAS|INPUT|SELECT|TEXTAREA|BUTTON|PICTURE|HR)$/i;
      const U = (a, b) => (!a ? b : !b ? a : { top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom) });
      const hasText = (e) => [...e.childNodes].some((n) => (n.nodeType === 3 && n.textContent.trim()) || (n.nodeType === 1 && getComputedStyle(n).display === 'inline' && !REPLACED.test(n.tagName) && n.textContent.trim()));
      const cache = new Map();
      // visible vertical extent of an element
      const vis = (e) => {
        if (cache.has(e)) return cache.get(e);
        let box = null;
        if (shown(e)) {
          const b = e.getBoundingClientRect(); const s = getComputedStyle(e);
          if (REPLACED.test(e.tagName) || chrome(e)) box = { top: b.top, bottom: b.bottom };
          else {
            const ed = edge(e);
            if (ed.top) box = U(box, { top: b.top, bottom: b.top + parseFloat(s.borderTopWidth) });
            if (ed.bottom) box = U(box, { top: b.bottom - parseFloat(s.borderBottomWidth), bottom: b.bottom });
            if (hasText(e)) {
              box = U(box, { top: b.top + parseFloat(s.paddingTop) + parseFloat(s.borderTopWidth), bottom: b.bottom - parseFloat(s.paddingBottom) - parseFloat(s.borderBottomWidth) });
            }
            for (const c of e.children) box = U(box, vis(c));
          }
        }
        cache.set(e, box); return box;
      };
      const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
      const out = [];
      const add = (cat, a, b, gap, inside = '') => { const s = (scale[cat] || []).filter(Boolean); const off = s.length && !s.some((v) => Math.abs(gap - v) <= TOL); out.push({ cat, from: a, to: b, gap: Math.round(gap), off, inside }); };
      // small parts of one control or label: tag over a title, label over a field, a note under a form
      const MICRO = '.pd-note, label, legend, span, strong, small, .card-tag, .pc-tag, .form-note, .pd-facts, .finder-count, .plan-search-count, .embed-credit, .chips, .filter-chips, .kit-status, .error';
      const HEAD = /^H[1-3]$/; const TEXT = /^(P|UL|OL|BLOCKQUOTE|DL)$/;
      const isText = (e) => TEXT.test(e.tagName) && !chrome(e) && !e.matches('.cards, .pc-grid, .rows, .videos, .chips, .choose-grid, .pd-list, .pd-pages, .pd-benefits, .pd-check, .ruled, .bundle-links, .filter-chips, .pd-steps, .legend, .totals');
      const ATOMIC = 'p, h1, h2, h3, h4, ul, ol, dl, table, form, fieldset, details, figure, label, .fd-read, .fd-controls, .products, .chips, .filter-chips, a, button, nav, picture, img, svg, input, select, textarea, .btn, .chip, .pill, .actions, .offer-actions, .buy, .pd-buy, .sheet-actions, .kit-row, .fields, .totals, .plan-head, .week, .table-scroll';
      // stacked children inside a layout container
      const inset = (c) => { const b = c.getBoundingClientRect(); const s = getComputedStyle(c); const inner = [...c.children].map(vis).reduce(U, null); if (!inner || b.height <= 80 || b.width <= 200) return; if (!c.firstElementChild?.matches('picture, img')) add('card', name(c) + ' top', '', inner.top - b.top - parseFloat(s.borderTopWidth)); add('card', name(c) + ' bottom', '', b.bottom - inner.bottom - parseFloat(s.borderBottomWidth)); };
      const walk = (box, depth, inCard) => {
        if (depth > 6) return;
        const kids = [...box.children].filter((c) => vis(c));
        for (let i = 1; i < kids.length; i++) {
          const a = kids[i - 1], b = kids[i]; const va = vis(a), vb = vis(b);
          if (vb.top < va.bottom - 1) continue; // side by side, or overlapping
          if (a.tagName === 'DETAILS' && b.tagName === 'DETAILS') continue; // accordion rows: the row padding is the component's own
          if (a.getBoundingClientRect().left > b.getBoundingClientRect().right || b.getBoundingClientRect().left > a.getBoundingClientRect().right) continue;
          const cat = a.matches(MICRO.replace('.pd-note, ', '').replace(', .form-note', '')) || b.matches(MICRO) ? 'tight' : HEAD.test(a.tagName) || a.matches('.sheet-title, .tracker-title') ? 'head' : isText(a) && isText(b) ? 'text' : HEAD.test(b.tagName) ? 'block' : inCard ? 'card' : 'block';
          add(cat, name(a), name(b), vb.top - va.bottom, name(box));
        }
        for (const c of kids) {
          if (c.matches(ATOMIC) || getComputedStyle(c).rotate !== 'none') continue;
          if (chrome(c)) inset(c);
          walk(c, depth + 1, inCard || chrome(c));
        }
      };
      const main = document.querySelector('main');
      if (!main) return { out, scale, err: 'no main' };
      let root = main; while (root.children.length === 1 && !root.firstElementChild.matches('section, aside, article')) root = root.firstElementChild;
      // sections: the blocks of <main>, then whatever sits after <main> (page note, hub link), then the footer
      const after = []; for (let up = main; up && up !== document.body; up = up.parentElement) for (let n = up.nextElementSibling; n; n = n.nextElementSibling) if (!n.matches('.site-foot, footer')) after.push(n);
      const secs = [...root.children, ...after].filter((c) => vis(c) && !c.matches('.crumbs'));
      const foot = document.querySelector('.site-foot');
      const list = foot && vis(foot) ? [...secs, foot] : secs;
      // a section's content, without its own top rule; a rule or the edge of a hero wash must sit in the middle of the gap
      const content = (e) => (chrome(e) || REPLACED.test(e.tagName) || hasText(e) ? vis(e) : [...e.children].map(vis).reduce(U, null) || vis(e));
      for (let i = 1; i < list.length; i++) {
        const a = list[i - 1], b = list[i]; const va = content(a), vb = content(b); if (!va || !vb || vb.top < va.bottom - 1) continue;
        add(a.matches('.plan-search') || b.matches('.hub-link') || (a.matches('.doc-head') && b.matches('.choose-grid')) ? 'block' : b.matches(MICRO) ? 'tight' : 'section', name(a), name(b), vb.top - va.bottom);
        const line = !chrome(b) && edge(b).top ? b.getBoundingClientRect().top : a.matches('.wash') ? a.getBoundingClientRect().bottom : null;
        if (line !== null) { const above = line - va.bottom, below = vb.top - line; if (Math.abs(above - below) > TOL + 2) out.push({ cat: 'rule', from: name(a), to: name(b), gap: Math.round(above) + '/' + Math.round(below), off: true }); }
      }
      for (const s of secs) { if (chrome(s)) inset(s); if (!s.matches(ATOMIC)) walk(s, 0, chrome(s)); }
      return { out, scale };
    }, TOL);
    for (const o of r.out) if (o.off) flags++;
    results.push({ type, path, width, scale: r.scale, err: r.err, gaps: r.out });
    if (shotDir && (SHOTS[type] || []).includes(width)) { mkdirSync(shotDir, { recursive: true }); await p.screenshot({ path: `${shotDir}/${type.replace(/[^a-z0-9]+/gi, '-')}-${width}.png`, fullPage: true }); }
    await p.close();
  }
}
await browser.close();
if (outFile) writeFileSync(outFile, JSON.stringify(results, null, 1));
// summary: per category the distinct values seen and how many are off the scale
const sum = {};
for (const r of results) for (const g of r.gaps) { const k = `${r.width} ${g.cat}`; (sum[k] ||= { n: 0, off: 0, vals: {} }); sum[k].n++; if (g.off) sum[k].off++; sum[k].vals[g.gap] = (sum[k].vals[g.gap] || 0) + 1; }
for (const [k, v] of Object.entries(sum)) console.log(k.padEnd(14), `n=${v.n} off=${v.off}`, Object.entries(v.vals).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g, c]) => `${g}px×${c}`).join(' '));
for (const r of results) for (const g of r.gaps) if (g.off) console.log(`OFF ${r.width} ${r.type} ${g.cat} ${g.gap}px  ${g.from} -> ${g.to}${g.inside ? '  in ' + g.inside : ''}`);
console.log(flags ? `SPACING: ${flags} gap(s) off the scale` : 'SPACING: OK');
process.exitCode = flags ? 1 : 0;
