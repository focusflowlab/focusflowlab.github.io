/*
 * Exam Catch-Up Plan: the scheduling maths. No DOM here, so tests can load it in Node.
 * Dates are 'YYYY-MM-DD' strings built from local getters (never toISOString, which gives the UTC date).
 */
(function (root) {
  'use strict';

  const pad = (n) => String(n).padStart(2, '0');
  const key = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); return key(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };
  const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const round = (h) => Math.round(h * 4) / 4; // quarter hours
  const BLOCK = 1; // hours per checklist block

  /** Hours done on one logged day. A half-ticked block counts half. */
  function hoursDone(day) {
    return (day && day.blocks || []).reduce((s, b) => s + b.h * (b.s === 'done' ? 1 : b.s === 'half' ? 0.5 : 0), 0);
  }

  /** Planned hours on a date: 0 on rest days, the day before the exam, and the exam day onwards. */
  function plannedOn(state, date) {
    if (daysBetween(date, state.examDate) <= 1) return 0;
    if ((state.rest || []).includes(date)) return 0;
    return Number(state.hours[parse(date).getDay()]) || 0;
  }

  /**
   * Where the plan stands on `today`.
   * The work not done yet is spread over every study day left in proportion to its planned hours,
   * so a missed day raises each remaining day a little instead of piling onto tomorrow.
   */
  function status(state, today) {
    const log = state.log || {};
    let doneBefore = 0;
    for (const d in log) if (d < today) doneBefore += hoursDone(log[d]);
    const doneToday = hoursDone(log[today]);
    const remaining = Math.max(0, state.goal - doneBefore); // still to do counting from the start of today
    const days = [];
    for (let d = today; d < state.examDate; d = addDays(d, 1)) {
      const p = plannedOn(state, d);
      if (p > 0) days.push({ date: d, planned: p });
    }
    const capacity = days.reduce((s, x) => s + x.planned, 0);
    const ratio = capacity > 0 ? remaining / capacity : (remaining > 0 ? Infinity : 0);
    const todayPlanned = plannedOn(state, today);
    // Today's list never goes past today's planned hours; any shortfall shows in the meter, not as a longer list.
    const todayTarget = round(todayPlanned * Math.min(1, ratio));
    const needPerDay = days.length ? remaining / days.length : 0;
    const planPerDay = days.length ? capacity / days.length : 0;
    let level = 'ontrack';
    if (remaining <= 0) level = 'done';
    else if (!days.length) level = 'nodays';
    else if (ratio > 1.5) level = 'move';
    else if (ratio > 1.25) level = 'cut';
    else if (ratio > 1.05) level = 'add';
    return { doneBefore, doneToday, remaining, capacity, ratio, studyDays: days.length, todayPlanned, todayTarget,
      todayLeft: Math.max(0, round(todayTarget - doneToday)), needPerDay, planPerDay, level,
      daysToExam: daysBetween(today, state.examDate) };
  }

  /**
   * Weekday hours that fit the goal: each study weekday scaled by the same factor (Mon-Fri if none has hours),
   * rounded up to the half hour the form uses, at most 14 a day.
   */
  function fitHours(state, today) {
    let hours = state.hours.map((h) => Number(h) || 0);
    if (!hours.some((h) => h > 0)) hours = [0, 1, 1, 1, 1, 1, 0];
    const st = status(Object.assign({}, state, { hours }), today);
    if (!isFinite(st.ratio) || st.ratio <= 0) return hours;
    return hours.map((h) => (h > 0 ? Math.min(14, Math.ceil(h * st.ratio * 2 - 1e-9) / 2) : 0));
  }

  /** Phase by how far through the run-up we are (same three phases as the study plans). */
  function phase(state, today) {
    const left = daysBetween(today, state.examDate);
    if (left <= 7) return 'final';
    const total = Math.max(1, daysBetween(state.start || today, state.examDate));
    return 1 - left / total < (state.reviewShare || 0.4) ? 'review' : 'practice';
  }

  /**
   * Today's blocks. Each block goes to the topic furthest behind its share of the work
   * (share = exam weight, 1.5x for weak topics), so topics catch up evenly too.
   */
  function blocksFor(state, topics, today, target) {
    const w = topics.map((t, i) => t.weight * ((state.weak || []).includes(i) ? 1.5 : 1));
    const wsum = w.reduce((a, b) => a + b, 0) || 1;
    const got = topics.map(() => 0);
    for (const d in state.log || {}) if (d < today) for (const b of state.log[d].blocks || []) {
      const i = topics.findIndex((t) => t.name === b.topic);
      if (i >= 0) got[i] += b.h * (b.s === 'done' ? 1 : b.s === 'half' ? 0.5 : 0);
    }
    let total = got.reduce((a, b) => a + b, 0);
    const out = [];
    for (let left = round(target); left > 0.01; left = round(left - BLOCK)) {
      const h = Math.min(BLOCK, left);
      total += h;
      let best = 0, gap = -Infinity;
      w.forEach((x, i) => { const g = (x / wsum) * total - got[i]; if (g > gap + 1e-9) { gap = g; best = i; } });
      got[best] += h;
      const last = out[out.length - 1];
      if (last && last.topic === topics[best].name) last.h += h;
      else out.push({ topic: topics[best].name, h, s: '' });
    }
    return out;
  }

  /** Check an imported backup. Returns a clean state or throws a readable message. */
  function cleanState(raw, examIds) {
    const bad = (m) => { throw new Error(m); };
    if (!raw || typeof raw !== 'object') bad('That file isn’t a catch-up plan backup.');
    const date = /^\d{4}-\d{2}-\d{2}$/;
    if (!examIds.includes(raw.exam)) bad('The backup is for an exam this app doesn’t know.');
    if (!date.test(raw.examDate || '')) bad('The backup has no valid exam date.');
    if (!Array.isArray(raw.hours) || raw.hours.length !== 7) bad('The backup has no weekly hours.');
    const hours = raw.hours.map((h) => Math.min(14, Math.max(0, Number(h) || 0)));
    const goal = Number(raw.goal);
    if (!(goal > 0 && goal < 5000)) bad('The backup has no valid hours goal.');
    const log = {};
    const list = (x) => (Array.isArray(x) ? x : []);
    for (const d in (raw.log && typeof raw.log === 'object') ? raw.log : {}) {
      if (!date.test(d)) continue;
      log[d] = { blocks: list(raw.log[d] && raw.log[d].blocks).filter((b) => b && typeof b.topic === 'string').map((b) =>
        ({ topic: b.topic.slice(0, 120), h: Math.min(14, Math.max(0, Number(b.h) || 0)), s: ['done', 'half'].includes(b.s) ? b.s : '' })) };
    }
    return { v: 1, exam: raw.exam, examDate: raw.examDate, hours, goal, log,
      start: date.test(raw.start || '') ? raw.start : undefined,
      weak: list(raw.weak).filter(Number.isInteger),
      rest: list(raw.rest).filter((d) => typeof d === 'string' && date.test(d)) };
  }

  const api = { key, parse, addDays, daysBetween, hoursDone, plannedOn, status, fitHours, phase, blocksFor, cleanState };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.CatchUp = api;
})(typeof self !== 'undefined' ? self : this);
