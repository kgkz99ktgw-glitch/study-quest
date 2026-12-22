// 한전 자재와 조달청 품목 비교. 화면(index.html)과 테스트에서 함께 씁니다.
// 결과 등급: ok = 비교한 규격이 모두 같음, check = 사람이 확인할 점 있음, near = 규격이 다름(참고용)
globalThis.KMatch = (() => {
  const norm = s => String(s ?? '').normalize('NFKC').toUpperCase().replace(/MM\^?2|SQ\.?|스퀘어/g, 'SQMM').replace(/[*✕]|(?<=[\d\sCΦM])X(?=[\s\dΦT])/g, '×').replace(/[ΦØ∅⌀]/g, 'Φ').replace(/\s+/g, ' ').trim();
  // 위에서부터 먼저 맞는 것으로 정합니다. 접속재를 케이블보다 먼저 봅니다.
  const T = (key, re, cable) => ({ key, re, cable });
  const w = s => new RegExp(`(?<![A-Z0-9/])(?:${s})(?![A-Z0-9])`);
  const TYPES = [
    T('단말접속재', /단말.*접속|접속.*단말|종단접속|단말처리/), T('직선접속재', /직선.*접속|접속.*직선|중간접속/),
    T('압착슬리브', /압착.*슬리브|슬리브.*압착/), T('압착단자', /압착.*단자|압착터미널/), T('접지봉', /접지봉/),
    T('파상형전선관', /파상형|(?<![A-Z])(ELP|FEP)(?![A-Z])/), T('경질비닐전선관부품', /경질비닐전선관용|노말밴드.*PVC/), T('경질비닐전선관', /경질비닐전선관|HI-?PVC|HI전선관/),
    T('동심중성선케이블', /동심중성선|CN\/?C[VOE]/, 1), T('제어케이블', /제어용?.*케이블|CVV/, 1),
    T('옥외용전선', new RegExp(`옥외용비닐|${w('OW').source}`), 1), T('인입용전선', new RegExp(`인입용비닐|${w('DV').source}`), 1),
    T('접지용전선', new RegExp(`접지용비닐|${w('(?:F-|TFR-)?GV').source}`), 1),
    T('HFIX', /HFIX/, 1), T('HFCO', /HFCO/, 1), T('내화전선', /내화전선|FR-?8/, 1), T('내열전선', /내열전선|FR-?3(?!\d)/, 1),
    T('CV케이블', new RegExp(`폴리에틸렌케이블|가교.*케이블|${w('(?:F-|TFR-|FR-)?CV').source}`), 1),
    T('경동연선', /경동연선/, 1), T('연동연선', /연동연선/, 1), T('UTP케이블', /UTP/, 1), T('광케이블', /광케이블/, 1), T('동축케이블', /동축/, 1),
  ];
  const n = s => String(Number(s));
  const UNIT = { M: 'M', 미터: 'M', EA: '개', PC: '개', PCS: '개', 개: '개', 본: '본', 매: '매', 장: '매', M2: 'M2', KG: 'KG', SET: '조', 조: '조', TON: '톤', 톤: '톤', KM: 'KM' };
  const unit = u => { const k = norm(u).replace(/[\s.]/g, ''); return UNIT[k] ?? k; };

  function features(o) {
    const name = norm(o.name), full = `${name} ${norm(o.spec)}`, t = TYPES.find(x => x.re.test(full));
    let s = full; const take = (re, f) => { s = s.replace(re, (...m) => { f(m); return ' '; }); };
    const r = { name, full, type: t?.key ?? '', cable: !!t?.cable, sq: '', cores: '', kv: 0, mm: [], bare: [], unit: unit(o.unit) };
    take(/(\d+(?:\.\d+)?)(?:\/(\d+(?:\.\d+)?))?\s*KV/g, m => { r.kv ||= Number(m[2] ?? m[1]); });
    take(/(?<![\d.])(600|1000)\s*V(?![A-Z])/g, () => { r.kv ||= 1; });
    take(/(?<![\d.])(\d{1,3})\s*(?:\/\s*C|C|심|코어)(?![A-Z0-9])(?:\s*×\s*(\d+(?:\.\d+)?)(?!\s*(?:SQMM|MM|[\d.])))?/g, m => { r.cores ||= n(m[1]); if (m[2]) r.sq ||= n(m[2]); });
    take(/(\d+(?:\.\d+)?)\s*SQMM/g, m => { r.sq ||= n(m[1]); });
    take(/Φ?\s*\d+(?:\.\d+)?\s*Φ?(?:\s*×\s*T?Φ?\s*\d+(?:\.\d+)?\s*Φ?)*\s*MM|Φ\s*\d+(?:\.\d+)?|\d+(?:\.\d+)?\s*Φ|\d+(?:\.\d+)?(?:\s*×\s*\d+(?:\.\d+)?)+/g, m => { r.mm.push(...(m[0].match(/\d+(?:\.\d+)?/g) ?? []).map(n)); });
    take(/(?<![A-Z\d.])(\d+(?:\.\d+)?)\s*M(?![A-Z0-9])/g, m => { r.mm.push(n(Number(m[1]) * 1000)); });
    take(/(?<![A-Z\d.\-/])(\d+(?:\.\d+)?)(?![A-Z\d.\-/])/g, m => { r.bare.push(n(m[1])); });
    r.volt = !r.kv ? '' : r.kv <= 1 ? '저압' : r.kv <= 10 ? '6kV급' : r.kv <= 26 ? '22.9kV급' : `${r.kv}kV`;
    r.al = /알루미늄|(?<![A-Z])AL(?![A-Z])|ACSR/.test(full);
    r.kind = full.match(/(?:TR[- ]?|FR[- ]?)?CN\/?C[VOE](?:-?W)?|(?:TFR-|F-|FR-)?CVV(?:-SB?|-AMS)?/)?.[0].replace(/[\s/]/g, '') ?? '';
    return r;
  }
  const grams = s => { const c = s.replace(/[^A-Z0-9가-힣]/g, ''), g = new Set(); for (let i = 0; i < c.length - 1; i++) g.add(c.slice(i, i + 2)); return g; };
  function similar(a, b) { const x = a.g ??= grams(a.name), y = b.g ??= grams(b.name); if (!x.size || !y.size) return 0; let k = 0; for (const v of x) if (y.has(v)) k++; return 2 * k / (x.size + y.size); }

  function compare(k, x) {
    let score;
    if (k.type || x.type) { if (k.type !== x.type) return null; score = 50; }
    else {
      score = similar(k, x) * 50;
      // 이름 끝말(볼트, 애자, 전주 등)이 다르면 다른 물건입니다.
      const tail = k.name.replace(/\(.*?\)/g, '').replace(/[^가-힣]/g, '').slice(-2);
      if (score < 27 || (tail && !x.name.includes(tail))) return null;
    }
    const diff = [], warn = [], same = []; let gap = 0;
    const cmp = (label, a, b, u = '') => {
      if (!a && !b) return;
      if (a && b) { if (a === b) { same.push(`${label} ${a}${u}`); score += 15; } else { diff.push(`${label} ${a}${u} ≠ ${b}${u}`); gap += Math.abs(Math.log((parseFloat(a) || 1) / (parseFloat(b) || 1))) + 0.01; } }
      else warn.push(`${label} ${a ? '조달청' : '한전'} 표기 없음`);
    };
    let ksq = k.sq, kmm = k.mm;
    if (!ksq && !kmm.length && k.bare.length) { if (x.sq) ksq = k.bare.at(-1); else if (x.mm.length) kmm = [k.bare.at(-1)]; if (ksq || kmm.length) warn.push('한전 규격에 단위 없음'); }
    cmp('굵기', ksq, x.sq, '㎟');
    if (k.cable || k.cores || x.cores) cmp('심선', k.cores, x.cores, 'C');
    cmp('전압', k.volt, x.volt);
    if (kmm.length && x.mm.length) {
      const hit = kmm.filter(v => x.mm.includes(v)).length;
      if (hit === kmm.length) { same.push(`치수 ${kmm.join('×')}mm`); score += 15; if (x.mm.length > kmm.length) warn.push('한전 규격에 일부 치수 없음'); }
      else { diff.push(`치수 ${kmm.join('×')} ≠ ${x.mm.join('×')}mm`); gap += Math.abs(Math.log((Number(kmm[0]) || 1) / (Number(x.mm[0]) || 1))) + 0.01; score += hit * 5; }
    } else if (kmm.length || x.mm.length) warn.push(`치수 ${kmm.length ? '조달청' : '한전'} 표기 없음`);
    if (k.cable && k.al !== x.al) diff.push(k.al ? '한전은 알루미늄 도체' : '조달청은 알루미늄 도체');
    if (k.kind !== x.kind) { if (k.kind && x.kind) warn.push(`종류 ${k.kind} / ${x.kind}`); else warn.push('종류 기호 확인'); } else if (k.kind) score += 5;
    if (k.unit && x.unit && k.unit !== x.unit) warn.push('단위 다름');
    if (!k.type && score < 45) warn.push('품명이 조금 다름');
    if (!same.length && !diff.length) warn.push('비교할 규격 없음');
    return { grade: diff.length ? 'near' : warn.length ? 'check' : 'ok', score, gap, same, warn, diff };
  }
  const RANK = { ok: 0, check: 1, near: 2 };
  // 맞는 규격이 있으면 그것만, 없으면 같은 종류의 가까운 규격을 참고로 돌려줍니다.
  function candidates(kepco, items, max = 8) {
    const k = features(kepco), out = [];
    for (const x of items) { const c = compare(k, x._f ??= features(x)); if (c) out.push({ item: x, ...c }); }
    out.sort((a, b) => RANK[a.grade] - RANK[b.grade] || (a.grade === 'near' ? a.diff.length - b.diff.length || a.gap - b.gap : a.warn.length - b.warn.length) || b.score - a.score);
    const good = out.filter(c => c.grade !== 'near');
    return good.length ? good.slice(0, max) : out.slice(0, 3);
  }

  const key = s => String(s).replace(/[\s_()]/g, '').toLowerCase();
  const COLS = { no: ['자재번호', '자재식별번호', '한전자재번호', '한전자재식별번호', '자재코드', '한전자재코드', '식별번호', '통제번호'], name: ['품명', '자재명', '품목명', '자재품명', '한전품명', '자재내역'], spec: ['규격', '규격명', '자재규격', '한전규격'], unit: ['단위', '한전단위'], price: ['단가', '자재단가', '한전단가', '단가원', '재료비단가'], code: ['조달청물품번호', '물품식별번호'], state: ['상태'] };
  // 제목 줄이 위에 더 있어도 처음 20줄에서 열 이름 줄을 찾습니다.
  function readList(rows) {
    let ix; const h = rows.slice(0, 20).findIndex(r => { const c = r.map(key); ix = Object.fromEntries(Object.entries(COLS).map(([k, v]) => [k, c.findIndex(x => v.includes(x))])); return ix.no >= 0 && ix.name >= 0; });
    if (h < 0) return null;
    const items = [], seen = new Set(); let bad = 0, broken = 0;
    for (const r of rows.slice(h + 1)) {
      const g = k => (ix[k] < 0 ? '' : String(r[ix[k]] ?? '').replace(/\s+/g, ' ').trim()), no = g('no').replace(/^'/, '');
      if (/^\d(\.\d+)?E\+\d+$/i.test(no)) { broken++; continue; }
      if (!no || !g('name') || !/\d/.test(no)) { bad++; continue; }
      if (seen.has(no)) continue; seen.add(no);
      const p = Number(g('price').replace(/[,원₩\s]/g, ''));
      items.push({ no, name: g('name'), spec: g('spec'), unit: g('unit'), price: p > 0 ? p : 0, code: g('code').replace(/^'/, ''), state: g('state') });
    }
    return { items, bad, broken };
  }
  return { features, compare, candidates, readList, unit };
})();
