// 배경음악: 브라우저가 직접 만드는 8비트 음악 (시간대별 곡 + 비 오면 창문 두드리는 빗방울)
(function () {
  // 음 높이는 MIDI 번호 (60 = 도), 0 = 쉼표. 한 칸 = 8분음표, 32칸 반복
  const SONGS = {
    morning: { name: '아침 등굣길', bpm: 116, lead: 'square', root: 0,
      mel: [72, 0, 76, 79, 76, 0, 74, 72, 74, 0, 76, 74, 72, 0, 67, 0, 69, 0, 72, 74, 76, 0, 79, 76, 74, 72, 74, 76, 72, 0, 0, 0],
      bass: [48, 55, 52, 55, 45, 52, 48, 52, 41, 48, 45, 48, 43, 50, 47, 50] },
    day: { name: '점심 운동장', bpm: 128, lead: 'square', root: 0,
      mel: [79, 79, 76, 0, 77, 79, 81, 0, 79, 76, 72, 74, 76, 0, 74, 0, 72, 72, 74, 76, 77, 0, 76, 74, 72, 0, 79, 0, 72, 0, 0, 0],
      bass: [48, 52, 55, 52, 53, 57, 60, 57, 48, 52, 55, 52, 43, 47, 50, 47] },
    evening: { name: '노을 지는 복도', bpm: 92, lead: 'triangle', root: 0,
      mel: [69, 0, 72, 0, 76, 0, 74, 72, 71, 0, 67, 0, 69, 0, 0, 0, 65, 0, 69, 0, 72, 0, 71, 69, 67, 0, 64, 0, 69, 0, 0, 0],
      bass: [45, 52, 45, 52, 43, 50, 43, 50, 41, 48, 41, 48, 40, 47, 40, 47] },
    // 밤 노래는 이어 부르기(legato): 0은 쉼표가 아니라 '앞 음을 길게', 뒤에서 잔잔한 반주가 쉬지 않고 흘러요
    night: { name: '별 보는 밤', bpm: 76, lead: 'triangle', root: 0, legato: true,
      mel: [76, 0, 79, 0, 77, 76, 74, 0, 72, 0, 76, 0, 74, 72, 69, 0, 69, 0, 72, 0, 76, 0, 77, 76, 74, 0, 0, 0, 71, 0, 74, 0],
      arp: [48, 55, 64, 55, 59, 64, 55, 52, 45, 52, 60, 52, 55, 60, 52, 57, 41, 48, 57, 48, 52, 57, 48, 53, 43, 50, 59, 50, 55, 59, 50, 47],
      bass: [36, 33, 29, 31] }
  };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  let ac = null, master = null, rainGain = null, timer = null;
  let playing = false, volume = 0.5, phase = 'day', weather = 'clear', step = 0, nextAt = 0;
  const listeners = [];

  function setup() {
    if (ac) return;
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = volume * 0.35; master.connect(ac.destination);
    // 빗방울: 왼쪽·오른쪽 창문에서 번갈아 들리게
    rainGain = ac.createGain(); rainGain.gain.value = 1; rainGain.connect(master);
  }
  // 창문을 '또독' 두드리는 빗방울 한 방울: 높은 음이 아주 짧게 '톡' 하고 떨어져요
  function drop(t, vol) {
    const o = ac.createOscillator(), g = ac.createGain();
    const f = 1500 + Math.random() * 1700;
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.05);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.07);
    let out = g;
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.random() * 1.6 - 0.8; g.connect(p); out = p; }
    o.connect(g); out.connect(rainGain); o.start(t); o.stop(t + 0.09);
  }
  let nextDrop = 0;
  function scheduleRain() {
    const rate = weather === 'storm' ? 7 : weather === 'rain' ? 3 : 0; // 1초에 몇 방울
    if (!rate) { nextDrop = ac.currentTime; return; }
    if (nextDrop < ac.currentTime) nextDrop = ac.currentTime + Math.random() * 0.3;
    while (nextDrop < ac.currentTime + 0.2) {
      const vol = 0.05 + Math.random() * 0.07;
      drop(nextDrop, vol);
      if (Math.random() < 0.45) drop(nextDrop + 0.06 + Math.random() * 0.05, vol * 0.7); // 또-독
      nextDrop += (0.3 + Math.random() * 1.4) / rate;
    }
  }
  function note(m, t, dur, type, vol) {
    if (!m) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = hz(m);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  // 부드럽게 이어지는 음: 천천히 커졌다가 길게 줄어들어요
  function soft(m, t, dur, type, vol) {
    if (!m) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = hz(m);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.06);
    g.gain.setTargetAtTime(vol * 0.55, t + 0.06, dur * 0.4);
    g.gain.setTargetAtTime(0, t + dur, 0.12);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.6);
  }
  function schedule() {
    const song = SONGS[phase], beat = 60 / song.bpm / 2;
    const quiet = weather === 'rain' || weather === 'storm' ? 0.8 : 1; // 비 오면 음악은 살짝 작게
    while (song.legato && nextAt < ac.currentTime + 0.2) {
      const i = step % song.mel.length;
      if (song.mel[i]) { let n = 1; while (n < song.mel.length && !song.mel[(i + n) % song.mel.length]) n++; soft(song.mel[i], nextAt, beat * n, song.lead, 0.13 * quiet); }
      soft(song.arp[i], nextAt, beat * 1.8, 'triangle', 0.07 * quiet);
      if (i % 8 === 0) soft(song.bass[i / 8], nextAt, beat * 8, 'triangle', 0.16 * quiet);
      nextAt += beat; step++;
    }
    while (!song.legato && nextAt < ac.currentTime + 0.2) {
      const i = step % song.mel.length;
      note(song.mel[i], nextAt, beat * 0.9, song.lead, 0.13 * quiet);
      if (i % 2 === 0) note(song.bass[(i / 2) % song.bass.length], nextAt, beat * 1.8, 'triangle', 0.22 * quiet);
      nextAt += beat; step++;
    }
    scheduleRain();
  }
  function applyRain() {}

  // ---------- 첫 화면 음악 (10초, 차분한 레트로 8비트) ----------
  // [시작 초, 음, 길이(초), 소리 모양, 크기]  지구 반짝 → 확대 → 구름 슈우 → 도착 띠링 → 학교 가는 노래
  const JINGLE = (() => {
    const ev = [];
    [60, 67, 71, 76, 79, 76].forEach((m, i) => ev.push([i * 0.27, m, 0.5, 'triangle', 0.16]));          // 지구가 빙글: Cmaj7
    [57, 64, 69, 72, 76, 81].forEach((m, i) => ev.push([1.62 + i * 0.27, m, 0.5, 'triangle', 0.16]));   // 쭉 확대: Am7
    ev.push([0, 48, 1.6, 'triangle', 0.2], [1.62, 45, 1.6, 'triangle', 0.2]);
    [72, 76, 79, 84].forEach((m, i) => ev.push([3.5 + i * 0.08, m, 1.3, 'triangle', 0.13]));            // 도착 띠링
    ev.push([3.5, 84, 0.9, 'square', 0.025], [3.5, 41, 1.1, 'triangle', 0.2]);
    const B = 0.36, S0 = 4.6;
    [76, 0, 74, 72, 74, 0, 67, 0, 69, 72, 74, 76, 72, 0].forEach((m, i) => m && ev.push([S0 + i * B, m, B * 1.6, 'triangle', 0.17]));
    [76, 0, 74, 72, 74, 0, 67, 0, 69, 72, 74, 76, 72, 0].forEach((m, i) => m && ev.push([S0 + i * B, m - 12, B * 0.8, 'square', 0.02]));
    [41, 43, 45, 40, 41, 43, 48].forEach((m, i) => ev.push([S0 + i * B * 2, m, B * 1.9, 'triangle', 0.2]));
    [48, 60, 64, 67, 72].forEach((m, i) => ev.push([S0 + 14 * B + i * 0.06, m, 1.4, 'triangle', 0.12])); // 마무리 도미솔
    return ev;
  })();
  const JINGLE_LEN = 10.6;
  let jbus = null, jTimer = 0, jingleOn = false;
  function jnote(m, t, dur, type, vol) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = hz(m);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(jbus); o.start(t); o.stop(t + dur + 0.05);
  }
  // 구름이 덮일 때 '슈우~' 바람 소리
  function whoosh(t, len) {
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2200, t + len * 0.6); f.frequency.exponentialRampToValueAtTime(600, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + len * 0.5); g.gain.linearRampToValueAtTime(0, t + len);
    src.connect(f); f.connect(g); g.connect(jbus); src.start(t); src.stop(t + len);
  }
  let waiting = false;
  const ignore = (e) => e.target.closest && e.target.closest('#bgm-btn, #bgm-vol');
  function onGesture(e) { if (ignore(e)) return; disarm(); ac.resume(); if (!playing) startJingle(); }
  function armGesture() { if (waiting) return; waiting = true; ['pointerdown', 'keydown'].forEach((n) => addEventListener(n, onGesture, true)); }
  function disarm() { waiting = false; ['pointerdown', 'keydown'].forEach((n) => removeEventListener(n, onGesture, true)); }
  function startJingle() {
    stopJingle(); jingleOn = true; playing = true;
    jbus = ac.createGain(); jbus.gain.value = 1; jbus.connect(master);
    const echo = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(); // 살짝 메아리
    echo.delayTime.value = 0.36; fb.gain.value = 0.28; wet.gain.value = 0.35;
    jbus.connect(echo); echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(master);
    const t0 = ac.currentTime + 0.05;
    JINGLE.forEach(([at, m, dur, type, vol]) => jnote(m, t0 + at, dur, type, vol));
    whoosh(t0 + 2.6, 0.9);
    emit();
    jTimer = setTimeout(() => { if (!jingleOn) return; jingleOn = false; playing = false; jbus = null; api.play(); }, JINGLE_LEN * 1000);
  }
  function stopJingle() {
    clearTimeout(jTimer); jingleOn = false;
    if (jbus) { const old = jbus; old.gain.setTargetAtTime(0, ac.currentTime, 0.05); setTimeout(() => old.disconnect(), 300); jbus = null; }
  }
  function emit() { listeners.forEach((fn) => fn(api.info())); }

  const api = {
    play() {
      setup(); ac.resume(); disarm();
      if (jingleOn) { stopJingle(); playing = false; }
      if (!playing) { playing = true; step = 0; nextAt = ac.currentTime + 0.05; timer = setInterval(schedule, 50); schedule(); applyRain(); }
      emit();
    },
    // 첫 화면 음악을 틀고, 끝나면 평소 배경음악으로 이어져요
    // 브라우저가 소리를 막으면(아직 한 번도 안 눌렀을 때) 화면을 처음 누르는 순간 시작해요
    jingle() {
      setup();
      if (playing) return;
      const p = ac.resume();
      if (ac.state === 'running') return startJingle();
      armGesture();
      p.then(() => { if (ac.state === 'running' && waiting && !playing) { disarm(); startJingle(); } });
    },
    pause() {
      if (jingleOn) { stopJingle(); playing = false; emit(); return; }
      if (!playing) return;
      playing = false; clearInterval(timer);
      if (ac) ac.suspend();
      emit();
    },
    toggle() { playing ? api.pause() : api.play(); },
    setVolume(v) { volume = v; if (master) master.gain.setTargetAtTime(v * 0.35, ac.currentTime, 0.05); },
    setMood(p, w) {
      const changed = p !== phase || w !== weather;
      if (SONGS[p] && p !== phase) { phase = p; step = 0; }
      weather = w; applyRain();
      if (changed) emit();
    },
    info() {
      const rain = weather === 'storm' ? ' + 후두둑 빗방울' : weather === 'rain' ? ' + 또독또독 빗방울' : '';
      if (jingleOn) return { playing, title: '반짝반짝 학교 가는 길' };
      return { playing, title: SONGS[phase].name + rain };
    },
    onChange(fn) { listeners.push(fn); }
  };
  window.S4A.bgm = api;
})();
