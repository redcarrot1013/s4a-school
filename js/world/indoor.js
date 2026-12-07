// 실내 장면: 블록 판(S4A.rooms)에 끼운 방을 그리고 그 안을 걸어 다녀요
// 창문으로 바깥 하늘(시간·날씨)이 보이고, 낮에는 창으로 들어온 햇빛이 바닥에 비쳐요.
// 방마다 다른 것(벽, 가구, 문, 누를 곳)은 js/rooms/*.js 에 있어요.
(function () {
  const W = 480, H = 300, SCALE = 2;
  const S = window.S4A, Wk = S.walker;
  const { off, seeded, R } = S.props;
  const room = (id) => S.rooms.get(id);

  // ================= 장면 움직이기 =================
  function create(canvas, ui) {
    const ctx = canvas.getContext('2d');
    canvas.width = W * SCALE; canvas.height = H * SCALE;
    const state = {
      active: false, scene: 'hall', weather: 'clear', phase: 'day', season: 'summer', sun: { alt: 40, az: 180 }, clock: { h: 12, m: 0 },
      sprite: null, pos: { x: 240, y: 278 }, target: null, onArrive: null, keys: {}, moving: false, walked: 0, step: 0, footprints: [], t: 0, picked: null
    };
    // 고른 물건이 제자리에서 띠용띠용 (0.47초에 한 번씩 작게 뛰고, 끝날 때 점점 작아져요)
    // 뛰는 중에 또 누르면 멈추지 않고 이어서 더 뛰어요
    state.hop = (id) => {
      const p = state.picked;
      if (!id || !p || p.id !== id || state.t >= p.end) return 0;
      const k = state.t - p.at, fade = Math.min(1, (p.end - state.t) / 1.4);
      return Math.round(Math.abs(Math.sin(k / 1.4 * Math.PI * 3)) * 4 * fade);
    };
    const pick = (it) => {
      const p = state.picked, id = it.id || it;
      if (p && p.id === id && state.t < p.end) p.end = Math.min(p.end + 1.4, state.t + 4.2);
      else state.picked = { id, at: state.t, end: state.t + 1.4 };
    };
    const cache = {};
    const bgOf = (id) => cache[`bg${id}`] || (cache[`bg${id}`] = (() => { const c = off(W, H); room(id).draw(c.getContext('2d'), seeded(17)); return c; })());
    const propImg = (id, i) => cache[`p${id}${i}`] || (cache[`p${id}${i}`] = room(id).props[i].img());
    const lit = () => state.phase === 'night' || state.phase === 'evening';
    const wet = () => ['rain', 'storm', 'snow'].includes(state.weather);
    const rnd = Math.random;
    const drops = Array.from({ length: 120 }, () => ({ x: rnd() * W, y: rnd() * 60, v: 90 + rnd() * 60 }));

    // ---------- 움직이기 ----------
    function blocked(x, y) {
      const sc = room(state.scene);
      if (x < 8 || x > W - 8) return true;
      if (y < 100) { const d = sc.doors.find((dd) => x > dd.x + 4 && x < dd.x + dd.w - 4); if (!d || y < 90) return true; }
      if (y > 294 && !(x > 222 && x < 258)) return true;
      if (y > 300) return true;
      return sc.solid.some((r) => x > r.x - 4 && x < r.x + r.w + 4 && y > r.y && y < r.y + r.h + 2);
    }
    const moveBy = (dx, dy) => Wk.moveBy(state, blocked, dx, dy);
    const findPath = (from, to) => Wk.findPath(blocked, from, to, W, H); // 가구를 돌아가는 길
    function walkTo(target, onArrive) {
      Wk.standUp(state); // 앉아 있었으면 먼저 일어나요
      state.path = findPath(state.pos, target);
      state.target = state.path.shift();
      state.onArrive = onArrive || null;
    }
    function checkExits() {
      const sc = room(state.scene), p = state.pos;
      if (p.y > 293) { ui.onExit(room(state.scene).exit, state.scene); return true; }
      if (p.y < 98) { const d = sc.doors.find((dd) => p.x > dd.x && p.x < dd.x + dd.w); if (d) { ui.onExit(d.to, state.scene); return true; } }
      return false;
    }
    function update(dt) {
      const speed = 64 * dt, [dx, dy] = Wk.keyDir(state.keys);
      if ((dx || dy) && state.sit) Wk.standUp(state); // 움직이면 일어나요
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
        Wk.footstep(state, moved);
        if (checkExits()) return;
      }
      Wk.updateSit(state, dt, room(state.scene).seats); // 의자 앞에서 멈추면 앉기, 졸기
      const now = performance.now();
      state.footprints = state.footprints.filter((f) => now - f.t < 5000);
      drops.forEach((d) => { d.y += d.v * dt * (state.weather === 'snow' ? 0.15 : 1); d.x += (state.weather === 'storm' ? 40 : 6) * dt; if (d.y > 60) { d.y = -2; d.x = Math.random() * W; } });
    }

    // ---------- 그리기 ----------
    const SKY = { morning: '#ffd9c2', day: '#bfe3ff', evening: '#ffb8d0', night: '#3c3f78' };
    const TREE_TOP = { spring: '#ffc2d6', summer: '#8fcf9f', autumn: '#f3a65d', winter: '#c9b8a8' };
    function drawWindows() {
      const sc = room(state.scene);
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
      room(state.scene).windows.forEach((r) => {
        ctx.beginPath();
        ctx.moveTo(r.x, 94); ctx.lineTo(r.x + r.w, 94); ctx.lineTo(r.x + r.w + shift, 94 + len); ctx.lineTo(r.x + shift, 94 + len); ctx.closePath(); ctx.fill();
      });
    }
    function drawClock() {
      const c = room(state.scene).clock;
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
      if (state.sit) { Wk.drawSitting(ctx, state, state.parts); return; }
      const p = state.pos, { sx, sy, hop } = Wk.bounce(state); // 숨쉬기·걷기·점프
      ctx.fillStyle = 'rgba(75,59,107,0.2)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 8, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(state.sprite, p.x - 10 * sx, p.y - 25 * sy - hop, 20 * sx, 25 * sy);
    }
    // 가까이 가면 물건 위에 말풍선(!)이 통통
    function drawHints() {
      if (room(state.scene).hints === false) return; // 휴게실은 느낌표 없이 (물건이 띠용 점프)
      room(state.scene).spots.forEach((it) => {
        if (it.hint === false) return;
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
      const sc = room(state.scene);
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
      const sc = room(state.scene);
      R(ctx, 0, 0, W, H, '#ffffff');
      drawWindows();
      ctx.drawImage(bgOf(state.scene), 0, 0);
      drawClock();
      drawSunPatches();
      drawFootprints();
      const things = sc.props.map((p, i) => ({ y: p.sort, draw: () => ctx.drawImage(propImg(state.scene, i), p.x, p.y - state.hop(p.spot)) }));
      things.push({ y: state.sit ? state.sit.seat.z : state.pos.y, draw: drawChar });
      things.sort((a, b) => a.y - b.y).forEach((o) => o.draw());
      if (sc.live) sc.live(ctx, state); // 방마다 움직이는 것 (주전자 김, 추억 상자 …)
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
      const sc = room(state.scene);
      const it = sc.spots.find((i) => x > i.rect.x && x < i.rect.x + i.rect.w && y > i.rect.y && y < i.rect.y + i.rect.h);
      if (it) { pick(it); walkTo({ ...it.stand }, () => it.open()); return; }
      const seat = Wk.seatAt(sc.seats, x, y);
      if (seat) { walkTo({ ...seat.stand }, () => Wk.sit(state, seat)); return; }
      const d = sc.doors.find((dd) => x > dd.x && x < dd.x + dd.w && y < 96);
      if (d) { walkTo({ x: d.x + d.w / 2, y: 92 }, () => ui.onExit(d.to, state.scene)); return; }
      if (y > 284 && x > 216 && x < 264) { walkTo({ x: 240, y: 297 }, () => ui.onExit(room(state.scene).exit, state.scene)); return; }
      walkTo({ x: Math.max(10, Math.min(W - 10, x)), y: Math.max(102, Math.min(292, y)) });
    });
    Wk.bindKeys(state, () => state.active); // 방향키·WASD·스페이스 점프

    return {
      enter(scene, from) {
        state.scene = scene; state.active = true; state.target = null; state.path = null; state.onArrive = null; state.footprints = []; state.keys = {}; state.sit = null; state.seatLock = null;
        const sp = room(scene).spawn[from] || room(scene).spawn.hall || room(scene).spawn.yard;
        state.pos = { ...sp };
      },
      stop() { state.active = false; state.keys = {}; },
      // 표지판 버튼을 누르면 그 물건 앞까지 걸어가서 열어요
      act(id) {
        const it = room(state.scene).spots.find((i) => i.id === id);
        if (it && state.active) pick(it);
        if (it && state.active) walkTo({ ...it.stand }, () => it.open());
      },
      pick(id) { if (id) pick(id); }, // 게시판에서 주제를 골라도 그 물건이 띠용
      _debug: () => state,
      setCharacter(ch) { state.sprite = ch.canvas(1); state.parts = ch.sitParts(); },
      setWeather(k) { state.weather = k; },
      setSeason(s) { state.season = s; },
      setSun(sun, phase, clock) { state.sun = sun; state.phase = phase; if (clock) state.clock = clock; }
    };
  }

  window.S4A.indoor = { create };
})();
