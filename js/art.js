// 학교 풍경 도트 그림: 건물, 나무(계절별), 덤불, 교문·담장
// 같은 재료 안에서 밝은색·기본색·어두운색·테두리색을 나눠 써서 자연스러운 명암을 만들어요.
(function () {
  function seeded(seed) { seed = seed % 2147483647 || 1; return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
  function off(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }

  // ================= 계절 색 =================
  const P = {
    green: { out: '#4d7d63', dark: '#6fae86', mid: '#94d1a6', light: '#bfe8c8', spark: '#e2f7e3' },
    fresh: { out: '#5f9461', dark: '#8cc488', mid: '#ace0a2', light: '#cdf0c2', spark: '#eefbe6' },
    bloom: { out: '#b8708a', dark: '#e89ab4', mid: '#ffbfd3', light: '#ffdde8', spark: '#ffffff' },
    lush: { out: '#3f7357', dark: '#5f9f78', mid: '#82c497', light: '#ace0b8', spark: '#d4f3da' },
    maple: { out: '#a8553e', dark: '#e07a4f', mid: '#f3a65d', light: '#ffd08a', spark: '#fff0c0' },
    ginkgo: { out: '#a77f2a', dark: '#e2b23a', mid: '#f4d35e', light: '#fff0a0', spark: '#fffbe0' },
    redleaf: { out: '#9c4a5a', dark: '#d4645f', mid: '#ee8a6a', light: '#f8b98a', spark: '#ffe3c4' },
    olive: { out: '#6e7a3e', dark: '#a3a453', mid: '#c9c477', light: '#e6e0a6', spark: '#f6f0cc' },
    evergreen: { out: '#4a6e5c', dark: '#6b927d', mid: '#8cb39c', light: '#b3d2be', spark: '#d6e9dc' }
  };
  // 계절별 나무 잎 색 (null = 잎 없음, 앙상한 가지)
  function treePalette(kind, season, seed) {
    if (season === 'winter') return null;
    if (season === 'spring') return kind === 'cherry' ? P.bloom : P.fresh;
    if (season === 'summer') return kind === 'cherry' ? P.lush : P.green;
    return kind === 'cherry' ? P.redleaf : (seed % 2 ? P.maple : P.ginkgo);
  }
  const HEDGE = { spring: P.fresh, summer: P.green, autumn: P.olive, winter: P.evergreen };

  // ================= 학교 건물 =================
  const OX = 92, OY = 0;
  const WALL = { base: '#ffd9e2', light: '#ffe8ee', shade: '#f4c4d1', deep: '#dd9fb3' };
  const ROOF = { base: '#8fd3c0', light: '#b8e8da', alt: '#9fdcc9', dark: '#6bb5a3', deep: '#4f9585' };
  const BRICK = { base: '#e7b3a3', dark: '#cf9584', mortar: '#f6d8cc' };

  const WINDOWS = [];
  for (let x = 112; x < 372; x += 26) {
    if (x > 206 && x < 260) continue;
    WINDOWS.push({ x, y: 38, w: 16, h: 12 }, { x, y: 56, w: 16, h: 12 });
  }
  const CLOCK = { x: 240, y: 42, r: 6 };
  const DOOR = { x: 226, y: 60, w: 28, h: 26 };

  function buildBuilding(night, snow) {
    const c = off(296, 96), g = c.getContext('2d'), rnd = seeded(42);
    const L = 8, Rt = 288;
    R(g, L, 31, Rt - L, 56, WALL.base);
    for (let i = 0; i < 520; i++) {
      const x = L + Math.floor(rnd() * (Rt - L)), y = 35 + Math.floor(rnd() * 38);
      R(g, x, y, 1, 1, rnd() < 0.5 ? WALL.light : WALL.shade);
    }
    R(g, L, 31, Rt - L, 2, WALL.deep); R(g, L, 33, Rt - L, 2, WALL.shade);
    R(g, L, 31, 1, 56, WALL.light); R(g, Rt - 3, 31, 3, 56, WALL.shade); R(g, Rt - 1, 31, 1, 56, WALL.deep);
    [L + 3, Rt - 7].forEach((x) => { R(g, x, 31, 2, 52, '#d5cfe0'); R(g, x + 1, 31, 1, 52, '#aaa3bd'); R(g, x - 1, 82, 4, 2, '#aaa3bd'); });
    R(g, L, 73, Rt - L, 1, '#fff0f3'); R(g, L, 74, Rt - L, 13, BRICK.mortar);
    for (let row = 0; row < 4; row++) {
      const y = 75 + row * 3, shift = row % 2 ? 4 : 0;
      for (let x = L - shift; x < Rt; x += 8) {
        const x0 = Math.max(L, x), x1 = Math.min(Rt, x + 7);
        if (x1 <= x0) continue;
        R(g, x0, y, x1 - x0, 2, rnd() < 0.15 ? '#eebfae' : BRICK.base);
        R(g, x0, y + 1, x1 - x0, 1, BRICK.dark);
      }
    }
    R(g, L, 86, Rt - L, 1, '#c98aa0');
    const curtainCols = ['#ffc9d9', '#fff0a8', '#d8ccff', '#c9f2e3'];
    WINDOWS.forEach((w, i) => drawWindow(g, w.x - OX, w.y - OY, w.w, w.h, night, curtainCols[i % 4], i % 3, i));
    const cx = CLOCK.x - OX, cy = CLOCK.y - OY;
    ring(g, cx, cy, CLOCK.r + 1, '#c98aa0'); ring(g, cx, cy, CLOCK.r, '#fffdf6');
    R(g, cx, cy - CLOCK.r + 1, 1, 1, '#8a6f7d'); R(g, cx, cy + CLOCK.r - 1, 1, 1, '#8a6f7d');
    R(g, cx - CLOCK.r + 1, cy, 1, 1, '#8a6f7d'); R(g, cx + CLOCK.r - 1, cy, 1, 1, '#8a6f7d');
    drawEntrance(g, night);
    drawRoof(g, rnd, snow);
    return c;
  }

  function ring(g, cx, cy, r, col) {
    g.fillStyle = col;
    for (let y = -r; y <= r; y++) { const h = Math.floor(Math.sqrt(r * r - y * y) + 0.3); g.fillRect(cx - h, cy + y, h * 2 + 1, 1); }
  }

  function drawWindow(g, x, y, w, h, night, curtain, curtainSide, i) {
    R(g, x - 1, y - 1, w + 2, h + 2, '#c7aebd');
    R(g, x - 1, y - 1, w + 1, 1, '#ffffff'); R(g, x - 1, y - 1, 1, h + 1, '#ffffff');
    if (night) {
      R(g, x, y, w, h, '#ffdf8f'); R(g, x, y, w, 3, '#fff0bf');
    } else {
      R(g, x, y, w, h, '#a9d2ef'); R(g, x, y, w, 4, '#c9e5f8'); R(g, x, y + h - 2, w, 2, '#94c2e6');
      for (let k = 0; k < 4; k++) { R(g, x + 3 + k, y + 6 - k, 1, 1, '#eef8ff'); R(g, x + 6 + k, y + 7 - k, 1, 1, '#e3f3ff'); }
    }
    const cw = 4, cxp = curtainSide === 0 ? x : curtainSide === 1 ? x + w - cw : -1;
    if (cxp >= 0) {
      R(g, cxp, y, cw, h, night ? '#f2b98a' : curtain);
      R(g, cxp + 1, y, 1, h, night ? '#e9a877' : '#ffffff80');
      R(g, cxp, y, cw, 1, '#8a6f7d40');
    }
    R(g, x + Math.floor(w / 2), y, 1, h, '#ffffff'); R(g, x, y + Math.floor(h / 2), w, 1, '#ffffff');
    R(g, x - 2, y + h + 1, w + 4, 1, '#ffffff'); R(g, x - 2, y + h + 2, w + 4, 1, '#e4cdd8'); R(g, x - 1, y + h + 3, w + 2, 1, '#f0c3d1');
    if (y > 50 && i % 4 === 1) {
      R(g, x - 1, y + h + 3, w + 2, 3, '#c99a7a'); R(g, x - 1, y + h + 5, w + 2, 1, '#a87a5c');
      for (let k = 0; k < w; k += 3) { R(g, x + k, y + h + 1, 2, 2, '#8fcf9f'); R(g, x + k + 1, y + h, 1, 1, ['#ffb3c9', '#fff09a', '#d4c4ff'][k % 3]); }
    }
  }

  function drawEntrance(g, night) {
    const dx = DOOR.x - OX, dy = DOOR.y - OY, dw = DOOR.w, dh = DOOR.h;
    [dx - 4, dx + dw + 1].forEach((x) => { R(g, x, 52, 3, 35, '#fff6f9'); R(g, x + 2, 52, 1, 35, '#e6cfd9'); });
    R(g, dx - 1, dy - 1, dw + 2, dh + 1, '#a87a5c');
    R(g, dx, dy, dw, dh, '#d4a684'); R(g, dx, dy, dw, 1, '#e3bd9d');
    R(g, dx + dw / 2 - 1, dy, 2, dh, '#a87a5c');
    [dx + 3, dx + dw / 2 + 3].forEach((x) => {
      R(g, x, dy + 4, 8, 9, night ? '#ffe39a' : '#bfe0f7');
      R(g, x, dy + 4, 8, 2, night ? '#fff2c7' : '#e3f3ff');
      R(g, x, dy + 16, 8, 1, '#b98b6c'); R(g, x, dy + 19, 8, 1, '#b98b6c');
    });
    R(g, dx + dw / 2 - 3, dy + 13, 1, 3, '#fff2a8'); R(g, dx + dw / 2 + 2, dy + 13, 1, 3, '#fff2a8');
    const ax = dx - 7, aw = dw + 14;
    R(g, ax, 50, aw, 6, '#ffffff');
    for (let x = 0; x < aw; x += 6) R(g, ax + x, 50, 3, 6, '#a8e6cf');
    R(g, ax, 49, aw, 1, ROOF.deep);
    for (let x = 0; x < aw; x += 3) R(g, ax + x, 56, 2, 1, x % 6 < 3 ? '#8fd3c0' : '#e8e8e8');
    R(g, dx, 57, dw, 2, '#b98b6c80');
    R(g, dx - 5, 87, dw + 10, 3, '#efe9f3'); R(g, dx - 5, 89, dw + 10, 1, '#cfc6d4');
    R(g, dx - 8, 90, dw + 16, 4, '#e6dfeb'); R(g, dx - 8, 93, dw + 16, 1, '#bfb5c7');
    [dx - 15, dx + dw + 7].forEach((x) => {
      R(g, x, 80, 8, 7, '#e3a58a'); R(g, x, 80, 8, 1, '#f2c2ab'); R(g, x + 6, 81, 2, 6, '#c9876d');
      const leaves = [[1, 75], [3, 72], [5, 74], [2, 77], [4, 76], [6, 77]];
      leaves.forEach(([lx, ly], k) => { R(g, x + lx, ly, 3, 3, k % 2 ? '#7cc293' : '#9fdcb0'); });
      R(g, x + 3, 73, 1, 1, '#d6f5de');
    });
  }

  function drawRoof(g, rnd, snow) {
    const x0 = 2, x1 = 294;
    R(g, x0, 1, x1 - x0, 30, ROOF.base);
    for (let row = 0; row < 6; row++) {
      const y = 5 + row * 4, shift = row % 2 ? 4 : 0;
      for (let x = x0 - shift; x < x1; x += 8) {
        const a = Math.max(x0, x), b = Math.min(x1, x + 8);
        R(g, a, y, b - a, 4, rnd() < 0.2 ? ROOF.alt : ROOF.base);
        R(g, a, y, b - a, 1, ROOF.light);
        R(g, a, y + 3, b - a, 1, ROOF.dark);
        if (x >= x0) R(g, x, y + 1, 1, 2, ROOF.dark);
      }
    }
    R(g, x0, 1, x1 - x0, 4, ROOF.dark); R(g, x0, 2, x1 - x0, 1, '#c9f0e3');
    R(g, x0, 0, x1 - x0, 1, ROOF.deep);
    R(g, x0, 0, 1, 31, ROOF.deep); R(g, x1 - 1, 0, 1, 31, ROOF.deep);
    R(g, x0, 28, x1 - x0, 1, '#e9fbf5'); R(g, x0, 29, x1 - x0, 2, ROOF.deep);
    if (snow) {
      for (let x = x0; x < x1; x++) {
        const depth = 12 + Math.floor(Math.sin(x * 0.21) * 2 + rnd() * 3);
        R(g, x, 0, 1, depth, '#ffffff'); R(g, x, depth, 1, 1, '#e3ebfa');
      }
      for (let x = x0; x < x1; x += 1) if (rnd() < 0.7) R(g, x, 28, 1, 1, '#ffffff');
    }
  }

  // ================= 풍성한 잎 (잎 뭉치 방식) =================
  // 큰 잎 덩어리 위에 작은 잎 뭉치들을 뒤(위쪽)부터 앞(아래쪽) 순서로 겹쳐 그려요.
  // 뭉치마다 왼쪽 위는 밝고 오른쪽 아래는 어두워서, 몽글몽글한 입체감이 생겨요.
  function lushCanopy(g, rnd, cx, cy, rx, ry, pal, snow, w, h) {
    const fit = (b) => { b.r = Math.max(3, Math.min(b.r, b.x - 1.5, w - 2.5 - b.x, b.y - 1.5, h - 2.5 - b.y)); return b; };
    const core = fit({ x: cx, y: cy + 2, r: Math.min(rx, ry) * 0.82 });
    const clusters = [];
    const ringN = 12;
    for (let i = 0; i < ringN; i++) {
      const a = (i / ringN) * Math.PI * 2 + rnd() * 0.25;
      clusters.push(fit({ x: cx + Math.cos(a) * rx * 0.64, y: cy + Math.sin(a) * ry * 0.6, r: ry * (0.4 + rnd() * 0.1) }));
    }
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.55 + (rnd() - 0.5) * 0.2;
      clusters.push(fit({ x: cx + Math.cos(a) * rx * 0.34, y: cy + 1 + Math.sin(a) * ry * 0.36, r: ry * (0.36 + rnd() * 0.08) }));
    }
    clusters.sort((a, b) => a.y - b.y);
    const blobs = [core, ...clusters];

    const col = new Array(w * h).fill(null), lum = new Array(w * h).fill(0);
    const ORDER = ['dark', 'mid', 'light'];
    blobs.forEach((b) => {
      const lower = b !== core && b.y > cy + ry * 0.3; // 아래쪽 뭉치는 그늘이 져서 한 단계 어둡게
      for (let y = Math.floor(b.y - b.r); y <= Math.ceil(b.y + b.r); y++) {
        for (let x = Math.floor(b.x - b.r); x <= Math.ceil(b.x + b.r); x++) {
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          const nx = (x + 0.5 - b.x) / b.r, ny = (y + 0.5 - b.y) / b.r, dist = Math.hypot(nx, ny);
          if (dist > 1) continue;
          const toward = nx * 0.55 + ny * 0.83; // 빛과 반대쪽(오른쪽 아래)일수록 큼
          let level = -toward > 0.35 ? 2 : -toward > -0.25 ? 1 : 0;
          if (dist > 0.8 && toward > 0.15) level = 0; // 뭉치 사이 경계 그늘
          if (lower) level = Math.max(0, level - 1);
          const i = y * w + x;
          col[i] = pal[ORDER[level]]; lum[i] = -toward;
          if (level === 2 && dist < 0.55 && rnd() < 0.05) col[i] = pal.spark; // 반짝이는 잎 몇 장
        }
      }
    });
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!col[i]) continue;
        const empty = (xx, yy) => xx < 0 || yy < 0 || xx >= w || yy >= h || !col[yy * w + xx];
        let c = col[i];
        if (empty(x - 1, y) || empty(x + 1, y) || empty(x, y - 1) || empty(x, y + 1)) c = lum[i] > 0.3 ? pal.dark : pal.out;
        if (snow && lum[i] > 0.1 && (empty(x, y - 1) || empty(x, y - 2) || lum[i] > 0.45)) c = lum[i] > 0.3 ? '#ffffff' : '#e3ebfa';
        R(g, x, y, 1, 1, c);
      }
    }
  }

  // ================= 나무 =================
  // 그림 칸 72 x 84, 나무 밑동은 (36, 82)
  const TREE_W = 72, TREE_H = 84, TREE_AX = 36, TREE_AY = 82;

  function line(g, x0, y0, x1, y1, th, col, hi, snow, rnd) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / (n || 1)), y = Math.round(y0 + (y1 - y0) * i / (n || 1));
      R(g, x, y, th, th, col);
      if (hi && th > 1) R(g, x, y, 1, 1, hi);
      if (snow && rnd() < 0.7) R(g, x, y - 1, th, 1, '#ffffff');
    }
  }
  function branches(g, rnd, x, y, ang, len, th, depth, snow) {
    const x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len;
    line(g, x, y, x1, y1, th, th > 1 ? '#8f6650' : '#9b7660', th > 1 ? '#b58a6a' : null, snow, rnd);
    if (depth <= 0) return;
    const kids = depth > 2 ? 2 : 2 + (rnd() < 0.4 ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const spread = (k === 0 ? -1 : k === 1 ? 1 : 0) * (0.35 + rnd() * 0.35);
      branches(g, rnd, x1, y1, ang + spread, len * (0.66 + rnd() * 0.12), Math.max(1, th - 1), depth - 1, snow);
    }
  }
  function trunk(g, rnd) {
    const cx = TREE_AX;
    for (let y = 46; y < 82; y++) {
      const flare = y > 75 ? Math.floor((y - 75) * 0.8) : 0;
      const x0 = cx - 3 - flare, x1 = cx + 4 + flare;
      R(g, x0, y, x1 - x0, 1, '#a8795e');
      R(g, x0, y, 1, 1, '#7c5944'); R(g, x1 - 1, y, 1, 1, '#7c5944');
      R(g, x0 + 1, y, 1, 1, '#c49478'); R(g, x1 - 3, y, 2, 1, '#8f6650');
      if (rnd() < 0.18) R(g, x0 + 2 + Math.floor(rnd() * 3), y, 1, 2, '#8f6650');
    }
    R(g, cx - 7, 81, 15, 1, '#7c5944');
  }

  function buildTree(seed, kind, season, snow) {
    const c = off(TREE_W, TREE_H), g = c.getContext('2d'), rnd = seeded(seed);
    const pal = treePalette(kind, season, seed);
    trunk(g, rnd);
    const cx = TREE_AX;
    if (!pal) {
      // 겨울: 앙상한 가지
      branches(g, rnd, cx, 48, -Math.PI / 2, 15, 2, 4, snow);
      branches(g, rnd, cx, 57, -Math.PI / 2 - 0.85, 12, 2, 3, snow);
      branches(g, rnd, cx, 55, -Math.PI / 2 + 0.8, 13, 2, 3, snow);
      return c;
    }
    R(g, cx - 3, 50, 7, 4, '#7c594499'); // 잎 그늘이 줄기에 드리움
    lushCanopy(g, rnd, cx, 30, 26, 22, pal, snow, TREE_W, 62);
    return c;
  }

  // ================= 교문과 담장 =================
  const FENCE_Y = 254;
  function buildFence(season, snow, night) {
    const W = 480, c = off(W, 46), g = c.getContext('2d'), rnd = seeded(9);
    const Y = (y) => y - FENCE_Y;
    const pal = HEDGE[season];
    [[0, 194], [286, 480]].forEach(([a, b]) => {
      // 산울타리: 이어진 몽글몽글한 윗선 + 끝은 둥글게
      for (let x = a; x < b; x++) {
        const fromEnd = Math.min(x - a, b - 1 - x);
        const endDrop = (a > 0 && x - a < 5) || (b < W && b - 1 - x < 5) ? Math.round((5 - fromEnd) ** 2 / 4) : 0;
        const top = Y(275) - Math.round(2 + 1.6 * Math.sin(x * 0.55) + 1.2 * Math.sin(x * 0.21 + 1)) + endDrop;
        const bottom = Y(288);
        for (let y = top; y < bottom; y++) {
          const d = y - top;
          let col = d === 0 ? pal.out : d < 3 ? pal.light : d < 8 ? pal.mid : pal.dark;
          const r = rnd();
          if (d > 1 && r < 0.12) col = r < 0.06 ? pal.dark : pal.light;
          if (snow && d < 3) col = d === 0 ? '#c9d3ea' : '#ffffff';
          R(g, x, y, 1, 1, col);
        }
        if (endDrop > 0 && (x === a || x === b - 1) && a > 0 === (x === a)) R(g, x, top, 1, bottom - top, pal.out);
      }
      // 담장 윗면과 앞면
      R(g, a, Y(288), b - a, 3, snow ? '#ffffff' : '#f4edf2'); R(g, a, Y(288), b - a, 1, '#ffffff'); R(g, a, Y(290), b - a, 1, '#d8cdd6');
      R(g, a, Y(291), b - a, 9, BRICK.mortar);
      for (let row = 0; row < 3; row++) {
        const y = Y(291) + row * 3, shift = row % 2 ? 4 : 0;
        for (let x = a - shift; x < b; x += 8) {
          const x0 = Math.max(a, x), x1 = Math.min(b, x + 7);
          if (x1 > x0) { R(g, x0, y, x1 - x0, 2, rnd() < 0.15 ? '#eebfae' : BRICK.base); R(g, x0, y + 1, x1 - x0, 1, BRICK.dark); }
        }
      }
    });
    // 문기둥
    [194, 272].forEach((px, idx) => {
      const pw = 14;
      R(g, px, Y(264), pw, 36, BRICK.mortar);
      for (let row = 0; row < 12; row++) {
        const y = Y(264) + row * 3, shift = row % 2 ? 3 : 0;
        for (let x = px - shift; x < px + pw; x += 7) {
          const x0 = Math.max(px, x), x1 = Math.min(px + pw, x + 6);
          if (x1 > x0) { R(g, x0, y, x1 - x0, 2, BRICK.base); R(g, x0, y + 1, x1 - x0, 1, BRICK.dark); }
        }
      }
      R(g, px, Y(264), 1, 36, '#f3c9b6'); R(g, px + pw - 2, Y(264), 2, 36, '#c48573');
      R(g, px - 2, Y(258), pw + 4, 4, snow ? '#ffffff' : '#f7f2f6'); R(g, px - 2, Y(262), pw + 4, 2, '#d8cdd6'); R(g, px - 2, Y(264), pw + 4, 1, '#b9adb8');
      R(g, px + 5, Y(253), 4, 5, '#6b5f78'); R(g, px + 6, Y(254), 2, 3, night ? '#fff2a8' : '#f4eaf7');
      if (idx === 0) { R(g, px + 2, Y(270), pw - 4, 9, '#fffdf6'); R(g, px + 2, Y(278), pw - 4, 1, '#c7b8c3'); [272, 274, 276].forEach((y) => R(g, px + 4, Y(y), pw - 8, 1, '#8a6f7d')); }
    });
    R(g, 208, Y(297), 64, 1, '#cfc6d4');
    return c;
  }

  // ================= 캐릭터 머리 위 눈 =================
  function topProfile(sprite) {
    const g = sprite.getContext('2d'), d = g.getImageData(0, 0, sprite.width, sprite.height).data, tops = [];
    for (let x = 0; x < sprite.width; x++) {
      tops[x] = -1;
      for (let y = 0; y < sprite.height; y++) if (d[(y * sprite.width + x) * 4 + 3] > 0) { tops[x] = y; break; }
    }
    return tops;
  }
  function buildSnowCap(tops, level) {
    const c = off(tops.length, 30), g = c.getContext('2d');
    tops.forEach((t, x) => {
      if (t < 0) return;
      const l = tops[x - 1], r = tops[x + 1];
      const edge = l === undefined || r === undefined || l < 0 || r < 0 || Math.abs(l - t) > 2 || Math.abs(r - t) > 2;
      const n = Math.max(1, level - (edge ? 1 : 0));
      for (let k = 1; k <= n; k++) R(g, x, t + 5 - k, 1, 1, k === 1 && n > 1 ? '#e6edfb' : '#ffffff');
      R(g, x, t + 5 - n - 1, 1, 1, '#b9c4de');
    });
    return c; // 이 그림은 캐릭터 위쪽보다 5칸 높은 곳에서 시작해요
  }

  // 날리는 잎·꽃잎 색 (계절별)
  function leafColors(season) {
    return {
      spring: ['#ffd0de', '#ffffff', '#ffbfd3', '#ffe4ec'],
      summer: ['#94d1a6', '#6fae86', '#bfe8c8'],
      autumn: ['#f3a65d', '#e07a4f', '#f4d35e', '#ee8a6a'],
      winter: ['#a8795e', '#ffffff', '#8cb39c']
    }[season];
  }

  window.S4A = window.S4A || {};
  window.S4A.art = {
    WINDOWS, CLOCK, DOOR, OX, OY, FENCE_Y, TREE_AX, TREE_AY,
    buildBuilding, buildTree, buildFence, topProfile, buildSnowCap, leafColors
  };
})();
