// 조달청 자재 단가 수집 (GitHub Actions에서 실행)
// 공공데이터포털 인증키를 Secret DATA_GO_KR_KEY 로 받아 data/prices.json 을 갱신합니다.
// 인증키는 로그에 남기지 않습니다. 하나라도 실패하면 받은 만큼 저장하고 실패(빨간불)로 끝냅니다.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const HOST = 'https://apis.data.go.kr/1230000';
export const SOURCES = [
  { cat: '토목',     src: '시설공통자재', path: 'ao/PriceInfoService/getPriceInfoListFcltyCmmnMtrilEngrk' },
  { cat: '건축',     src: '시설공통자재', path: 'ao/PriceInfoService/getPriceInfoListFcltyCmmnMtrilBildng' },
  { cat: '기계설비', src: '시설공통자재', path: 'ao/PriceInfoService/getPriceInfoListFcltyCmmnMtrilMchnEqp' },
  { cat: '전기·통신', src: '시설공통자재', path: 'ao/PriceInfoService/getPriceInfoListFcltyCmmnMtrilElctyIrmc' },
  { cat: '시공(토목)', src: '시장시공가격', path: 'ao/PriceInfoService/getPriceInfoListMrktCnstrctPcEngrk' },
  { cat: '시공(건축)', src: '시장시공가격', path: 'ao/PriceInfoService/getPriceInfoListMrktCnstrctPcBildng' },
  { cat: '시공(기계)', src: '시장시공가격', path: 'ao/PriceInfoService/getPriceInfoListMrktCnstrctPcMchnEqp' },
];
export const MALL = { cat: '쇼핑몰', src: '종합쇼핑몰', path: 'at/ShoppingMallPrdctInfoService/getMASCntrctPrdctInfoList' };

// 응답 항목 이름 (공공데이터포털 공식 명세 기준, 2026-12 확인)
const F = {
  code: ['prdctIdntNo', 'prdctClsfcNo'],
  name: ['prdctClsfcNoNm', 'krnPrdctNm'],
  spec: ['prdctSpecNm', 'krnPrdctNm'],
  unit: ['unit', 'prdctUnit'],
  price: ['prce', 'cntrctPrceAmt'],
  region: ['splyJrsdctRgnNm', 'prdctSplyRgnNm'],
  terms: ['dlvryCndtnNm', 'prdctDlvryCndtnNm'],
  vat: ['vatYnNm', 'vatAplDivNm'],
  corp: ['cntrctCorpNm'],
  date: ['nticeDt', 'cntrctBgnDate', 'rgstDt'],
  end: ['cntrctEndDate'],
};
const pick = (r, ks) => { for (const k of ks) { const v = String(r[k] ?? '').trim(); if (v) return v; } return ''; };
const day = s => { const d = s.replace(/\D/g, '').slice(0, 8); return d.length === 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : ''; };

export function normalize(r, s) {
  const o = { src: s.src, cat: s.cat };
  for (const k in F) o[k] = pick(r, F[k]);
  o.price = Number(o.price.replace(/,/g, ''));
  o.date = day(o.date);
  o.end = day(o.end);
  if (!o.end) delete o.end;
  if (!o.name || !(o.price > 0)) return null;
  if (o.spec === o.name) o.spec = '';
  o.vat = ({ Y: '부가세 포함', N: '부가세 별도' })[o.vat] ?? o.vat;
  o.id = [o.src, o.cat, o.code, o.name, o.spec, o.unit, o.region, o.terms, o.corp].join('|');
  return o;
}

// 같은 품목·규격·지역은 하나로 합치고 최근 단가 이력(날짜 오름차순, 최대 12개)을 남깁니다.
export function merge(old, fresh, cutoff, today = '') {
  const m = new Map();
  for (const it of [...old, ...fresh]) {
    const prev = m.get(it.id);
    const h = new Map([...(prev?.hist ?? []), ...(it.hist ?? [[it.date, it.price]])]);
    const hist = [...h].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-12);
    const [date, price] = hist.at(-1);
    m.set(it.id, { ...prev, ...it, date, price, hist });
  }
  return [...m.values()].filter(x => (x.end ? x.end >= today : !x.date || x.date >= cutoff))
    .sort((a, b) => a.name.localeCompare(b.name, 'ko') || a.spec.localeCompare(b.spec, 'ko'));
}

export function windows(months, now = new Date()) {
  const f = d => d.toISOString().slice(0, 10).replace(/-/g, '');
  const kst = new Date(+now + 9 * 36e5), out = [];
  for (let i = 0; i < months; i++) {
    const a = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth() - i, 1));
    const b = i ? new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth() - i + 1, 0)) : kst;
    out.push([f(a), f(b)]);
  }
  return out;
}

export function parse(text) {
  let j;
  try { j = JSON.parse(text); } catch {
    const m = text.match(/<(?:returnAuthMsg|resultMsg|errMsg)>([^<]+)/);
    throw new Error(m ? m[1] : `JSON이 아닌 응답: ${text.slice(0, 80)}`);
  }
  const gw = j.OpenAPI_ServiceResponse?.cmmMsgHeader;
  if (gw) throw new Error(`${gw.returnReasonCode} ${gw.returnAuthMsg ?? gw.errMsg}`);
  const res = j.response ?? Object.values(j)[0] ?? {};
  const code = String(res.header?.resultCode ?? '');
  if (code === '03') return { rows: [], total: 0 }; // 자료 없음
  if (!/^0+$/.test(code)) throw new Error(`${code} ${res.header?.resultMsg ?? '알 수 없는 응답'}`);
  const it = res.body?.items?.item ?? res.body?.items ?? [];
  return { rows: Array.isArray(it) ? it : it ? [it] : [], total: Number(res.body?.totalCount ?? 0) };
}

async function fetchAll(s, key, params, fetcher, wait) {
  const rows = [];
  for (let page = 1; ; page++) {
    if (page > 40) throw new Error('자료가 너무 많아 40쪽에서 멈췄습니다. 기간을 줄여 주세요');
    const q = new URLSearchParams({ serviceKey: key, type: 'json', numOfRows: 500, pageNo: page, ...params });
    let text;
    for (let t = 1; ; t++) {
      try {
        const r = await fetcher(`${HOST}/${s.path}?${q}`, { signal: AbortSignal.timeout(30000) });
        text = await r.text();
        if (!r.ok) {
          let why = text.slice(0, 80);
          try { parse(text); } catch (e) { why = e.message; }
          throw Object.assign(new Error(`HTTP ${r.status} ${why}`), { stop: r.status < 500 });
        }
        break;
      } catch (e) { if (e.stop || t === 4) throw e; await new Promise(z => setTimeout(z, t * wait)); }
    }
    const got = parse(text);
    rows.push(...got.rows);
    if (!got.rows.length || rows.length >= got.total) return rows;
  }
}

export async function collect({ key, old, config, now = new Date(), fetcher = fetch, log = console.log, wait = 4000 }) {
  const fresh = [], errors = [];
  let succeeded = 0, dead = '';
  const run = async (s, label, params) => {
    if (dead) return;
    try {
      const raw = await fetchAll(s, key, params, fetcher, wait);
      const items = raw.map(r => normalize(r, s)).filter(Boolean);
      if (raw.length && !items.length) throw new Error(`응답 항목 이름이 다릅니다. 받은 항목: ${Object.keys(raw[0]).join(', ')}`);
      fresh.push(...items); succeeded++;
      log(`${label}: ${items.length}건`);
    } catch (e) {
      const msg = `${label}: ${e.message}`.replaceAll(key, '***').replaceAll(encodeURIComponent(key), '***');
      errors.push(msg); log(`실패 - ${msg}`);
      // 서버에 아예 닿지 않으면 나머지도 같으므로 바로 멈춥니다.
      if (!succeeded && /fetch failed|timeout|aborted/i.test(e.message)) { dead = msg; log('조달청 서버에 연결되지 않아 중단합니다. 잠시 뒤 다시 실행해 주세요.'); }
    }
  };
  for (const s of SOURCES) await run(s, `${s.src} ${s.cat}`, {});
  const mall = windows(old.items.some(x => x.src === MALL.src) ? 2 : config.firstMonths, now);
  // 조회구분 1 = 등록일시 기준
  for (const kw of config.mallKeywords)
    await run(MALL, `쇼핑몰 ${kw}`, { inqryDiv: 1, prdctClsfcNoNm: kw, rgstDtBgnDt: mall.at(-1)[0] + '0000', rgstDtEndDt: mall[0][1] + '2359' });
  const cutoff = day(windows(config.keepMonths, now).at(-1)[0]);
  return { succeeded, errors, items: merge(old.items, fresh, cutoff, day(mall[0][1])), received: fresh.length };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const file = new URL('../data/prices.json', import.meta.url);
  let key = (process.env.DATA_GO_KR_KEY ?? '').trim();
  if (!key) { console.error('Secret DATA_GO_KR_KEY 가 없습니다. jajae/README.md 를 참고하세요.'); process.exit(1); }
  if (key.includes('%')) key = decodeURIComponent(key); // Encoding 키를 넣어도 되게
  const config = JSON.parse(await readFile(new URL('../config.json', import.meta.url)));
  const old = JSON.parse(await readFile(file));
  const r = await collect({ key, old, config });
  if (r.received) await writeFile(file, JSON.stringify({ updated: new Date().toISOString(), items: r.items }));
  console.log(`받은 자료 ${r.received}건, 저장 품목 ${r.items.length}개, 실패 ${r.errors.length}건`);
  if (r.errors.length || !r.received) process.exitCode = 1;
}
