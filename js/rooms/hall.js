// 방 블록: 1층 복도 (왼쪽 행정실 문, 가운데 공지사항 게시판, 오른쪽 노란 휴게실 문과 분홍 카페 문, 앉을 수 있는 벤치)
(function () {
  const P = S4A.props, R = P.R;
  const WIN = [{ x: 14, y: 14, w: 44, h: 38 }, { x: 132, y: 14, w: 44, h: 38 }, { x: 422, y: 14, w: 44, h: 38 }];

  S4A.rooms.add({
    id: 'hall', title: '1층 복도', tab: '복도', help: '왼쪽은 행정실, 오른쪽은 휴게실과 S4A 카페예요', badge: 'notice',
    signs: [
      { text: '행정실', color: 'mint', x: 19, y: 7 },
      { text: '📌 공지사항 보기', color: 'action', x: 50, y: 30, badge: 'notice', spot: 'notice' },
      { text: '휴게실', color: 'yellow', x: 67, y: 7, badge: 'memories' },
      { text: 'S4A 카페', color: 'pink', x: 83, y: 7, badge: 'guestbook' },
      { text: '현관 ↓ 운동장', color: 'yellow', x: 36, y: 98 }
    ],
    windows: WIN,
    draw(g, rnd) {
      P.wall(g, rnd, { wall: '#f7fbf4', dot1: '#ffffff', dot2: '#e9f3ea', top: '#e4efe6', wains: '#d6efe2', wainsLine: '#c0e3d2', base: '#9fcfbb', baseDark: '#86b8a4' });
      WIN.forEach((r) => P.windowFrame(g, r));
      P.door(g, 70, 26, 42, '#cdb3ec', '#b89ae0');
      P.door(g, 368, 26, 42, '#ffc2d6', '#f2a3bf');
      for (let x = 362; x < 416; x += 6) R(g, x, 16, 3, 8, '#a8e6cf'); for (let x = 365; x < 416; x += 6) R(g, x, 16, 3, 8, '#ffffff');
      R(g, 362, 15, 54, 1, '#6bb5a3'); for (let x = 362; x < 416; x += 3) R(g, x, 24, 2, 1, '#8fd3c0');
      // 게시판
      R(g, 194, 16, 92, 44, '#c99a7a'); R(g, 197, 19, 86, 38, '#e9c9a5');
      [['#fff4b8', 202, 23], ['#ffd6e4', 222, 27], ['#c9f2e3', 246, 22], ['#e4dcff', 262, 30], ['#ffffff', 206, 40], ['#ffe0c9', 236, 42]].forEach(([c, x, y]) => {
        R(g, x, y, 16, 12, c); R(g, x + 2, y + 4, 10, 1, '#c7b8c3'); R(g, x + 2, y + 7, 8, 1, '#c7b8c3'); R(g, x + 7, y - 1, 2, 2, '#ff6f91');
      });
      P.planks(g, rnd, { a: '#f6e6d4', b: '#f3dfca', hi: '#fbf1e6', line: '#e6cfb8' }, 94);
      // 복도 긴 러그
      R(g, 16, 168, 448, 46, '#c9bdf2'); R(g, 18, 170, 444, 42, '#e4dcff');
      for (let x = 24; x < 456; x += 8) { R(g, x, 174, 2, 2, '#ffffff'); R(g, x + 4, 206, 2, 2, '#ffffff'); }
      P.mat(g, 74, 94, 34, 8, '#e4dcff', '#ffffff'); P.mat(g, 372, 94, 34, 8, '#ffd6e4', '#ffffff');
      // 휴게실 노란 문 (벤치가 있던 자리)
      P.door(g, 304, 26, 42, '#fff09a', '#f2d36b'); P.mat(g, 308, 94, 34, 8, '#fff4b8', '#ffffff');
      P.bottomExit(g);
    },
    props: [{ img: () => P.plant(4), x: 20, y: 96, sort: 125 }, { img: () => P.plant(9), x: 440, y: 96, sort: 125 }, { img: P.bench, x: 128, y: 98, sort: 114 }],
    solid: [{ x: 18, y: 112, w: 26, h: 14 }, { x: 438, y: 112, w: 26, h: 14 }, { x: 128, y: 100, w: 60, h: 10 }],
    doors: [{ x: 70, w: 42, to: 'office' }, { x: 304, w: 42, to: 'lounge' }, { x: 368, w: 42, to: 'cafe' }],
    seats: [{ x: 143, y: 108, stand: { x: 143, y: 124 }, z: 115 }, { x: 173, y: 108, stand: { x: 173, y: 124 }, z: 115 }], // 벤치 두 자리
    exit: 'yard', // 아래 매트로 나가면 운동장
    spawn: { yard: { x: 240, y: 278 }, office: { x: 91, y: 108 }, lounge: { x: 325, y: 108 }, cafe: { x: 389, y: 108 } },
    spots: [
      { id: 'notice', rect: { x: 190, y: 12, w: 100, h: 52 }, stand: { x: 240, y: 112 }, open: () => S4A.boards.open('notice') }
    ],
    lamps: [{ x: 120, y: 130 }, { x: 240, y: 130 }, { x: 360, y: 130 }]
  });
})();
