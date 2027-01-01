// 메뉴, 인사말, 이름표, 아래 카드와 게시판. 게시판 내용은 기존 places.js 를 그대로 씁니다(예시).
(() => {
const $ = (s) => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = { board: '<path d="M4 4h16v13H9l-5 4zM8 9h8M8 13h5"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', admin: '<path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7"/>', teacher: '<path d="M3 8l9-4 9 4-9 4zM7 10v5c3 3 7 3 10 0v-5M21 8v6"/>', gym: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4v16M6.500 6.500c4 3 4 8 0 11M17.500 6.500c-4 3-4 8 0 11"/>', meal: '<path d="M7 3v8M4.500 3v5a2.500 2.500 0 005 0V3M7 11v10M17 3c-2 1-3 4-3 8h3v10"/>', contract: '<path d="M4 7h16v13H4zM9 7V4h6v3M4 12h16"/>' };
const MENU = [['home', '오늘'], ['admin', '행정실'], ['teacher', '교무실'], ['gym', '체육관'], ['meal', '급식소'], ['contract', '계약실'], ['board', '게시판']];
const byId = Object.fromEntries(window.PLACES.map((p) => [p.id, p])), HOUSE = { admin: 'main', teacher: 'main' };
// 계절은 달력, 낮밤은 시계를 따라가요. 단추를 누르면 그때만 직접 바꿔 봅니다.
const SEASONS = [['spring', '봄'], ['summer', '여름'], ['autumn', '가을'], ['winter', '겨울']];
const month = new Date().getMonth() + 1, real = month < 3 || month === 12 ? 3 : Math.floor((month - 3) / 3);
const picked = SEASONS.findIndex(([k]) => k === new URLSearchParams(location.search).get('s'));
const seasonNow = picked < 0 ? real : picked; window.SEASON = SEASONS[seasonNow][0];
const noWorld = { tags: { main: [0, 0, 0], gym: [0, 0, 0], meal: [0, 0, 0], contract: [0, 0, 0] }, focus() {}, night() {}, weather() {}, screen: () => [-999, -999] };
const world = window.safe('화면-01', () => makeWorld($('#c')), noWorld); let now = 'home', tab = '';
const today = new Date();
$('#hello').textContent = today.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
$('#date').textContent = '우리학교 · 주번: ' + (today.getDate() % 2 ? '청팀' : '백팀');
$('#date').insertAdjacentHTML('afterend', `<p class="motto">${(window.SCHOOL?.motto || []).join(' · ')}</p>`);
for (const [id, name] of MENU) { const b = el('button'); b.innerHTML = svg(ICON[id]) + name; b.dataset.id = id; b.onclick = () => go(id); $('#menu').append(b); }
const NAMES = { main: '본관', gym: '체육관', meal: '급식소', contract: '계약 지원실' };
const tags = Object.entries(NAMES).map(([id, name]) => { const b = el('button', 'tag', name); b.onclick = () => go(id === 'main' ? 'admin' : id); $('#tags').append(b); return [id, b]; });
world.frame = () => { for (const [id, b] of tags) { const [x, y] = world.screen(world.tags[id]); b.style.left = x + 'px'; b.style.top = Math.max(46, y) + 'px'; const on = (HOUSE[now] || now) === id; b.classList.toggle('on', on); const see = now === 'home' || now === 'board' || on; b.style.opacity = see ? 1 : 0; b.style.pointerEvents = see ? 'auto' : 'none'; } };
world.onPick = (o) => go(o === 'main' ? (HOUSE[now] ? now : 'admin') : o);

function card(c, small, big, foot, id, href) { const e = el(href ? 'a' : 'button', 'card ' + c); if (href) e.href = href; else { e.type = 'button'; e.onclick = () => go(id); } e.append(el('small', '', small), el('b', '', big), el('span', '', foot)); return e; }
const first = (id) => byId[id]?.board?.rows?.[0]?.[1] || '새 글이 없어요';
// ── 모두의 게시판 (시안: 이 컴퓨터에만 저장)
const KEY = 'school-board-demo', CATS = ['전체', '자유', '질문', '건의'];
let posts; try { const saved = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(saved)) posts = saved.filter((p) => p && p.title && Array.isArray(p.c)); } catch {}
const md = (ago = 0) => { const d = new Date(Date.now() - ago * 86400000); return (d.getMonth() + 1) + '.' + d.getDate(); };
posts ||= [{ id: 3, cat: '자유', title: '점심 먹고 운동장 한 바퀴 하실 분', body: '12시 40분에 운동장에서 만나요.', who: '체육쌤', day: md(0), c: [['급식실', '저요!']] }, { id: 2, cat: '질문', title: '전보 신청서는 어디서 쓰나요?', body: '올해 처음이라 여쭤봐요.', who: '새내기', day: md(1), c: [['행정실', '아래 "공무직 전보" 쪽지를 누르시면 돼요.']] }, { id: 1, cat: '건의', title: '2층 정수기 온수가 안 나와요', body: '확인 부탁드립니다.', who: '3학년 담임', day: md(2), c: [] }];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(posts)); } catch {} };
let cat = '전체', view = null, writing = false;
const button = (t, c, fn) => { const b = el('button', c, t); b.type = 'button'; b.onclick = fn; return b; };
const input = (tag, ph, max) => { const e = el(tag); e.placeholder = ph; e.maxLength = max; e.required = true; e.setAttribute('aria-label', ph); return e; };
function boardPanel() {
  const box = el('section', 'board tall'), top = el('div', 'top'), tabs = el('div', 'tabs'), body = el('div', 'rows');
  for (const c of CATS) tabs.append(button(c, c === cat ? 'on' : '', () => { cat = c; view = null; writing = false; dock(); }));
  top.append(el('h2', '', '모두의 게시판'), tabs, button('✎ 글쓰기', 'write', () => { writing = true; view = null; dock(); }), button('닫기 ✕', 'close', () => go('home'))); box.append(top, body);
  if (writing) {
    const f = el('form', 'form'), sel = el('select'), who = input('input', '이름 또는 별명', 12), title = input('input', '제목', 40), text = input('textarea', '내용 (이름·전화번호 같은 개인정보는 적지 마세요)', 500);
    for (const c of CATS.slice(1)) sel.append(new Option(c, c, false, c === cat)); sel.setAttribute('aria-label', '분류');
    f.append(sel, who, title, text, el('button', 'write', '올리기'), button('취소', '', () => { writing = false; dock(); }));
    f.onsubmit = (e) => { e.preventDefault(); if (![who, title, text].every((x) => x.value.trim())) return; const p = { id: Date.now(), cat: sel.value, title: title.value.trim(), body: text.value.trim(), who: who.value.trim(), day: md(), c: [], mine: true }; posts.unshift(p); save(); writing = false; view = p.id; dock(); };
    body.append(f);
  } else if (view) {
    const p = posts.find((x) => x.id === view); body.append(button('← 목록', 'back', () => { view = null; dock(); }), el('h3', '', p.title), el('p', 'meta', p.cat + ' · ' + p.who + ' · ' + p.day), el('p', 'text', p.body));
    for (const [w, t] of p.c) { const r = el('p', 'reply'); r.append(el('b', '', w), ' ' + t); body.append(r); }
    const f = el('form', 'say'), who = input('input', '이름', 12), text = input('input', '댓글', 100); f.append(who, text, el('button', 'write', '등록'));
    f.onsubmit = (e) => { e.preventDefault(); if (!who.value.trim() || !text.value.trim()) return; p.c.push([who.value.trim(), text.value.trim()]); save(); dock(); }; body.append(f);
    if (p.mine) body.append(button('🗑 내 글 지우기', 'back', () => { if (!confirm('지울까요? 되돌릴 수 없어요.')) return; posts.splice(posts.indexOf(p), 1); save(); view = null; dock(); }));
  } else {
    const list = posts.filter((p) => cat === '전체' || p.cat === cat);
    for (const p of list) { const r = button('', 'row post', () => { view = p.id; dock(); }); r.append(el('i', '', p.cat), el('span', '', p.title + (p.c.length ? '  [' + p.c.length + ']' : '')), el('time', '', p.day)); body.append(r); }
    if (!list.length) body.append(el('p', 'meta', '아직 글이 없어요.'));
  }
  return box;
}

// 새 글 표시: 오늘 올라온 글 수. 밤 12시가 지나면 저절로 0이 돼요. 글은 지우지 않아요.
const isNew = (day, id) => id > 1e12 ? new Date(id).toDateString() === new Date().toDateString() : day === md() || day === md().split('.').map((n) => n.padStart(2, '0')).join('.');
function badges() {
  for (const b of $('#menu').children) {
    const id = b.dataset.id, n = id === 'board' ? posts.filter((p) => isNew(p.day, p.id)).length : (byId[id]?.board?.rows || []).filter((r) => isNew(r[2])).length;
    let mark = b.querySelector('.badge'); if (!n) { mark?.remove(); continue; }
    if (!mark) { mark = el('em', 'badge'); b.append(mark); } mark.textContent = n > 99 ? '99+' : n; mark.setAttribute('aria-label', '새 글 ' + n + '개');
  }
}
let dateShown = new Date().toDateString();
setInterval(() => { const d = new Date(); if (d.toDateString() === dateShown) return; dateShown = d.toDateString(); $('#hello').textContent = d.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }); $('#date').textContent = '우리학교 · 주번: ' + (d.getDate() % 2 ? '청팀' : '백팀'); badges(); }, 30000);

function dock() {
  window.safe('새글-01', badges);
  const d = $('#dock');
  if (now === 'board') return d.replaceChildren(window.safe('게시판-01', boardPanel, el('section', 'board', '게시판을 열 수 없어요.')));
  if (now === 'home') { const g = el('div', 'cards cork'); g.append(card('c1', '교무 공지', first('teacher'), '교무실에서 보기', 'teacher'), card('c2', '급식소', first('meal'), '식단과 위생', 'meal'), card('c3', '행정실', first('admin'), '증명서·시설 수리', 'admin'), card('c4', '공무직 전보', '내 점수와 등수 보기', '전보 프로그램 열기 →', '', 'https://redcarrot1013.github.io/s4a-school/preview/transfer/')); return d.replaceChildren(g); }
  const p = byId[now].board, box = el('section', 'board'), top = el('div', 'top'), tabs = el('div', 'tabs'); if (!p.tabs.includes(tab)) tab = p.tabs[0];
  for (const t of p.tabs) { const b = el('button', t === tab ? 'on' : '', t); b.onclick = () => { tab = t; dock(); }; tabs.append(b); }
  const x = el('button', 'close', '닫기 ✕'); x.onclick = () => go('home'); top.append(el('h2', '', p.title), tabs, x); box.append(top);
  const app = p.apps?.[tab];
  if (app) { const w = el('div', 'app'), a = el('a', '', app.button); a.href = 'https://redcarrot1013.github.io/s4a-school/preview/transfer/'; w.append(el('p', '', app.text), a); box.append(w); }
  else { const list = el('div', 'rows'); for (const [k, t, day] of p.rows) { const r = el('div', 'row'); r.append(el('i', '', k), el('span', '', t), el('time', '', day)); list.append(r); } box.append(list); }
  d.replaceChildren(box);
}
function go(id) {
  if (id !== now) { tab = ''; view = null; writing = false; } now = id;
  for (const b of $('#menu').children) b.toggleAttribute('aria-current', b.dataset.id === id);
  const wide = id === 'home' || id === 'board'; world.focus(wide ? 'home' : HOUSE[id] || id, wide ? .005 : .15); dock();
}
const sunI = svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'), moonI = svg('<path d="M20 14.5A8.500 8.500 0 019.500 4a8.500 8.500 0 1010.500 10.500z"/>');
const duskI = svg('<path d="M3 18h18M6 18a6 6 0 0112 0M12 5v4M5 10l2 2M19 10l-2 2"/>');
const moon = $('#moon'), TIMES = [['낮', sunI, 0], ['노을', duskI, .5], ['밤', moonI, 1]]; let time = 0;
const setTime = (i) => { time = i; document.body.classList.toggle('dusk', i === 1); document.body.classList.toggle('night', i === 2); world.night(TIMES[i][2]); const next = TIMES[(i + 1) % 3]; moon.innerHTML = next[1]; moon.title = next[0] + '으로 바꾸기'; };
let manual = false;
// 계절별 해 뜨는 시각과 지는 시각(대략). 앞뒤 40분은 노을.
const SUN = [[6.2, 19], [5.4, 19.7], [6.4, 18.3], [7.4, 17.6]];
const byClock = () => { if (manual) return; const d = new Date(), h = d.getHours() + d.getMinutes() / 60, [up, down] = SUN[real]; const i = Math.abs(h - up) < .67 || Math.abs(h - down) < .67 ? 1 : h > up && h < down ? 0 : 2; if (i !== time || !moon.innerHTML) setTime(i); };
moon.onclick = () => { manual = true; setTime((time + 1) % 3); };
window.safe('밤낮-01', byClock); setInterval(byClock, 60000); window.safe('메뉴-01', () => go('home'));
// 계절·날씨 단추
const WEATHER = [['clear', '맑음'], ['rain', '비'], ['snow', '눈']]; let weather = 0;
const sky = el('button', 'pill', ''), term = el('button', 'pill', '🗓 ' + SEASONS[seasonNow][1]);
const setWeather = (i) => { weather = i; sky.textContent = ['☀ 맑음', '🌧 비', '❄ 눈'][i]; document.body.classList.toggle('wet', i > 0); world.weather(WEATHER[i][0]); };
sky.id = 'sky'; term.id = 'term'; sky.title = '날씨 바꿔 보기'; term.title = '계절 바꿔 보기';
sky.onclick = () => { picksWeather = (weather + 1) % 3; setWeather(picksWeather); }; term.onclick = () => { location.search = '?s=' + SEASONS[(seasonNow + 1) % 4][0]; };
document.body.append(sky, term);
// 김해 실제 날씨(Open-Meteo, 열쇠 없이 씀). 10분마다 다시 확인하고, 단추를 누르면 그때부터는 직접 고른 날씨예요.
const now_ = el('p', 'now', '김해 날씨 확인 중…'); document.querySelector('header').append(now_);
let picksWeather = WEATHER.findIndex(([k]) => k === new URLSearchParams(location.search).get('w'));
setWeather(Math.max(0, picksWeather));
const SNOW = [71, 73, 75, 77, 85, 86], skyName = (c) => c === 0 ? '맑음' : c < 3 ? '구름 조금' : c === 3 ? '흐림' : c < 50 ? '안개' : SNOW.includes(c) ? '눈' : '비';
async function live() {
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=35.23&longitude=128.89&current=temperature_2m,weather_code&timezone=Asia%2FSeoul', { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw 0;
    const c = (await r.json()).current, name = skyName(c.weather_code);
    now_.textContent = '지금 김해 ' + name + ' ' + Math.round(c.temperature_2m) + '°';
    if (picksWeather < 0) setWeather(name === '눈' ? 2 : name === '비' ? 1 : 0);
  } catch { now_.textContent = '김해 날씨를 못 불러왔어요'; }
}
window.safe('날씨-01', live); setInterval(live, 600000);
addEventListener('keydown', (e) => { if (e.key === 'Escape') go('home'); });
if (location.hash === '#night') setTime(2); else if (location.hash === '#dusk') setTime(1); else if (location.hash) go(location.hash.slice(1));
})();
