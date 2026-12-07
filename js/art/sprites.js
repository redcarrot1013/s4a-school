// 캐릭터 도트 그림 (시안 2차 확정본). 20칸 x 25줄, 글자 하나가 한 칸.
(function () {
  const BASE = [
    '....OOOOOOOOOOOO....',
    '..OOBBBBBBBBBBBBOO..',
    '.OBBBBBBBBBBBBBBBBO.',
    '.OBBBBBBBBBBBBBBBBO.',
    'OBBBBBBBBBBBBBBBBBBO',
    'OBBBWEBBBBBBBBWEBBBO',
    'OBBBEEBBBBBBBBEEBBBO',
    'OBBBEEBBBBBBBBEEBBBO',
    'OBKKKBBBBMMBBBBKKKBO',
    'OBBBBBBBBBBBBBBBBBBO',
    '.OBBBBBBBBBBBBBBBBO.',
    '..OOBBBBBBBBBBBBOO..',
    '....OOOOOOOOOOOO....',
    '.....OBBBBBBBBO.....',
    '....OBBLLLLLLBBO....',
    '...OBBBLLLLLLBBBO...',
    '....OBBLLLLLLBBO....',
    '....OBBBOOOOBBBO....',
    '.....OOO....OOO.....'
  ];
  const COMMON = { O: '#6b4f5c', M: '#6b4f5c', E: '#3d2c3a', W: '#ffffff', K: '#ff9fb5' };

  const DEFS = [
    { id: 'bear', name: '몽실곰', kind: '곰',
      pal: { B: '#e8c4a0', A: '#f7b7c3', L: '#fbe8d3' },
      top: ['..OOOO........OOOO..', '.OAAAAO......OAAAAO.'],
      over: { 0: '.OAAAAOOOOOOOOAAAAO.', 1: '.OBBBBBBBBBBBBBBBBO.',
        8: 'OBKKKBBLLOOLLBBKKKBO', 9: 'OBBBBBBLLMMLLBBBBBBO' } },
    { id: 'rabbit', name: '말랑토끼', kind: '토끼',
      pal: { B: '#fdfaff', A: '#ffc2d6', L: '#ffffff' },
      top: ['.....OOO....OOO.....', '....OBABO..OBABO....', '....OBABO..OBABO....', '....OBABO..OBABO....', '....OBABO..OBABO....', '....OBBBOOOOBBBO....'],
      over: { 0: '...OOBBBBBBBBBBOO...', 8: 'OBKKKBBBBAABBBBKKKBO' } },
    { id: 'cat', name: '턱시도냥', kind: '고양이',
      pal: { O: '#2b2530', M: '#2b2530', B: '#4a4452', A: '#ffc2d6', L: '#ffffff', G: '#9ff0c8', E: '#2b2530' },
      top: ['..O..............O..', '..OO............OO..', '..OAO..........OAO..', '..OAAO........OAAO..'],
      over: { 0: '..OAABOOOOOOOOBAAO..', 1: '.OBBBBBBBBBBBBBBBBO.',
        5: 'OBBBWGBBBBBBBBWGBBBO', 6: 'OBBBGEBBBLLBBBGEBBBO', 7: 'OBBBGGBBLLLLBBGGBBBO',
        8: 'OBKKKBBLLAALLBBKKKBO', 9: 'OBBBBBLLLMMLLLBBBBBO', 10: '.OBBBBLLLLLLLLBBBBO.', 11: '..OOBBBLLLLLLBBBOO..',
        17: '....OLLLOOOOLLLO....' } },
    { id: 'dog', name: '크림멍', kind: '강아지',
      pal: { B: '#fff1dc', A: '#d9a273', L: '#ffffff' },
      top: [],
      over: { 1: '.OOOOBBBBBBBBBBOOOO.', 2: 'OAAAOBBBBBBBBBBOAAAO', 3: 'OAAAOBBBBBBBBBBOAAAO', 4: 'OAAAOBBBBBBBBBBOAAAO',
        5: 'OAAAOBWEBBBBWEBOAAAO', 6: 'OAAAOBEEBBBBEEBOAAAO', 7: 'OAAAOBEEBLLBEEBOAAAO',
        8: '.OAAOKKBLOOLBKKOAAO.', 9: '..OOOBBLLMMLLBBOOO..', 10: '.OBBBBBBLLLLBBBBBBO.' } },
    { id: 'chick', name: '삐약이', kind: '병아리',
      pal: { B: '#ffe58a', A: '#ffb36b', L: '#fff4c2' },
      top: ['........OO..........', '.......OBO..........'],
      over: { 8: 'OBKKKBBBBAABBBBKKKBO', 9: 'OBBBBBBBBAABBBBBBBBO' } }
  ];

  function rowsFor(def) {
    const rows = BASE.slice();
    Object.keys(def.over).forEach((k) => { rows[Number(k)] = def.over[k]; });
    const all = def.top.concat(rows);
    while (all.length < 25) all.unshift('....................');
    return all;
  }

  // 글자 그림을 작은 캔버스로 바꿔요 (한 번만 만들어 두고 계속 씀)
  function paint(rows, pal, scale) {
    scale = scale || 1;
    const c = document.createElement('canvas');
    c.width = rows[0].length * scale;
    c.height = rows.length * scale;
    const g = c.getContext('2d');
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const col = pal[row[x]];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x * scale, y * scale, scale, scale);
      }
    });
    return c;
  }

  const UMBRELLA = [
    '.......OOOOOOOO.......',
    '.....OOPPPPPPPPOO.....',
    '...OOPPQPPPPPPQPPOO...',
    '..OPPPQPPPPPPPPQPPPO..',
    '.OPPPQPPPPPPPPPPQPPPO.',
    '.OOOOOOOOOOOOOOOOOOOO.',
    '..........O...........',
    '..........O...........'
  ];

  // ---------- 앉은 자세 (시안 A안 확정: 팔은 몸 옆, 손은 무릎 위, 발바닥이 쏙) ----------
  const SIT_BODY = [
    '.....OBBBBBBBBO.....',
    '...OOBBLLLLLLBBOO...',
    '..OBBOBLLLLLLBOBBO..',
    '..OLLOBBLLLLBBOLLO..',
    '...OOOBBBBBBBBOOO...',
    '....OAAAOOOOAAAO....',
    '.....OOO....OOO.....'
  ];
  // 머리 줄 (위 장식 + 0~12줄). 졸 때는 눈을 감아요 (5·7줄 눈은 털색, 6줄은 진한 선)
  function headRows(def, closed) {
    const rows = BASE.slice(0, 13);
    Object.keys(def.over).forEach((k) => { if (Number(k) < 13) rows[Number(k)] = def.over[k]; });
    if (closed) for (let r = 5; r <= 7; r++) rows[r] = rows[r].replace(/[WEG]/g, r === 6 ? 'E' : 'B');
    return def.top.concat(rows);
  }

  window.S4A = window.S4A || {};
  window.S4A.CHARACTERS = DEFS.map((d) => {
    const pal = Object.assign({}, COMMON, d.pal);
    let sit = null;
    return {
      id: d.id, name: d.name, kind: d.kind,
      canvas: (scale) => paint(rowsFor(d), pal, scale),
      // 앉은 모습 조각: 머리(눈 뜸·감음)와 앉은 몸. 머리는 꾸벅일 때 따로 움직여요
      sitParts: () => sit || (sit = { head: paint(headRows(d, false), pal), headZ: paint(headRows(d, true), pal), body: paint(SIT_BODY, pal) })
    };
  });
  window.S4A.paint = paint;
  window.S4A.umbrella = () => paint(UMBRELLA, { O: '#6b4f5c', P: '#ffb3d1', Q: '#ffffff' }, 1);
})();
