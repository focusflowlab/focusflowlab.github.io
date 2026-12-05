/* Exam Catch-Up Plan: the page. Maths is in catchup-core.js. Everything is saved in this browser only. */
(function () {
  'use strict';
  const C = window.CatchUp, EXAMS = window.CATCHUP_EXAMS;
  const STORE = 'ffl-catchup';
  const $ = (id) => document.getElementById(id);
  const form = $('cu-form');
  const today = () => C.key(new Date());
  const fmt = (h) => (Math.round(h * 10) / 10).toString().replace(/\.0$/, '');
  const hrs = (h) => fmt(h) + (fmt(h) === '1' ? ' hour' : ' hours');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const examOf = (id) => EXAMS.find((e) => e.id === id);

  let state = null;
  try { state = C.cleanState(JSON.parse(localStorage.getItem(STORE)), EXAMS.map((e) => e.id)); } catch (e) { state = null; }
  const save = () => localStorage.setItem(STORE, JSON.stringify(state));

  /* ---------- setup ---------- */
  function topicBoxes(exam, weak) {
    $('cu-topics').innerHTML = exam.topics.map((t, i) =>
      `<label class="topic"><input type="checkbox" name="weak" value="${i}"${weak.includes(i) ? ' checked' : ''}>${esc(t.name)}</label>`).join('');
    $('cu-goal-note').textContent = `${exam.name} study plans use about ${exam.min} to ${exam.max} hours. A planning estimate, not an official figure.`;
  }
  // A study plan's "Track this plan" link (?exam=<slug>) picks the exam once, even over a saved plan for another exam.
  const linked = EXAMS.find((e) => e.slug === new URLSearchParams(location.search).get('exam'));
  if (linked) history.replaceState(null, '', location.pathname);
  function openSetup(pick) {
    const exam = pick || (state && examOf(state.exam)) || EXAMS[0];
    const s = state && state.exam === exam.id ? state : null; // the saved plan's values only for the same exam
    form.exam.value = exam.id;
    // Reuse the date and hours saved on the matching study plan page, if any.
    let plan = {};
    try { plan = JSON.parse(localStorage.getItem('ffl-plan-' + exam.id)) || {}; } catch (e) { plan = {}; }
    form.examDate.value = s ? s.examDate : (plan.examDate || '');
    for (let i = 0; i < 7; i++) {
      // Study plan pages store days a week; fill Monday onwards.
      const fromPlan = plan.hoursPerDay ? ([1, 2, 3, 4, 5, 6, 0].indexOf(i) < plan.daysPerWeek ? plan.hoursPerDay : 0) : null;
      if (s) form['h' + i].value = s.hours[i]; else if (fromPlan !== null) form['h' + i].value = fromPlan;
    }
    form.goal.value = s ? s.goal : Math.round((exam.min + exam.max) / 2);
    topicBoxes(exam, s ? s.weak : []);
    $('cu-cancel').hidden = !state;
    $('cu-setup').hidden = false;
    $('cu-today').hidden = true;
    fitNote();
  }
  form.exam.addEventListener('change', () => {
    const exam = examOf(form.exam.value);
    form.goal.value = Math.round((exam.min + exam.max) / 2);
    topicBoxes(exam, []);
    fitNote();
  });
  // The plan the form would save, or null while the date isn't usable yet.
  function draft() {
    const date = form.examDate.value, t = today();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || C.daysBetween(t, date) < 2 || C.daysBetween(t, date) > 400) return null;
    const goal = parseFloat(form.goal.value);
    if (!(goal >= 5 && goal <= 2000)) return null;
    const keep = state && state.exam === form.exam.value;
    return { exam: form.exam.value, examDate: date, goal, hours: [...Array(7)].map((_, i) => Math.max(0, parseFloat(form['h' + i].value) || 0)),
      log: keep ? state.log : {}, rest: keep ? state.rest : [], weak: [] };
  }
  // Under the goal: what the goal needs a study day against what the weekday hours give, before saving.
  function fitNote() {
    const d = draft(), btn = $('cu-fit-btn');
    $('cu-error').textContent = '';
    warned = '';
    if (!d) { $('cu-fit-text').textContent = 'Pick your test date to see whether your hours fit the goal.'; btn.hidden = true; return; }
    const st = C.status(d, today());
    if (!st.studyDays) { $('cu-fit-text').textContent = 'No study days before your test with these hours.'; btn.hidden = !d.hours.every((h) => !h); return; }
    const fits = st.level === 'ontrack' || st.level === 'done';
    $('cu-fit-text').innerHTML = `Your hours give <strong>${hrs(st.capacity)}</strong> over ${st.studyDays} study days. ` + (fits
      ? 'That covers your goal: the plan starts on track.'
      : `Your goal needs <strong>${hrs(st.needPerDay)} a study day</strong>, but you planned ${hrs(st.planPerDay)}. Raise your hours, lower the goal, or pick a later date.`);
    btn.hidden = fits;
  }
  let warned = '';
  form.addEventListener('input', (ev) => { if (ev.target.name !== 'weak') fitNote(); });
  $('cu-fit-btn').addEventListener('click', () => {
    const d = draft();
    if (!d) return;
    C.fitHours(d, today()).forEach((h, i) => { form['h' + i].value = h; });
    fitNote();
    if (C.status(Object.assign(d, { hours: C.fitHours(d, today()) }), today()).level !== 'ontrack')
      $('cu-fit-text').insertAdjacentHTML('beforeend', ' Even 14 hours a day won’t cover it: lower the goal or pick a later date.');
  });
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const exam = examOf(form.exam.value);
    const date = form.examDate.value, t = today();
    const hours = [...Array(7)].map((_, i) => parseFloat(form['h' + i].value) || 0);
    const goal = parseFloat(form.goal.value);
    const [y, m, d] = date.split('-').map(Number), real = new Date(y, m - 1, d);
    let err = '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || real.getMonth() !== m - 1 || real.getDate() !== d) err = 'Pick your test date.';
    else if (C.daysBetween(t, date) < 2) err = 'Your test is too close for a plan. Rest, skim your notes, and trust the work you’ve done.';
    else if (C.daysBetween(t, date) > 400) err = 'That date is more than a year away. Come back nearer the time.';
    else if (hours.some((h) => h < 0 || h > 14)) err = 'Each day’s hours should be between 0 and 14.';
    else if (!hours.some((h) => h > 0)) err = 'Give at least one weekday some study hours.';
    else if (!(goal >= 5 && goal <= 2000)) err = 'The hours goal should be between 5 and 2000.';
    if (err) { $('cu-error').textContent = err; return; }
    // A plan that starts behind needs a second press, so nobody saves a failing plan by accident.
    const sig = JSON.stringify([exam.id, date, hours, goal]), st0 = C.status(draft(), t);
    if (st0.level !== 'ontrack' && st0.level !== 'done' && warned !== sig) {
      warned = sig;
      $('cu-error').textContent = `These hours give ${hrs(st0.planPerDay)} a study day but your goal needs ${hrs(st0.needPerDay)}, so the plan would start behind. Use “Fit my hours to the goal”, lower the goal, or press Save again to keep it as it is.`;
      return;
    }
    const changedExam = !state || state.exam !== exam.id;
    state = {
      v: 1, exam: exam.id, examDate: date, hours, goal,
      weak: [...form.querySelectorAll('input[name="weak"]:checked')].map((b) => +b.value),
      start: changedExam ? t : state.start, log: changedExam ? {} : state.log, rest: changedExam ? [] : state.rest,
    };
    // Today's unticked blocks are rebuilt from the new settings.
    if (state.log[t] && !state.log[t].blocks.some((b) => b.s)) delete state.log[t];
    save();
    render();
  });
  $('cu-cancel').addEventListener('click', render);
  $('cu-edit').addEventListener('click', () => openSetup());

  /* ---------- today ---------- */
  const ADVICE = {
    done: () => 'You’ve put in all the hours you aimed for. Keep up light practice and your error log until test day.',
    ontrack: () => 'You’re on track. Do today’s blocks and you stay there.',
    add: (st) => `You’re a little behind. Add about ${Math.max(15, Math.round((st.needPerDay - st.planPerDay) * 60 / 5) * 5)} minutes a study day, or one extra session this week, and you’re back on track.`,
    cut: () => 'You’re well behind. Adding hours alone won’t close it: cut the lowest-value work (extra reading on topics you already score well on) and keep practice questions and your error log.',
    move: (st, exam) => `At this pace the work won’t fit before your test. Lower your hours goal to what you can really do, or consider moving your test date. Rescheduling rules, deadlines and fees are set by the exam owner: check the <a href="${esc(exam.site)}" rel="noopener">official ${esc(exam.name)} site</a> before you decide.`,
    nodays: () => 'There are no study days left before your test. Rest and trust the work you’ve done.',
  };
  function meter(st, exam) {
    const pct = st.level === 'done' ? 100 : Math.min(100, Math.round((st.planPerDay / (st.needPerDay || 1)) * 100));
    const label = { done: 'Goal reached', ontrack: 'On track', add: 'A little behind', cut: 'Well behind', move: 'Date at risk', nodays: 'Test is here' }[st.level];
    const numbers = st.studyDays ? `<p class="cu-numbers">Needed now: <strong>${hrs(st.needPerDay)} a study day</strong>. Planned: <strong>${hrs(st.planPerDay)}</strong>. ${hrs(st.remaining)} left over ${st.studyDays} study day${st.studyDays === 1 ? '' : 's'}.</p>` : '';
    $('cu-meter').className = 'cu-meter cu-' + st.level;
    $('cu-meter').innerHTML = `<p class="cu-label">On track? <strong>${label}</strong></p>
      <div class="cu-bar" role="img" aria-label="Planned hours cover ${pct}% of the hours now needed"><span style="width:${pct}%"></span></div>
      ${numbers}<p>${ADVICE[st.level](st, exam)}</p>`;
  }
  function render() {
    if (!state) return openSetup(linked);
    const exam = examOf(state.exam), t = today();
    const st = C.status(state, t);
    $('cu-setup').hidden = true;
    $('cu-today').hidden = false;
    const when = st.daysToExam < 0 ? 'test date has passed' : st.daysToExam === 0 ? 'is today' : `in ${st.daysToExam} day${st.daysToExam === 1 ? '' : 's'}`;
    $('cu-sub').textContent = `${exam.name} ${when}. ${hrs(st.doneBefore + st.doneToday)} done of ${hrs(state.goal)}.`;
    meter(st, exam);
    // A list saved by an older version may be longer than today's hours: rebuild it if nothing is ticked yet.
    const cur = state.log[t];
    if (cur && !cur.blocks.some((b) => b.s) && cur.blocks.reduce((a, b) => a + b.h, 0) > st.todayTarget + 0.01) delete state.log[t];
    if (!state.log[t] && st.todayTarget > 0) { state.log[t] = { blocks: C.blocksFor(state, exam.topics, t, st.todayTarget) }; save(); }
    const blocks = (state.log[t] || { blocks: [] }).blocks;
    const phase = { review: 'Content review', practice: 'Practice questions and review', final: 'Final week: light review' }[C.phase(Object.assign({ reviewShare: exam.reviewShare }, state), t)];
    $('cu-blocks').innerHTML = blocks.map((b, i) => `<li class="cu-block${b.s ? ' is-' + b.s : ''}">
        <div><strong>${esc(b.topic)}</strong><span class="muted"> ${hrs(b.h)}, ${phase.toLowerCase()}</span></div>
        <div class="cu-ticks" role="group" aria-label="${esc(b.topic)} progress">
          <button type="button" class="btn btn-soft" data-i="${i}" data-s="done" aria-pressed="${b.s === 'done'}">Done</button>
          <button type="button" class="btn btn-soft" data-i="${i}" data-s="half" aria-pressed="${b.s === 'half'}">Half done</button>
        </div></li>`).join('');
    const rest = state.rest.includes(t);
    $('cu-none').hidden = blocks.length > 0;
    $('cu-none').textContent = rest ? 'Rest day. Nothing to do today; the plan runs over your other days.' : st.daysToExam < 0 ? 'Your test date has passed. Use “Change date or hours” to plan for a new date.' : st.daysToExam <= 1 ? 'Rest today. Sleep early and check your ID and start time.' : 'No study planned today.';
    $('cu-rest').textContent = rest ? 'Undo rest day' : 'Make today a rest day';
    $('cu-rest').hidden = st.daysToExam <= 1 || (!rest && blocks.some((b) => b.s));
  }
  $('cu-blocks').addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-i]');
    if (!btn) return;
    if (!state.log[today()]) return render(); // the day changed since the list was drawn
    const b = state.log[today()].blocks[+btn.dataset.i];
    b.s = b.s === btn.dataset.s ? '' : btn.dataset.s;
    save();
    render();
    const again = $('cu-blocks').querySelector(`button[data-i="${btn.dataset.i}"][data-s="${btn.dataset.s}"]`);
    if (again) again.focus();
  });
  $('cu-rest').addEventListener('click', () => {
    const t = today();
    if (state.rest.includes(t)) state.rest = state.rest.filter((d) => d !== t);
    else { state.rest.push(t); delete state.log[t]; }
    delete state.log[t];
    save();
    render();
  });

  /* ---------- backup ---------- */
  $('cu-export').addEventListener('click', () => {
    if (!state) { $('cu-data-error').textContent = 'Save your plan first.'; return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }));
    a.download = `catch-up-plan-${state.exam}-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('cu-import').addEventListener('change', async (ev) => {
    const file = ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    try {
      if (file.size > 1e6) throw new Error('That file is too big to be a plan backup.');
      let raw;
      try { raw = JSON.parse(await file.text()); } catch (e) { throw new Error('That file isn’t a catch-up plan backup.'); }
      const next = C.cleanState(raw, EXAMS.map((e) => e.id));
      if (state && !confirm('Replace the plan on this device with the backup?')) return;
      state = next;
      save();
      $('cu-data-error').textContent = '';
      render();
    } catch (e) { $('cu-data-error').textContent = e.message; }
  });
  $('cu-reset').addEventListener('click', () => {
    if (!confirm('Delete your plan and ticks from this device? Save a backup first if you may want them back.')) return;
    localStorage.removeItem(STORE);
    state = null;
    form.reset(); // back to the default hours, not the last plan's
    openSetup();
  });

  /* ---------- install + offline ---------- */
  let prompt = null;
  window.addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); prompt = ev; $('cu-install').hidden = false; });
  $('cu-install').addEventListener('click', () => { if (prompt) { prompt.prompt(); prompt = null; $('cu-install').hidden = true; } });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(() => {});

  // A new day starts while the app stays open: redraw.
  let shown = today();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== shown) { shown = today(); render(); } });
  if (linked && state && state.exam !== linked.id) openSetup(linked); else render();
})();
