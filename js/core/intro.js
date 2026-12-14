// 첫 화면: 화면 가득 우주와 도트 지구 → 지구를 누르면 음악과 함께 김해로 쭉 확대 → 구름이 걷히면 미니홈피
// 쓰는 법: S.intro.wanted() 이면 S.intro.prepare()
(function () {
  const S = (window.S4A = window.S4A || {});
  let W = 240, H = 150;                 // 작게 그리고 크게 늘려서 도트 느낌 (화면 크기에 맞춰 바뀜)
  const HOME = { lat: 35.23, lon: 128.89 }; // 김해
  let R0 = 46, R1 = 460;                 // 지구 크기: 처음 → 다 확대했을 때

  // ---------- 세계 지도 (5도 칸, 위도 90→-90 한 줄씩, 경도 -180부터 칸 번호) ----------
  const WORLD = [
    '', '15-19,23-31,46-48,55-57', '10-20,22-32,38-40,47-49,55-62', '2-20,22-31,40-71',
    '0-1,3-21,24-30,37-71', '3-15,20-23,26-28,31-32,37-70', '8-15,20-24,34-35,37-39,41-64,67-68',
    '10-25,34-35,36-64,67-68', '11-24,35-44,47-63', '11-22,34-41,44,47-61,64', '12-20,34-35,39-60,63-64',
    '12-20,34-60,62-63', '13-17,19,32-42,44-46,48-60', '14-18,20-21,32-42,43-48,49-60',
    '15-18,21,32-42,44-46,50-52,55-57,60', '17-19,21-24,32-45,51-52,56-57,60-61', '19-25,33-45,52,55-57,61',
    '20-26,37-45,55-56,58-59', '20-28,37-43,56-57,59,61,63-65', '20-29,38-43,57-58,64-65',
    '21-28,38-43,45,62-64', '22-28,38-43,45,60-65', '22-27,38-42,44-45,58-66', '22-27,39-42,59-66',
    '22-25,39-41,59-61,63-66', '22-24,64-65,70-71', '22-23,65,69-70', '22-23,69', '22-23', '', '23',
    '0-12,21-24,30-71', '0-71', '0-71', '0-71', '0-71',
  ];
  const land = new Uint8Array(72 * 36);
  WORLD.forEach((row, r) => row && row.split(',').forEach((part) => {
    const [a, b] = part.split('-').map(Number);
    for (let c = a; c <= (b ?? a); c++) land[r * 72 + c] = 1;
  }));
  // 우리나라 근처는 1도 칸으로 더 자세히 (경도 118~134, 위도 44→30)
  const KOREA = [
    '###############.', '#############...', '############....', '#..########.....',
    '#..##.####......', '.......####.....', '####....###.....', '####....####....',
    '##......####..##', '###.....###..###', '###.....#..#####', '####.......###..',
    '####........##..', '####............',
  ];
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  function isLand(lat, lon) {
    lon = (((lon + 180) % 360) + 360) % 360 - 180;
    if (lon >= 118 && lon < 134 && lat < 44 && lat >= 30) return KOREA[Math.floor(44 - lat)][Math.floor(lon - 118)] === '#';
    const r = Math.min(35, Math.floor((90 - lat) / 5)), c = Math.min(71, Math.floor((lon + 180) / 5));
    return land[r * 72 + c] === 1;
  }

  // ---------- 색 ----------
  const SPACE = [43, 42, 85];
  const OCEAN = [[110, 178, 232], [143, 208, 245], [178, 226, 252]];
  const GRASS = [[118, 186, 112], [150, 210, 140], [180, 228, 168]];
  const GRASS2 = [[132, 192, 106], [168, 218, 132], [196, 236, 160]];
  const SNOW = [[205, 214, 240], [232, 238, 252], [255, 255, 255]];
  const RIM = [207, 233, 255];
  let STARS = [], PUFFS = [];

  let canvas, ctx, img, wrap, caption, skipBtn;
  let lon0 = HOME.lon - 140, lat0 = 12, R = R0;
  let mode = 'off', raf = 0, last = 0, t = 0, from = 0, onDone = null;

  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => { x = clamp(x); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
  const span = (a, b) => clamp((t - a) / (b - a));
  const rad = Math.PI / 180;

  function drawGlobe(time) {
    const d = img.data, cx = W / 2, cy = H / 2;
    const sl = Math.sin(lat0 * rad), cl = Math.cos(lat0 * rad);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const dx = (x + 0.5 - cx) / R, dy = -(y + 0.5 - cy) / R, rr = dx * dx + dy * dy;
        let col;
        if (rr > 1) {
          col = rr < (1 + 2.2 / R) * (1 + 2.2 / R) ? RIM : SPACE;
        } else {
          const z = Math.sqrt(1 - rr);
          const lat = Math.asin(dy * cl + z * sl) / rad;
          const lon = lon0 + Math.atan2(dx, z * cl - dy * sl) / rad;
          const light = z * 0.7 - dx * 0.35 + dy * 0.35; // 왼쪽 위에서 비추는 빛
          const lv = light > 0.55 ? 2 : light > 0.15 ? 1 : 0;
          if (isLand(lat, lon)) {
            if (Math.abs(lat) > 64) col = SNOW[lv];
            else col = (hash(Math.floor(lat), Math.floor(lon)) < 0.3 ? GRASS2 : GRASS)[lv];
          } else col = OCEAN[lv];
        }
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    // 반짝이는 별 (지구 바깥만)
    STARS.forEach((s) => {
      const dx = (s.x - W / 2) / R, dy = (s.y - H / 2) / R;
      if (dx * dx + dy * dy < 1.1) return;
      ctx.fillStyle = Math.sin(time * 2.4 + s.p) > 0.3 ? '#fff6c8' : '#9d97d8';
      ctx.fillRect(s.x, s.y, 1, 1);
    });
  }

  const GLYPHS = [['.##', '#..', '.#.', '..#', '##.'], ['#.#', '#.#', '###', '..#', '..#'], ['.#.', '#.#', '###', '#.#', '#.#']];
  // 김해에 꽂힌 분홍 핀
  function drawPin(time, alpha) {
    const dl = (HOME.lon - lon0) * rad, la = HOME.lat * rad, l0 = lat0 * rad;
    const cosc = Math.sin(l0) * Math.sin(la) + Math.cos(l0) * Math.cos(la) * Math.cos(dl);
    if (cosc <= 0 || alpha <= 0) return;
    const x = Math.round(W / 2 + R * Math.cos(la) * Math.sin(dl));
    const y = Math.round(H / 2 - R * (Math.cos(l0) * Math.sin(la) - Math.sin(l0) * Math.cos(la) * Math.cos(dl)));
    const bob = Math.round(Math.sin(time * 6) * 1.5);
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = '#6b4f5c';
    ctx.fillRect(x - 4, y - 13 + bob, 9, 7); ctx.fillRect(x - 3, y - 14 + bob, 7, 9); ctx.fillRect(x - 1, y - 6 + bob, 3, 4); ctx.fillRect(x, y - 2 + bob, 1, 2);
    ctx.fillStyle = '#ff8fb1';
    ctx.fillRect(x - 3, y - 13 + bob, 7, 7); ctx.fillRect(x - 2, y - 6 + bob, 5, 1); ctx.fillRect(x - 1, y - 5 + bob, 3, 1);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 11 + bob, 2, 2);
    // 이름표 (도트 글씨 S4A)
    const lx = x - 8, ly = y - 25 + bob;
    ctx.fillStyle = '#6b4f5c'; ctx.fillRect(lx - 1, ly - 1, 17, 11);
    ctx.fillStyle = '#fff4b8'; ctx.fillRect(lx, ly, 15, 9);
    ctx.fillStyle = '#4a3a46';
    GLYPHS.forEach((g, n) => g.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') ctx.fillRect(lx + 2 + n * 4 + c, ly + 2 + r, 1, 1); })));
    ctx.restore();
  }

  // 몽글몽글 구름: k=0 양옆으로 비켜 있음, k=1 화면을 다 덮음
  function drawClouds(k) {
    if (k <= 0) return;
    const off = (1 - ease(k)) * (W * 0.75);
    const at = (p) => p.x + (p.x < W / 2 ? -off : off) * (0.7 + (p.y % 5) * 0.08);
    ctx.fillStyle = '#e4dcff';
    PUFFS.forEach((p) => { ctx.beginPath(); ctx.arc(at(p), p.y + 3, p.r, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#ffffff';
    PUFFS.forEach((p) => { ctx.beginPath(); ctx.arc(at(p), p.y, p.r, 0, 7); ctx.fill(); });
  }

  function say(text) { if (caption.textContent !== text) { caption.textContent = text; caption.hidden = !text; } }

  function frame(now) {
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const time = now / 1000;
    if (mode === 'idle') {
      lon0 += dt * 24; R = R0;
      drawGlobe(time);
    } else if (mode === 'play') {
      t += dt;
      // 1) 우리나라 쪽으로 돌기  2) 쭉 확대  3) 구름 덮기  4) 구름 걷히며 학교
      const turn = ease(span(0, 1.6));
      lon0 = from + (HOME.lon + Math.ceil((from - HOME.lon + 120) / 360) * 360 - from) * turn;
      lat0 = 12 + (HOME.lat - 12) * turn;
      R = R0 * Math.pow(R1 / R0, ease(span(1.1, 3.0)));
      wrap.classList.add('flying');
      if (t < 3.3) {
        drawGlobe(time);
        drawPin(time, span(1.2, 1.6) * (1 - span(2.8, 3.1)));
        drawClouds(span(2.6, 3.3));
        say(t < 1.3 ? '🌏 저 멀리 지구에서…' : '📍 대한민국 경상남도 김해로 슝!');
      } else {
        ctx.clearRect(0, 0, W, H); // 구름 뒤로 운동장이 보여요
        drawClouds(1 - span(3.5, 4.5));
        say('🏫 S4A 학교 도착!');
        if (t > 4.5) return finish();
      }
    }
    raf = requestAnimationFrame(frame);
  }

  function finish() {
    cancelAnimationFrame(raf); mode = 'off';
    wrap.classList.add('bye');
    setTimeout(() => wrap.remove(), 300);
    if (onDone) onDone();
  }

  // 화면 크기에 맞춰 도화지, 지구, 별, 구름을 다시 잡아요
  function resize() {
    const px = Math.max(3, Math.ceil(innerWidth / 300));
    W = Math.ceil(innerWidth / px); H = Math.ceil(innerHeight / px);
    canvas.width = W; canvas.height = H; img = ctx.createImageData(W, H);
    R0 = Math.round(Math.min(W, H) * 0.3); R1 = R0 * 10;
    const rnd = (i, k) => { const v = Math.sin(i * k) * 43758.5453; return v - Math.floor(v); };
    STARS = Array.from({ length: Math.round(W * H / 500) }, (_, i) => ({ x: Math.floor(rnd(i, 12.9898) * W), y: Math.floor(rnd(i, 78.233) * H), p: i * 0.7 }));
    const k = H / 150;
    PUFFS = [];
    for (let y = -6 * k; y <= H + 6 * k; y += 18 * k) for (let x = -6 * k; x <= W + 6 * k; x += 22 * k) {
      const j = Math.floor(rnd(x + y * 3, 3.7) * 9);
      PUFFS.push({ x: x + (j - 4) * k, y: y + (((j * 5) % 7) - 3) * k, r: (20 + (j % 4) * 3) * k });
    }
  }

  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function go() {
    if (mode !== 'idle') return;
    if (startBtn) startBtn.remove();
    if (S.bgm && S.bgm.jingle) S.bgm.jingle();
    from = lon0; t = 0; mode = 'play';
  }
  let startBtn = null;
  function onKey(e) {
    if (mode !== 'idle' || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); go();
  }
  // 마우스가 지구 위에 있나
  function onGlobe(e) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W - W / 2, y = (e.clientY - r.top) / r.height * H - H / 2;
    return x * x + y * y <= R * R;
  }

  S.intro = {
    // 이 창에서 처음 올 때만 보여줘요. 주소에 ?nointro 가 있거나 움직임 줄이기 설정이면 건너뛰어요
    wanted() {
      const q = new URLSearchParams(location.search);
      return !reduce() && !sessionStorage.getItem('s4a-intro') && !q.has('nointro') && !q.has('scene') && !q.has('open');
    },
    prepare(done) {
      onDone = () => { sessionStorage.setItem('s4a-intro', '1'); removeEventListener('keydown', onKey, true); removeEventListener('resize', resize); if (done) done(); };
      wrap = document.createElement('div'); wrap.className = 'intro';
      canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
      ctx = canvas.getContext('2d');
      const title = document.createElement('h1'); title.className = 'intro-title'; title.textContent = 'S4A 학교 미니홈피';
      caption = document.createElement('div'); caption.className = 'intro-say'; caption.hidden = true;
      skipBtn = document.createElement('button'); skipBtn.type = 'button'; skipBtn.className = 'pix small intro-skip';
      skipBtn.textContent = '건너뛰기 ▶▶';
      skipBtn.addEventListener('click', () => finish());
      startBtn = document.createElement('button'); startBtn.type = 'button'; startBtn.className = 'pix intro-start';
      startBtn.textContent = '🌏 지구를 눌러 출발! ▶ PRESS START';
      startBtn.addEventListener('click', go);
      canvas.addEventListener('click', (e) => { if (onGlobe(e)) go(); });
      canvas.addEventListener('mousemove', (e) => { canvas.style.cursor = mode === 'idle' && onGlobe(e) ? 'pointer' : 'default'; });
      wrap.append(canvas, title, caption, skipBtn, startBtn);
      document.body.appendChild(wrap);
      resize(); addEventListener('resize', resize);
      addEventListener('keydown', onKey, true);
      mode = 'idle'; raf = requestAnimationFrame(frame);
      startBtn.focus();
    },
  };
})();
