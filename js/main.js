// 화면 연결: 장소 이동, 캐릭터 고르기, 시계·날씨, 방문자 수, 배경음악, 미리보기
(function () {
  const S = window.S4A;
  const $ = (id) => document.getElementById(id);
  const ui = S.ui;
  ui.setupModal();

  // ---------- 장소 ----------
  const PLACES = {
    yard: { title: 'S4A 운동장', help: '현관문을 누르면 건물로 들어가요',
      signs: [['S4A 학교', 'pink', 50, 9], ['현관 → 복도', 'yellow', 50, 16], ['운동장', 'mint', 50, 61], ['S4A 교문', '', 42, 83]] },
    hall: { title: '1층 복도', help: '왼쪽은 행정실, 오른쪽은 S4A 카페예요',
      signs: [['행정실', 'mint', 19, 7], ['📌 공지사항 보기', 'action', 50, 30, 'notice', 'notice'], ['S4A 카페', 'pink', 81, 7, 'guestbook'], ['현관 ↓ 운동장', 'yellow', 36, 98]] },
    office: { title: '행정실', help: '계약 서랍과 증명서 창구를 눌러 보세요',
      signs: [['📑 계약 서랍 열기', 'action', 67, 41, null, 'contract'], ['🪪 증명서 창구', 'action', 88, 31, null, 'cert'], ['↓ 복도', '', 38, 98]] },
    cafe: { title: 'S4A 카페', help: '카운터에서 음료를 고르고 방명록을 남겨요',
      signs: [['📖 방명록 보기', 'action', 15, 28, 'guestbook', 'board'], ['☕ 주문하고 방명록 쓰기', 'action', 50, 42, null, 'counter'], ['↓ 복도', '', 38, 98]] }
  };
  let place = 'yard';
  let character = null;

  const yard = S.schoolyard.create($('yard'), { onDoor() { go('hall', 'yard'); } });
  const indoor = S.indoor.create($('indoor'), {
    onExit(to, from) { go(to, from); },
    onInteract(id) {
      if (id === 'contract' || id === 'cert') ui.openOffice(id);
      else if (id === 'counter') ui.openMenu();
      else if (id === 'board') ui.openBoard();
      else if (id === 'notice') ui.openNotices();
    }
  });
  ui.setCharacterGetter(() => character);
  S._scenes = { yard, indoor }; // 확인용

  function showPlace(to, from) {
    const p = PLACES[to];
    place = to;
    if (to === 'yard') {
      indoor.stop(); $('indoor').hidden = true; $('yard').hidden = false;
      if (from !== 'yard') yard.backToYard();
      yard.setActive(true);
    } else {
      yard.setActive(false); $('yard').hidden = true; $('indoor').hidden = false;
      indoor.enter(to, from);
    }
    $('scene-title').textContent = p.title;
    $('scene-help').textContent = p.help;
    const box = $('signs'); box.textContent = '';
    p.signs.forEach(([text, color, x, y, badge, act]) => {
      // act가 있으면 누를 수 있는 버튼 표지판 (누르면 걸어가서 열어요)
      const s = document.createElement(act ? 'button' : 'div');
      if (act) { s.type = 'button'; s.addEventListener('click', () => { s.blur(); indoor.act(act); }); }
      if (badge) s.dataset.badge = badge;
      s.className = 'sign ' + color; s.textContent = text;
      s.style.left = x + '%'; s.style.top = y + '%';
      box.appendChild(s);
    });
    document.querySelectorAll('[data-go]').forEach((b) => {
      if (b.dataset.go === to) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    updateBadges();
  }

  // ---------- 새 글 표시 (공지사항 → 복도 탭, 방명록 → 카페 탭) ----------
  const TAB_BADGE = { hall: 'notice', cafe: 'guestbook' };
  function setBadge(host, n, label) {
    let b = host.querySelector('.badge-new');
    if (!n) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('span'); b.className = 'badge-new'; host.appendChild(b); }
    b.textContent = n > 99 ? '99+' : String(n);
    b.setAttribute('aria-label', `새 ${label} ${n}개`);
  }
  function updateBadges() {
    const NAME = { notice: '공지', guestbook: '방명록' };
    document.querySelectorAll('[data-go]').forEach((t) => { const k = TAB_BADGE[t.dataset.go]; if (k) setBadge(t, ui.newCount(k), NAME[k]); });
    document.querySelectorAll('#signs [data-badge]').forEach((s) => setBadge(s, ui.newCount(s.dataset.badge), NAME[s.dataset.badge]));
    // 프로필의 "새 소식": 하루 안에 올라온 글 수
    let any = false;
    ['notice', 'guestbook'].forEach((k) => {
      const n = ui.recentCount(k), b = $('news-' + k);
      b.hidden = !n; if (n) any = true;
      b.querySelector('b').textContent = n + '개';
    });
    $('news').hidden = !any;
  }
  ui.onBadges(updateBadges);
  $('news-notice').addEventListener('click', () => ui.openNotices());
  $('news-guestbook').addEventListener('click', () => ui.openBoard());
  setInterval(updateBadges, 60000);
  let moving = false;
  function go(to, from) {
    if (moving || !PLACES[to]) return;
    if (to === place && from !== 'start') return;
    moving = true;
    yard.setActive(false); indoor.stop();
    const fade = $('fade');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    fade.classList.add('on');
    setTimeout(() => {
      showPlace(to, from || place);
      fade.classList.remove('on');
      moving = false;
    }, reduce ? 0 : 280);
  }
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { b.blur(); go(b.dataset.go, place); }));
  // 학교 화면을 누르면 버튼에 있던 초점을 풀어서 스페이스바 점프가 되게
  ['yard', 'indoor'].forEach((id) => $(id).addEventListener('pointerdown', () => { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); }));

  // ---------- 캐릭터 고르기 ----------
  const KEY = 's4a-character';
  const list = $('picker-list');
  S.CHARACTERS.forEach((ch) => {
    const b = document.createElement('button');
    b.className = 'pix'; b.type = 'button';
    b.setAttribute('aria-label', `${ch.name} (${ch.kind})로 등교하기`);
    b.appendChild(ch.canvas(3));
    const name = document.createElement('span'); name.textContent = ch.name;
    b.appendChild(name);
    b.addEventListener('click', () => choose(ch, true));
    list.appendChild(b);
  });
  function choose(ch, announce) {
    character = ch;
    yard.setCharacter(ch); indoor.setCharacter(ch);
    localStorage.setItem(KEY, ch.id);
    $('picker').hidden = true;
    if (announce) ui.toast(`${ch.name} 등교 완료! 🎒`);
    if (document.activeElement) document.activeElement.blur();
  }
  const saved = S.CHARACTERS.find((c) => c.id === localStorage.getItem(KEY));
  if (saved) choose(saved, false);
  $('btn-change').addEventListener('click', () => { $('picker').hidden = false; });

  // ---------- 방문자 수 (4단계 전까지는 이 컴퓨터 기준) ----------
  // ---------- 구글 시트(또는 시험 모드) 데이터 ----------
  const store = S.store;
  store.onChange(() => {
    $('cnt-today').textContent = store.visits.today || 0;
    $('cnt-total').textContent = store.visits.total || 0;
    $('motto').textContent = store.motto;
    updateBadges();
  });
  function afterEntry() {
    $('gate').hidden = true;
    if (!sessionStorage.getItem('s4a-visited')) { sessionStorage.setItem('s4a-visited', '1'); store.visit(); }
    setInterval(() => store.refresh(), 2 * 60 * 1000); // 2분마다 새 글 확인
  }
  // 입장 암호 (시트 "설정" 탭의 입장암호). 한 번 맞히면 이 컴퓨터가 기억해요
  $('gate-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('gate-form').querySelector('button'); btn.disabled = true;
    const r = await store.login($('gate-pw').value);
    btn.disabled = false;
    if (r === 'ok') afterEntry();
    else { $('gate-msg').textContent = r === 'offline' ? '연결이 안 돼요. 인터넷을 확인하고 다시 해 주세요.' : '암호가 달라요. 다시 넣어 주세요.'; $('gate-pw').value = ''; $('gate-pw').focus(); }
  });
  store.start().then((r) => {
    if (r === 'ok') afterEntry();
    else { $('gate').hidden = false; $('gate-pw').focus(); if (r === 'offline') $('gate-msg').textContent = '연결이 안 돼요. 인터넷을 확인해 주세요.'; }
  });

  // ---------- 프로필 그림 (학교 건물) ----------
  let picKey = '';
  function drawProfile(phase, weather) {
    const night = phase === 'night', snow = weather === 'snow';
    const key = `${night}${snow}${phase}`;
    if (key === picKey) return; picKey = key;
    const c = $('profile-pic'), W = 304, H = 150, g = c.getContext('2d');
    c.width = W; c.height = H; g.imageSmoothingEnabled = false;
    const SKY = { morning: ['#ffe6c7', '#cfe9ff'], day: ['#bfe3ff', '#e8f6ff'], evening: ['#ffc9a8', '#e4c3f0'], night: ['#3d3f72', '#6a5f9c'] }[phase];
    const sky = g.createLinearGradient(0, 0, 0, 100); sky.addColorStop(0, SKY[0]); sky.addColorStop(1, SKY[1]);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (night) { g.fillStyle = '#fff6c8'; [[30, 14], [80, 26], [250, 12], [280, 30], [200, 20]].forEach(([x, y]) => g.fillRect(x, y, 2, 2)); g.fillRect(262, 18, 10, 10); }
    else { g.fillStyle = '#ffffff'; [[24, 18, 34], [220, 12, 44]].forEach(([x, y, w]) => { g.fillRect(x, y, w, 6); g.fillRect(x + 6, y - 4, w - 14, 4); }); }
    g.fillStyle = snow ? '#f4f7ff' : '#a8dca0'; g.fillRect(0, 118, W, H - 118);
    g.drawImage(S.art.buildBuilding(night, snow), 4, 28);
  }

  // ---------- 시간 ----------
  let fakeTime = 'real';
  let fakeSeason = 'real';
  let phaseNow = 'day', weatherNow = 'clear';
  const SEASON_NAME = { spring: '🌸 봄', summer: '🌿 여름', autumn: '🍁 가을', winter: '🌲 겨울' };
  const PHASE_NAME = { morning: '아침', day: '낮', evening: '저녁', night: '밤' };
  function now() {
    if (fakeTime === 'real') return new Date();
    const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
    return new Date(`${ymd}T${fakeTime}:00+09:00`);
  }
  function tickSky() {
    const d = now();
    const sun = S.sky.sunPosition(d);
    const phase = S.sky.phaseOf(d, sun);
    const [h, m] = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Seoul' }).format(d).split(':').map(Number);
    yard.setSun(sun, phase, d);
    indoor.setSun(sun, phase, { h, m });
    const season = fakeSeason === 'real' ? S.sky.seasonOf(d) : fakeSeason;
    yard.setSeason(season); indoor.setSeason(season);
    phaseNow = phase;
    drawProfile(phaseNow, weatherNow);
    S.bgm.setMood(phaseNow, weatherNow);
    $('st-time').textContent = '🕐 ' + new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' }).format(d);
    $('st-sun').textContent = `${SEASON_NAME[season]} · ${PHASE_NAME[phase]} · 해 높이 ${Math.round(sun.alt)}°`;
  }

  // ---------- 날씨 ----------
  const WEATHER_NAME = { clear: '☀️ 맑음', cloudy: '☁️ 흐림', rain: '🌧️ 비', storm: '🌀 태풍·강풍', snow: '❄️ 눈', fog: '🌫️ 안개·미세먼지' };
  let real = { kind: 'clear', temp: null };
  let fakeWeather = 'real';
  function showWeather() {
    const kind = fakeWeather === 'real' ? real.kind : fakeWeather;
    weatherNow = kind;
    yard.setWeather(kind); indoor.setWeather(kind);
    drawProfile(phaseNow, weatherNow);
    S.bgm.setMood(phaseNow, weatherNow);
    const temp = real.temp != null && fakeWeather === 'real' ? ` ${Math.round(real.temp)}℃` : '';
    $('st-weather').textContent = `김해 ${WEATHER_NAME[kind]}${temp}${fakeWeather === 'real' ? '' : ' (미리보기)'}`;
  }
  async function loadWeather() {
    try { real = await S.sky.fetchWeather(); showWeather(); }
    catch (e) { showWeather(); $('st-weather').textContent = '날씨를 못 불러왔어요 (맑음으로 보여요)'; }
  }

  // ---------- 배경음악 ----------
  S.bgm.onChange((info) => {
    const b = $('bgm-btn');
    b.textContent = info.playing ? '❚❚' : '▶';
    b.setAttribute('aria-pressed', String(info.playing));
    b.setAttribute('aria-label', info.playing ? '배경음악 끄기' : '배경음악 켜기');
    $('bgm-title').textContent = info.playing ? `♪ ${info.title}` : '♪ 배경음악 꺼짐';
  });
  $('bgm-btn').addEventListener('click', () => S.bgm.toggle());
  $('bgm-vol').addEventListener('input', (e) => S.bgm.setVolume(Number(e.target.value)));

  // ---------- 미리보기 버튼 ----------
  function pressGroup(attr, value) {
    document.querySelectorAll(`[data-${attr}]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[attr] === value)));
  }
  document.querySelectorAll('[data-weather]').forEach((b) => b.addEventListener('click', () => {
    fakeWeather = b.dataset.weather; pressGroup('weather', fakeWeather); showWeather();
  }));
  document.querySelectorAll('[data-time]').forEach((b) => b.addEventListener('click', () => {
    fakeTime = b.dataset.time; pressGroup('time', fakeTime); tickSky();
  }));
  document.querySelectorAll('[data-season]').forEach((b) => b.addEventListener('click', () => {
    fakeSeason = b.dataset.season; pressGroup('season', fakeSeason); tickSky();
  }));

  // ---------- 주소로 미리보기 (예: index.html?char=cat&weather=snow&time=21:00&scene=cafe) ----------
  const q = new URLSearchParams(location.search);
  // 미리보기 버튼은 숨겨 두고, 주소 뒤에 ?preview=1 을 붙이면 보여요
  if (q.has('preview') || q.has('weather') || q.has('time') || q.has('season')) $('preview-panel').hidden = false;
  const qc = S.CHARACTERS.find((c) => c.id === q.get('char'));
  if (qc) choose(qc, false);
  if (q.get('weather')) { fakeWeather = q.get('weather'); pressGroup('weather', fakeWeather); }
  if (q.get('time')) { fakeTime = q.get('time'); pressGroup('time', fakeTime); }
  if (q.get('season')) { fakeSeason = q.get('season'); pressGroup('season', fakeSeason); }

  tickSky(); setInterval(tickSky, 30000);
  showWeather(); loadWeather(); setInterval(loadWeather, 15 * 60 * 1000);

  showPlace(PLACES[q.get('scene')] ? q.get('scene') : 'yard', 'yard');
  if (q.get('open') === 'menu') ui.openMenu();
  if (q.get('open') === 'board') ui.openBoard();
  if (q.get('open') === 'contract' || q.get('open') === 'cert') ui.openOffice(q.get('open'));
})();
