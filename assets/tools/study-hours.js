// Study hours calculator: weekly study time outside class from credit hours (2 h per credit, 3 for hard courses).
(() => {
  const $ = (id) => document.getElementById(id);
  const form = $('hours-form');
  const out = $('hours-result');
  const err = $('hours-error');
  const key = 'ffl-study-hours';

  try {
    const s = JSON.parse(localStorage.getItem(key) || 'null');
    if (s) ['credits', 'hardCredits', 'jobHours', 'studyDays'].forEach((k) => { if (typeof s[k] === 'string' && s[k]) $(k).value = s[k]; });
  } catch {}
  if (!$('studyDays').value) $('studyDays').value = '6'; // a junk saved value leaves a select blank

  const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString('en-US');

  function calc(submitted) {
    const C = ffField($('credits')), H = ffField($('hardCredits')), J = ffField($('jobHours'));
    const fail = (msg) => { err.textContent = msg; out.hidden = true; };
    if (C.v === null && H.ok && J.ok) return fail(submitted === true ? 'Enter your credit hours.' : '');
    if (!C.ok) return fail('Credit hours: a number from 1 to 30.');
    const credits = C.v, hard = H.v ?? 0, job = J.v ?? 0;
    if (!H.ok || hard > credits) return fail('Hard-course credits: from 0 up to your total credit hours.');
    if (!J.ok) return fail('Job hours: from 0 to 100 a week.');
    err.textContent = '';
    const study = 2 * credits + hard; // 2 per credit, plus 1 more for each hard one
    $('r-week').textContent = fmt(study) + ' h';
    $('r-day').textContent = fmt(study / Number($('studyDays').value)) + ' h';
    $('r-total').textContent = fmt(study + credits + job) + ' h';
    $('r-note').textContent = study + credits + job > 60
      ? 'That is over 60 hours a week. Think about dropping a course or working fewer hours, and talk to your adviser early.'
      : 'Put the study hours in your calendar like classes, so they have a fixed time.';
    out.hidden = false;
    ffSave(key, { credits: $('credits').value, hardCredits: $('hardCredits').value, jobHours: $('jobHours').value, studyDays: $('studyDays').value });
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); calc(true); });
  form.addEventListener('input', () => calc());
  form.addEventListener('change', () => calc());
  calc();
})();
