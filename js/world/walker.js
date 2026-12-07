// 걷기 선생님: 운동장과 실내가 함께 쓰는 걷기 규칙
// 키보드(방향키·WASD·스페이스 점프), 한 걸음 옮기기, 발자국, 점프 높이, 길찾기
// (앉기는 다음 단계에서 여기에 더해요)
(function () {
  const JUMP = 0.5; // 점프 시간(초)
  const DIR = { ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', KeyW: 'ArrowUp', KeyS: 'ArrowDown', KeyA: 'ArrowLeft', KeyD: 'ArrowRight' };
  const popupOpen = () => document.querySelector('.modal:not([hidden]), .picker:not([hidden])');

  // 방향키 + WASD (한글 입력 상태여도 자판 위치로 알아봐요), 스페이스바 점프
  function bindKeys(state, isActive) {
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
      if (!(state.jumpAt >= 0) || state.t - state.jumpAt > JUMP) state.jumpAt = state.t;
    });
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

  window.S4A.walker = { JUMP, bindKeys, keyDir, moveBy, footstep, lift, bounce, findPath };
})();
