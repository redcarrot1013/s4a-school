// 방 블록: S4A 카페 (카운터에서 음료 주문 → 방명록, 왼쪽 게시판에서 방명록 보기)
(function () {
  const P = S4A.props, R = P.R;
  const WIN = [{ x: 372, y: 14, w: 84, h: 40 }];

  S4A.rooms.add({
    id: 'cafe', title: 'S4A 카페', tab: '카페', help: '카운터에서 음료를 고르고 방명록을 남겨요', badge: 'guestbook',
    signs: [
      { text: '📖 방명록 보기', color: 'action', x: 15, y: 28, badge: 'guestbook', spot: 'board' },
      { text: '☕ 주문하고 방명록 쓰기', color: 'action', x: 50, y: 42, spot: 'counter' },
      { text: '↓ 복도', color: '', x: 38, y: 98 }
    ],
    windows: WIN,
    draw(g, rnd) {
      P.wall(g, rnd, { wall: '#fff3f6', dot1: '#ffffff', dot2: '#fde4ea', top: '#fbe3ea', wains: '#ecc9b4', wainsLine: '#dcb39b', base: '#c99a7a', baseDark: '#a87a5c' });
      P.windowFrame(g, WIN[0], '#ffc2d6');
      // 방명록 게시판
      R(g, 20, 14, 94, 50, '#c99a7a'); R(g, 23, 17, 88, 44, '#e9c9a5');
      [['#fff4b8', 27, 21], ['#ffd6e4', 47, 25], ['#c9f2e3', 69, 20], ['#e4dcff', 89, 26], ['#ffffff', 31, 40], ['#ffe0c9', 55, 43], ['#ffd6e4', 79, 42]].forEach(([c, x, y]) => {
        R(g, x, y, 15, 13, c); R(g, x + 2, y + 4, 10, 1, '#c7b8c3'); R(g, x + 2, y + 7, 7, 1, '#c7b8c3'); R(g, x + 6, y - 1, 2, 2, '#ff6f91');
      });
      R(g, 62, 36, 3, 2, '#ff6f91'); R(g, 61, 37, 5, 2, '#ff6f91'); R(g, 62, 39, 3, 1, '#ff6f91');
      // 메뉴판 (음료 그림)
      R(g, 166, 6, 148, 50, '#a87a5c'); R(g, 169, 9, 142, 44, '#5f7f74'); R(g, 169, 9, 142, 2, '#7a9a8e');
      S4A.DRINKS.forEach((d, i) => g.drawImage(d.canvas(1), 178 + (i % 4) * 34, 11 + Math.floor(i / 4) * 21));
      // 꼬마전구 줄
      for (let x = 4; x < P.W; x += 12) { R(g, x, 6 + ((x / 12) % 2), 1, 1, '#c99a7a'); }
      P.planks(g, rnd, { a: '#f6dcc8', b: '#f2d3bc', hi: '#fbeadc', line: '#e3c0a6' }, 94);
      P.bottomExit(g);
    },
    props: [
      { img: P.cafeCounter, x: 148, y: 44, sort: 110 },
      { img: P.roundTable, x: 82, y: 180, sort: 212 }, { img: P.roundTable, x: 212, y: 216, sort: 248 }, { img: P.roundTable, x: 342, y: 180, sort: 212 },
      { img: () => P.plant(21), x: 452, y: 86, sort: 116 }, { img: () => P.plant(33), x: 6, y: 250, sort: 280 }
    ],
    solid: [{ x: 148, y: 92, w: 184, h: 20 }, { x: 92, y: 192, w: 36, h: 18 }, { x: 222, y: 228, w: 36, h: 18 }, { x: 352, y: 192, w: 36, h: 18 },
      { x: 452, y: 104, w: 22, h: 12 }, { x: 6, y: 268, w: 22, h: 12 }],
    // 둥근 탁자마다 양쪽 의자 (모두 6자리)
    seats: [[82, 180], [212, 216], [342, 180]].flatMap(([tx, ty]) => [7, 49].map((dx) => ({ x: tx + dx, y: ty + 21, stand: { x: tx + dx, y: ty + 40 }, z: ty + 33 }))),
    exit: 'hall',
    spawn: { hall: { x: 240, y: 278 } },
    spots: [
      { id: 'counter', rect: { x: 148, y: 44, w: 184, h: 68 }, stand: { x: 240, y: 126 }, open: () => S4A.boards.open('guestbook', { view: 'menu' }) },
      { id: 'board', rect: { x: 20, y: 14, w: 94, h: 50 }, stand: { x: 67, y: 106 }, open: () => S4A.boards.open('guestbook') }
    ],
    lights: true, // 꼬마전구
    lamps: [{ x: 110, y: 160 }, { x: 240, y: 190 }, { x: 370, y: 160 }]
  });
})();
