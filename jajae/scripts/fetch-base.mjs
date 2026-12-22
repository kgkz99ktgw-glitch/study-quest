// 인증키 없이 받을 수 있는 조달청 공개 파일을 기본 단가로 저장합니다.
// 출처: 공공데이터포털 '조달청_공사원가_정기자재단가' (이용허락범위 제한 없음)
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const SITE = 'https://www.data.go.kr', PK = '15151386';
export const PAGE = `${SITE}/data/${PK}/fileData.do`;

export function parseCSV(t) {
  const out = []; let r = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const k = t[i];
    if (q) { if (k !== '"') c += k; else if (t[i + 1] === '"') { c += '"'; i++; } else q = false; }
    else if (k === '"') q = true;
    else if (k === ',') { r.push(c); c = ''; }
    else if (k === '\n') { r.push(c); out.push(r); r = []; c = ''; }
    else if (k !== '\r') c += k;
  }
  if (c || r.length) { r.push(c); out.push(r); }
  return out.filter(x => x.some(v => v.trim()));
}

export function convert(csv, date) {
  const rows = parseCSV(csv.replace(/^\uFEFF/, '')), head = rows.shift().map(h => h.trim());
  const at = n => { const i = head.indexOf(n); if (i < 0) throw new Error(`'${n}' 열이 없습니다. 받은 열: ${head.join(', ')}`); return i; };
  const ix = { cat: at('공통자재구분'), code: at('자재코드'), name: at('자원명'), spec: at('자원규격명'), unit: at('단위'), price: at('재료비단가'), note: at('비고내용') };
  const items = new Map();
  for (const r of rows) {
    const g = k => (r[ix[k]] ?? '').replace(/\s+/g, ' ').trim(), price = Number(g('price').replace(/,/g, ''));
    if (!g('name') || !(price > 0)) continue;
    const o = { cat: g('cat') || '자재', code: g('code'), name: g('name'), spec: g('spec'), unit: g('unit'), price };
    if (g('note')) o.note = g('note');
    items.set(JSON.stringify(o), o);
  }
  return { source: '조달청 공사원가 정기자재단가', url: PAGE, date, rows: rows.length, items: [...items.values()] };
}

async function get(url) {
  for (let t = 1; ; t++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(40000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { if (t === 4) throw e; await new Promise(z => setTimeout(z, t * 3000)); }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const page = (await get(PAGE)).toString();
  const pk = page.match(/id="publicDataDetailPk"[^>]*value="([^"]+)"/)?.[1];
  const d = page.match(/"alternateName":"[^"]*_(\d{4})(\d\d)(\d\d)"/);
  if (!pk || !d) throw new Error('포털 페이지 형식이 바뀌어 파일 정보를 찾지 못했습니다');
  const info = (await get(`${SITE}/tcs/dss/selectFileDataDownload.do?recommendDataYn=Y&publicDataPk=${PK}&publicDataDetailPk=${encodeURIComponent(pk)}`)).toString();
  const file = info.match(/"atchFileId"\s*:\s*"([^"]+)"/)?.[1], sn = info.match(/"fileDetailSn"\s*:\s*"?(\d+)/)?.[1] ?? '1';
  if (!file) throw new Error('파일 번호를 찾지 못했습니다');
  const buf = await get(`${SITE}/cmm/cmm/fileDownload.do?atchFileId=${file}&fileDetailSn=${sn}`);
  let text; try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { text = new TextDecoder('euc-kr').decode(buf); }
  const out = convert(text, d.slice(1).join('-'));
  if (out.items.length < 1000) throw new Error(`품목이 ${out.items.length}개뿐이라 저장하지 않습니다`);
  await writeFile(new URL('../data/base.json', import.meta.url), JSON.stringify(out));
  console.log(`기준일 ${out.date}: 원본 ${out.rows}줄, 저장 ${out.items.length}개`);
}
