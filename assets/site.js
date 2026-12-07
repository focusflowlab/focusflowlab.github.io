// One gentle reveal for sections marked data-reveal. Content is visible without this script.
(() => {
  const items = document.querySelectorAll('[data-reveal]');
  if (!items.length || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fold = innerHeight;
  const below = [...items].filter((el) => el.getBoundingClientRect().top > fold);
  if (!below.length) return;
  document.documentElement.classList.add('js-reveal');
  items.forEach((el) => { if (!below.includes(el)) el.classList.add('is-in'); });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  below.forEach((el) => io.observe(el));
})();

// Mega menu: the section links open a panel. Without this script they simply go to the section page.
(() => {
  const items = [...document.querySelectorAll('.nav-item')];
  if (!items.length) return;
  document.documentElement.classList.add('js-nav');
  const close = (except) => items.forEach((it) => {
    if (it === except) return;
    it.classList.remove('open');
    it.querySelector('.nav-trigger').setAttribute('aria-expanded', 'false');
  });
  items.forEach((it) => {
    const trigger = it.querySelector('.nav-trigger');
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const open = !it.classList.contains('open');
      close(it);
      it.classList.toggle('open', open);
      trigger.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.nav-item')) close(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = items.find((it) => it.classList.contains('open'));
    if (open) { close(); open.querySelector('.nav-trigger').focus(); }
  });
})();

// Study Focus Kit signup: sends the email straight to MailerLite only when the form is submitted.
// No third-party script loads before that, so nothing is stored in the visitor's browser.
(() => {
  const form = document.getElementById('kit-form');
  if (!form) return;
  // Kept out of the HTML so spam bots that scrape form addresses find nothing to post to.
  const endpoint = 'https://assets.mailerlite.com/jsonp/' + ['2740917', 'forms', '202322886786024656', 'subscribe'].join('/');
  const input = form.querySelector('#kit-email');
  const status = form.querySelector('#kit-status');
  const button = form.querySelector('button[type="submit"]');
  const say = (text, bad) => { status.textContent = text; status.classList.toggle('is-error', !!bad); input.setAttribute('aria-invalid', bad ? 'true' : 'false'); };
  input.addEventListener('input', () => { delete form.dataset.sent; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.website.value) return; // spam trap
    const email = input.value.trim();
    if (!email && form.dataset.sent) return; // a fast double-click lands after the reset: keep the "Check your inbox" message
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('Please enter a valid email address.', true); input.focus(); return; }
    button.disabled = true;
    say('Sending\u2026');
    try {
      const data = new FormData(form);
      data.delete('website');
      const res = await fetch(endpoint, { method: 'POST', body: data });
      const json = await res.json();
      if (json.success) {
        form.reset(); form.dataset.sent = '1';
        say('Done. Your kit is on its way: check your inbox for an email from FocusFlow Lab in a minute or two. Not there? Check Promotions or Spam.');
      } else {
        const msg = json.errors && json.errors.fields && json.errors.fields.email ? json.errors.fields.email[0] : 'Something went wrong. Please try again.';
        say(msg, true);
      }
    } catch {
      say('We couldn\u2019t reach the signup service. Please try again, or email hello@thefocusflowlab.com.', true);
    } finally {
      button.disabled = false;
    }
  });
})();

// Copy buttons: <button data-copy="element-id">
document.querySelectorAll('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const el = document.getElementById(btn.dataset.copy);
    const status = btn.parentElement.querySelector('.copy-status');
    try { await navigator.clipboard.writeText(el.value); if (status) status.textContent = 'Copied.'; }
    catch { el.select(); if (status) status.textContent = 'Press Ctrl+C to copy.'; }
  });
});

// Filter a list of cards as you type: <div data-filter-for="list-id"> with an input inside.
(() => {
  document.querySelectorAll('[data-filter-for]').forEach((box) => {
    const list = document.getElementById(box.dataset.filterFor);
    const input = box.querySelector('input');
    const count = box.querySelector('[role="status"]');
    const empty = box.querySelector('.plan-search-empty');
    if (!list || !input) return;
    box.hidden = false;
    const items = [...list.children];
    const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ');
    const text = items.map((li) => ' ' + norm([...li.querySelectorAll('span, h2')].map((el) => el.textContent).join(' ') + ' ' + (li.dataset.alias || '')).replace(/\s+/g, ' '));
    const tagOf = (li) => (li.querySelector('.card-tag') || {}).textContent || '';
    let activeTag = '';
    const chipBox = box.hasAttribute('data-chips') ? box.querySelector('.filter-chips') : null;
    if (chipBox) {
      const tags = ['All', ...new Set(items.map(tagOf).filter(Boolean))];
      tags.forEach((tag) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'chip'; b.textContent = tag;
        b.setAttribute('aria-pressed', String(tag === 'All'));
        b.addEventListener('click', () => {
          activeTag = tag === 'All' ? '' : tag;
          chipBox.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
          input.dispatchEvent(new Event('input'));
        });
        chipBox.appendChild(b);
      });
    }
    input.addEventListener('input', () => {
      const words = norm(input.value).split(/\s+/).filter(Boolean);
      let shown = 0;
      items.forEach((li, i) => {
        const match = (!activeTag || tagOf(li) === activeTag) && words.every((w) => text[i].includes(' ' + w));
        li.hidden = !match;
        if (match) shown += 1;
      });
      const noun = box.dataset.noun || (box.classList.contains('guide-filter') ? 'guide' : 'plan');
      const filtering = words.length || activeTag;
      count.textContent = filtering ? `${shown} ${shown === 1 ? noun : noun + 's'} found` : '';
      if (empty) empty.hidden = shown > 0 || !filtering;
    });
  });
})();

// "Try an example": fills a tool's fields with sample values. "+N" in a date field means N days from today.
document.querySelectorAll('[data-example-for]').forEach((btn) => {
  // Visitors who already have their own saved numbers don't see the example, so it can't overwrite them.
  window.addEventListener('load', () => {
    const ids = Object.keys(JSON.parse(btn.dataset.example));
    const hasOwn = ids.some((id) => { const el = document.getElementById(id); return el && el.value.trim() !== ''; });
    if (hasOwn) btn.closest('.example-row').hidden = true;
  });
  btn.addEventListener('click', () => {
    const form = document.getElementById(btn.dataset.exampleFor);
    if (!form) return;
    const values = JSON.parse(btn.dataset.example);
    Object.entries(values).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (el.type === 'date' && value.startsWith('+')) {
        const d = new Date();
        d.setDate(d.getDate() + Number(value.slice(1)));
        value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); // local date, not UTC
      }
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    form.requestSubmit();
  });
});

// Exam and deadline dates can't be in the past: the picker starts at today.
(() => {
  const d = new Date();
  const today = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  document.querySelectorAll('#examDate, #deadline').forEach((el) => { if (!el.min) el.min = today; });
})();

// Tag store links with the page they came from, so Gumroad's analytics can show which pages send buyers.
(() => {
  const page = location.pathname.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home';
  document.querySelectorAll('a[href^="https://store.thefocusflowlab.com/"]').forEach((a) => {
    const u = new URL(a.href);
    u.searchParams.set('utm_source', 'thefocusflowlab');
    u.searchParams.set('utm_medium', 'site');
    u.searchParams.set('utm_campaign', page);
    a.href = u.toString();
  });
})();

// Theme switch: light or dark, remembered in this browser. Without it the page follows the device setting.
(() => {
  const btn = document.querySelector('.theme-toggle');
  if (!btn) return;
  const root = document.documentElement;
  const current = () => root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const label = () => btn.setAttribute('aria-label', current() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  label();
  btn.addEventListener('click', () => {
    const next = current() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('ffl-theme', next); } catch {}
    label();
  });
})();

// The "All planners" pill on planner pages fades in once you scroll past the top.
(() => {
  const pill = document.querySelector('.hub-float');
  if (!pill) return;
  let on = false;
  const update = () => {
    const show = scrollY > 400;
    if (show !== on) { on = show; pill.classList.toggle('is-visible', show); }
  };
  addEventListener('scroll', update, { passive: true });
  update();
})();
