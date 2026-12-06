// 화면 연결: 캐릭터 고르기, 시계·날씨, 미리보기 버튼
(function () {
  const S = window.S4A;
  const $ = (id) => document.getElementById(id);

  const yard = S.schoolyard.create($('yard'), {
    onDoor() {
      toast('🚪 건물 안 복도는 3단계에서 만들어요!<br>행정실과 S4A 카페가 생길 거예요.');
      yard.backToYard();
    }
  });

  // ---------- 알림 (젤리처럼 뽀용) ----------
  let toastTimer;
  function toast(html) {
    const slot = $('toast-slot');
    slot.innerHTML = '';
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = html;
    slot.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { slot.innerHTML = ''; }, 2800);
  }

  // ---------- 캐릭터 고르기 ----------
  const KEY = 's4a-character';
  const list = $('picker-list');
  S.CHARACTERS.forEach((ch) => {
    const b = document.createElement('button');
    b.className = 'pix';
    b.type = 'button';
    b.setAttribute('aria-label', `${ch.name} (${ch.kind})로 등교하기`);
    b.appendChild(ch.canvas(3));
    const name = document.createElement('span');
    name.textContent = ch.name;
    b.appendChild(name);
    b.addEventListener('click', () => choose(ch));
    list.appendChild(b);
  });
  function choose(ch) {
    yard.setCharacter(ch);
    localStorage.setItem(KEY, ch.id);
    $('picker').hidden = true;
    toast(`${ch.name} 등교 완료! 🎒`);
  }
  const saved = S.CHARACTERS.find((c) => c.id === localStorage.getItem(KEY));
  if (saved) { yard.setCharacter(saved); $('picker').hidden = true; }
  $('btn-change').addEventListener('click', () => { $('picker').hidden = false; });

  // ---------- 시간 ----------
  let fakeTime = 'real';
  let fakeSeason = 'real';
  const SEASON_NAME = { spring: '🌸 봄', summer: '🌿 여름', autumn: '🍁 가을', winter: '🌲 겨울' };
  function now() {
    if (fakeTime === 'real') return new Date();
    // 오늘 날짜의 한국 시각으로 맞춰요
    const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
    return new Date(`${ymd}T${fakeTime}:00+09:00`);
  }
  const PHASE_NAME = { morning: '아침', day: '낮', evening: '저녁', night: '밤' };
  function tickSky() {
    const d = now();
    const sun = S.sky.sunPosition(d);
    const phase = S.sky.phaseOf(d, sun);
    yard.setSun(sun, phase, d);
    const season = fakeSeason === 'real' ? S.sky.seasonOf(d) : fakeSeason;
    yard.setSeason(season);
    $('st-time').textContent = '🕐 ' + new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' }).format(d);
    $('st-sun').textContent = `${SEASON_NAME[season]} · ${PHASE_NAME[phase]} · 해 높이 ${Math.round(sun.alt)}°`;
  }
  tickSky();
  setInterval(tickSky, 30000);

  // ---------- 날씨 ----------
  const WEATHER_NAME = { clear: '☀️ 맑음', cloudy: '☁️ 흐림', rain: '🌧️ 비', storm: '🌀 태풍·강풍', snow: '❄️ 눈', fog: '🌫️ 안개·미세먼지' };
  let real = { kind: 'clear', temp: null };
  let fakeWeather = 'real';
  function showWeather() {
    const kind = fakeWeather === 'real' ? real.kind : fakeWeather;
    yard.setWeather(kind);
    const temp = real.temp != null && fakeWeather === 'real' ? ` ${Math.round(real.temp)}℃` : '';
    $('st-weather').textContent = `김해 ${WEATHER_NAME[kind]}${temp}${fakeWeather === 'real' ? '' : ' (미리보기)'}`;
  }
  async function loadWeather() {
    try { real = await S.sky.fetchWeather(); }
    catch (e) { $('st-weather').textContent = '날씨를 못 불러왔어요 (맑음으로 보여요)'; }
    showWeather();
  }
  loadWeather();
  setInterval(loadWeather, 15 * 60 * 1000);

  // ---------- 주소로 미리보기 (예: index.html?char=cat&weather=snow&time=21:00) ----------
  const q = new URLSearchParams(location.search);
  const qc = S.CHARACTERS.find((c) => c.id === q.get('char'));
  if (qc) { yard.setCharacter(qc); $('picker').hidden = true; }
  if (q.get('weather')) { fakeWeather = q.get('weather'); pressGroup('weather', fakeWeather); showWeather(); }
  if (q.get('time')) { fakeTime = q.get('time'); pressGroup('time', fakeTime); tickSky(); }
  if (q.get('season')) { fakeSeason = q.get('season'); pressGroup('season', fakeSeason); tickSky(); }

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
})();
