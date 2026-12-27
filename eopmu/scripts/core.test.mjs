import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const EM = createRequire(import.meta.url)('../core.js');
const eq = assert.deepEqual;
const base = () => ({ people: [{ id: 'a', name: '가' }, { id: 'b', name: '나' }], duties: [], tasks: [] });

test('기한일: 말일, 분기, 해 넘김', () => {
  eq(EM.occurrences({ t: 'month', d: 31 }, '2027-01-15', '2027-04-30'), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  eq(EM.occurrences({ t: 'quarter', d: 10 }, '2026-12-01', '2027-06-30'), ['2026-12-10', '2027-03-10', '2027-06-10']);
  eq(EM.occurrences({ t: 'year', m: 2, d: 29 }, '2027-01-01', '2028-12-31'), ['2027-02-28', '2028-02-29']);
  eq(EM.occurrences({ t: 'week', d: 1 }, '2026-12-27', '2027-01-05'), ['2026-12-28', '2027-01-04']);
  eq(EM.occurrences({ t: 'day' }, '2026-12-26', '2026-12-28'), ['2026-12-28']);
});
test('주기 읽기는 쓰기와 맞고, 모르면 null', () => {
  for (const c of [{ t: 'day' }, { t: 'week', d: 3 }, { t: 'month', d: 25 }, { t: 'month', d: 31 }, { t: 'quarter', d: 10 }, { t: 'year', m: 3, d: 2 }]) eq(EM.parseCycle(EM.cycleText(c)), c);
  eq(EM.parseCycle('매월 말'), { t: 'month', d: 31 });
  eq(EM.parseCycle('수시'), { t: 'none' });
  eq(EM.parseCycle('매월 셋째 주'), null);
  eq(EM.parseCycle('격주'), null);
  eq(EM.parseCycle('매년 13월 1일'), null);
});
test('반복 업무는 한 번만 생기고, 지워도 되살아나지 않는다', () => {
  const S = base(); S.duties.push({ id: 'u', name: '급여', main: 'a', sub: 'b', cycle: { t: 'month', d: 5 } });
  assert.equal(EM.generate(S, '2026-12-27'), 1);
  assert.equal(EM.generate(S, '2026-12-27'), 0);
  S.tasks = [];
  assert.equal(EM.generate(S, '2026-12-28'), 0);
  assert.equal(EM.generate(S, '2027-03-01'), 2, '앱을 오래 안 열어도 놓친 달이 남는다');
});
test('매일 업무는 밀린 날을 쌓지 않는다', () => {
  const S = base(); S.duties.push({ id: 'u', name: '점검', main: 'a', cycle: { t: 'day' }, gen: '2026-12-01' });
  assert.equal(EM.generate(S, '2026-12-28'), 1);
});
test('정담당 부재면 부담당, 둘 다 부재면 정담당', () => {
  const S = base(), u = { main: 'a', sub: 'b' };
  assert.equal(EM.pick(S, u), 'a'); S.people[0].away = true;
  assert.equal(EM.pick(S, u), 'b'); S.people[1].away = true;
  assert.equal(EM.pick(S, u), 'a'); S.people.forEach(p => p.gone = true);
  assert.equal(EM.pick(S, u), '');
});
test('주기를 바꾸면 예정분을 바꾸되 진행 중인 것은 남긴다', () => {
  const S = base(), u = { id: 'u', name: '보고', main: 'a', cycle: { t: 'week', d: 1 } }; S.duties.push(u);
  EM.generate(S, '2026-12-27'); u.cycle = { t: 'week', d: 3 }; EM.resetCycle(S, u, '2026-12-27'); EM.generate(S, '2026-12-27');
  eq(S.tasks.map(t => t.due), ['2026-12-30']);
  S.tasks[0].st = 'doing'; EM.resetCycle(S, u, '2026-12-27'); EM.generate(S, '2026-12-27');
  eq(S.tasks.map(t => t.due), ['2026-12-30']);
});
test('엑셀 붙여넣기: 제목 줄, 병합 칸, 따옴표 줄바꿈, 다시 넣기', () => {
  const S = base();
  const x = '2027년 업무분장표\t\t\t\t\t\n분야\t업무명\t정 담당\t부(담당)\t주기\t비고\n총무\t급여\t가\t다\t매월 25일\t"한 줄\n두 줄"\n\t비품\t나\t\t격주\t\n회계\t결산\t\t\t\t';
  const r = EM.importDuties(S, x, '2026-12-27');
  eq([r.added, r.people, r.nobody, r.badCycle], [3, 1, 1, ['비품: 격주']]);
  eq(S.duties.map(u => u.cat), ['총무', '총무', '회계']);
  assert.equal(S.duties[0].desc, '한 줄\n두 줄'); assert.equal(S.duties[0].main, 'a');
  const r2 = EM.importDuties(S, x, '2026-12-27');
  eq([r2.added, r2.updated, r2.people], [0, 3, 0]);
  assert.throws(() => EM.importDuties(S, '아무 글', '2026-12-27'));
});
test('CSV 왕복과 수식 막기', () => {
  const rows = [['업무', '비고'], ['a,b', '=1+1'], ['"q"', '줄\n바꿈']], s = EM.toCSV(rows);
  assert.match(s, /'=1\+1/); eq(EM.parseTable(s), rows);
});
