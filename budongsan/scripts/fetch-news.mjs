// 부동산 뉴스 수집 스크립트 (GitHub Actions에서 하루 2번 실행)
// - 언론사·정부가 공식 제공하는 RSS에서 기사를 모아 주제별로 나눠 data/news.json 으로 저장합니다.
//   (원문 주소가 그대로 들어 있어 휴대폰에서 바로 열립니다)
// - 저장소 Secret에 ANTHROPIC_API_KEY 가 있으면 Claude로 주제별 요약도 만듭니다(선택).
import { writeFile, readFile, mkdir } from 'node:fs/promises';

// 기사 출처 (주소가 바뀌어 실패하면 Actions 로그에 표시되고 나머지로 계속합니다)
const FEEDS = [
  { name: '정책브리핑(국토부)', url: 'https://www.korea.kr/rss/dept_molit.xml', all: true },
  { name: '한국경제',   url: 'https://www.hankyung.com/feed/realestate', all: true },
  { name: '매일경제',   url: 'https://www.mk.co.kr/rss/50300009/', all: true },
  { name: '조선비즈',   url: 'https://biz.chosun.com/arc/outboundfeeds/rss/category/real_estate/?outputType=xml', all: true },
  { name: '연합뉴스',   url: 'https://www.yna.co.kr/rss/economy.xml' },
  { name: '동아일보',   url: 'https://rss.donga.com/economy.xml' },
  { name: '한겨레',     url: 'https://www.hani.co.kr/rss/economy/' },
  { name: '경향신문',   url: 'https://www.khan.co.kr/rss/rssdata/economy_news.xml' },
  { name: '머니투데이', url: 'https://rss.mt.co.kr/mt_news.xml' },
];
// 부동산 기사인지 판단 (all: true 인 부동산 전용 피드는 그대로 통과)
const REAL = /부동산|아파트|주택|집값|전세|월세|청약|분양|재건축|재개발|정비사업|임대차|임대주택|주담대|주택담보|DSR|토허|토지거래|양도세|종부세|취득세|보유세|공시가|국토부|국토교통|부동산원|오피스텔|빌라|입주|미분양|신도시|GTX|LH|리모델링|공공주택|매매가|거래량/;

const TOPICS = [
  { id: 'core',    name: '오늘의 핵심' },
  { id: 'seoul',   name: '서울 아파트',   re: /서울|강남|서초|송파|용산|마포|성동|강동|목동|노원|도봉|강북|한강/ },
  { id: 'apply',   name: '청약·분양',     re: /청약|분양|당첨|경쟁률|모집공고|사전청약|분양가/ },
  { id: 'loan',    name: '대출·금리',     re: /대출|금리|DSR|LTV|주담대|주택담보|스트레스|가계부채|한국은행|기준금리/ },
  { id: 'policy',  name: '정책·규제',     re: /대책|정책|규제|국토부|국토교통|토허|토지거래|규제지역|투기과열|조정대상|공급|법안|개정|시행/ },
  { id: 'tax',     name: '세금',          re: /양도세|종부세|취득세|보유세|재산세|공시가|세제|세금|과세|감면|비과세/ },
  { id: 'rent',    name: '전세·월세',     re: /전세|월세|임대차|전월세|보증금|전세사기|역전세|임차인/ },
  { id: 'rebuild', name: '재건축·재개발', re: /재건축|재개발|정비사업|리모델링|신통기획|모아타운|안전진단|조합/ },
  { id: 'local',   name: '세종·지방',     re: /세종|대전|충청|충남|충북|부산|대구|광주|울산|지방|경남|경북|전남|전북|강원|제주|천안|청주/ },
];
const PER_TOPIC = 15;
const MAX_AGE_DAYS = 4;
// 홍보·광고성 기사 거르기 (제목에 이런 말이 있으면 뺌)
const SPAM = /고객만족|신뢰도|브랜드\s*대상|대상\s*수상|수상|시상|어워드|인증\s*획득|컨설팅|공인중개사사무소|홍보관|모델하우스\s*오픈|선착순|특별\s*분양|잔여\s*세대|줍줍\s*안내|\[광고\]|\[AD\]|PR\b/i;
const MODEL = process.env.CLAUDE_MODEL || 'claude-haiku-5-5';

const decode = s => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
const strip = s => decode(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (xml, t) => { const m = xml.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`)); return m ? m[1] : ''; };
const pickDate = x => { for (const t of ['pubDate', 'dc:date', 'published', 'updated']) { const d = new Date(strip(tag(x, t))); if (!isNaN(d)) return d.toISOString(); } return ''; };
const pickLink = x => { const l = strip(tag(x, 'link')); if (/^https?:/.test(l)) return l; const m = x.match(/<link[^>]*href="([^"]+)"/); return m ? decode(m[1]) : (strip(tag(x, 'guid')).match(/^https?:\S+/)?.[0] || ''); };

async function fetchFeed(f) {
  const res = await fetch(f.url, { headers: { 'User-Agent': 'Mozilla/5.0 (budongsan-briefing RSS reader)', 'Accept': 'application/rss+xml, application/xml, text/xml, */*' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  let xml = await res.text();
  const blocks = [...xml.matchAll(/<(item|entry)[\s>]([\s\S]*?)<\/\1>/g)].map(m => m[2]);
  const cutoff = Date.now() - MAX_AGE_DAYS * 864e5;
  return blocks.map(x => {
    const title = strip(tag(x, 'title'));
    const desc = strip(tag(x, 'description') || tag(x, 'summary')).slice(0, 300);
    return { title, source: f.name, url: pickLink(x), date: pickDate(x), _d: desc };
  }).filter(a => a.title && /^https?:/.test(a.url) && !SPAM.test(a.title)
    && (!a.date || new Date(a.date) > cutoff)
    && (f.all || REAL.test(a.title + ' ' + a._d)));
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

const all = [];
for (const f of FEEDS) {
  try { const items = await fetchFeed(f); all.push(...items); console.log(`${f.name}: ${items.length}건`); }
  catch (e) { console.warn(`${f.name}: 실패 (${e.message})`); }
}
const seen = new Set();
const pool = all
  .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  .filter(a => { const k = a.title.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 16); if (seen.has(k) || seen.has(a.url)) return false; seen.add(k); seen.add(a.url); return true; });

const out = { updated: new Date().toISOString(), ai: !!process.env.ANTHROPIC_API_KEY, topics: [] };
for (const t of TOPICS) {
  let items = t.re ? pool.filter(a => t.re.test(a.title + ' ' + a._d)) : pool;
  items = items.slice(0, PER_TOPIC).map(({ _d, ...a }) => ({ ...a }));
  if (!items.length && !pool.length) {
    const old = prev?.topics?.find(x => x.id === t.id);
    if (old) { out.topics.push(old); continue; }
  }
  const s = await summarize(t, items);
  if (s?.notes) for (const [i, n] of Object.entries(s.notes)) if (items[+i]) items[+i].note = String(n);
  out.topics.push({ id: t.id, name: t.name, headline: s?.headline || '', takeaways: s?.takeaways || [], items });
  console.log(`[${t.name}] ${items.length}건`);
}
await mkdir('data', { recursive: true });
await writeFile('data/news.json', JSON.stringify(out, null, 1));
console.log('저장 완료:', out.updated);
