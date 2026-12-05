// Tests for the catch-up rescheduling maths (app/catchup-core.js). Run: node _tools/catchup-tests.mjs  (no browser needed)
import { createRequire } from 'module';
const C = createRequire(import.meta.url)('../app/catchup-core.js');
let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failed++; };
const near = (a, b) => Math.abs(a - b) < 0.01;
const base = (o = {}) => Object.assign({ exam: 'x', examDate: '2027-01-31', hours: [0, 2, 2, 2, 2, 2, 0], goal: 40, log: {}, rest: [], weak: [] }, o);
const topics = [{ name: 'A', weight: 50 }, { name: 'B', weight: 30 }, { name: 'C', weight: 20 }];
const T = '2027-01-04'; // a Monday

// 1. Dates: local calendar arithmetic, across the DST change and month ends
check(C.addDays('2026-03-07', 1) === '2026-03-08' && C.addDays('2026-11-01', 1) === '2026-11-02' && C.addDays('2027-01-31', 1) === '2027-02-01', 'addDays crosses DST and month ends');
check(C.daysBetween('2026-12-31', '2027-01-02') === 2, 'daysBetween counts calendar days');

// 2. Capacity: weekdays only, nothing on the day before the exam or after
const s0 = C.status(base(), T);
// Mon 4 Jan .. Sat 30 Jan (31st is exam, 30th rest): weekdays 4-8, 11-15, 18-22, 25-29 = 20 days x 2 h
check(s0.studyDays === 20 && near(s0.capacity, 40), `capacity 20 days / 40 h (got ${s0.studyDays} / ${s0.capacity})`);
check(near(s0.ratio, 1) && s0.level === 'ontrack' && near(s0.todayTarget, 2), 'on schedule: ratio 1, today 2 h');
check(C.plannedOn(base({ examDate: '2027-01-30' }), '2027-01-29') === 0, 'day before the exam is a rest day');

// 3. A missed day spreads over all remaining days, not onto tomorrow
const missed = base({ start: T, goal: 40 });
const tue = C.status(missed, '2027-01-05'); // Monday missed: 40 h over 19 days x 2 h = 38 h
check(near(tue.ratio, 40 / 38) && near(tue.todayTarget, 2), `missed Monday: ratio 40/38, Tuesday target ${tue.todayTarget} (2.1 rounded to the quarter hour, not 4)`);
check(tue.todayTarget < 2.5, 'tomorrow does not get the whole backlog');
check(near(tue.remaining, 40), 'nothing done yet: 40 h remain');

// 4. Partial ticks count half; today's ticks don't move today's target
const part = base({ log: { [T]: { blocks: [{ topic: 'A', h: 1, s: 'done' }, { topic: 'B', h: 1, s: 'half' }] } } });
check(near(C.hoursDone(part.log[T]), 1.5), 'done + half = 1.5 h');
const ps = C.status(part, T);
check(near(ps.todayTarget, 2) && near(ps.todayLeft, 0.5), 'today target fixed, 0.5 h left after ticks');
const next = C.status(part, '2027-01-05');
check(near(next.remaining, 38.5) && near(next.ratio, 38.5 / 38), 'the 0.5 h shortfall spreads over the 19 days left');

// 5. Rest days don't count as study days and the work moves to other days
const rested = C.status(base({ rest: ['2027-01-05'] }), T);
check(rested.studyDays === 19 && near(rested.capacity, 38), 'rest day removed from capacity');

// 6. Advice thresholds
const lvl = (goal) => C.status(base({ goal }), T).level;
check(lvl(41) === 'ontrack' && lvl(45) === 'add' && lvl(55) === 'cut' && lvl(70) === 'move', `levels: ${lvl(41)} ${lvl(45)} ${lvl(55)} ${lvl(70)}`);
check(C.status(base({ goal: 40, log: { '2027-01-01': { blocks: [{ topic: 'A', h: 40, s: 'done' }] } } }), T).level === 'done', 'goal reached');
check(C.status(base({ examDate: '2027-01-05' }), T).level === 'nodays', 'no study days left');
// 7. Changing hours rebuilds: more hours a day lowers the ratio
check(C.status(base({ goal: 55, hours: [0, 3, 3, 3, 3, 3, 0] }), T).level === 'ontrack', 'raising hours puts the plan back on track');
check(C.status(base({ goal: 55, examDate: '2027-02-14' }), T).level === 'ontrack', 'moving the date later puts it back on track');

// 8. Blocks add up to the target and follow topic weights over time
const b = C.blocksFor(base(), topics, T, 2.25);
check(near(b.reduce((s, x) => s + x.h, 0), 2.25), 'blocks add up to today\'s target');
const many = C.blocksFor(base(), topics, T, 10), by = (n) => many.filter((x) => x.topic === n).reduce((s, x) => s + x.h, 0);
check(by('A') === 5 && by('B') === 3 && by('C') === 2, `10 h split 5/3/2 by weight (got ${by('A')}/${by('B')}/${by('C')})`);
const behindB = C.blocksFor(base({ log: { '2027-01-01': { blocks: [{ topic: 'A', h: 5, s: 'done' }] } } }), topics, T, 1);
check(behindB[0].topic === 'B', 'the topic furthest behind gets the next block');

// 9. Backup import is validated
const ok = C.cleanState(base({ log: { [T]: { blocks: [{ topic: 'A', h: 99, s: 'evil' }] } } }), ['x']);
check(ok.log[T].blocks[0].h === 14 && ok.log[T].blocks[0].s === '', 'import clamps hours and unknown tick states');
let threw = 0;
for (const bad of [null, { exam: 'nope' }, base({ examDate: 'x' }), base({ hours: [1] }), base({ goal: -1 })]) { try { C.cleanState(bad, ['x']); } catch (e) { threw++; } }
check(threw === 5, 'bad backups are refused');

// 10. Today's list never exceeds today's planned hours; the shortfall shows in the meter
const behind = C.status(base({ goal: 60 }), T);
check(near(behind.todayTarget, 2) && behind.needPerDay > 2.9, `behind: today capped at 2 h planned (got ${behind.todayTarget}), need ${behind.needPerDay} h shown`);
const ahead = C.status(base({ goal: 20 }), T);
check(near(ahead.todayTarget, 1), 'ahead: today shrinks to the share needed');
// 11. Setup: fitted hours put a too-big goal on track (MCAT-style: 3 h Mon-Fri, 400 h, 60 days)
const big = base({ examDate: C.addDays(T, 60), hours: [0, 3, 3, 3, 3, 3, 0], goal: 400 });
check(C.status(big, T).level === 'move', 'default 3 h vs 400 h is flagged before saving');
const fit = C.fitHours(big, T);
check(C.status(Object.assign({}, big, { hours: fit }), T).level === 'ontrack' && fit[0] === 0 && fit[1] <= 14, `fitted hours ${fit.join(',')} start on track, days off stay off`);
check(C.fitHours(base({ hours: [0, 0, 0, 0, 0, 0, 0] }), T)[1] > 0, 'no hours at all: fits Mon-Fri');

// 12. Malformed backups give a readable message or a clean state, never a TypeError
const odd = { exam: 'x', examDate: '2027-01-31', hours: [0, 2, 2, 2, 2, 2, 0], goal: 40, log: { '2027-01-04': null, '2027-01-05': { blocks: 'x' } }, weak: 'x', rest: [5, null, '2027-01-06'] };
let cs = null; try { cs = C.cleanState(odd, ['x']); } catch (e) { cs = e; }
check(cs && !(cs instanceof Error) && cs.log['2027-01-04'].blocks.length === 0 && cs.weak.length === 0 && cs.rest.join() === '2027-01-06', 'odd log/weak/rest values are dropped, not thrown');
let msg = ''; try { C.cleanState([1, 2], ['x']); } catch (e) { msg = e.message; }
check(/exam/.test(msg), 'an array file gets a readable message');

console.log(failed ? `${failed} FAILED` : 'ALL PASSED');
process.exit(failed ? 1 : 0);
