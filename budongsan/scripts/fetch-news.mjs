// 부동산 뉴스 수집 스크립트 (GitHub Actions에서 하루 2번 실행)
// - Google 뉴스 RSS에서 주제별 기사를 모아 data/news.json 으로 저장합니다.
// - 저장소 Secret에 ANTHROPIC_API_KEY 가 있으면 Claude로 주제별 요약도 만듭니다(선택).
import { writeFile, readFile, mkdir } from 'node:fs/promises';

const TOPICS = [
  { id: 'core',    name: '오늘의 핵심',   q: '집값 OR 아파트값 OR 주택시장 OR 부동산대책' },
  { id: 'seoul',   name: '서울 아파트',   q: '서울 아파트 매매 가격' },
  { id: 'apply',   name: '청약·분양',     q: '아파트 청약 분양' },
  { id: 'loan',    name: '대출·금리',     q: '주택담보대출 금리 DSR' },
  { id: 'policy',  name: '정책·규제',     q: '부동산 대책 규제 국토교통부' },
  { id: 'tax',     name: '세금',          q: '양도세 종부세 취득세 부동산' },
  { id: 'rent',    name: '전세·월세',     q: '전세 월세 임대차' },
  { id: 'rebuild', name: '재건축·재개발', q: '재건축 재개발 정비사업' },
  { id: 'local',   name: '세종·지방',     q: '세종 아파트 지방 부동산' },
];
const PER_TOPIC = 12;
const MAX_AGE_DAYS = 4;
// 홍보·광고성 기사 거르기 (제목에 이런 말이 있으면 뺌)
const SPAM = /고객만족|신뢰도|브랜드\s*대상|대상\s*수상|수상|시상|어워드|인증\s*획득|컨설팅|공인중개사사무소|부동산중개|솔로몬부동산|홍보관|모델하우스\s*오픈|선착순|특별\s*분양|잔여\s*세대|줍줍\s*안내|\[광고\]|\[AD\]|PR\b/i;
const MODEL = process.env.CLAUDE_MODEL || 'claude-haiku-5-5';

const decode = s => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const strip = s => decode(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (xml, t) => { const m = xml.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? m[1] : ''; };

async function fetchTopic(t) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(t.q + ' when:3d')}&hl=ko&gl=KR&ceid=KR:ko`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 budongsan-briefing' } });
  if (!res.ok) throw new Error(`${t.name}: HTTP ${res.status}`);
  const xml = await res.text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => m[1]).map(x => {
    const source = strip(tag(x, 'source'));
    let title = strip(tag(x, 'title'));
    if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3));
    const pub = new Date(strip(tag(x, 'pubDate')));
    return { title, source, url: strip(tag(x, 'link')), date: isNaN(pub) ? '' : pub.toISOString() };
  });
  const cutoff = Date.now() - MAX_AGE_DAYS * 864e5;
  const seen = new Set();
  return items
    .filter(a => a.title && a.url && !SPAM.test(a.title) && (!a.date || new Date(a.date) > cutoff))
    .filter(a => { const k = a.title.replace(/\s|[^\p{L}\p{N}]/gu, '').slice(0, 18); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, PER_TOPIC);
}

async function summarize(topic, items) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || !items.length) return null;
  const list = items.map((a, i) => `${i}. [${a.source}] ${a.title}`).join('\n');
  const prompt = `다음은 "${topic.name}" 주제의 최근 한국 부동산 기사 제목들입니다.
${list}

제목만 보고 알 수 있는 사실만 써서, 지어내지 말고 아래 JSON만 출력하세요.
{"headline":"전체 흐름 한 줄(40자 이내)","takeaways":["핵심1","핵심2","핵심3"],"notes":{"0":"이 기사가 실수요자에게 뜻하는 바 한 문장", "...":"..."}}
notes는 중요한 기사 최대 6건만.`;
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: 1200, messages: [{ role: 'user', content: prompt }] }),
  });
  if (!res.ok) { console.warn(`요약 실패(${topic.name}): HTTP ${res.status}`); return null; }
  const j = await res.json();
  const text = (j.content || []).map(c => c.text || '').join('');
  try { return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); }
  catch { console.warn(`요약 형식 오류(${topic.name})`); return null; }
}

let prev = null;
try { prev = JSON.parse(await readFile('data/news.json', 'utf8')); } catch {}

const out = { updated: new Date().toISOString(), ai: !!process.env.ANTHROPIC_API_KEY, topics: [] };
for (const t of TOPICS) {
  try {
    const items = await fetchTopic(t);
    const s = await summarize(t, items);
    if (s?.notes) for (const [i, n] of Object.entries(s.notes)) if (items[+i]) items[+i].note = String(n);
    out.topics.push({ id: t.id, name: t.name, headline: s?.headline || '', takeaways: s?.takeaways || [], items });
    console.log(`${t.name}: ${items.length}건`);
  } catch (e) {
    console.warn(e.message);
    const old = prev?.topics?.find(x => x.id === t.id);
    out.topics.push(old || { id: t.id, name: t.name, headline: '', takeaways: [], items: [] });
  }
}
await mkdir('data', { recursive: true });
await writeFile('data/news.json', JSON.stringify(out, null, 1));
console.log('저장 완료:', out.updated);
