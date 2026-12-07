// 방 블록: 휴게실 (옛날 교무실 휴게실 느낌)
// 브라운관 TV, 꽃무늬 소파, 석유난로와 주전자(겨울엔 김이 모락모락), 달력, 괘종시계, 창밖은 진짜 날씨·시간
// 추억 소품 5개를 누르면 그 주제의 추억 게시판이 열려요. 선반의 추억 상자 3개는 관리자가 시트에서 열어요.
(function () {
  const P = S4A.props, R = P.R;
  const WIN = [{ x: 388, y: 14, w: 72, h: 40 }];
  const BOX_X = [216, 244, 272]; // 추억 상자 자리 (선반 위)
  const FLAG = ['#ff6f91', '#7fb8ff', '#ffd36e', '#9ff0c8', '#c9b8ff', '#ffb36b'];
  // 만국기: 평소엔 가만히, 누르면 1.6초 동안 펄럭펄럭
  function drawFlags(ctx, st) {
    const p = st.picked;
    const amp = p && p.id === 'flags' && st.t < p.end ? Math.min(1, (p.end - st.t) / 1.4) : 0;
    const sag = (x) => 4 + Math.sin((x - 4) / 372 * Math.PI) * 6 + amp * Math.sin(st.t * 9 - x / 30) * 2;
    ctx.strokeStyle = '#8a7fa0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(4, sag(4));
    for (let x = 4; x <= 376; x += 4) ctx.lineTo(x, sag(x));
    ctx.stroke();
    for (let i = 0, x = 10; x < 372; x += 14, i++) {
      const y = Math.round(sag(x)), w = amp * Math.sin(st.t * 14 + i * 1.3) * 3.5; // 끝이 좌우로 펄럭
      ctx.fillStyle = FLAG[i % FLAG.length]; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 9, y); ctx.lineTo(x + 4.5 + w, y + 8 - Math.abs(w) * 0.4); ctx.closePath(); ctx.fill();
    }
  }
  let calKey = '', cal = ['', '']; // 달력 날짜는 1분에 한 번만 계산 (느려지지 않게)
  function today() {
    const key = Math.floor(Date.now() / 60000);
    if (key !== calKey) { calKey = key; cal = new Intl.DateTimeFormat('en-US', { month: 'numeric', day: 'numeric', timeZone: 'Asia/Seoul' }).format(new Date()).split('/'); }
    return cal;
  }
  const openTopic = (id) => () => S4A.boards.open('memories', { topic: id });
  function openBox(i) {
    return () => {
      const b = S4A.store.lounge.boxes[i];
      if (b && b.open) S4A.boards.open('memories', { topic: b.id });
      else S4A.ui.toast('🎁 아직 닫혀 있는 추억 상자예요.\n어떤 소품이 들어갈지 기대해 주세요!');
    };
  }

  S4A.rooms.add({
    id: 'lounge', title: '휴게실', tab: '휴게실', hints: false, help: '추억 소품을 누르면 그 시절 이야기가 열려요', badge: 'memories',
    signs: [
      { text: '📖 추억 게시판 보기', color: 'action', x: 45, y: 37, badge: 'memories', pill: true, open: () => S4A.boards.open('memories') },
      { text: '🎁 추억 상자', color: 'yellow', x: 53, y: 20 },
      { text: '📮 소품 요청함', color: 'action', x: 70, y: 29, badge: 'requests', spot: 'request' },
      { text: '↓ 복도', color: '', x: 38, y: 98 }
    ],
    windows: WIN,
    clock: { x: 23, y: 52, r: 7 }, // 괘종시계 바늘
    draw(g, rnd) {
      P.wall(g, rnd, { wall: '#fff6e6', dot1: '#ffffff', dot2: '#f6e6c8', top: '#f6e3c4', wains: '#e3c29c', wainsLine: '#cfa67c', base: '#a87a5c', baseDark: '#8a6650' });
      P.windowFrame(g, WIN[0], '#ffd6a8');
      // 추억 상자 선반
      R(g, 210, 40, 88, 4, '#c99a7a'); R(g, 210, 40, 88, 1, '#e3bd9d'); R(g, 214, 44, 3, 6, '#a87a5c'); R(g, 291, 44, 3, 6, '#a87a5c');
      // 바닥: 따뜻한 마루 + 옛날 무늬 깔개
      P.planks(g, rnd, { a: '#ecd2b4', b: '#e6c9a8', hi: '#f6e2cc', line: '#d4b08c' }, 94);
      R(g, 150, 142, 180, 82, '#d98a77'); R(g, 154, 146, 172, 74, '#f2d0a8');
      for (let x = 160; x < 322; x += 12) for (let y = 152; y < 216; y += 12) { R(g, x + 3, y, 2, 2, '#d98a77'); R(g, x, y + 3, 2, 2, '#9fd8a8'); R(g, x + 6, y + 3, 2, 2, '#d98a77'); }
      P.bottomExit(g);
    },
    props: [
      { img: P.grandClock, x: 12, y: 40, sort: 106 },
      { img: P.crtTv, x: 42, y: 58, sort: 106 },
      { img: P.sideboard, x: 96, y: 80, sort: 106 },
      { img: P.radio, x: 100, y: 62, sort: 107, spot: 'radio' }, { img: P.lunchbox, x: 140, y: 69, sort: 107, spot: 'lunchbox' }, { img: P.pager, x: 172, y: 67, sort: 107, spot: 'pager' },
      { img: P.stove, x: 402, y: 104, sort: 142 },
      { img: P.mailbox, x: 444, y: 190, sort: 234, spot: 'mailbox' },
      { img: P.sofa, x: 194, y: 132, sort: 166 },
      { img: P.lowTable, x: 215, y: 186, sort: 204 },
      { img: P.woodChair, x: 168, y: 178, sort: 200 }, { img: P.woodChair, x: 294, y: 178, sort: 200 },
      { img: () => P.plant(41), x: 352, y: 250, sort: 280 }
    ],
    solid: [{ x: 12, y: 96, w: 22, h: 10 }, { x: 42, y: 96, w: 46, h: 10 }, { x: 96, y: 96, w: 104, h: 10 }, { x: 402, y: 130, w: 26, h: 12 },
      { x: 444, y: 222, w: 24, h: 12 }, { x: 194, y: 150, w: 92, h: 14 }, { x: 215, y: 190, w: 50, h: 12 },
      { x: 168, y: 188, w: 18, h: 10 }, { x: 294, y: 188, w: 18, h: 10 }, { x: 354, y: 268, w: 18, h: 12 }],
    // 소파 3자리 + 나무 의자 2개
    seats: [220, 240, 260].map((x) => ({ x, y: 158, stand: { x, y: 178 }, z: 167 }))
      .concat([177, 303].map((x) => ({ x, y: 197, stand: { x, y: 214 }, z: 201 }))),
    exit: 'hall',
    spawn: { hall: { x: 240, y: 278 } },
    spots: [
      { id: 'radio', rect: { x: 100, y: 58, w: 32, h: 24 }, stand: { x: 116, y: 114 }, open: openTopic('radio') },
      { id: 'lunchbox', rect: { x: 138, y: 64, w: 28, h: 20 }, stand: { x: 152, y: 114 }, open: openTopic('lunchbox') },
      { id: 'pager', rect: { x: 170, y: 62, w: 30, h: 22 }, stand: { x: 186, y: 114 }, open: openTopic('pager') },
      { id: 'flags', rect: { x: 60, y: 0, w: 150, h: 18 }, stand: { x: 135, y: 114 }, open: openTopic('flags') },
      { id: 'mailbox', rect: { x: 444, y: 190, w: 24, h: 44 }, stand: { x: 456, y: 248 }, open: openTopic('mailbox') },
      { id: 'request', rect: { x: 310, y: 48, w: 34, h: 28 }, stand: { x: 327, y: 112 }, open: () => S4A.boards.open('requests') }
    ].concat(BOX_X.map((x, i) => ({ id: 'box' + (i + 1), rect: { x, y: 18, w: 24, h: 24 }, stand: { x: x + 11, y: 112 }, hint: false, open: openBox(i) }))),
    // 움직이는 것: 만국기, 소품 요청함, 괘종시계 추, 겨울 주전자 김, 오늘 달력, 추억 상자
    live(ctx, st) {
      const a = Math.sin(st.t * 3) * 0.35;
      ctx.strokeStyle = '#c9956a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(23, 66); ctx.lineTo(23 + Math.sin(a) * 20, 66 + Math.cos(a) * 20); ctx.stroke();
      ctx.fillStyle = '#e8c15a'; ctx.beginPath(); ctx.arc(23 + Math.sin(a) * 21, 66 + Math.cos(a) * 21, 3, 0, Math.PI * 2); ctx.fill();
      if (st.season === 'winter') for (let i = 0; i < 3; i++) {
        const k = (st.t * 0.5 + i / 3) % 1;
        ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - k)})`;
        ctx.beginPath(); ctx.arc(426 + Math.sin(k * 6 + i) * 3, 106 - k * 22, 2 + k * 4, 0, Math.PI * 2); ctx.fill();
      }
      drawFlags(ctx, st);
      // 소품 요청함 (벽에 건 나무 상자, 위에 편지 넣는 구멍) — 누르면 띠용
      const q = 50 - st.hop('request');
      R(ctx, 312, q, 30, 22, '#c99a7a'); R(ctx, 312, q, 30, 2, '#e3bd9d'); R(ctx, 318, q + 4, 18, 2, '#5a3d2a'); R(ctx, 316, q + 9, 22, 9, '#fff6e6'); R(ctx, 318, q + 11, 18, 1, '#e0564f'); R(ctx, 318, q + 14, 12, 1, '#c7b8c3');
      // 달력: 오늘 날짜 (김해 시간)
      const [m, d] = today();
      R(ctx, 346, 14, 30, 34, '#ffffff'); R(ctx, 346, 14, 30, 8, '#e0564f'); R(ctx, 346, 47, 30, 1, '#d9cfe0'); R(ctx, 360, 11, 2, 4, '#8a7fa0');
      ctx.fillStyle = '#ffffff'; ctx.font = '7px Galmuri9, monospace'; ctx.textAlign = 'center'; ctx.fillText(m + '월', 361, 21);
      ctx.fillStyle = '#4b3b5b'; ctx.font = 'bold 14px Galmuri11, monospace'; ctx.fillText(d, 361, 41); ctx.textAlign = 'start';
      // 추억 상자: 닫힘(리본) / 열림(뚜껑 열리고 반짝)
      const boxes = S4A.store.lounge.boxes;
      BOX_X.forEach((x, i) => {
        const b = boxes[i] || {};
        ctx.save(); ctx.translate(0, -st.hop('box' + (i + 1)));
        if (b.open) {
          R(ctx, x, 26, 22, 14, '#e8b77a'); R(ctx, x, 26, 22, 2, '#f6d3a4'); R(ctx, x - 2, 18, 12, 4, '#d9a273');
          const tw = Math.sin(st.t * 4 + i) > 0;
          R(ctx, x + 14, 18, 2, 2, tw ? '#fff09a' : '#ffffff'); R(ctx, x + 5, 22, 1, 1, '#ffffff');
          if (b.icon) { ctx.font = '9px sans-serif'; ctx.fillText(b.icon, x + 6, 35); }
        } else {
          R(ctx, x, 24, 22, 16, '#d9a273'); R(ctx, x - 1, 22, 24, 4, '#e8b77a'); R(ctx, x, 26, 22, 1, '#b88866');
          R(ctx, x + 10, 22, 3, 18, '#ff8fab'); R(ctx, x + 7, 19, 4, 3, '#ff8fab'); R(ctx, x + 12, 19, 4, 3, '#ff8fab');
          ctx.fillStyle = '#8a6650'; ctx.font = '8px Galmuri9, monospace'; ctx.fillText('?', x + 3, 36);
        }
        ctx.restore();
      });
    },
    lamps: [{ x: 120, y: 150 }, { x: 240, y: 200 }, { x: 380, y: 170 }]
  });
})();
