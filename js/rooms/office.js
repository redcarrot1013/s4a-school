// 방 블록: 행정실 (계약 서랍, 증명서 창구)
(function () {
  const P = S4A.props, R = P.R;
  const WIN = [{ x: 24, y: 14, w: 56, h: 40 }];

  S4A.rooms.add({
    id: 'office', title: '행정실', tab: '행정실', help: '계약 서랍과 증명서 창구를 눌러 보세요',
    signs: [
      { text: '📑 계약 서랍 열기', color: 'action', x: 67, y: 41, spot: 'contract' },
      { text: '🪪 증명서 창구', color: 'action', x: 88, y: 31, spot: 'cert' },
      { text: '↓ 복도', color: '', x: 38, y: 98 }
    ],
    windows: WIN,
    clock: { x: 150, y: 32, r: 9 },
    draw(g, rnd) {
      P.wall(g, rnd, { wall: '#f6f2ff', dot1: '#ffffff', dot2: '#ebe5fb', top: '#e8e2f7', wains: '#e2dafc', wainsLine: '#cfc4f4', base: '#b9aee6', baseDark: '#9f93d4' });
      P.windowFrame(g, WIN[0], '#c9f2e3');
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
      P.tiles(g, 94);
      P.mat(g, 360, 186, 120, 18, '#e4dcff', '#f4f0ff');
      P.bottomExit(g);
    },
    props: [
      { img: P.cabinet, x: 300, y: 40, sort: 102 },
      { img: P.certCounter, x: 372, y: 96, sort: 172 },
      { img: P.desk, x: 64, y: 122, sort: 170 }, { img: P.chair, x: 100, y: 166, sort: 186 },
      { img: P.desk, x: 186, y: 122, sort: 170 }, { img: P.chair, x: 222, y: 166, sort: 186 },
      { img: P.dispenser, x: 446, y: 64, sort: 108 },
      { img: () => P.plant(13), x: 92, y: 74, sort: 104 }
    ],
    solid: [{ x: 300, y: 88, w: 46, h: 16 }, { x: 372, y: 140, w: 100, h: 34 }, { x: 64, y: 150, w: 92, h: 22 }, { x: 186, y: 150, w: 92, h: 22 },
      { x: 100, y: 176, w: 18, h: 10 }, { x: 222, y: 176, w: 18, h: 10 }, { x: 446, y: 96, w: 18, h: 12 }, { x: 94, y: 94, w: 18, h: 10 }],
    seats: [{ x: 109, y: 186, stand: { x: 109, y: 202 }, z: 187 }, { x: 231, y: 186, stand: { x: 231, y: 202 }, z: 187 }], // 의자 두 개
    exit: 'hall',
    spawn: { hall: { x: 240, y: 278 } },
    spots: [
      { id: 'contract', rect: { x: 300, y: 40, w: 46, h: 64 }, stand: { x: 323, y: 116 }, open: () => S4A.boards.open('office', { box: 'contract' }) },
      { id: 'cert', rect: { x: 372, y: 96, w: 100, h: 78 }, stand: { x: 422, y: 196 }, open: () => S4A.boards.open('office', { box: 'cert' }) }
    ],
    lamps: [{ x: 140, y: 140 }, { x: 340, y: 140 }]
  });
})();
