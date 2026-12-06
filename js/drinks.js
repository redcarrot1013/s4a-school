// S4A 카페 음료 8가지 (16칸 도트 그림)
(function () {
  const MUG = [
    '................',
    '.....S...S......',
    '......S...S.....',
    '.....S...S......',
    '................',
    '..OOOOOOOOOO....',
    '..OLLLLLLLLO....',
    '..OCCCCCCCCOOO..',
    '..OHCCCCCCCO.O..',
    '..OHCCCCCCCO.O..',
    '..OCCCCCCCCOOO..',
    '..OCCCCCCCCO....',
    '...OCCCCCCO.....',
    '....OOOOOO......',
    '.OPPPPPPPPPPO...',
    '..OOOOOOOOOO....'
  ];
  const GLASS = [
    '..........T.....',
    '.........T......',
    '..OOOOOOOTOOO...',
    '..OIIIIIITIIO...',
    '..OLLLLLLTLLO...',
    '..OHLLLLLTLLO...',
    '..OHLLLLLLLLO...',
    '...OLLLLLLLO....',
    '...OHLLLLLLO....',
    '...OLLLLLLLO....',
    '...OLLLLLLLO....',
    '....OLLLLLO.....',
    '....OLLLLLO.....',
    '....OOOOOOO.....',
    '................',
    '................'
  ];
  const BASE = { O: '#6b4f5c', S: '#ffffffcc', H: '#ffffff', P: '#f4eaf7', T: '#ff9fb5' };

  const DRINKS = [
    { id: 'americano', name: '아메리카노', shape: MUG, pal: { C: '#ffd6e4', L: '#5a3a2e' } },
    { id: 'latte', name: '라떼', shape: MUG, pal: { C: '#c9f2e3', L: '#e9c9a5' } },
    { id: 'greentea', name: '녹차', shape: MUG, pal: { C: '#fff4b8', L: '#9ccc7c' } },
    { id: 'choco', name: '핫초코', shape: MUG, pal: { C: '#e4dcff', L: '#8a5a44' } },
    { id: 'strawberry', name: '딸기우유', shape: GLASS, pal: { L: '#ffb3c9', I: '#ffe0ea' } },
    { id: 'bubble', name: '버블티', shape: GLASS, pal: { L: '#e8c7a0', I: '#f3dcc0', B: '#4a3a46', T: '#c9a0dc' },
      over: { 10: '...OLBLLBLLO....', 11: '....OLBLBLO.....', 12: '....OBLBLBO.....' } },
    { id: 'orange', name: '오렌지주스', shape: GLASS, pal: { L: '#ffb36b', I: '#ffd7a8', T: '#9ff0c8' } },
    { id: 'lemonade', name: '레몬에이드', shape: GLASS, pal: { L: '#fff09a', I: '#ffffff', T: '#ffc2d6', Y: '#ffe14d' },
      over: { 2: '..OOYYOOOTOOO...', 3: '..OIYYIIITIIO...' } }
  ];

  DRINKS.forEach((d) => {
    const rows = d.shape.slice();
    Object.keys(d.over || {}).forEach((k) => { rows[Number(k)] = d.over[k]; });
    d.canvas = (scale) => window.S4A.paint(rows, Object.assign({}, BASE, d.pal), scale || 1);
  });

  window.S4A = window.S4A || {};
  window.S4A.DRINKS = DRINKS;
})();
