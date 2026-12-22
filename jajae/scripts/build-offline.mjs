// 폐쇄망 PC용: 프로그램과 단가 자료를 HTML 파일 하나로 묶습니다. 서버와 인터넷이 필요 없습니다.
// 사용: node scripts/build-offline.mjs [저장할 파일]
import { readFile, writeFile } from 'node:fs/promises';
const at = f => new URL(`../${f}`, import.meta.url), text = f => readFile(at(f), 'utf8');
const once = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`바꿀 곳을 찾지 못했습니다: ${a}`); return s.replace(a, () => b); };
const data = {}; for (const f of ['data/prices.json', 'data/base.json']) data[f] = JSON.parse(await text(f));
let h = await text('index.html');
const icon = `data:image/png;base64,${(await readFile(at('icons/icon-192.png'))).toString('base64')}`;
h = once(h, '<link rel="manifest" href="manifest.webmanifest">\n', '');
h = once(h, '<link rel="apple-touch-icon" href="icons/icon-180.png">\n', '');
h = once(h, 'href="icons/icon-192.png"', `href="${icon}"`);
// 이 파일은 외부로 어떤 요청도 보내지 못하게 막습니다.
h = once(h, '<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:">`);
h = once(h, '<script src="match.js"></script>', `<script>${await text('match.js')}</script>\n<script>globalThis.JAJAE_DATA=${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`);
if (/(?:src|href)="(?!data:|https:|\$)[^"]+"/.test(h.replace(/JAJAE_DATA=.*/, ''))) throw new Error('묶이지 않은 파일이 있습니다');
const out = process.argv[2] ?? '자재단가관리.html';
await writeFile(out, h); console.log(`${out} ${(Buffer.byteLength(h) / 1e6).toFixed(1)}MB, 조달청 ${data['data/base.json'].items.length}개`);
