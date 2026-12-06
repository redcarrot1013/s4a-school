// 운동장 장면: 땅, 건물, 나무, 그림자, 날씨, 계절, 캐릭터, 발자국
(function () {
  const W = 480, H = 300, SCALE = 2;
  const JUMP = 0.5; // 점프 시간(초)
  const S = window.S4A;
  const A = S.art;

  // ---------- 작은 도구들 ----------
  function seeded(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
  function off(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---------- 장소 배치 ----------
  const BUILDING = { x: 100, y: 0, w: 280, roof: 31, front: 86, height: 42 };
  const DOOR = A.DOOR;
  // springCherry: 봄에만 벚나무가 되는 나무 (봄엔 벚나무 4그루, 다른 계절엔 2그루)
  const TREES = [
    { x: 52, y: 86, seed: 3, kind: 'green', springCherry: true }, { x: 428, y: 84, seed: 8, kind: 'cherry' },
    { x: 38, y: 192, seed: 15, kind: 'cherry' }, { x: 442, y: 208, seed: 21, kind: 'green' },
    { x: 86, y: 260, seed: 27, kind: 'green', springCherry: true }, { x: 398, y: 264, seed: 34, kind: 'green' }
  ];
  const kindIn = (t, season) => (season === 'spring' && t.springCherry ? 'cherry' : t.kind);
  const LAMPS = [{ x: 212, y: 118 }, { x: 268, y: 118 }];
  const BEDS = [{ x: 118, y: 96, w: 88, h: 12 }, { x: 274, y: 96, w: 88, h: 12 }];
  const PILLARS = [{ x: 194, y: 288, w: 14, h: 12 }, { x: 272, y: 288, w: 14, h: 12 }];

  const SOLID = [
    { x: BUILDING.x, y: 0, w: BUILDING.w, h: BUILDING.front + 4 },
    ...TREES.map((t) => ({ x: t.x - 5, y: t.y - 4, w: 10, h: 5 })),
    ...LAMPS.map((l) => ({ x: l.x - 2, y: l.y - 3, w: 4, h: 4 })),
    ...BEDS, ...PILLARS
  ];

  // ---------- 땅 (계절마다 한 번씩 그려 둠) ----------
  const GRASS = {
    spring: { base: '#d4f2c4', dark: '#bfe6ad', light: '#e6f8d8', tuft: '#a9d898', tip: '#eefbe0', flowers: 130 },
    summer: { base: '#bfeab8', dark: '#a6dca2', light: '#d2f3cc', tuft: '#8fcc8a', tip: '#ddf6d6', flowers: 60 },
    autumn: { base: '#e3e6b8', dark: '#d2d39c', light: '#eef0cf', tuft: '#c4bd84', tip: '#f6f2d8', flowers: 20 },
    winter: { base: '#dde6d6', dark: '#cbd6c2', light: '#eaf0e5', tuft: '#b7c4ac', tip: '#f2f5ee', flowers: 0 }
  };
  function buildGround(season) {
    const c = off(W, H), g = c.getContext('2d'), rnd = seeded(7), gr = GRASS[season];
    g.fillStyle = gr.base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2200; i++) {
      g.fillStyle = rnd() < 0.5 ? gr.dark : gr.light;
      g.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * H), 1, 2);
    }
    for (let i = 0; i < 260; i++) { // 풀 포기
      const x = Math.floor(rnd() * W), y = 90 + Math.floor(rnd() * (H - 90));
      g.fillStyle = gr.tuft; g.fillRect(x, y, 1, 2); g.fillRect(x + 2, y, 1, 2);
      g.fillStyle = gr.tip; g.fillRect(x + 1, y - 1, 1, 2);
    }
    if (season === 'spring') { // 봄: 새싹 (연둣빛 두 잎)
      for (let i = 0; i < 90; i++) {
        const x = Math.floor(rnd() * W), y = 95 + Math.floor(rnd() * (H - 95));
        g.fillStyle = '#9ccc7c'; g.fillRect(x, y, 1, 2);
        g.fillStyle = '#c8ec9a'; g.fillRect(x - 1, y - 1, 1, 1); g.fillRect(x + 1, y - 1, 1, 1);
      }
    }
    const petals = ['#ffc2d6', '#fff2a8', '#d9ccff', '#ffffff'];
    for (let i = 0; i < gr.flowers; i++) {
      const x = Math.floor(rnd() * W), y = 95 + Math.floor(rnd() * (H - 95));
      g.fillStyle = petals[i % 4]; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3);
      g.fillStyle = '#fff6b0'; g.fillRect(x, y, 1, 1);
    }
    if (season === 'autumn') { // 가을: 떨어진 잎
      const leaves = ['#f3a65d', '#e07a4f', '#f4d35e', '#ee8a6a'];
      for (let i = 0; i < 220; i++) {
        const t = TREES[i % TREES.length];
        const x = Math.round(t.x + (rnd() - 0.5) * 70), y = Math.round(t.y - 6 + rnd() * 22);
        g.fillStyle = leaves[i % 4]; g.fillRect(x, y, 2, 1);
      }
    }
    if (season === 'spring') { // 봄: 벚나무 아래 꽃잎
      TREES.filter((t) => kindIn(t, season) === 'cherry').forEach((t) => {
        for (let i = 0; i < 60; i++) { g.fillStyle = i % 3 ? '#ffd0de' : '#ffffff'; g.fillRect(Math.round(t.x + (rnd() - 0.5) * 60), Math.round(t.y - 4 + rnd() * 18), 1, 1); }
      });
    }
    // 길 (교문 → 현관): 크기가 조금씩 다른 돌길
    g.fillStyle = '#e9dce6'; g.fillRect(227, 90, 26, H - 90);
    for (let y = 90; y < H; y += 5) {
      let x = 227 + ((y / 5) % 2 ? 0 : -3);
      while (x < 253) {
        const w = 6 + Math.floor(rnd() * 4), a = Math.max(227, x), b = Math.min(253, x + w);
        if (b > a + 1) {
          g.fillStyle = ['#f6eef4', '#f1e6ee', '#faf4f8'][Math.floor(rnd() * 3)]; g.fillRect(a, y, b - a - 1, 4);
          g.fillStyle = '#ffffff'; g.fillRect(a, y, b - a - 1, 1);
          g.fillStyle = '#d9c9d5'; g.fillRect(a, y + 3, b - a - 1, 1);
        }
        x += w;
      }
    }
    // 운동장 (모래) + 가장자리 자연스럽게
    const field = new Path2D(); field.roundRect(120, 128, 240, 132, 30);
    g.fillStyle = '#ffe7c4'; g.fill(field);
    for (let i = 0; i < 2600; i++) {
      const x = 116 + Math.floor(rnd() * 248), y = 124 + Math.floor(rnd() * 140);
      const inF = g.isPointInPath(field, x + 0.5, y + 0.5);
      const near = !g.isPointInPath(field, x + 3.5, y + 0.5) || !g.isPointInPath(field, x - 2.5, y + 0.5) || !g.isPointInPath(field, x + 0.5, y + 3.5) || !g.isPointInPath(field, x + 0.5, y - 2.5);
      if (near) { g.fillStyle = inF ? (rnd() < 0.5 ? gr.base : '#ece9c8') : '#f6e6c4'; g.fillRect(x, y, 1, 1); }
      else if (inF) { g.fillStyle = rnd() < 0.5 ? '#f8dcb2' : '#fff0d8'; g.fillRect(x, y, 1, 1); }
    }
    for (let i = 0; i < 26; i++) { // 작은 자갈
      const x = 130 + Math.floor(rnd() * 220), y = 138 + Math.floor(rnd() * 112);
      g.fillStyle = '#e9cfae'; g.fillRect(x, y, 2, 1); g.fillStyle = '#fff6e8'; g.fillRect(x, y - 1, 1, 1);
    }
    g.strokeStyle = '#ffffff'; g.lineWidth = 1;
    g.beginPath(); g.ellipse(240.5, 194.5, 96, 50, 0, 0, Math.PI * 2); g.stroke();
    // 화단 (겨울엔 흙만)
    BEDS.forEach((b) => {
      g.fillStyle = '#c9a98a'; g.fillRect(b.x, b.y, b.w, b.h);
      g.fillStyle = '#b08e70'; g.fillRect(b.x, b.y + b.h - 2, b.w, 2);
      if (season === 'winter') return;
      for (let x = b.x + 3; x < b.x + b.w - 2; x += 6) {
        g.fillStyle = season === 'autumn' ? '#b9b56a' : '#8fd19e'; g.fillRect(x, b.y + 3, 3, 4);
        g.fillStyle = season === 'autumn' ? ['#f3a65d', '#f4d35e', '#e07a4f'][(x / 6) % 3 | 0] : petals[(x / 6) % 4 | 0]; g.fillRect(x, b.y + 2, 3, 2);
      }
    });
    return c;
  }

  const PUDDLES = (() => { const r = seeded(11); return Array.from({ length: 7 }, () => ({ x: 130 + r() * 220, y: 140 + r() * 110, w: 8 + r() * 10 })); })();

  // ---------- 장면 ----------
  function create(canvas, ui) {
    canvas.width = W * SCALE; canvas.height = H * SCALE;
    const ctx = canvas.getContext('2d');
    const shadowLayer = off(W, H), sg = shadowLayer.getContext('2d');
    const umbrella = S.umbrella();

    // 그림은 한 번 그려 두고 다시 씀 (계절·눈·밤 버전은 처음 필요할 때 그려요)
    const cache = {};
    const cached = (key, make) => cache[key] || (cache[key] = make());
    const groundImg = () => cached(`ground${state.season}`, () => buildGround(state.season));
    const treeImg = (t) => cached(`tree${t.seed}${state.season}${snowy()}`, () => A.buildTree(t.seed, kindIn(t, state.season), state.season, snowy()));
    const buildingImg = () => cached(`bld${lit()}${snowy()}`, () => A.buildBuilding(lit(), snowy()));
    const fenceImg = () => cached(`fence${state.season}${lit()}${snowy()}`, () => A.buildFence(state.season, snowy(), lit()));

    const state = {
      weather: 'clear', phase: 'day', season: 'summer', sun: { alt: 40, az: 180 },
      char: null, sprite: null,
      pos: { x: 240, y: 280 }, target: null, keys: {}, moving: false, walked: 0, step: 0,
      enterOnArrive: false, footprints: [], t: 0, snowTime: 0, clock: { h: 12, m: 0 }
    };
    const lit = () => state.phase === 'night' || state.phase === 'evening';
    const snowy = () => state.weather === 'snow';
    const stormy = () => state.weather === 'storm';
    const wet = () => state.weather === 'rain' || stormy();

    // 비·눈·잎 알갱이
    const rnd = Math.random;
    const drops = Array.from({ length: 260 }, () => ({ x: rnd() * W, y: rnd() * H, v: 220 + rnd() * 120 }));
    const flakes = Array.from({ length: 130 }, () => ({ x: rnd() * W, y: rnd() * H, v: 14 + rnd() * 18, p: rnd() * 6 }));
    const clouds = Array.from({ length: 4 }, (_, i) => ({ x: i * 140, y: 30 + i * 60, s: 0.6 + rnd() * 0.6 }));
    let leaves = [], leafClock = 0;

    // ---------- 움직이기 ----------
    function blocked(x, y) {
      if (x < 8 || x > W - 8 || y > H - 2) return true;
      const inDoor = x > DOOR.x + 2 && x < DOOR.x + DOOR.w - 2;
      if (y < 92 && !(inDoor && y > 80)) return true;
      if (y > 276 && (x < 212 || x > 268)) return true; // 산울타리와 담장
      return SOLID.some((r) => x > r.x - 5 && x < r.x + r.w + 5 && y > r.y && y < r.y + r.h + 3 && !(inDoor && r === SOLID[0] && y > 80));
    }
    function moveBy(dx, dy) {
      const p = state.pos;
      if (!blocked(p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; return true; }
      if (!blocked(p.x + dx, p.y)) { p.x += dx; return true; }
      if (!blocked(p.x, p.y + dy)) { p.y += dy; return true; }
      return false;
    }
    function leaveFootprint(dist) {
      state.walked += dist;
      if (state.walked >= 6) {
        state.walked = 0; state.step ^= 1;
        state.footprints.push({ x: state.pos.x + (state.step ? -3 : 2), y: state.pos.y - 1, t: performance.now() });
      }
    }

    // 잎·꽃잎: 태풍이면 화면 가득 휘날리고, 봄·가을엔 나무에서 살랑살랑 떨어져요
    // 봄: 벚나무에서 꽃잎이 바람 타고 살랑살랑 / 봄비: 꽃잎이 후두둑 떨어져 땅에 쌓임
    // 가을: 단풍잎이 천천히 떨어짐 / 태풍: 화면 가득 휘날림
    function leafMode() {
      if (stormy()) return { rate: 45, from: 'wind' };
      if (state.season === 'spring') return wet()
        ? { rate: 16, from: 'cherry', vx: [2, 6], vy: [40, 60], sway: 4, stay: 12 }
        : { rate: 7, from: 'cherry', vx: [10, 22], vy: [6, 12], sway: 14, stay: 4 };
      if (state.season === 'autumn') return wet()
        ? { rate: 8, from: 'all', vx: [2, 6], vy: [35, 50], sway: 4, stay: 8 }
        : { rate: 4, from: 'all', vx: [6, 16], vy: [10, 20], sway: 10, stay: 3 };
      return { rate: 0 };
    }
    function spawnLeaves(dt) {
      const colors = A.leafColors(state.season), m = leafMode();
      const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
      const range = (r) => r[0] + rnd() * (r[1] - r[0]);
      leafClock += m.rate * dt;
      while (leafClock >= 1 && leaves.length < 220) {
        leafClock -= 1;
        if (m.from === 'wind') {
          leaves.push({ x: -10 - rnd() * 40, y: rnd() * H, vx: 160 + rnd() * 120, vy: -10 + rnd() * 50, sway: 40, land: 9999, stay: 0, p: rnd() * 6, c: pick(colors), life: 0 });
          continue;
        }
        const pool = TREES.filter((t) => m.from === 'all' || kindIn(t, state.season) === 'cherry');
        const t = pick(pool);
        leaves.push({ x: t.x + (rnd() - 0.5) * 38, y: t.y - 36 - rnd() * 28, vx: range(m.vx), vy: range(m.vy), sway: m.sway,
          land: t.y - 6 + rnd() * 26, stay: m.stay, p: rnd() * 6, c: pick(colors), life: 0 });
      }
      if (m.rate === 0) leafClock = 0;
    }
    function updateLeaves(dt) {
      leaves.forEach((l) => {
        l.life += dt;
        if (l.y < l.land) {
          l.x += (l.vx + Math.sin(state.t * 2.2 + l.p) * l.sway) * dt;
          l.y += (l.vy + Math.cos(state.t * 3.1 + l.p) * l.sway * 0.4) * dt;
        } else l.rest = (l.rest || 0) + dt; // 땅에 내려앉으면 잠시 머물다 사라져요
      });
      leaves = leaves.filter((l) => l.x < W + 20 && l.life < 30 && (l.rest || 0) < l.stay);
    }

    function update(dt) {
      const speed = 64 * dt;
      let dx = 0, dy = 0;
      const k = state.keys;
      if (k.ArrowLeft) dx -= 1; if (k.ArrowRight) dx += 1; if (k.ArrowUp) dy -= 1; if (k.ArrowDown) dy += 1;
      if (dx || dy) {
        state.target = null; state.enterOnArrive = false;
        const n = Math.hypot(dx, dy);
        if (moveBy(dx / n * speed, dy / n * speed)) leaveFootprint(speed);
        state.moving = true;
      } else if (state.target) {
        const tx = state.target.x - state.pos.x, ty = state.target.y - state.pos.y, dist = Math.hypot(tx, ty);
        if (dist < 1.5) { state.target = null; state.moving = false; arrive(); }
        else {
          const s = Math.min(speed, dist);
          if (moveBy(tx / dist * s, ty / dist * s)) { leaveFootprint(s); state.moving = true; }
          else { state.target = null; state.moving = false; if (dist < 30) arrive(); }
        }
      } else state.moving = false;

      if (state.pos.y < 86 && !state.enterOnArrive) { state.pos.y = 92; ui.onDoor(); }

      const life = snowy() ? 20000 : 5000, now = performance.now();
      state.footprints = state.footprints.filter((f) => now - f.t < life);
      state.snowTime = snowy() ? state.snowTime + dt : 0;

      const slant = stormy() ? 0.8 : 0.2;
      drops.forEach((d) => { d.y += d.v * dt; d.x += d.v * slant * dt; if (d.y > H || d.x > W + 10) { d.y = -4 - Math.random() * 40; d.x = Math.random() * (W + 60) - 120; } });
      flakes.forEach((f) => { f.y += f.v * dt; f.x += Math.sin(state.t * 1.4 + f.p) * 8 * dt; if (f.y > H) { f.y = -3; f.x = Math.random() * W; } });
      clouds.forEach((c) => { c.x += (stormy() ? 60 : 6) * dt * c.s; if (c.x > W + 80) c.x = -120; });
      spawnLeaves(dt); updateLeaves(dt);
    }
    function arrive() {
      if (state.enterOnArrive) { state.enterOnArrive = false; ui.onDoor(); }
    }

    // ---------- 그림자 ----------
    function shadowVector() {
      const sun = state.sun;
      if (sun.alt <= 1) return null;
      const len = Math.min(1.7, 1 / Math.tan(sun.alt * Math.PI / 180));
      const dir = (sun.az + 180) * Math.PI / 180;
      // 비스듬히 내려다보는 화면이라 위아래 방향 그림자는 반만큼 납작하게
      return { x: Math.sin(dir) * len, y: -Math.cos(dir) * len * 0.5 };
    }
    // 그림 모양 그대로 땅에 눕힌 그림자: 밑동(ax, ay)은 제자리, 높은 곳일수록 햇빛 반대쪽으로 밀려나요
    function silhouette(img, x, y, ax, ay, v) {
      const depth = Math.abs(v.y) < 0.3 ? (v.y > 0 ? 0.3 : -0.3) : v.y;
      sg.setTransform(1, 0, -v.x, -depth, x - ax + v.x * ay, y + depth * ay);
      sg.drawImage(img, 0, 0);
      sg.setTransform(1, 0, 0, 1, 0, 0);
    }
    function drawShadows() {
      sg.clearRect(0, 0, W, H);
      sg.fillStyle = '#000';
      const v = shadowVector();
      sg.beginPath(); sg.ellipse(state.pos.x, state.pos.y, 8, 2.5, 0, 0, Math.PI * 2); sg.fill();
      TREES.forEach((t) => { sg.beginPath(); sg.ellipse(t.x, t.y - 1, 9, 3, 0, 0, Math.PI * 2); sg.fill(); }); // 밑동 그늘
      if (v) {
        const b = BUILDING, hgt = b.height;
        const box = [[b.x, b.front], [b.x + b.w, b.front], [b.x + b.w, b.y + b.roof], [b.x, b.y + b.roof]];
        const moved = box.map(([x, y]) => [x + v.x * hgt, y + v.y * hgt]);
        for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; poly([box[i], box[j], moved[j], moved[i]]); }
        poly(moved);
        TREES.forEach((t) => silhouette(treeImg(t), t.x, t.y, A.TREE_AX, A.TREE_AY, v));
        LAMPS.forEach((l) => {
          const ex = l.x + v.x * 28, ey = l.y + v.y * 28;
          poly([[l.x - 1, l.y], [l.x + 1, l.y], [ex + 1, ey], [ex - 1, ey]]);
          poly([[ex - 3, ey], [ex + 4, ey], [ex + 4 + v.x * 6, ey + v.y * 6], [ex - 3 + v.x * 6, ey + v.y * 6]]);
        });
        PILLARS.forEach((p) => poly([[p.x, p.y], [p.x + p.w, p.y], [p.x + p.w + v.x * 34, p.y + v.y * 34], [p.x + v.x * 34, p.y + v.y * 34]]));
        [[0, 194], [286, W]].forEach(([a, bb]) => poly([[a, 280], [bb, 280], [bb + v.x * 12, 280 + v.y * 12], [a + v.x * 12, 280 + v.y * 12]]));
        if (state.sprite) silhouette(state.sprite, state.pos.x, state.pos.y, 10, 25, v);
      }
      sg.globalCompositeOperation = 'source-in';
      sg.fillStyle = '#4b3b6b'; sg.fillRect(0, 0, W, H);
      sg.globalCompositeOperation = 'source-over';
      const strength = { clear: 0.22, cloudy: 0.1, rain: 0.08, storm: 0.06, snow: 0.12, fog: 0.07 }[state.weather];
      ctx.globalAlpha = state.phase === 'night' ? 0.12 : strength;
      ctx.drawImage(shadowLayer, 0, 0);
      ctx.globalAlpha = 1;
    }
    function poly(pts) { sg.beginPath(); sg.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach((p) => sg.lineTo(p[0], p[1])); sg.closePath(); sg.fill(); }

    // ---------- 건물·사물 ----------
    function drawBuilding() {
      ctx.drawImage(buildingImg(), A.OX, A.OY);
      const c = A.CLOCK, hr = (state.clock.h % 12 + state.clock.m / 60) / 12, mn = state.clock.m / 60;
      hand(c.x, c.y, hr * Math.PI * 2, 3, '#6b4f5c');
      hand(c.x, c.y, mn * Math.PI * 2, 5, '#c98aa0');
      ctx.fillStyle = '#6b4f5c'; ctx.fillRect(c.x, c.y, 1, 1);
    }
    function hand(cx, cy, ang, len, col) {
      ctx.fillStyle = col;
      for (let i = 1; i <= len; i++) ctx.fillRect(Math.round(cx + Math.sin(ang) * i), Math.round(cy - Math.cos(ang) * i), 1, 1);
    }
    // 나무는 밑동을 붙잡고 위쪽만 흔들려요 (태풍이면 크게)
    function sway(seed, strong) {
      const t = state.t;
      if (stormy()) return -(0.12 + Math.sin(t * 2.6 + seed) * 0.09 + Math.sin(t * 7.1 + seed * 2) * 0.03) * strong;
      return Math.sin(t * 1.1 + seed) * 0.012 * strong;
    }
    function drawSwaying(img, x, y, ax, ay, skew) {
      ctx.save();
      ctx.translate(x, y);
      ctx.transform(1, 0, skew, 1, 0, 0);
      ctx.drawImage(img, -ax, -ay);
      ctx.restore();
    }
    function drawTree(t) { drawSwaying(treeImg(t), t.x, t.y, A.TREE_AX, A.TREE_AY, sway(t.seed, 1)); }
    function drawFence() { ctx.drawImage(fenceImg(), 0, A.FENCE_Y); }
    function drawLamp(l) {
      ctx.fillStyle = '#5e5470'; ctx.fillRect(l.x - 1, l.y - 22, 3, 22);
      ctx.fillStyle = '#8a7fa0'; ctx.fillRect(l.x - 1, l.y - 22, 1, 22);
      ctx.fillStyle = '#5e5470'; ctx.fillRect(l.x - 3, l.y - 2, 7, 2); ctx.fillRect(l.x - 3, l.y - 28, 7, 7);
      ctx.fillStyle = lit() ? '#fff2a8' : '#eef6ff'; ctx.fillRect(l.x - 2, l.y - 27, 5, 5);
      ctx.fillStyle = lit() ? '#fffbe0' : '#ffffff'; ctx.fillRect(l.x - 2, l.y - 27, 2, 2);
      ctx.fillStyle = snowy() ? '#ffffff' : '#7a6f90'; ctx.fillRect(l.x - 4, l.y - 30, 9, 2);
    }
    let snowCapFor = null, snowTops = null;
    const snowCaps = {};
    function drawChar() {
      if (!state.sprite) return;
      const t = state.t, p = state.pos;
      const walk = state.moving;
      const sx = walk ? 1 + Math.sin(t * 16) * 0.05 : 1 + Math.sin(t * 2.6) * 0.04;
      const sy = walk ? 1 - Math.sin(t * 16) * 0.05 : 1 - Math.sin(t * 2.6) * 0.04;
      const jk = state.jumpAt >= 0 && t - state.jumpAt < JUMP ? (t - state.jumpAt) / JUMP : -1;
      const lift = jk >= 0 ? Math.sin(Math.PI * jk) * 14 : 0; // 점프 높이
      const hop = (walk ? Math.abs(Math.sin(t * 8)) * 2 : 0) + lift;
      const shake = stormy() ? Math.sin(t * 20) * 0.6 : 0; // 태풍엔 몸이 바르르
      const w = 20 * sx, h = 25 * sy, left = p.x - w / 2 + shake, top = p.y - h - hop;
      ctx.drawImage(state.sprite, left, top, w, h);
      if (wet()) ctx.drawImage(umbrella, Math.round(p.x - 11 + shake * 2), Math.round(top - 8));
      if (snowy() && state.snowTime > 0.5) {
        if (snowCapFor !== state.sprite) { snowCapFor = state.sprite; snowTops = A.topProfile(state.sprite); for (const k in snowCaps) delete snowCaps[k]; }
        const level = Math.min(3, 1 + Math.floor(state.snowTime / 5));
        const cap = snowCaps[level] || (snowCaps[level] = A.buildSnowCap(snowTops, level));
        ctx.drawImage(cap, left, top - 5 * sy, w, cap.height * sy);
      }
    }

    // ---------- 날씨 ----------
    function drawGroundWeather() {
      if (snowy()) { ctx.fillStyle = 'rgba(255,255,255,0.72)'; ctx.fillRect(0, 0, W, H); }
      if (wet()) {
        PUDDLES.forEach((p, i) => {
          const r = Math.max(0.01, (state.t * 0.8 + i * 0.37) % 1);
          ctx.fillStyle = 'rgba(160,205,240,0.75)';
          ctx.beginPath(); ctx.ellipse(p.x, p.y, p.w, p.w * 0.45, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - r)})`;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, p.w * r, p.w * 0.45 * r, 0, 0, Math.PI * 2); ctx.stroke();
        });
      }
    }
    function drawFootprints() {
      const life = snowy() ? 20000 : 5000, now = performance.now();
      state.footprints.forEach((f) => {
        const a = 1 - (now - f.t) / life;
        ctx.fillStyle = snowy() ? `rgba(150,160,200,${0.8 * a})` : `rgba(140,100,110,${0.55 * a})`;
        ctx.fillRect(Math.round(f.x), Math.round(f.y), 2, 2);
        ctx.fillRect(Math.round(f.x) - 1, Math.round(f.y) - 2, 1, 1);
        ctx.fillRect(Math.round(f.x) + 2, Math.round(f.y) - 2, 1, 1);
      });
    }
    function drawLeaves(landed) {
      leaves.forEach((l) => {
        // 날 때는 빙글빙글 뒤집히고, 땅에 앉으면 납작하게 누워요. 사라질 땐 서서히 옅어져요
        const flying = l.y < l.land;
        if (flying === landed) return; // 땅에 앉은 건 나무·캐릭터 아래에, 나는 건 위에 그려요
        const flip = flying && Math.sin(state.t * 7 + l.p) > 0;
        ctx.globalAlpha = l.rest ? Math.max(0, 1 - l.rest / l.stay) : 1;
        ctx.fillStyle = l.c;
        ctx.fillRect(Math.round(l.x), Math.round(l.y), flip ? 1 : 2, flip ? 2 : 1);
      });
      ctx.globalAlpha = 1;
    }
    function drawSkyWeather() {
      const w = state.weather, t = state.t;
      if (w !== 'clear' || state.phase === 'day') {
        ctx.fillStyle = w === 'clear' ? 'rgba(75,59,107,0.025)' : 'rgba(75,59,107,0.06)';
        clouds.forEach((c) => {
          ctx.beginPath();
          ctx.ellipse(c.x, c.y + 40, 50 * c.s + 20, 22 * c.s + 8, 0, 0, Math.PI * 2);
          ctx.ellipse(c.x + 34, c.y + 30, 30 * c.s + 10, 16 * c.s + 6, 0, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      if (wet()) {
        const n = stormy() ? drops.length : 170, slant = stormy() ? 0.8 : 0.2;
        ctx.strokeStyle = stormy() ? 'rgba(170,200,240,0.85)' : 'rgba(150,190,235,0.8)'; ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < n; i++) { const d = drops[i]; ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 7 * slant, d.y - 7); }
        ctx.stroke();
      }
      drawLeaves(false);
      if (stormy()) { ctx.fillStyle = 'rgba(70,70,120,0.14)'; ctx.fillRect(0, 0, W, H); }
      if (snowy()) {
        ctx.fillStyle = '#ffffff';
        flakes.forEach((f) => ctx.fillRect(Math.round(f.x), Math.round(f.y), 2, 2));
      }
      if (w === 'fog') {
        ctx.fillStyle = 'rgba(240,234,246,0.5)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        for (let i = 0; i < 4; i++) { const y = ((t * 6 + i * 80) % (H + 60)) - 30; ctx.fillRect(0, y, W, 18); }
      }
    }

    // ---------- 하늘 색 (아침/낮/저녁/밤) ----------
    function drawTint() {
      const tint = { morning: 'rgba(255,190,150,0.16)', day: null, evening: 'rgba(240,130,190,0.2)', night: 'rgba(50,50,120,0.5)' }[state.phase];
      if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H); }
      if (state.phase === 'evening') { ctx.fillStyle = 'rgba(150,120,220,0.08)'; ctx.fillRect(0, 0, W, H); }
      if (lit()) {
        const strong = state.phase === 'night' ? 1 : 0.5;
        ctx.globalCompositeOperation = 'lighter';
        LAMPS.forEach((l) => glow(l.x, l.y - 4, 34, 0.32 * strong));
        A.WINDOWS.forEach((w) => glow(w.x + w.w / 2, w.y + w.h / 2, 12, 0.22 * strong));
        [201, 279].forEach((x) => glow(x, 256, 16, 0.3 * strong));
        glow(240, 70, 22, 0.25 * strong);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    function glow(x, y, r, a) {
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(255,220,150,${a})`); gr.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // ---------- 한 장면 그리기 ----------
    function render() {
      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(groundImg(), 0, 0);
      drawGroundWeather();
      drawFootprints();
      drawLeaves(true);
      drawShadows();
      const things = [
        { y: BUILDING.front, draw: drawBuilding },
        ...TREES.map((t) => ({ y: t.y, draw: () => drawTree(t) })),
        ...LAMPS.map((l) => ({ y: l.y, draw: () => drawLamp(l) })),
        { y: 289, draw: drawFence },
        { y: state.pos.y, draw: drawChar }
      ].sort((a, b) => a.y - b.y);
      things.forEach((o) => o.draw());
      drawSkyWeather();
      drawTint();
    }

    let last = performance.now();
    let active = true;
    function loop(now) {
      requestAnimationFrame(loop); // 한 번 문제가 생겨도 다음 장면은 계속 그려요
      // 첫 장면에서 시간 차이가 음수로 나올 수 있어서 0 아래로는 안 내려가게 해요
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
      if (!active) return; // 건물 안에 있을 때는 쉬어요
      state.t += dt;
      try { update(dt); render(); } catch (e) { console.error(e); }
    }
    requestAnimationFrame(loop);

    // ---------- 바깥에서 쓰는 기능 ----------
    function toWorld(ev) {
      const r = canvas.getBoundingClientRect();
      return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H };
    }
    canvas.addEventListener('click', (ev) => {
      if (!active) return;
      const p = toWorld(ev);
      const onDoor = p.x > DOOR.x - 6 && p.x < DOOR.x + DOOR.w + 6 && p.y > DOOR.y - 10 && p.y < BUILDING.front + 8;
      if (onDoor) { state.target = { x: DOOR.x + DOOR.w / 2, y: 82 }; state.enterOnArrive = true; return; }
      state.enterOnArrive = false;
      state.target = { x: Math.max(10, Math.min(W - 10, p.x)), y: Math.max(94, Math.min(H - 4, p.y)) };
    });
    // 방향키 + WASD (한글 입력 상태여도 자판 위치로 알아봐요)
    const DIR = { ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', KeyW: 'ArrowUp', KeyS: 'ArrowDown', KeyA: 'ArrowLeft', KeyD: 'ArrowRight' };
    window.addEventListener('keydown', (e) => {
      const dir = DIR[e.code] || DIR[e.key];
      if (!active || !dir || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.querySelector('.modal:not([hidden]), .picker:not([hidden])')) return;
      e.preventDefault(); state.keys[dir] = true;
    });
    window.addEventListener('keyup', (e) => { const dir = DIR[e.code] || DIR[e.key]; if (dir) state.keys[dir] = false; });
    // 스페이스바: 폴짝 점프 (버튼·입력칸에 있을 땐 원래대로)
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Space' || !active || e.repeat || /^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A)$/.test(document.activeElement.tagName) || document.querySelector('.modal:not([hidden]), .picker:not([hidden])')) return;
      e.preventDefault();
      if (!(state.jumpAt >= 0) || state.t - state.jumpAt > JUMP) state.jumpAt = state.t;
    });
    window.addEventListener('blur', () => { state.keys = {}; });

    return {
      setCharacter(ch) { state.char = ch; state.sprite = ch.canvas(1); },
      setWeather(kind) { state.weather = kind; },
      setSeason(season) { if (state.season !== season) { state.season = season; leaves = []; } },
      setSun(sun, phase, date) {
        state.sun = sun; state.phase = phase;
        if (date) {
          const [h, m] = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Seoul' }).format(date).split(':').map(Number);
          state.clock = { h, m };
        }
      },
      backToYard() { state.pos = { x: DOOR.x + DOOR.w / 2, y: 104 }; state.target = null; state.enterOnArrive = false; state.keys = {}; },
      _debug: () => state,
      setActive(on) { active = on; state.keys = {}; state.target = null; if (on) last = performance.now(); },
      size: { W, H }
    };
  }

  window.S4A.schoolyard = { create };
})();
