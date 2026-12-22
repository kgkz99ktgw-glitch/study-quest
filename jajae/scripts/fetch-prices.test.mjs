import test from 'node:test';
import assert from 'node:assert/strict';
import { collect, merge, normalize, parse, windows, SOURCES } from './fetch-prices.mjs';

const row = { prdctClsfcNoNm: '철근', krnPrdctNm: '철근, SD400, D13', unit: '톤', prce: '1,000', nticeDt: '2026-12-01 10:00', prdctIdntNo: '1' };
const body = (items, total = items.length) => JSON.stringify({ response: { header: { resultCode: '00' }, body: { items, totalCount: total } } });
const config = { firstMonths: 1, keepMonths: 24, mallKeywords: [] };
const now = new Date('2026-12-22T00:00:00Z');

test('단가·날짜 정리, 단가 없는 줄 제외', () => {
  const o = normalize(row, SOURCES[0]);
  assert.equal(o.price, 1000); assert.equal(o.date, '2026-12-01');
  assert.equal(normalize({ ...row, prce: '' }, SOURCES[0]), null);
});
test('이력 합치기: 순서와 무관하게 최신 단가, 오래된 품목 제외', () => {
  const a = normalize(row, SOURCES[0]), b = normalize({ ...row, prce: '900', nticeDt: '2026-11-01' }, SOURCES[0]);
  const [m] = merge([a], [b], '2025-01-01');
  assert.equal(m.price, 1000); assert.deepEqual(m.hist, [['2026-11-01', 900], ['2026-12-01', 1000]]);
  assert.equal(merge([a], [], '2027-01-01').length, 0);
});
test('조회 기간은 한국시간 기준 월 단위', () =>
  assert.deepEqual(windows(2, new Date('2026-12-31T16:00:00Z')), [['20270101', '20270101'], ['20261201', '20261231']]));
test('오류 응답', () => {
  assert.throws(() => parse('<r><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg></r>'), /NOT_REGISTERED/);
  assert.equal(parse('{"response":{"header":{"resultCode":"03"}}}').total, 0);
});
test('여러 쪽 수집, 일부 실패해도 기존 자료 유지, 키 숨김', async () => {
  const fetcher = async u => {
    if (u.includes('MtrilBildng')) return new Response('bad KEY1', { status: 403 });
    if (!u.includes('MtrilEngrk')) return new Response(body([]));
    return new Response(body([{ ...row, prdctIdntNo: u.includes('pageNo=1') ? '1' : '2' }], 2));
  };
  const r = await collect({ key: 'KEY1', old: { items: [] }, config, now, fetcher, wait: 0, log() {} });
  assert.equal(r.items.length, 2); assert.equal(r.errors.length, 1); assert.ok(!r.errors[0].includes('KEY1'));
});
test('항목 이름이 바뀌면 조용히 넘어가지 않고 실패', async () => {
  const r = await collect({ key: 'K', old: { items: [] }, config, now, fetcher: async () => new Response(body([{ foo: 1 }])), log() {} });
  assert.equal(r.errors.length, SOURCES.length); assert.match(r.errors[0], /foo/);
});
test('명세의 공급지역·부가세 항목, 게이트웨이 오류', () => {
  const o = normalize({ ...row, splyJrsdctRgnNm: '서울', vatYnNm: '별도' }, SOURCES[0]);
  assert.equal(o.region, '서울'); assert.equal(o.vat, '별도');
  assert.throws(() => parse('{"OpenAPI_ServiceResponse":{"cmmMsgHeader":{"returnAuthMsg":"등록되지 않은 서비스키","returnReasonCode":"30"}}}'), /30 등록되지/);
});
test('계약이 끝난 쇼핑몰 품목은 제외', () => {
  const a = normalize({ ...row, cntrctEndDate: '2026-12-21' }, SOURCES[0]);
  assert.equal(merge([a], [], '', '2026-12-22').length, 0); assert.equal(merge([a], [], '', '2026-12-21').length, 1);
});
test('서버에 닿지 않으면 첫 실패에서 중단', async () => {
  const r = await collect({ key: 'K', old: { items: [] }, config, now, wait: 0, log() {}, fetcher: async () => { throw new TypeError('fetch failed'); } });
  assert.equal(r.errors.length, 1);
});
test('공개 파일 변환: 따옴표·쉼표, 단가 없는 줄과 중복 제외, 열 이름 확인', async () => {
  const { convert } = await import('./fetch-base.mjs');
  const h = '공통자재구분,자재코드,자원명,자원규격명,단위,재료비단가,비고내용\n';
  const r = convert(h + '토목,1,철근,"D13, 8m",톤,"1,200",\n토목,1,철근,"D13, 8m",톤,"1,200",\n토목,2,못,,kg,0,\n', '2025-09-11');
  assert.deepEqual(r.items, [{ cat: '토목', code: '1', name: '철근', spec: 'D13, 8m', unit: '톤', price: 1200 }]);
  assert.throws(() => convert('a,b\n1,2', ''), /열이 없습니다/);
});
