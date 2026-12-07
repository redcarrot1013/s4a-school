// 화가: 실내 소품 도트 그림과 벽·바닥 그리기 도구 (방 블록들이 함께 써요)
(function () {
  const W = 480, H = 300;
  function seeded(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
  function off(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }

  // ================= 공통 그림 도구 =================
  function wall(g, rnd, c) {
    R(g, 0, 0, W, 94, c.wall);
    for (let i = 0; i < 500; i++) R(g, Math.floor(rnd() * W), 6 + Math.floor(rnd() * 56), 1, 1, rnd() < 0.5 ? c.dot1 : c.dot2);
    R(g, 0, 0, W, 5, c.top); R(g, 0, 5, W, 1, c.dot2);
    R(g, 0, 62, W, 30, c.wains);
    for (let x = 12; x < W; x += 24) R(g, x, 65, 1, 25, c.wainsLine);
    R(g, 0, 61, W, 2, '#ffffff'); R(g, 0, 63, W, 1, c.wainsLine);
    R(g, 0, 90, W, 4, c.base); R(g, 0, 93, W, 1, c.baseDark);
  }
  function planks(g, rnd, c, y0) {
    R(g, 0, y0, W, H - y0, c.a);
    for (let y = y0; y < H; y += 6) {
      let x = -Math.floor(rnd() * 40);
      while (x < W) {
        const w = 40 + Math.floor(rnd() * 50);
        R(g, Math.max(0, x), y, Math.min(w, W - x), 5, rnd() < 0.5 ? c.a : c.b);
        R(g, Math.max(0, x), y, Math.min(w, W - x), 1, c.hi);
        R(g, x + w - 1, y, 1, 5, c.line);
        x += w;
      }
      R(g, 0, y + 5, W, 1, c.line);
    }
  }
  function tiles(g, y0) {
    for (let y = y0; y < H; y += 16) for (let x = 0; x < W; x += 16) {
      R(g, x, y, 16, 16, ((x + y) / 16) % 2 ? '#f7f2ea' : '#f2ebdf');
      R(g, x, y, 16, 1, '#e6ddd0'); R(g, x, y, 1, 16, '#e6ddd0'); R(g, x + 1, y + 1, 3, 1, '#fffaf2');
    }
  }
  // 창문: 유리 자리는 비워 두고(바깥 하늘을 뒤에 그려요), 창틀만 그려요
  function windowFrame(g, r, curtain) {
    R(g, r.x - 3, r.y - 3, r.w + 6, r.h + 6, '#ffffff');
    R(g, r.x - 3, r.y + r.h + 1, r.w + 6, 2, '#d9cfe0');
    R(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, '#c7b2c2');
    g.clearRect(r.x, r.y, r.w, r.h);
    R(g, r.x + Math.floor(r.w / 2), r.y, 2, r.h, '#ffffff');
    R(g, r.x, r.y + Math.floor(r.h / 2), r.w, 2, '#ffffff');
    R(g, r.x - 5, r.y + r.h + 3, r.w + 10, 3, '#ffffff'); R(g, r.x - 5, r.y + r.h + 6, r.w + 10, 1, '#d9cfe0');
    if (curtain) {
      [r.x - 7, r.x + r.w + 1].forEach((x) => { R(g, x, r.y - 5, 6, r.h + 9, curtain); R(g, x + 2, r.y - 5, 1, r.h + 9, '#ffffff80'); R(g, x + 4, r.y - 5, 1, r.h + 9, '#00000014'); });
      R(g, r.x - 9, r.y - 7, r.w + 18, 3, '#c99a7a');
    }
  }
  function door(g, x, y, w, leaf, leafDark) {
    R(g, x - 3, y - 3, w + 6, 94 - y + 3, '#ffffff'); R(g, x + w + 1, y - 3, 2, 94 - y + 3, '#e2d6e6');
    R(g, x - 1, y - 1, w + 2, 94 - y + 1, '#8a6f7d');
    R(g, x, y, w, 94 - y, leaf); R(g, x, y, w, 2, '#ffffff66');
    R(g, x + w / 2 - 1, y, 2, 94 - y, leafDark);
    [x + 4, x + w / 2 + 3].forEach((wx) => { R(g, wx, y + 6, w / 2 - 7, 14, '#e3f3ff'); R(g, wx, y + 6, w / 2 - 7, 3, '#ffffff'); });
    R(g, x + w / 2 - 4, y + 34, 2, 5, '#fff2a8'); R(g, x + w / 2 + 2, y + 34, 2, 5, '#fff2a8');
  }
  function mat(g, x, y, w, h, a, b) { R(g, x, y, w, h, a); for (let i = x + 2; i < x + w - 2; i += 4) R(g, i, y + 2, 2, h - 4, b); }
  function bottomExit(g) {
    R(g, 216, 286, 48, 14, '#b8dccb'); mat(g, 218, 288, 44, 12, '#c9f2e3', '#ffffff');
  }

  // 작은 소품 그림 (각자 캔버스 하나)
  function plant(seed) {
    const c = off(22, 30), g = c.getContext('2d'), rnd = seeded(seed);
    R(g, 5, 20, 12, 9, '#e3a58a'); R(g, 5, 20, 12, 2, '#f2c2ab'); R(g, 14, 22, 3, 7, '#c9876d'); R(g, 6, 28, 10, 1, '#b47460');
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI / 2 + (rnd() - 0.5) * 2.4, l = 6 + rnd() * 9;
      const x = 11 + Math.cos(a) * l, y = 19 + Math.sin(a) * l;
      R(g, Math.round(x) - 1, Math.round(y) - 1, 3, 3, i % 3 ? '#8fcf9f' : '#6fae86'); R(g, Math.round(x) - 1, Math.round(y) - 1, 1, 1, '#c9f0d2');
    }
    return c;
  }
  function roundTable() {
    const c = off(56, 34), g = c.getContext('2d');
    // 의자 두 개
    [[2, 12], [44, 12]].forEach(([x, y]) => { R(g, x, y, 10, 8, '#ffc2d6'); R(g, x, y, 10, 2, '#ffe0ea'); R(g, x + 1, y + 8, 2, 8, '#c98aa0'); R(g, x + 7, y + 8, 2, 8, '#c98aa0'); });
    R(g, 26, 16, 4, 14, '#c99a7a'); R(g, 20, 29, 16, 3, '#a87a5c');
    g.fillStyle = '#8a6f7d'; g.beginPath(); g.ellipse(28, 12, 16, 7, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff6f9'; g.beginPath(); g.ellipse(28, 11, 15, 6, 0, 0, Math.PI * 2); g.fill();
    R(g, 20, 8, 6, 1, '#ffffff');
    R(g, 30, 7, 4, 4, '#ffffff'); R(g, 30, 7, 4, 1, '#c98aa0'); // 컵
    return c;
  }
  function desk() {
    const c = off(92, 52), g = c.getContext('2d');
    R(g, 0, 18, 92, 10, '#fff6f9'); R(g, 0, 18, 92, 1, '#ffffff'); R(g, 0, 27, 92, 1, '#d9cfe0');
    R(g, 2, 28, 88, 18, '#e3bd9d'); R(g, 2, 28, 88, 1, '#c99a7a'); R(g, 60, 31, 26, 6, '#d4a684'); R(g, 70, 33, 6, 1, '#8a6f7d');
    R(g, 4, 46, 4, 5, '#a87a5c'); R(g, 84, 46, 4, 5, '#a87a5c');
    // 모니터와 서류
    R(g, 30, 0, 32, 20, '#6b5f78'); R(g, 32, 2, 28, 14, '#bfe0f7'); R(g, 32, 2, 28, 3, '#e3f3ff'); R(g, 42, 20, 8, 3, '#6b5f78');
    R(g, 8, 20, 14, 6, '#ffffff'); R(g, 9, 21, 12, 1, '#c7b8c3'); R(g, 9, 23, 10, 1, '#c7b8c3');
    R(g, 72, 19, 6, 6, '#ffd6e4'); R(g, 72, 19, 6, 1, '#c98aa0');
    return c;
  }
  function chair() {
    const c = off(18, 22), g = c.getContext('2d');
    R(g, 2, 0, 14, 10, '#c9bdf2'); R(g, 2, 0, 14, 2, '#e4dcff'); R(g, 1, 10, 16, 5, '#b4a6ea'); R(g, 8, 15, 2, 4, '#6b5f78'); R(g, 3, 19, 12, 2, '#6b5f78');
    return c;
  }
  function cabinet() {
    const c = off(46, 64), g = c.getContext('2d');
    R(g, 0, 0, 46, 6, '#eeeaf6'); R(g, 0, 0, 46, 1, '#ffffff');
    R(g, 0, 6, 46, 56, '#d5cfe0'); R(g, 43, 6, 3, 56, '#b9b1c9'); R(g, 0, 6, 1, 56, '#ece8f4');
    for (let i = 0; i < 4; i++) {
      const y = 8 + i * 13;
      R(g, 3, y, 39, 11, '#e4dff0'); R(g, 3, y + 10, 39, 1, '#b9b1c9');
      R(g, 17, y + 3, 12, 4, '#ffffff'); R(g, 18, y + 4, 10, 1, '#c7b8c3');
      R(g, 20, y + 8, 6, 1, '#8a7fa0');
    }
    R(g, 2, 62, 42, 2, '#9f96b3');
    return c;
  }
  function certCounter() {
    const c = off(100, 80), g = c.getContext('2d');
    // 유리 칸막이
    R(g, 4, 0, 92, 30, '#e3f3ff88'); R(g, 4, 0, 92, 2, '#ffffff'); R(g, 4, 0, 2, 30, '#ffffff'); R(g, 94, 0, 2, 30, '#c7d6e6');
    R(g, 34, 18, 32, 12, '#00000000'); g.clearRect(34, 18, 32, 12); // 서류 주고받는 구멍
    R(g, 12, 6, 6, 1, '#ffffff'); R(g, 14, 8, 6, 1, '#ffffff');
    // 상판과 앞판
    R(g, 0, 30, 100, 10, '#fff6f9'); R(g, 0, 30, 100, 1, '#ffffff'); R(g, 0, 39, 100, 1, '#d9cfe0');
    R(g, 2, 40, 96, 34, '#e3bd9d'); R(g, 2, 40, 96, 1, '#c99a7a');
    for (let x = 8; x < 96; x += 22) { R(g, x, 44, 16, 26, '#d4a684'); R(g, x, 44, 16, 1, '#c3946f'); }
    R(g, 0, 74, 100, 3, '#a87a5c');
    // 종, 번호표
    R(g, 74, 26, 8, 4, '#ffd36e'); R(g, 77, 24, 2, 2, '#ffd36e'); R(g, 75, 26, 2, 1, '#fff2a8'); R(g, 72, 30, 12, 1, '#c99a7a');
    R(g, 14, 22, 10, 8, '#ffc2d6'); R(g, 16, 24, 6, 2, '#ffffff');
    return c;
  }
  function dispenser() {
    const c = off(18, 44), g = c.getContext('2d');
    R(g, 3, 0, 12, 14, '#c9e5f8'); R(g, 3, 0, 12, 3, '#e3f3ff'); R(g, 5, 2, 2, 10, '#ffffff');
    R(g, 1, 14, 16, 28, '#f4f0ff'); R(g, 15, 14, 2, 28, '#d9cfe0'); R(g, 6, 20, 3, 3, '#7fb8ff'); R(g, 10, 20, 3, 3, '#ff9fb5');
    R(g, 4, 26, 10, 6, '#d9cfe0'); R(g, 1, 42, 16, 2, '#b9b1c9');
    return c;
  }
  function cafeCounter() {
    const c = off(184, 66), g = c.getContext('2d');
    // 위에 놓인 것들
    R(g, 18, 0, 26, 20, '#c9c3d6'); R(g, 18, 0, 26, 3, '#e4e0ec'); R(g, 22, 6, 18, 6, '#6b5f78'); R(g, 26, 14, 4, 4, '#8a7fa0'); R(g, 34, 14, 4, 4, '#8a7fa0'); // 커피 머신
    R(g, 54, 12, 6, 8, '#ffffff'); R(g, 62, 12, 6, 8, '#ffd6e4'); R(g, 70, 12, 6, 8, '#c9f2e3'); // 컵
    R(g, 96, 6, 16, 14, '#e4dcff'); R(g, 98, 8, 12, 5, '#c7e6ff'); R(g, 96, 20, 16, 1, '#8a7fa0'); // 계산대
    g.fillStyle = '#e3f3ffcc'; g.beginPath(); g.ellipse(146, 12, 14, 10, 0, Math.PI, 0); g.fill(); // 케이크 유리 덮개
    R(g, 136, 12, 20, 8, '#ffe0ea'); R(g, 136, 12, 20, 2, '#ffffff'); R(g, 140, 10, 3, 2, '#ff6f91'); R(g, 149, 10, 3, 2, '#ff6f91');
    // 상판과 앞판
    R(g, 0, 20, 184, 10, '#fff6f9'); R(g, 0, 20, 184, 1, '#ffffff'); R(g, 0, 29, 184, 1, '#e6d6de');
    R(g, 2, 30, 180, 32, '#d9a98a'); R(g, 2, 30, 180, 1, '#c3946f');
    for (let x = 8; x < 180; x += 20) { R(g, x, 34, 14, 24, '#e3b898'); R(g, x, 34, 14, 1, '#f0cdb3'); }
    R(g, 0, 62, 184, 4, '#a87a5c');
    return c;
  }

  window.S4A.props = { W, H, seeded, off, R, wall, planks, tiles, windowFrame, door, mat, bottomExit, plant, roundTable, desk, chair, cabinet, certCounter, dispenser, cafeCounter };
})();
