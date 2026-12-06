// 건물 안: 복도, 행정실, S4A 카페
// 창문으로 바깥 하늘(시간·날씨)이 보이고, 낮에는 창으로 들어온 햇빛이 바닥에 비쳐요.
(function () {
  const W = 480, H = 300, SCALE = 2;
  const JUMP = 0.5; // 점프 시간(초)
  const S = window.S4A;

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

  // ================= 장면 정의 =================
  const HALL_WIN = [{ x: 14, y: 14, w: 44, h: 38 }, { x: 132, y: 14, w: 44, h: 38 }, { x: 304, y: 14, w: 44, h: 38 }, { x: 422, y: 14, w: 44, h: 38 }];
  const OFFICE_WIN = [{ x: 24, y: 14, w: 56, h: 40 }];
  const CAFE_WIN = [{ x: 372, y: 14, w: 84, h: 40 }];

  const SCENES = {
    hall: {
      windows: HALL_WIN,
      bg(g, rnd) {
        wall(g, rnd, { wall: '#f7fbf4', dot1: '#ffffff', dot2: '#e9f3ea', top: '#e4efe6', wains: '#d6efe2', wainsLine: '#c0e3d2', base: '#9fcfbb', baseDark: '#86b8a4' });
        HALL_WIN.forEach((r) => windowFrame(g, r));
        door(g, 70, 26, 42, '#cdb3ec', '#b89ae0');
        door(g, 368, 26, 42, '#ffc2d6', '#f2a3bf');
        for (let x = 362; x < 416; x += 6) R(g, x, 16, 3, 8, '#a8e6cf'); for (let x = 365; x < 416; x += 6) R(g, x, 16, 3, 8, '#ffffff');
        R(g, 362, 15, 54, 1, '#6bb5a3'); for (let x = 362; x < 416; x += 3) R(g, x, 24, 2, 1, '#8fd3c0');
        // 게시판
        R(g, 194, 16, 92, 44, '#c99a7a'); R(g, 197, 19, 86, 38, '#e9c9a5');
        [['#fff4b8', 202, 23], ['#ffd6e4', 222, 27], ['#c9f2e3', 246, 22], ['#e4dcff', 262, 30], ['#ffffff', 206, 40], ['#ffe0c9', 236, 42]].forEach(([c, x, y]) => {
          R(g, x, y, 16, 12, c); R(g, x + 2, y + 4, 10, 1, '#c7b8c3'); R(g, x + 2, y + 7, 8, 1, '#c7b8c3'); R(g, x + 7, y - 1, 2, 2, '#ff6f91');
        });
        planks(g, rnd, { a: '#f6e6d4', b: '#f3dfca', hi: '#fbf1e6', line: '#e6cfb8' }, 94);
        // 복도 긴 러그
        R(g, 16, 168, 448, 46, '#c9bdf2'); R(g, 18, 170, 444, 42, '#e4dcff');
        for (let x = 24; x < 456; x += 8) { R(g, x, 174, 2, 2, '#ffffff'); R(g, x + 4, 206, 2, 2, '#ffffff'); }
        mat(g, 74, 94, 34, 8, '#e4dcff', '#ffffff'); mat(g, 372, 94, 34, 8, '#ffd6e4', '#ffffff');
        // 벤치
        R(g, 286, 80, 64, 6, '#e3bd9d'); R(g, 286, 80, 64, 1, '#f0cdb3'); R(g, 286, 86, 64, 8, '#c99a7a'); R(g, 290, 94, 3, 6, '#a87a5c'); R(g, 343, 94, 3, 6, '#a87a5c');
        bottomExit(g);
      },
      props: [{ img: () => plant(4), x: 20, y: 96, sort: 125 }, { img: () => plant(9), x: 440, y: 96, sort: 125 }],
      solid: [{ x: 18, y: 112, w: 26, h: 14 }, { x: 438, y: 112, w: 26, h: 14 }, { x: 284, y: 94, w: 68, h: 10 }],
      doors: [{ x: 70, w: 42, to: 'office' }, { x: 368, w: 42, to: 'cafe' }],
      spawn: { yard: { x: 240, y: 278 }, office: { x: 91, y: 108 }, cafe: { x: 389, y: 108 } },
      interact: [{ id: 'notice', label: '공지사항', rect: { x: 190, y: 12, w: 100, h: 52 }, stand: { x: 240, y: 112 } }],
      lamps: [{ x: 120, y: 130 }, { x: 240, y: 130 }, { x: 360, y: 130 }]
    },
    office: {
      windows: OFFICE_WIN,
      clock: { x: 150, y: 32, r: 9 },
      bg(g, rnd) {
        wall(g, rnd, { wall: '#f6f2ff', dot1: '#ffffff', dot2: '#ebe5fb', top: '#e8e2f7', wains: '#e2dafc', wainsLine: '#cfc4f4', base: '#b9aee6', baseDark: '#9f93d4' });
        windowFrame(g, OFFICE_WIN[0], '#c9f2e3');
        // 벽시계 자리
        g.fillStyle = '#8a6f7d'; g.beginPath(); g.arc(150, 32, 10, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(150, 32, 9, 0, Math.PI * 2); g.fill();
        [[150, 24], [150, 39], [142, 32], [157, 32]].forEach(([x, y]) => R(g, x, y, 1, 1, '#8a6f7d'));
        // 책장과 바인더
        R(g, 186, 18, 88, 44, '#c99a7a'); R(g, 189, 21, 82, 18, '#f0dccb'); R(g, 189, 41, 82, 18, '#f0dccb'); R(g, 186, 39, 88, 2, '#a87a5c');
        const cols = ['#ffc2d6', '#c9f2e3', '#fff09a', '#d8ccff', '#ffd7a8', '#bfe0f7'];
        for (let i = 0; i < 12; i++) { const c = cols[i % 6]; R(g, 191 + i * 6, 24, 5, 15, c); R(g, 192 + i * 6, 28, 3, 3, '#ffffff'); }
        for (let i = 0; i < 9; i++) { const c = cols[(i + 3) % 6]; R(g, 191 + i * 6, 44 + (i % 3 === 0 ? 3 : 0), 5, 15 - (i % 3 === 0 ? 3 : 0), c); }
        R(g, 250, 46, 18, 13, '#ffffff'); R(g, 252, 49, 14, 1, '#c7b8c3'); R(g, 252, 52, 10, 1, '#c7b8c3');
        tiles(g, 94);
        mat(g, 360, 186, 120, 18, '#e4dcff', '#f4f0ff');
        bottomExit(g);
      },
      props: [
        { img: cabinet, x: 300, y: 40, sort: 102 },
        { img: certCounter, x: 372, y: 96, sort: 172 },
        { img: desk, x: 64, y: 122, sort: 170 }, { img: chair, x: 100, y: 166, sort: 186 },
        { img: desk, x: 186, y: 122, sort: 170 }, { img: chair, x: 222, y: 166, sort: 186 },
        { img: dispenser, x: 446, y: 64, sort: 108 },
        { img: () => plant(13), x: 92, y: 74, sort: 104 }
      ],
      solid: [{ x: 300, y: 88, w: 46, h: 16 }, { x: 372, y: 140, w: 100, h: 34 }, { x: 64, y: 150, w: 92, h: 22 }, { x: 186, y: 150, w: 92, h: 22 },
        { x: 100, y: 176, w: 18, h: 10 }, { x: 222, y: 176, w: 18, h: 10 }, { x: 446, y: 96, w: 18, h: 12 }, { x: 94, y: 94, w: 18, h: 10 }],
      doors: [],
      spawn: { hall: { x: 240, y: 278 } },
      interact: [
        { id: 'contract', label: '계약 서랍', rect: { x: 300, y: 40, w: 46, h: 64 }, stand: { x: 323, y: 116 } },
        { id: 'cert', label: '증명서 창구', rect: { x: 372, y: 96, w: 100, h: 78 }, stand: { x: 422, y: 196 } }
      ],
      lamps: [{ x: 140, y: 140 }, { x: 340, y: 140 }]
    },
    cafe: {
      windows: CAFE_WIN,
      bg(g, rnd) {
        wall(g, rnd, { wall: '#fff3f6', dot1: '#ffffff', dot2: '#fde4ea', top: '#fbe3ea', wains: '#ecc9b4', wainsLine: '#dcb39b', base: '#c99a7a', baseDark: '#a87a5c' });
        windowFrame(g, CAFE_WIN[0], '#ffc2d6');
        // 방명록 게시판
        R(g, 20, 14, 94, 50, '#c99a7a'); R(g, 23, 17, 88, 44, '#e9c9a5');
        [['#fff4b8', 27, 21], ['#ffd6e4', 47, 25], ['#c9f2e3', 69, 20], ['#e4dcff', 89, 26], ['#ffffff', 31, 40], ['#ffe0c9', 55, 43], ['#ffd6e4', 79, 42]].forEach(([c, x, y]) => {
          R(g, x, y, 15, 13, c); R(g, x + 2, y + 4, 10, 1, '#c7b8c3'); R(g, x + 2, y + 7, 7, 1, '#c7b8c3'); R(g, x + 6, y - 1, 2, 2, '#ff6f91');
        });
        R(g, 62, 36, 3, 2, '#ff6f91'); R(g, 61, 37, 5, 2, '#ff6f91'); R(g, 62, 39, 3, 1, '#ff6f91');
        // 메뉴판 (음료 그림)
        R(g, 166, 6, 148, 50, '#a87a5c'); R(g, 169, 9, 142, 44, '#5f7f74'); R(g, 169, 9, 142, 2, '#7a9a8e');
        S.DRINKS.forEach((d, i) => g.drawImage(d.canvas(1), 178 + (i % 4) * 34, 11 + Math.floor(i / 4) * 21));
        // 꼬마전구 줄
        for (let x = 4; x < W; x += 12) { R(g, x, 6 + ((x / 12) % 2), 1, 1, '#c99a7a'); }
        planks(g, rnd, { a: '#f6dcc8', b: '#f2d3bc', hi: '#fbeadc', line: '#e3c0a6' }, 94);
        bottomExit(g);
      },
      props: [
        { img: cafeCounter, x: 148, y: 44, sort: 110 },
        { img: roundTable, x: 82, y: 180, sort: 212 }, { img: roundTable, x: 212, y: 216, sort: 248 }, { img: roundTable, x: 342, y: 180, sort: 212 },
        { img: () => plant(21), x: 452, y: 86, sort: 116 }, { img: () => plant(33), x: 6, y: 250, sort: 280 }
      ],
      solid: [{ x: 148, y: 92, w: 184, h: 20 }, { x: 92, y: 192, w: 36, h: 18 }, { x: 222, y: 228, w: 36, h: 18 }, { x: 352, y: 192, w: 36, h: 18 },
        { x: 452, y: 104, w: 22, h: 12 }, { x: 6, y: 268, w: 22, h: 12 }],
      doors: [],
      spawn: { hall: { x: 240, y: 278 } },
      interact: [
        { id: 'counter', label: '주문하기', rect: { x: 148, y: 44, w: 184, h: 68 }, stand: { x: 240, y: 126 } },
        { id: 'board', label: '방명록 게시판', rect: { x: 20, y: 14, w: 94, h: 50 }, stand: { x: 67, y: 106 } }
      ],
      lights: true,
      lamps: [{ x: 110, y: 160 }, { x: 240, y: 190 }, { x: 370, y: 160 }]
    }
  };

  // ================= 장면 움직이기 =================
  function create(canvas, ui) {
    const ctx = canvas.getContext('2d');
    canvas.width = W * SCALE; canvas.height = H * SCALE;
    const state = {
      active: false, scene: 'hall', weather: 'clear', phase: 'day', season: 'summer', sun: { alt: 40, az: 180 }, clock: { h: 12, m: 0 },
      sprite: null, pos: { x: 240, y: 278 }, target: null, onArrive: null, keys: {}, moving: false, walked: 0, step: 0, footprints: [], t: 0
    };
    const cache = {};
    const bgOf = (id) => cache[`bg${id}`] || (cache[`bg${id}`] = (() => { const c = off(W, H); SCENES[id].bg(c.getContext('2d'), seeded(17)); return c; })());
    const propImg = (id, i) => cache[`p${id}${i}`] || (cache[`p${id}${i}`] = SCENES[id].props[i].img());
    const lit = () => state.phase === 'night' || state.phase === 'evening';
    const wet = () => ['rain', 'storm', 'snow'].includes(state.weather);
    const rnd = Math.random;
    const drops = Array.from({ length: 120 }, () => ({ x: rnd() * W, y: rnd() * 60, v: 90 + rnd() * 60 }));

    // ---------- 움직이기 ----------
    function blocked(x, y) {
      const sc = SCENES[state.scene];
      if (x < 8 || x > W - 8) return true;
      if (y < 100) { const d = sc.doors.find((dd) => x > dd.x + 4 && x < dd.x + dd.w - 4); if (!d || y < 90) return true; }
      if (y > 294 && !(x > 222 && x < 258)) return true;
      if (y > 300) return true;
      return sc.solid.some((r) => x > r.x - 4 && x < r.x + r.w + 4 && y > r.y && y < r.y + r.h + 2);
    }
    function moveBy(dx, dy) {
      const p = state.pos;
      if (!blocked(p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; return true; }
      if (!blocked(p.x + dx, p.y)) { p.x += dx; return true; }
      if (!blocked(p.x, p.y + dy)) { p.y += dy; return true; }
      return false;
    }
    // 길찾기: 가구를 돌아서 가는 길을 6칸 격자로 찾아요
    const CELL = 6, GW = Math.ceil(W / CELL), GH = Math.ceil(H / CELL);
    function clearLine(a, b) {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2);
      for (let i = 1; i <= n; i++) if (blocked(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false;
      return true;
    }
    function findPath(from, to) {
      if (clearLine(from, to)) return [to];
      const idx = (cx, cy) => cy * GW + cx, prev = new Int32Array(GW * GH).fill(-2);
      const cell = (p) => [Math.min(GW - 1, Math.max(0, Math.floor(p.x / CELL))), Math.min(GH - 1, Math.max(0, Math.floor(p.y / CELL)))];
      const center = (i) => ({ x: (i % GW) * CELL + CELL / 2, y: Math.floor(i / GW) * CELL + CELL / 2 });
      const [sx, sy] = cell(from), start = idx(sx, sy), queue = [start];
      prev[start] = -1;
      let best = start, bestD = Infinity;
      for (let q = 0; q < queue.length; q++) {
        const i = queue[q], c = center(i), d = Math.hypot(c.x - to.x, c.y - to.y);
        if (d < bestD) { bestD = d; best = i; }
        if (d < CELL) break;
        const cx = i % GW, cy = Math.floor(i / GW);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([ox, oy]) => {
          const nx = cx + ox, ny = cy + oy;
          if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) return;
          const j = idx(nx, ny);
          if (prev[j] !== -2) return;
          const p = center(j);
          if (blocked(p.x, p.y)) return;
          prev[j] = i; queue.push(j);
        });
      }
      const cells = [];
      for (let i = best; i !== -1; i = prev[i]) cells.unshift(center(i));
      cells.shift();
      if (!blocked(to.x, to.y)) cells.push(to);
      // 곧게 갈 수 있는 곳은 건너뛰어서 자연스럽게
      const path = []; let cur = from;
      for (let k = 0; k < cells.length; k++) {
        if (k === cells.length - 1 || !clearLine(cur, cells[k + 1])) { path.push(cells[k]); cur = cells[k]; }
      }
      return path.length ? path : [to];
    }
    function walkTo(target, onArrive) {
      state.path = findPath(state.pos, target);
      state.target = state.path.shift();
      state.onArrive = onArrive || null;
    }
    function checkExits() {
      const sc = SCENES[state.scene], p = state.pos;
      if (p.y > 293) { ui.onExit(state.scene === 'hall' ? 'yard' : 'hall', state.scene); return true; }
      if (p.y < 98) { const d = sc.doors.find((dd) => p.x > dd.x && p.x < dd.x + dd.w); if (d) { ui.onExit(d.to, state.scene); return true; } }
      return false;
    }
    function update(dt) {
      const speed = 64 * dt, k = state.keys;
      let dx = 0, dy = 0;
      if (k.ArrowLeft) dx -= 1; if (k.ArrowRight) dx += 1; if (k.ArrowUp) dy -= 1; if (k.ArrowDown) dy += 1;
      let moved = 0;
      if (dx || dy) {
        state.target = null; state.path = null; state.onArrive = null;
        const n = Math.hypot(dx, dy);
        if (moveBy(dx / n * speed, dy / n * speed)) moved = speed;
      } else if (state.target) {
        const tx = state.target.x - state.pos.x, ty = state.target.y - state.pos.y, dist = Math.hypot(tx, ty);
        if (dist < 1.5 && state.path && state.path.length) {
          state.target = state.path.shift();
        } else if (dist < 1.5) {
          state.target = null; const f = state.onArrive; state.onArrive = null; if (f) f();
        } else {
          const s = Math.min(speed, dist);
          if (moveBy(tx / dist * s, ty / dist * s)) moved = s;
          else {
            // 가구에 막혔어도 가까이 왔으면 도착한 걸로 쳐요
            const f = dist < 34 && !(state.path && state.path.length) ? state.onArrive : null;
            state.target = null; state.path = null; state.onArrive = null; if (f) f();
          }
        }
      }
      state.moving = moved > 0;
      if (moved) {
        state.walked += moved;
        if (state.walked >= 6) { state.walked = 0; state.step ^= 1; state.footprints.push({ x: state.pos.x + (state.step ? -3 : 2), y: state.pos.y - 1, t: performance.now() }); }
        if (checkExits()) return;
      }
      const now = performance.now();
      state.footprints = state.footprints.filter((f) => now - f.t < 5000);
      drops.forEach((d) => { d.y += d.v * dt * (state.weather === 'snow' ? 0.15 : 1); d.x += (state.weather === 'storm' ? 40 : 6) * dt; if (d.y > 60) { d.y = -2; d.x = Math.random() * W; } });
    }

    // ---------- 그리기 ----------
    const SKY = { morning: '#ffd9c2', day: '#bfe3ff', evening: '#ffb8d0', night: '#3c3f78' };
    const TREE_TOP = { spring: '#ffc2d6', summer: '#8fcf9f', autumn: '#f3a65d', winter: '#c9b8a8' };
    function drawWindows() {
      const sc = SCENES[state.scene];
      sc.windows.forEach((r) => {
        ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
        let sky = SKY[state.phase];
        if (['cloudy', 'rain', 'storm', 'fog'].includes(state.weather) && state.phase !== 'night') sky = state.weather === 'storm' ? '#9aa3b8' : '#cfd8e6';
        R(ctx, r.x, r.y, r.w, r.h, sky);
        if (state.phase === 'night') for (let i = 0; i < 6; i++) R(ctx, r.x + ((i * 17 + 5) % r.w), r.y + ((i * 11 + 3) % (r.h - 12)), 1, 1, '#ffffff');
        if (state.weather === 'cloudy' || state.weather === 'clear') {
          ctx.fillStyle = '#ffffffcc';
          const cx = r.x + ((state.t * 4 + r.x) % (r.w + 30)) - 15;
          ctx.beginPath(); ctx.ellipse(cx, r.y + 10, 9, 4, 0, 0, Math.PI * 2); ctx.ellipse(cx + 7, r.y + 8, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
        }
        // 창밖 나무 꼭대기 (계절 색)
        const top = state.weather === 'snow' ? '#ffffff' : TREE_TOP[state.season];
        for (let x = r.x; x < r.x + r.w; x += 7) { ctx.fillStyle = top; ctx.beginPath(); ctx.arc(x + 3, r.y + r.h + 1, 5, 0, Math.PI * 2); ctx.fill(); }
        if (['rain', 'storm'].includes(state.weather)) {
          ctx.strokeStyle = '#ffffffb0'; ctx.beginPath();
          drops.forEach((d) => { const x = r.x + (d.x % r.w), y = r.y + (d.y / 60) * r.h; ctx.moveTo(x, y); ctx.lineTo(x - (state.weather === 'storm' ? 4 : 1), y - 5); });
          ctx.stroke();
        }
        if (state.weather === 'snow') drops.forEach((d) => R(ctx, Math.round(r.x + (d.x % r.w)), Math.round(r.y + (d.y / 60) * r.h), 1, 1, '#ffffff'));
        if (state.weather === 'fog') R(ctx, r.x, r.y, r.w, r.h, '#ffffff88');
        ctx.restore();
      });
    }
    // 낮에는 창으로 들어온 햇빛이 바닥에 비스듬히 비쳐요 (해 방향·높이에 따라)
    function drawSunPatches() {
      if (state.phase === 'night' || state.sun.alt <= 1) return;
      const a = { clear: 0.2, cloudy: 0.08 }[state.weather];
      if (!a) return;
      const len = Math.max(24, Math.min(140, 46 / Math.tan(Math.max(5, state.sun.alt) * Math.PI / 180)));
      const shift = -Math.sin(state.sun.az * Math.PI / 180) * len * 0.7;
      const warm = state.phase === 'day' ? '255,246,214' : '255,214,190';
      ctx.fillStyle = `rgba(${warm},${a})`;
      SCENES[state.scene].windows.forEach((r) => {
        ctx.beginPath();
        ctx.moveTo(r.x, 94); ctx.lineTo(r.x + r.w, 94); ctx.lineTo(r.x + r.w + shift, 94 + len); ctx.lineTo(r.x + shift, 94 + len); ctx.closePath(); ctx.fill();
      });
    }
    function drawClock() {
      const c = SCENES[state.scene].clock;
      if (!c) return;
      const hr = (state.clock.h % 12 + state.clock.m / 60) / 12, mn = state.clock.m / 60;
      [[hr, 4, '#6b4f5c'], [mn, 7, '#c98aa0']].forEach(([v, len, col]) => {
        ctx.fillStyle = col;
        for (let i = 1; i <= len; i++) ctx.fillRect(Math.round(c.x + Math.sin(v * Math.PI * 2) * i), Math.round(c.y - Math.cos(v * Math.PI * 2) * i), 1, 1);
      });
    }
    function drawFootprints() {
      const now = performance.now();
      state.footprints.forEach((f) => {
        const a = 1 - (now - f.t) / 5000;
        ctx.fillStyle = wet() ? `rgba(120,150,200,${0.6 * a})` : `rgba(160,120,120,${0.3 * a})`; // 비·눈 오는 날엔 젖은 발자국이 또렷해요
        ctx.fillRect(Math.round(f.x), Math.round(f.y), 2, 2);
        ctx.fillRect(Math.round(f.x) - 1, Math.round(f.y) - 2, 1, 1); ctx.fillRect(Math.round(f.x) + 2, Math.round(f.y) - 2, 1, 1);
      });
    }
    function drawChar() {
      if (!state.sprite) return;
      const t = state.t, p = state.pos, walk = state.moving;
      const sx = walk ? 1 + Math.sin(t * 16) * 0.05 : 1 + Math.sin(t * 2.6) * 0.04;
      const sy = walk ? 1 - Math.sin(t * 16) * 0.05 : 1 - Math.sin(t * 2.6) * 0.04;
      const jk = state.jumpAt >= 0 && t - state.jumpAt < JUMP ? (t - state.jumpAt) / JUMP : -1;
      const lift = jk >= 0 ? Math.sin(Math.PI * jk) * 14 : 0; // 점프 높이
      const hop = (walk ? Math.abs(Math.sin(t * 8)) * 2 : 0) + lift;
      ctx.fillStyle = 'rgba(75,59,107,0.2)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 8, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(state.sprite, p.x - 10 * sx, p.y - 25 * sy - hop, 20 * sx, 25 * sy);
    }
    // 가까이 가면 물건 위에 말풍선(!)이 통통
    function drawHints() {
      SCENES[state.scene].interact.forEach((it) => {
        const near = Math.hypot(state.pos.x - it.stand.x, state.pos.y - it.stand.y) < 40;
        // 진한 분홍 말풍선 + 흰 느낌표, 통통 튀고 둘레가 반짝 퍼져요
        const x = Math.round(it.rect.x + it.rect.w / 2), y = Math.round(it.rect.y + 22 + Math.abs(Math.sin(state.t * 4)) * -4);
        const ring = (state.t * 1.2) % 1;
        ctx.strokeStyle = `rgba(255,92,138,${0.6 * (1 - ring)})`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(x, y - 9, 9 + ring * 8, 8 + ring * 7, 0, 0, Math.PI * 2); ctx.stroke();
        const fill = near ? '#ffd23f' : '#ff5c8a', mark = near ? '#6b4f5c' : '#ffffff';
        R(ctx, x - 7, y - 17, 15, 15, '#6b4f5c'); R(ctx, x - 6, y - 16, 13, 13, fill); R(ctx, x - 5, y - 15, 3, 2, 'rgba(255,255,255,0.6)');
        R(ctx, x - 2, y - 2, 5, 2, '#6b4f5c'); R(ctx, x - 1, y - 3, 3, 2, fill); R(ctx, x, y, 1, 2, '#6b4f5c'); // 말풍선 꼬리
        R(ctx, x - 1, y - 14, 3, 6, mark); R(ctx, x - 1, y - 7, 3, 2, mark); // 느낌표
      });
    }
    function drawLights() {
      const sc = SCENES[state.scene];
      if (state.phase === 'night') { ctx.fillStyle = 'rgba(60,60,130,0.28)'; ctx.fillRect(0, 0, W, H); }
      else if (state.phase === 'evening') { ctx.fillStyle = 'rgba(240,140,190,0.12)'; ctx.fillRect(0, 0, W, H); }
      else if (state.phase === 'morning') { ctx.fillStyle = 'rgba(255,190,150,0.08)'; ctx.fillRect(0, 0, W, H); }
      if (['rain', 'storm'].includes(state.weather) && state.phase !== 'night') { ctx.fillStyle = 'rgba(90,100,140,0.08)'; ctx.fillRect(0, 0, W, H); }
      if (lit()) {
        ctx.globalCompositeOperation = 'lighter';
        sc.lamps.forEach((l) => { const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, 70); g.addColorStop(0, 'rgba(255,225,160,0.22)'); g.addColorStop(1, 'rgba(255,225,160,0)'); ctx.fillStyle = g; ctx.fillRect(l.x - 70, l.y - 70, 140, 140); });
        ctx.globalCompositeOperation = 'source-over';
      }
      if (sc.lights) { // 카페 꼬마전구
        const cols = ['#ffd36e', '#ffb3c9', '#9ff0c8', '#c9b8ff'];
        for (let x = 4, i = 0; x < W; x += 12, i++) {
          const on = lit() || Math.sin(state.t * 2 + i) > -0.2;
          R(ctx, x - 1, 7 + (i % 2), 3, 3, on ? cols[i % 4] : '#e6d6de');
        }
      }
    }
    function render() {
      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const sc = SCENES[state.scene];
      R(ctx, 0, 0, W, H, '#ffffff');
      drawWindows();
      ctx.drawImage(bgOf(state.scene), 0, 0);
      drawClock();
      drawSunPatches();
      drawFootprints();
      const things = sc.props.map((p, i) => ({ y: p.sort, draw: () => ctx.drawImage(propImg(state.scene, i), p.x, p.y) }));
      things.push({ y: state.pos.y, draw: drawChar });
      things.sort((a, b) => a.y - b.y).forEach((o) => o.draw());
      drawHints();
      drawLights();
    }

    let last = performance.now();
    function loop(now) {
      requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
      if (!state.active) return;
      state.t += dt;
      try { update(dt); render(); } catch (e) { console.error(e); }
    }
    requestAnimationFrame(loop);

    // ---------- 클릭·키보드 ----------
    canvas.addEventListener('click', (ev) => {
      if (!state.active) return;
      const r = canvas.getBoundingClientRect();
      const x = (ev.clientX - r.left) / r.width * W, y = (ev.clientY - r.top) / r.height * H;
      const sc = SCENES[state.scene];
      const it = sc.interact.find((i) => x > i.rect.x && x < i.rect.x + i.rect.w && y > i.rect.y && y < i.rect.y + i.rect.h);
      if (it) { walkTo({ ...it.stand }, () => ui.onInteract(it.id)); return; }
      const d = sc.doors.find((dd) => x > dd.x && x < dd.x + dd.w && y < 96);
      if (d) { walkTo({ x: d.x + d.w / 2, y: 92 }, () => ui.onExit(d.to, state.scene)); return; }
      if (y > 284 && x > 216 && x < 264) { walkTo({ x: 240, y: 297 }, () => ui.onExit(state.scene === 'hall' ? 'yard' : 'hall', state.scene)); return; }
      walkTo({ x: Math.max(10, Math.min(W - 10, x)), y: Math.max(102, Math.min(292, y)) });
    });
    // 방향키 + WASD (한글 입력 상태여도 자판 위치로 알아봐요)
    const DIR = { ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', KeyW: 'ArrowUp', KeyS: 'ArrowDown', KeyA: 'ArrowLeft', KeyD: 'ArrowRight' };
    window.addEventListener('keydown', (e) => {
      const dir = DIR[e.code] || DIR[e.key];
      if (!state.active || !dir || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.querySelector('.modal:not([hidden]), .picker:not([hidden])')) return;
      e.preventDefault(); state.keys[dir] = true;
    });
    window.addEventListener('keyup', (e) => { const dir = DIR[e.code] || DIR[e.key]; if (dir) state.keys[dir] = false; });
    // 스페이스바: 폴짝 점프 (버튼·입력칸에 있을 땐 원래대로)
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Space' || !state.active || e.repeat || /^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A)$/.test(document.activeElement.tagName) || document.querySelector('.modal:not([hidden]), .picker:not([hidden])')) return;
      e.preventDefault();
      if (!(state.jumpAt >= 0) || state.t - state.jumpAt > JUMP) state.jumpAt = state.t;
    });
    window.addEventListener('blur', () => { state.keys = {}; });

    return {
      enter(scene, from) {
        state.scene = scene; state.active = true; state.target = null; state.path = null; state.onArrive = null; state.footprints = []; state.keys = {};
        const sp = SCENES[scene].spawn[from] || SCENES[scene].spawn.hall || SCENES[scene].spawn.yard;
        state.pos = { ...sp };
      },
      stop() { state.active = false; state.keys = {}; },
      // 표지판 버튼을 누르면 그 물건 앞까지 걸어가서 열어요
      act(id) {
        const it = SCENES[state.scene].interact.find((i) => i.id === id);
        if (it && state.active) walkTo({ ...it.stand }, () => ui.onInteract(it.id));
      },
      _debug: () => state,
      setCharacter(ch) { state.sprite = ch.canvas(1); },
      setWeather(k) { state.weather = k; },
      setSeason(s) { state.season = s; },
      setSun(sun, phase, clock) { state.sun = sun; state.phase = phase; if (clock) state.clock = clock; }
    };
  }

  window.S4A.indoor = { create };
})();
