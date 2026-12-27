// 화면과 무관한 계산: 날짜, 반복 주기, 담당자 배정, 반복 업무 만들기, 엑셀·CSV 읽기
const EM = (() => {
  const p2 = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const add = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const WD = '일월화수목금토';
  // 짧은 달에는 말일로 당긴다 (31일 = 말일)
  const ymd = (y, m, d) => iso(new Date(y, m - 1, Math.min(d, new Date(y, m, 0).getDate())));

  // 주기: {t:'none|day|week|month|quarter|year', d:요일 또는 날짜, m:월}
  const LEAD = { day: 0, week: 6, month: 14, quarter: 30, year: 30 };
  const dtext = d => d >= 31 ? '말일' : d + '일';
  const cycleText = c => ({
    day: () => '매일(평일)', week: () => `매주 ${WD[c.d]}요일`, month: () => `매월 ${dtext(c.d)}`,
    quarter: () => `분기 말월 ${dtext(c.d)}`, year: () => `매년 ${c.m}월 ${dtext(c.d)}`
  }[c?.t]?.() ?? '');
  // 알아볼 수 없으면 null
  function parseCycle(text) {
    const s = String(text ?? '').replace(/\s+/g, '');
    if (!s || /^(수시|없음|-|비정기)$/.test(s)) return { t: 'none' };
    if (/^(매일|일일)/.test(s)) return { t: 'day' };
    let m = s.match(/^(?:매주|주간)\(?([일월화수목금토])?/);
    if (m) return { t: 'week', d: m[1] ? WD.indexOf(m[1]) : 5 };
    const dm = s.match(/(\d+)일/), end = /말일?$|말일/.test(s);
    const d = dm ? +dm[1] : 31;
    if (d < 1 || d > 31) return null;
    if (/^(매월|월간|매달)/.test(s) && (dm || end || /^(매월|월간|매달)$/.test(s))) return { t: 'month', d };
    if (/^(매?분기)/.test(s)) return { t: 'quarter', d };
    m = s.match(/^(?:매년|연간|연1회)(?:(\d+)월)?/);
    if (m) { const mo = m[1] ? +m[1] : 12; return mo >= 1 && mo <= 12 ? { t: 'year', m: mo, d } : null; }
    return null;
  }
  // from 이상 to 이하의 기한일
  function occurrences(c, from, to) {
    const out = [];
    if (!c || !LEAD.hasOwnProperty(c.t) || from > to) return out;
    if (c.t === 'day' || c.t === 'week') {
      for (let s = from; s <= to; s = add(s, 1)) {
        const w = day(s).getDay();
        if (c.t === 'day' ? w > 0 && w < 6 : w === +c.d) out.push(s);
      }
      return out;
    }
    let [y, m] = from.split('-').map(Number);
    const [ty, tm] = to.split('-').map(Number);
    for (; y < ty || (y === ty && m <= tm); m === 12 ? (y++, m = 1) : m++) {
      if (c.t === 'quarter' && m % 3) continue;
      if (c.t === 'year' && m !== +c.m) continue;
      const s = ymd(y, m, +c.d);
      if (s >= from && s <= to) out.push(s);
    }
    return out;
  }

  const active = (S, id) => S.people.find(p => p.id === id && !p.gone);
  // 정담당이 부재 중이면 부담당에게
  function pick(S, duty) {
    const a = active(S, duty.main), b = active(S, duty.sub);
    if (a && !a.away) return a.id;
    if (b && !b.away) return b.id;
    return (a || b)?.id ?? '';
  }
  // 반복 업무 만들기. duty.gen(여기까지 만들었음)으로 중복을 막고, 만든 개수를 돌려준다.
  function generate(S, today) {
    let n = 0;
    for (const u of S.duties) {
      if (!u.cycle || !(u.cycle.t in LEAD)) continue;
      const to = add(today, LEAD[u.cycle.t]);
      let from = u.gen ? add(u.gen, 1) : today;
      if (u.cycle.t === 'day' && from < today) from = today; // 앱을 안 연 날의 매일 업무는 쌓지 않는다
      if (from > to) continue;
      for (const due of occurrences(u.cycle, from, to)) {
        S.tasks.push({ id: uid(), title: u.name, duty: u.id, who: pick(S, u), due, st: 'todo', pri: false, memo: '', auto: true, made: today });
        n++;
      }
      u.gen = to;
    }
    return n;
  }
  // 주기를 바꾸면 아직 손대지 않은 예정분을 지우고 새 주기로 다시 만든다
  function resetCycle(S, duty, today) {
    S.tasks = S.tasks.filter(t => !(t.duty === duty.id && t.auto && t.st === 'todo' && t.due >= today && !t.memo));
    delete duty.gen;
    // 이미 진행·완료한 예정분이 있으면 그다음부터 만든다
    const kept = S.tasks.filter(t => t.duty === duty.id && t.auto && t.due >= today).map(t => t.due).sort().pop();
    if (kept) duty.gen = kept;
  }

  function parseTable(text) {
    text = String(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const sep = text.split('\n')[0].includes('\t') ? '\t' : ',';
    const rows = []; let row = [], c = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
      else if (ch === '"' && c === '') q = true;
      else if (ch === sep) { row.push(c); c = ''; }
      else if (ch === '\n') { row.push(c); rows.push(row); row = []; c = ''; }
      else c += ch;
    }
    row.push(c); rows.push(row);
    return rows.map(r => r.map(x => x.trim().replace(/^'(?=[=+\-@])/, ''))).filter(r => r.some(Boolean));
  }
  const HEAD = {
    cat: /^(분야|구분|팀|부서|업무분야|대분류)$/, name: /^(업무|업무명|담당업무|분장업무|업무분장|주요업무)$/,
    main: /^(정|정담당|정담당자|담당|담당자|주담당|주담당자|성명|이름)$/, sub: /^(부|부담당|부담당자|대행자|대직자|업무대행자)$/,
    cycle: /^(주기|반복|기한|처리주기)$/, desc: /^(내용|세부내용|상세|비고|설명|세부업무)$/
  };
  // 붙여넣은 분장표를 S에 합친다. 같은 분야·업무명은 고치고, 없던 이름은 직원으로 더한다.
  function importDuties(S, text, today) {
    const rows = parseTable(text);
    let hi = -1, col;
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      const c = {};
      rows[i].forEach((h, j) => { const k = Object.keys(HEAD).find(k => HEAD[k].test(h.replace(/[\s()\/·]/g, ''))); if (k && !(k in c)) c[k] = j; });
      if ('name' in c && 'main' in c) { hi = i; col = c; break; }
    }
    if (hi < 0) throw new Error('열 이름을 찾지 못했습니다. 첫 줄에 ‘업무명’과 ‘정담당’ 열 이름이 있어야 합니다.');
    const res = { added: 0, updated: 0, people: 0, nobody: 0, badCycle: [] };
    const person = n => {
      if (!n) return '';
      let p = S.people.find(p => p.name === n && !p.gone);
      if (!p) { S.people.push(p = { id: uid(), name: n, role: '', away: false }); res.people++; }
      return p.id;
    };
    let cat = '';
    for (const r of rows.slice(hi + 1)) {
      const g = k => k in col ? r[col[k]] ?? '' : '';
      cat = g('cat') || cat; // 엑셀의 병합된 칸은 첫 줄에만 값이 있다
      const name = g('name').replace(/\s*\n\s*/g, ' ');
      if (!name) continue;
      let u = S.duties.find(u => u.name === name && u.cat === cat);
      const isNew = !u;
      if (isNew) S.duties.push(u = { id: uid(), cat, name, main: '', sub: '', desc: '', cycle: { t: 'none' } });
      const old = u.main;
      u.main = person(g('main'));
      if ('sub' in col) u.sub = person(g('sub'));
      if (!isNew && old !== u.main) S.tasks.forEach(t => { if (t.duty === u.id && t.st !== 'done' && t.who === old) t.who = pick(S, u); });
      if ('desc' in col) u.desc = g('desc');
      if ('cycle' in col) {
        let c = parseCycle(g('cycle'));
        if (!c) { res.badCycle.push(`${name}: ${g('cycle')}`); c = isNew ? { t: 'none' } : u.cycle; }
        if (JSON.stringify(c) !== JSON.stringify(u.cycle)) { u.cycle = c; resetCycle(S, u, today); }
      }
      if (!u.main) res.nobody++;
      res[isNew ? 'added' : 'updated']++;
    }
    return res;
  }
  // 수식으로 실행되지 않게 = + - @ 앞에 '를 붙인다
  const toCSV = rows => '\uFEFF' + rows.map(r => r.map(x => {
    x = String(x ?? ''); if (/^[=+\-@]/.test(x)) x = "'" + x;
    return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x;
  }).join(',')).join('\r\n');

  // 백업 파일 확인
  const valid = d => !!d && ['people', 'duties', 'tasks'].every(k => Array.isArray(d[k]) && d[k].every(x => x && typeof x.id === 'string'))
    && d.people.every(p => typeof p.name === 'string') && d.duties.every(u => typeof u.name === 'string') && d.tasks.every(t => typeof t.title === 'string');

  return { iso, day, add, uid, WD, cycleText, parseCycle, occurrences, pick, generate, resetCycle, parseTable, importDuties, toCSV, valid };
})();
if (typeof module !== 'undefined') module.exports = EM;
