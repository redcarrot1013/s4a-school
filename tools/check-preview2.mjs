// 새 화면 자동 점검: node tools/check-preview2.mjs  (고친 뒤, 올리기 전에 실행. 1분쯤)
import fs from 'fs'; import os from 'os'; import { spawn } from 'child_process'; import { pathToFileURL, fileURLToPath } from 'url';
const page = process.argv[2] || pathToFileURL(fileURLToPath(new URL('../preview2/index.html', import.meta.url))).href;
const br = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-first-run', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--remote-debugging-port=9410', '--user-data-dir=' + fs.mkdtempSync(os.tmpdir() + '/chk-'), '--window-size=1536,900', 'about:blank']);
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let bad = 0;
try {
  let t; for (let i = 0; i < 150 && !t; i++) { try { t = (await (await fetch('http://127.0.0.1:9410/json')).json()).find((x) => x.type === 'page'); } catch {} await wait(100); }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const q = {}, errs = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) q[m.id](m.result || m); else if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description); };
  const C = (method, params = {}) => new Promise((r) => { q[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const E = async (x) => (await C('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.value;
  const check = async (name, expr) => { const ok = await E(expr); if (!ok) bad++; console.log((ok ? '✅ ' : '❌ ') + name); };
  await C('Runtime.enable'); await C('Page.enable');
  for (const [s, name] of [['spring', '봄'], ['summer', '여름'], ['autumn', '가을'], ['winter', '겨울']]) {
    await C('Page.navigate', { url: page + '?s=' + s }); await wait(8000);
    await check(name + ' 화면이 뜨고 오류 없음', `!!document.querySelector('#menu button') && document.querySelector('#c').width > 300 && !document.querySelector('#oops')`);
  }
  const names = await E(`[...document.querySelectorAll('#menu button')].map((b) => b.dataset.id)`) || [];
  for (const n of names) await check('메뉴 ' + n, `(document.querySelector('#menu [data-id=${n}]').click(), !!document.querySelector('#dock').firstElementChild && !document.querySelector('#oops'))`);
  await check('게시판 글쓰기', `(() => { localStorage.removeItem('school-board-demo'); document.querySelector('#menu [data-id=board]').click(); document.querySelector('.write').click(); const f = document.querySelector('.form'); const [who, title] = f.querySelectorAll('input'); who.value = '점검'; title.value = '점검 글'; f.querySelector('textarea').value = '내용'; f.requestSubmit(); const ok = document.querySelector('.board h3')?.textContent === '점검 글'; localStorage.removeItem('school-board-demo'); return ok; })()`);
  await check('새 글 표시', `(() => { const has = () => document.querySelector('#menu [data-id=board] .badge')?.textContent; localStorage.removeItem('school-board-demo'); return Number(has()) >= 1; })()`);
  await check('밤낮·날씨 단추', `(() => { for (let i = 0; i < 3; i++) { document.querySelector('#moon').click(); document.querySelector('#sky').click(); } return !document.querySelector('#oops'); })()`);
  await wait(3000);
  if (errs.length) { bad += errs.length; console.log(errs.join('\n')); }
} finally { br.kill(); }
console.log(bad ? '\n문제 ' + bad + '개 - 올리지 마세요.' : '\n모두 정상이에요.'); process.exit(bad ? 1 : 0);
