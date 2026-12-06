// 배경음악: 브라우저가 직접 만드는 8비트 음악 (시간대별 곡 + 비 오면 빗소리)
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
    night: { name: '별 보는 밤', bpm: 72, lead: 'triangle', root: 0,
      mel: [76, 0, 0, 79, 0, 0, 84, 0, 83, 0, 79, 0, 0, 0, 0, 0, 74, 0, 0, 77, 0, 0, 81, 0, 79, 0, 76, 0, 0, 0, 0, 0],
      bass: [48, 0, 55, 0, 52, 0, 55, 0, 50, 0, 57, 0, 53, 0, 57, 0] }
  };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  let ac = null, master = null, rainGain = null, timer = null;
  let playing = false, volume = 0.5, phase = 'day', weather = 'clear', step = 0, nextAt = 0;
  const listeners = [];

  function setup() {
    if (ac) return;
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = volume * 0.35; master.connect(ac.destination);
    // 빗소리: 잡음을 부드럽게 걸러서 '쏴아' 소리로
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 300;
    rainGain = ac.createGain(); rainGain.gain.value = 0;
    src.connect(lp); lp.connect(hp); hp.connect(rainGain); rainGain.connect(master); src.start();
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
  function schedule() {
    const song = SONGS[phase], beat = 60 / song.bpm / 2;
    const quiet = weather === 'rain' || weather === 'storm' ? 0.6 : 1; // 비 오면 음악은 살짝 작게
    while (nextAt < ac.currentTime + 0.2) {
      const i = step % song.mel.length;
      note(song.mel[i], nextAt, beat * 0.9, song.lead, 0.13 * quiet);
      if (i % 2 === 0) note(song.bass[(i / 2) % song.bass.length], nextAt, beat * 1.8, 'triangle', 0.22 * quiet);
      nextAt += beat; step++;
    }
  }
  function applyRain() {
    if (!rainGain) return;
    const target = weather === 'storm' ? 0.55 : weather === 'rain' ? 0.32 : 0;
    rainGain.gain.setTargetAtTime(target, ac.currentTime, 0.8);
  }
  function emit() { listeners.forEach((fn) => fn(api.info())); }

  const api = {
    play() {
      setup(); ac.resume();
      if (!playing) { playing = true; step = 0; nextAt = ac.currentTime + 0.05; timer = setInterval(schedule, 50); schedule(); applyRain(); }
      emit();
    },
    pause() {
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
      const rain = weather === 'storm' ? ' + 거센 빗소리' : weather === 'rain' ? ' + 빗소리' : '';
      return { playing, title: SONGS[phase].name + rain };
    },
    onChange(fn) { listeners.push(fn); }
  };
  window.S4A.bgm = api;
})();
