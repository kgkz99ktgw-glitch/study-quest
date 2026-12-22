import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import '../match.js';
const { candidates, readList, features } = globalThis.KMatch;
const { items } = JSON.parse(await readFile(new URL('../data/base.json', import.meta.url)));
const top = (name, spec, unit = 'M') => candidates({ name, spec, unit }, items);

test('같은 규격은 일치', () => {
  for (const [n, s, u, want] of [
    ['접지용비닐절연전선', 'GV 35SQ', 'M', /F-GV, 35㎟/],
    ['옥외용 비닐절연전선', 'OW 22㎟', 'M', /옥외용.*, 22㎟/],
    ['인입용비닐절연전선(DV)', '2C 2.6mm', 'M', /2심, 2\.6mm/],
    ['600V 가교폴리에틸렌케이블', '0.6/1kV CV 4C×240mm2', 'M', /4C×240㎟/],
    ['파상형 경질폴리에틸렌전선관', 'ELP 100mm', 'M', /, 100mm/],
    ['저독성난연 전선', 'HFIX 1.38mm', 'M', /HFIX, 1\.38mm/],
    ['접지봉', 'Φ14×1000mm', 'EA', /14Φ×1000mm/],
  ]) { const c = top(n, s, u); assert.match(c[0]?.item.spec ?? '없음', want, n); assert.notEqual(c[0].grade, 'near', n + JSON.stringify(c[0].diff)); }
});
test('굵기·심선·도체가 다르면 일치로 나오지 않음', () => {
  assert.ok(top('접지용비닐절연전선', 'GV 38SQ').every(c => c.grade === 'near'));
  assert.ok(top('600V CV케이블', '0.6/1kV CV 5C×240SQ').every(c => c.grade === 'near'));
  assert.ok(top('동심중성선 전력케이블', '22.9kV TR CNCE-W/AL 1C×240SQ').every(c => c.grade === 'near'));
});
test('종류 기호가 다르면 확인 필요', () => {
  const c = top('동심중성선케이블', '22.9kV CNCV-W 1C 60SQ'); assert.ok(c.length); assert.ok(c.every(x => x.grade === 'check'));
});
test('배전 전용 자재는 후보 없음', () => {
  for (const [n, s] of [['콘크리트전주', '16m 700kgf'], ['현수애자', '254mm'], ['주상변압기', '22.9kV 50kVA'], ['경완철', '75×75×3.2×1800mm'], ['피뢰기', '18kV 2.5kA'], ['전력량계', '단상 220V 40A']]) assert.deepEqual(top(n, s, '개').map(c => c.item.spec), [], n);
});
test('목록 읽기: 제목 줄, 앞자리 0, 지수로 깨진 번호, 중복', () => {
  const r = readList([['공사 내역서'], ['No', '자재 번호', '품 명', '규격', '단위', '단가(원)'], ['1', '0123', '전선', 'OW 22', 'M', '1,200'], ['2', '1.23E+09', '전선', '', '', ''], ['3', '0123', '중복', '', '', ''], ['', '', '합계', '', '', '9']]);
  assert.deepEqual([r.items.length, r.items[0].no, r.items[0].price, r.bad, r.broken], [1, '0123', 1200, 1, 1]);
  assert.equal(readList([['a', 'b']]), null);
});
test('품목 자신과 비교하면 규격 차이가 없음', () => {
  for (const x of items.filter((_, i) => i % 97 === 0)) { const c = globalThis.KMatch.compare(features(x), features(x)); if (c) assert.deepEqual(c.diff, [], x.spec); }
});
