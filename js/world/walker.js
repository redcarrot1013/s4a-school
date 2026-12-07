// 걷기 선생님: 운동장과 실내가 함께 쓰는 걷기 규칙
// 키보드(방향키·WASD·스페이스 점프), 한 걸음 옮기기, 발자국, 점프 높이, 길찾기
// (앉기는 다음 단계에서 여기에 더해요)
(function () {
  const JUMP = 0.5; // 점프 시간(초)
  const DIR = { ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', KeyW: 'ArrowUp', KeyS: 'ArrowDown', KeyA: 'ArrowLeft', KeyD: 'ArrowRight' };
  const popupOpen = () => document.querySelector('.modal:not([hidden]), .picker:not([hidden])');

  // 방향키 + WASD (한글 입력 상태여도 자판 위치로 알아봐요), 스페이스바 점프
  function bindKeys(state, isActive, canvas) {
    window.addEventListener('keydown', (e) => {
      const dir = DIR[e.code] || DIR[e.key];
      if (!isActive() || !dir || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || popupOpen()) return;
      e.preventDefault(); state.keys[dir] = true;
    });
    window.addEventListener('keyup', (e) => { const dir = DIR[e.code] || DIR[e.key]; if (dir) state.keys[dir] = false; });
    // 버튼·입력칸에 초점이 있을 땐 스페이스바가 원래 일을 해요
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Space' || !isActive() || e.repeat || /^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A)$/.test(document.activeElement.tagName) || popupOpen()) return;
      e.preventDefault();
      jump(state);
    });
    // 화면을 마우스로 두 번 딸깍(더블클릭)해도 점프
    if (canvas) canvas.addEventListener('dblclick', (e) => { if (!isActive()) return; e.preventDefault(); jump(state); });
    window.addEventListener('blur', () => { state.keys = {}; });
  }

  // 누르고 있는 키로 가는 방향
  function keyDir(keys) {
    let dx = 0, dy = 0;
    if (keys.ArrowLeft) dx -= 1; if (keys.ArrowRight) dx += 1; if (keys.ArrowUp) dy -= 1; if (keys.ArrowDown) dy += 1;
    return [dx, dy];
  }

  // 한 걸음: 막히면 옆으로 미끄러져요
  function moveBy(state, blocked, dx, dy) {
    const p = state.pos;
    if (!blocked(p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; return true; }
    if (!blocked(p.x + dx, p.y)) { p.x += dx; return true; }
    if (!blocked(p.x, p.y + dy)) { p.y += dy; return true; }
    return false;
  }

  // 6만큼 걸을 때마다 왼발·오른발 발자국
  function footstep(state, dist) {
    state.walked += dist;
    if (state.walked >= 6) {
      state.walked = 0; state.step ^= 1;
      state.footprints.push({ x: state.pos.x + (state.step ? -3 : 2), y: state.pos.y - 1, t: performance.now() });
    }
  }

  // 지금 점프로 떠 있는 높이
  function lift(state) {
    const jk = state.jumpAt >= 0 && state.t - state.jumpAt < JUMP ? (state.t - state.jumpAt) / JUMP : -1;
    return jk >= 0 ? Math.sin(Math.PI * jk) * 14 : 0;
  }
  // 숨쉬기·걷기 출렁임과 통통 튐
  function bounce(state) {
    const t = state.t, walk = state.moving;
    return {
      sx: walk ? 1 + Math.sin(t * 16) * 0.05 : 1 + Math.sin(t * 2.6) * 0.04,
      sy: walk ? 1 - Math.sin(t * 16) * 0.05 : 1 - Math.sin(t * 2.6) * 0.04,
      hop: (walk ? Math.abs(Math.sin(t * 8)) * 2 : 0) + lift(state)
    };
  }

  // 길찾기: 가구를 돌아서 가는 길을 6칸 격자로 찾아요
  const CELL = 6;
  function clearLine(blocked, a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2);
    for (let i = 1; i <= n; i++) if (blocked(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false;
    return true;
  }
  function findPath(blocked, from, to, W, H) {
    if (clearLine(blocked, from, to)) return [to];
    const GW = Math.ceil(W / CELL), GH = Math.ceil(H / CELL);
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
      if (k === cells.length - 1 || !clearLine(blocked, cur, cells[k + 1])) { path.push(cells[k]); cur = cells[k]; }
    }
    return path.length ? path : [to];
  }

  // ---------- 앉기 ----------
  // 방 블록의 seats: [{ x, y(앉았을 때 발 위치), stand: { x, y }(의자 앞), z(그리는 순서) }]
  // 의자를 누르면 걸어가서 앉고, 의자 앞에서 0.5초 멈추면 저절로 앉아요.
  // 움직이면 일어나고, 스페이스바는 폴짝 뛰며 일어나요.
  // 앉은 지 3초 뒤 처음 졸고, 그 뒤로는 6~12초마다 꾸벅꾸벅 (2.4초 동안)
  const AUTO_SIT = 0.5, FIRST_DOZE = 3, DOZE = 2.4;
  const nextDoze = (t) => t + 6 + Math.random() * 6;
  function sit(state, seat) {
    state.sit = { seat, doze: state.t + FIRST_DOZE };
    state.pos = { x: seat.x, y: seat.y };
    state.target = null; state.path = null; state.onArrive = null; state.idle = 0;
  }
  function jump(state) {
    standUp(state); // 앉아 있었으면 폴짝 뛰며 일어나요
    if (!(state.jumpAt >= 0) || state.t - state.jumpAt > JUMP) state.jumpAt = state.t;
  }
  function standUp(state) {
    if (!state.sit) return false;
    state.pos = { x: state.sit.seat.stand.x, y: state.sit.seat.stand.y };
    state.seatLock = state.sit.seat; // 일어난 자리에서 바로 다시 앉지 않게
    state.sit = null; state.idle = 0;
    return true;
  }
  // 매 장면마다: 졸기 시간표, 의자 앞에서 멈추면 앉기
  function updateSit(state, dt, seats) {
    const s = state.sit;
    if (s) {
      if (state.t > s.doze + DOZE) s.doze = nextDoze(s.doze + DOZE);
      return;
    }
    if (state.seatLock && Math.hypot(state.pos.x - state.seatLock.stand.x, state.pos.y - state.seatLock.stand.y) > 12) state.seatLock = null;
    const near = !state.moving && !state.target && (seats || []).find((st) => st !== state.seatLock && Math.hypot(state.pos.x - st.stand.x, state.pos.y - st.stand.y) < 8);
    state.idle = near ? (state.idle || 0) + dt : 0;
    if (near && state.idle >= AUTO_SIT) sit(state, near);
  }
  // 누른 곳에 의자가 있나요
  function seatAt(seats, x, y) {
    return (seats || []).find((st) => x > st.x - 9 && x < st.x + 9 && y > st.y - 22 && y < st.y + 2);
  }
  // 앉은 모습 그리기: 숨쉬기(1칸), 졸 때 눈 감고 고개 꾸벅 + z
  function drawSitting(ctx, state, parts) {
    const p = state.pos, s = state.sit, t = state.t;
    const dozing = t >= s.doze && t < s.doze + DOZE;
    const k = dozing ? (t - s.doze) / DOZE : 0;
    const nod = dozing ? (Math.sin(k * Math.PI * 3) > 0 ? 2 : 1) : 0;
    const breath = Math.round((Math.sin(t * 2.6) + 1) / 2);
    const body = parts.body, head = dozing ? parts.headZ : parts.head;
    const bx = Math.round(p.x - 10), top = Math.round(p.y) - body.height;
    ctx.fillStyle = 'rgba(75,59,107,0.18)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 8, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(body, bx, top);
    ctx.drawImage(head, bx, top - head.height + 1 + nod - breath);
    if (dozing) {
      ctx.save(); ctx.fillStyle = '#8a7fa0'; ctx.font = '8px Galmuri9, monospace'; ctx.globalAlpha = 1 - k;
      ctx.fillText('z', p.x + 12 + k * 4, top - 8 - k * 5); ctx.fillText('z', p.x + 17 + k * 5, top - 13 - k * 5);
      ctx.restore();
    }
  }

  window.S4A.walker = { JUMP, bindKeys, jump, keyDir, moveBy, footstep, lift, bounce, findPath, sit, standUp, updateSit, seatAt, drawSitting };
})();
