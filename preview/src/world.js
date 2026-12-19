// 학교 모양: 건물마다 safe() 안에서 따로 지어서, 하나가 고장 나도 나머지는 그대로 나와요.
window.buildWorld = function (scene, look, onError) {
const T = THREE, P = look.pal, toy = look.toy;
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let gate = () => {};   // gate(0) 닫힘 … gate(1) 활짝 열림
const tick = [], yard = new T.Group(), hall = new T.Group();
scene.add(yard, hall); hall.position.x = 1000; hall.visible = false;
const safe = (code, fn) => { try { fn(); } catch (e) { console.error('[' + code + '-01]', e); onError && onError(code + '-01'); } };

// ---------- 공용 도구 ----------
const M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: toy ? .62 : .92 }, o));
const Tx = (t) => new T.MeshStandardMaterial({ map: t, roughness: .9 });
const mesh = (g, m, p, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const box = (p, w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, p, x, y, z);
const cyl = (p, a, b, h, m, x, y, z, s = 14) => mesh(new T.CylinderGeometry(a, b, h, s), m, p, x, y, z);
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h);
  draw(c.getContext('2d'), c.width, c.height);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; return t;
}
function stain(g, w, h, n, a) {
  if (toy) return;
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h * .5, l = 20 + R() * h * .5, q = g.createLinearGradient(0, y, 0, y + l);
    q.addColorStop(0, `rgba(70,60,45,${a * R()})`); q.addColorStop(1, 'rgba(70,60,45,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + R() * 9, l);
  }
}
const side = M('#8b8a80');
function sign(p, text, w, h, x, y, z, o = {}) {
  const t = tex(w * 90, h * 90, (g, W, H) => {
    g.fillStyle = o.bg || P.sign; g.fillRect(0, 0, W, H);
    if (o.line !== 0) { g.strokeStyle = o.fg || '#fffbe9'; g.globalAlpha = .7; g.lineWidth = Math.min(W, H) * .04; const i = Math.min(W, H) * .08; g.strokeRect(i, i, W - i * 2, H - i * 2); g.globalAlpha = 1; }
    g.fillStyle = o.fg || '#fffbe9'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const f = o.font || '"Black Han Sans","Malgun Gothic",sans-serif';
    if (o.vert) { const n = text.length, s = Math.min(W * .66, H / n * .82); g.font = `700 ${s}px ${f}`; [...text].forEach((c, i) => g.fillText(c, W / 2, H * .05 + H * .9 * (i + .5) / n)); }
    else { let s = H * .6; g.font = `${s}px ${f}`; const m = g.measureText(text).width; if (m > W * .86) s *= W * .86 / m; g.font = `${s}px ${f}`; g.fillText(text, W / 2, H * .53); }
  });
  return box(p, w, h, .12, [side, side, side, side, Tx(t), side], x, y, z);
}
const wall = Tx(tex(256, 256, (g, w, h) => { g.fillStyle = P.wall; g.fillRect(0, 0, w, h); stain(g, w, h, 40, .2); }));
const faced = (t) => [wall, wall, wall, wall, Tx(t), wall];   // 앞면에만 그림
// 옛날 학교 벽: 흰 콘크리트 띠 + 붉은 벽돌 + 큰 창
function facade(cols, floors) {
  const bw = 150, fh = 170;
  return tex(cols * bw, floors * fh, (g, W, H) => {
    g.fillStyle = P.wall; g.fillRect(0, 0, W, H);
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
      const x = c * bw, y = f * fh;
      g.fillStyle = P.brick; g.fillRect(x + 9, y + 112, bw - 18, 44);
      g.fillStyle = 'rgba(255,240,220,.22)';
      for (let r = 0; r < 6; r++) { g.fillRect(x + 9, y + 112 + r * 7.4, bw - 18, 1); for (let b = 0; b < 9; b++) g.fillRect(x + 9 + b * 15 + (r % 2) * 7, y + 112 + r * 7.4, 1, 7); }
      const wx = x + 11, wy = y + 26, ww = bw - 22, wh = 84, q = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
      q.addColorStop(0, P.glass); q.addColorStop(.55, P.glass); q.addColorStop(.56, '#8fa9b0'); q.addColorStop(.7, P.glass); g.fillStyle = q; g.fillRect(wx, wy, ww, wh);
      if (R() < .45) { g.fillStyle = `rgba(240,228,196,${.55 + R() * .3})`; const cw = ww * (.2 + R() * .3); g.fillRect(R() < .5 ? wx : wx + ww - cw, wy, cw, wh); }
      g.fillStyle = 'rgba(20,25,25,.35)'; g.fillRect(wx, wy, ww, 7);
      g.strokeStyle = P.frame; g.lineWidth = 4; g.strokeRect(wx, wy, ww, wh); g.lineWidth = 3; g.beginPath();
      for (let i = 1; i < 4; i++) { g.moveTo(wx + ww * i / 4, wy); g.lineTo(wx + ww * i / 4, wy + wh); }
      g.moveTo(wx, wy + 26); g.lineTo(wx + ww, wy + 26); g.stroke();
      g.fillStyle = 'rgba(60,50,40,.25)'; g.fillRect(x + 9, y + 156, bw - 18, 4);
    }
    stain(g, W, H, cols * floors * 3, .22);
  });
}
const brickT = tex(256, 256, (g, w, h) => {
  g.fillStyle = '#d8c9b0'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { g.fillStyle = '#' + new T.Color(P.brick).offsetHSL(0, 0, (R() - .5) * .09).getHexString(); g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); }
});
brickT.wrapS = brickT.wrapT = T.RepeatWrapping;
const brick = (u, v) => { const t = brickT.clone(); t.repeat.set(u, v); t.needsUpdate = true; return Tx(t); };
const doorTex = (n) => tex(320, 240, (g, w, h) => {
  g.fillStyle = '#5f7467'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const x = i * w / n, d = w / n; g.fillStyle = '#2f3d40'; g.fillRect(x + 10, 16, d - 20, 120); g.fillStyle = '#7b9184'; g.fillRect(x + 10, 150, d - 20, 76); g.fillStyle = '#e9e2c8'; g.fillRect(x + (i % 2 ? 14 : d - 20), 140, 6, 34); }
});
function place(id, x, z, ry = 0) { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.userData.place = id; yard.add(g); return g; }

// ---------- 바깥 ----------
safe('운동장', () => {   // 모래 바닥과 횟가루 트랙
  const W = 110, D = 66, k = 37;
  const t = tex(W * k, D * k, (g, w, h) => {
    g.fillStyle = P.sand; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      const x = R() * w, y = R() * h, r = 60 + R() * 330, q = g.createRadialGradient(x, y, 0, x, y, r), c = R() < .55 ? P.sand2 : '#f3e3bb';
      q.addColorStop(0, c + (toy ? '18' : '3c')); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    if (!toy) for (let i = 0; i < 60000; i++) { g.fillStyle = R() < .5 ? 'rgba(95,72,40,.28)' : 'rgba(255,246,220,.3)'; const s = 1 + R() * 2.4; g.fillRect(R() * w, R() * h, s * 2, s); }
    const X = (x) => (x + W / 2) * k, Y = (z) => (z + 64) * k;
    const chalk = (path, lw) => {
      for (let p = 0; p < (toy ? 1 : 4); p++) {
        g.save(); if (!toy) g.translate((R() - .5) * 3, (R() - .5) * 3);
        g.strokeStyle = toy ? '#fffdf2' : `rgba(255,254,244,${[.85, .5, .35, .22][p]})`; g.lineWidth = lw * k * [1, 1.2, .7, 1.8][p];
        g.setLineDash(toy ? [] : p ? [30 + R() * 80, 8 + R() * 30] : [220, 5, 90, 3]); g.beginPath(); path(); g.stroke(); g.restore();
      }
    };
    const cx = -2, cz = -31, s = 17;
    for (let i = 0; i < 5; i++) {
      const r = 15 + i * 1.75;
      chalk(() => { g.moveTo(X(cx - s), Y(cz - r)); g.lineTo(X(cx + s), Y(cz - r)); g.arc(X(cx + s), Y(cz), r * k, -Math.PI / 2, Math.PI / 2); g.lineTo(X(cx - s), Y(cz + r)); g.arc(X(cx - s), Y(cz), r * k, Math.PI / 2, Math.PI * 1.5); }, .28);
    }
    for (const x of [12, 9.6]) chalk(() => { g.moveTo(X(x), Y(cz + 15)); g.lineTo(X(x), Y(cz + 22)); }, .28);
    chalk(() => g.arc(X(cx), Y(cz), 5 * k, 0, 7), .22);
    chalk(() => { g.moveTo(X(cx), Y(cz - 15)); g.lineTo(X(cx), Y(cz + 15)); }, .2);
  });
  const flat = (w, d, m, x, y, z) => { const p = mesh(new T.PlaneGeometry(w, d), m, yard, x, y, z); p.rotation.x = -Math.PI / 2; p.castShadow = false; };
  flat(W, D, Tx(t), 0, 0, -31); flat(900, 700, M(P.sand2), 0, -.06, -200); flat(70, 16, M('#9d998e'), 0, .02, 10);
});
safe('하늘', () => {
  const t = tex(2048, 1024, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h * .52); q.addColorStop(0, P.sky[0]); q.addColorStop(.45, P.sky[0]); q.addColorStop(1, P.sky[1]); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let c = 0; c < 16; c++) {
      const x = R() * w, y = h * (.3 + R() * .14);
      for (let i = 0; i < 26; i++) {
        const r = (toy ? 16 : 12) + R() * 26, X = x + (R() - .5) * 170, Y = y + (R() - .6) * 22, b = g.createRadialGradient(X, Y, 0, X, Y, r);
        b.addColorStop(0, `rgba(255,253,245,${toy ? .8 : .2})`); b.addColorStop(toy ? .75 : .1, `rgba(255,253,245,${toy ? .7 : .17})`); b.addColorStop(1, 'rgba(255,253,245,0)'); g.fillStyle = b; g.fillRect(X - r, Y - r, r * 2, r * 2);
      }
    }
  });
  const s = new T.Mesh(new T.SphereGeometry(620, 32, 20), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, map: t, color: new T.Color(P.skyGain, P.skyGain, P.skyGain) })); s.position.z = -40; yard.add(s);
  for (let l = 0; l < 2; l++) {
    const sh = new T.Shape(); sh.moveTo(-420, -5);
    for (let i = 0; i <= 70; i++) sh.lineTo(-420 + i * 12, (l ? 34 : 20) + Math.sin(i * .31 + l * 2) * 9 + Math.sin(i * .83 + l) * (toy ? 2 : 4) + Math.sin(i * .13 + l * 3) * 9);
    sh.lineTo(420, -5);
    const m = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color: P.hill[l], fog: false })); m.position.set(l * 30, 0, -210 - l * 60); yard.add(m);
  }
});
safe('본관', () => {
  const g = place('main', -9, -77), W = 46.8, H = 11.4, D = 10;
  box(g, W, H, D, faced(facade(13, 3)), 0, H / 2, 0);
  for (let f = 0; f <= 3; f++) box(g, W + .7, .32, D + .9, wall, 0, f * 3.8 + (f ? -.05 : .16), .1);
  box(g, W + .8, .9, .25, wall, 0, H + .5, D / 2 + .35);
  for (let i = 0; i <= 13; i++) if (i !== 6 && i !== 7) box(g, .34, H, .4, wall, -W / 2 + i * 3.6, H / 2, D / 2 + .15);
  const tower = tex(760, 1440, (c, w, h) => {
    c.fillStyle = P.brick; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,235,210,.2)';
    for (let r = 0; r * 9 < h; r++) { c.fillRect(0, r * 9, w, 1.3); for (let x = (r % 2) * 11; x < w; x += 22) c.fillRect(x, r * 9, 1.3, 9); }
    c.fillStyle = P.wall; c.fillRect(0, 0, 34, h); c.fillRect(w - 34, 0, 34, h); c.fillRect(0, 0, w, 40);
    for (let f = 0; f < 2; f++) { const y = 430 + f * 340; c.fillStyle = P.glass; c.fillRect(190, y, 380, 230); c.strokeStyle = P.frame; c.lineWidth = 10; c.strokeRect(190, y, 380, 230); c.beginPath(); for (let i = 1; i < 4; i++) { c.moveTo(190 + 95 * i, y); c.lineTo(190 + 95 * i, y + 230); } c.moveTo(190, y + 80); c.lineTo(570, y + 80); c.stroke(); }
  });
  box(g, 7.6, 14.4, 3, faced(tower), 0, 7.2, D / 2);
  // 시계 (진짜 시간)
  cyl(g, 1.25, 1.25, .3, M('#f7f3e4'), 0, 12.2, D / 2 + 1.6, 40).rotation.x = Math.PI / 2;
  mesh(new T.TorusGeometry(1.25, .11, 8, 40), M('#3b3a36'), g, 0, 12.2, D / 2 + 1.78);
  const dk = new T.MeshBasicMaterial({ color: '#2b2a28' });
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b = new T.Mesh(new T.BoxGeometry(.07, .2, .03), dk); b.position.set(Math.sin(a) * 1.02, 12.2 + Math.cos(a) * 1.02, D / 2 + 1.78); b.rotation.z = -a; g.add(b); }
  const hand = (l, w) => { const o = new T.Group(), b = new T.Mesh(new T.BoxGeometry(w, l, .04), dk); b.position.y = l / 2; o.add(b); o.position.set(0, 12.2, D / 2 + 1.8); g.add(o); return o; };
  const hh = hand(.6, .11), mh = hand(.9, .07);
  tick.push(() => { const d = new Date(); mh.rotation.z = -d.getMinutes() * Math.PI / 30; hh.rotation.z = -(d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6; });
  // 현관
  box(g, 9.6, .4, 4.4, wall, 0, 3.7, D / 2 + 3.2); for (const x of [-4.2, 4.2]) box(g, .5, 3.6, .5, wall, x, 1.8, D / 2 + 4.9);
  for (let i = 0; i < 3; i++) box(g, 10 - i * .2, .18, 4.6 - i * .5, M('#b9b4a6'), 0, .09 + i * .18, D / 2 + 3.4 - i * .2);
  box(g, 5, 3, .2, faced(doorTex(4)), 0, 2, D / 2 + 1.55);
  sign(g, SCHOOL.name, 4.6, .8, 0, 4.35, D / 2 + 5.3, { bg: '#f3ecd8', fg: '#2d3b33' });
  SCHOOL.motto.forEach((m, i) => [...m].forEach((c, j) => sign(g, c, 1.7, 1.7, [-19, -9.4, 13.5][i] + (j - (m.length - 1) / 2) * 1.95, H + 2, D / 2 + .3, { bg: '#f6f0dc', fg: '#b3402d', line: 0 })));
  cyl(g, .07, .1, 3.6, M('#f0efe8'), 0, 16.2, D / 2, 8);
  // 화단
  for (let i = 0; i < 23; i++) { const x = -22 + i * 2; if (Math.abs(x) > 6) mesh(new T.IcosahedronGeometry(.75 + R() * .35, toy ? 3 : 1), M(i % 3 ? P.hedge : P.leaf[1]), g, x, .6, D / 2 + 2.2 + R() * .5); }
  for (const s of [-1, 1]) { box(g, 17, .3, 2.6, M('#6b4a32'), s * 14.2, .1, D / 2 + 4.3); box(g, 17.4, .42, .25, brick(14, .5), s * 14.2, .21, D / 2 + 5.7); }
});
safe('꽃밭', () => {   // 꽃잎이 여덟 장인 코스모스
  const g = new T.Group(); g.position.set(-9, 0, -72); g.userData.place = 'main'; yard.add(g);
  const pos = [], idx = [], add = (pts, tri) => { const o = pos.length / 3; pts.forEach((p) => pos.push(...p)); tri.forEach((i) => idx.push(o + i)); };
  for (let k = 0; k < 8; k++) {   // 꽃잎: 밑은 좁고 끝은 넓고 톱니 모양
    const c = Math.cos(k * Math.PI / 4), s = Math.sin(k * Math.PI / 4), z = k % 2 ? .02 : 0;
    const pt = [[0, .08, 0], [-.15, .42, .05], [.15, .42, .05], [-.27, .78, .07], [0, .74, .1], [.27, .78, .07], [-.2, .97, .03], [-.09, .9, .05], [0, 1, .04], [.09, .9, .05], [.2, .97, .03]].map(([x, y, h]) => [x * c - y * s, x * s + y * c, h + z]);
    add(pt, [0, 2, 1, 1, 2, 4, 1, 4, 3, 2, 5, 4, 3, 4, 7, 3, 7, 6, 4, 8, 7, 4, 9, 8, 4, 5, 9, 5, 10, 9]);
  }
  const petal = new T.BufferGeometry(); petal.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); petal.setIndex(idx); petal.computeVertexNormals();
  const n = 190, inst = (geo, mat) => { const m = new T.InstancedMesh(geo, mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; };
  const P1 = inst(petal, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .8 })), C1 = inst(new T.SphereGeometry(.17, 12, 8), M('#f2b632')), S1 = inst(new T.CylinderGeometry(.018, .026, 1, 5), M('#5c8040')), L1 = inst(new T.SphereGeometry(1, 8, 5), M('#6f9348'));
  const o = new T.Object3D(), c = new T.Color(), cols = ['#f08ab4', '#e0528f', '#fff6f6', '#c22f6b', '#f9bfd5', '#fff6f6', '#ec6fa3'];
  for (let i = 0; i < n; i++) {
    const sd = i % 2 ? 1 : -1, x = sd * (6.2 + R() * 16), z = 3.3 + R() * 2, h = .55 + R() * .55 + (5.4 - z) * .22, r = .25 + R() * .11, ry = (R() - .5) * .9, rx = -.2 - R() * .45;
    o.rotation.set(0, 0, 0); o.scale.set(1, h, 1); o.position.set(x, h / 2 + .2, z - .03); o.updateMatrix(); S1.setMatrixAt(i, o.matrix);
    o.scale.set(.17, .035, .06); o.rotation.set(.3, R() * 6, .5); o.position.set(x + .08, .2 + h * .45, z); o.updateMatrix(); L1.setMatrixAt(i, o.matrix);
    o.rotation.set(rx, ry, R() * 6); o.scale.setScalar(r); o.position.set(x, h + .2, z); o.updateMatrix(); P1.setMatrixAt(i, o.matrix); P1.setColorAt(i, c.set(cols[Math.floor(R() * cols.length)]));
    o.translateZ(.03); o.scale.set(r, r, r * .6); o.updateMatrix(); C1.setMatrixAt(i, o.matrix);
  }
});
safe('구령대', () => {
  const g = new T.Group(); g.position.set(-9, 0, -59); yard.add(g); const c = M('#c9c2b0');
  box(g, 9, 1.2, 4, c, 0, .6, 0); for (let i = 0; i < 3; i++) box(g, 2, .4 * (3 - i), .4, c, 0, .2 * (3 - i), 2.2 + i * .4);
  box(g, .8, 1.1, .5, M('#8a5a38'), 0, 1.75, .7);
  const flag = tex(384, 256, (q) => {
    q.fillStyle = '#fffdf6'; q.fillRect(0, 0, 384, 256); const half = (col, a, b, x, r) => { q.fillStyle = col; q.beginPath(); q.arc(x, 0, r, a, b); q.fill(); };
    q.save(); q.translate(192, 128); q.rotate(Math.atan2(2, 3)); half('#c8323c', Math.PI, 0, 0, 64); half('#1f4b9c', 0, Math.PI, 0, 64); half('#c8323c', 0, 7, -32, 32); half('#1f4b9c', 0, 7, 32, 32); q.restore();
    q.fillStyle = '#222';
    [[-1, -1, '111'], [1, 1, '000'], [1, -1, '010'], [-1, 1, '101']].forEach(([sx, sy, b]) => {
      q.save(); q.translate(192 + sx * 107, 128 + sy * 71); q.rotate(Math.atan2(sy * 2, sx * 3) + Math.PI / 2);
      [...b].forEach((v, i) => { const y = (i - 1) * 16 - 5; if (v === '1') q.fillRect(-32, y, 64, 11); else { q.fillRect(-32, y, 30, 11); q.fillRect(2, y, 30, 11); } }); q.restore();
    });
  });
  [[11.5, flag, 10.4, '#fff'], [8, null, 9.2, '#2f7d55'], [15, null, 9.2, '#f2c84b']].forEach(([x, tx, h, col], i) => {
    cyl(g, .06, .1, h, M('#f0efe8'), x, h / 2, -3.4, 8); mesh(new T.SphereGeometry(.16, 10, 8), M('#d8a93a'), g, x, h + .1, -3.4);
    const geo = new T.PlaneGeometry(2.7, 1.8, 14, 1); mesh(geo, new T.MeshStandardMaterial({ map: tx, color: col, side: T.DoubleSide }), g, x + 1.4, h - 1.1, -3.4);
    const a = geo.attributes.position, o = a.array.slice();
    tick.push((t) => { for (let v = 0; v < a.count; v++) { const p = o[v * 3] + 1.35; a.setZ(v, Math.sin(p * 2.4 - t * 4 + i) * .17 * p); } a.needsUpdate = true; });
  });
});
safe('체육관', () => {
  const g = place('gym', 27, -74, -.16), W = 20, H = 7, A = 3.6, D = 24;
  const arch = (a) => [-W / 2 + W * a, H + Math.sin(a * Math.PI) * A];
  const s = new T.Shape(); s.moveTo(-W / 2, 0); for (let i = 0; i <= 24; i++) s.lineTo(...arch(i / 24)); s.lineTo(W / 2, 0);
  mesh(new T.ExtrudeGeometry(s, { depth: D, bevelEnabled: false }), M(P.gym), g, 0, 0, -D / 2);
  const r = new T.Shape(); for (let i = 0; i <= 24; i++) { const [x, y] = arch(i / 24); i ? r.lineTo(x * 1.04, y + .1) : r.moveTo(x * 1.04, y + .1); } for (let i = 24; i >= 0; i--) { const [x, y] = arch(i / 24); r.lineTo(x * 1.04, y + .6); }
  mesh(new T.ExtrudeGeometry(r, { depth: D + 1.4, bevelEnabled: false }), M(P.gymRoof, { roughness: .55 }), g, 0, 0, -D / 2 - .3);
  const f = facade(2, 1); for (const x of [-6.6, 6.6]) box(g, 4.6, 3.2, .15, faced(f), x, 4.2, D / 2 + .06);
  box(g, W + .1, 1.3, .2, brick(12, 1.3), 0, .65, D / 2 + .08); box(g, 6, 3.4, .3, faced(doorTex(4)), 0, 1.7, D / 2 + .15); box(g, 7.4, .25, 2, M(P.gymRoof), 0, 3.7, D / 2 + 1);
  sign(g, '체 육 관', 7, 1.5, 0, 7.4, D / 2 + .15);
});
safe('급식소', () => {
  const g = place('meal', -42, -68, .26), W = 16, H = 4.4, D = 12;
  box(g, W, H, D, faced(facade(5, 1)), 0, H / 2, 0); box(g, W + 1.4, .4, D + 1.6, M(P.roof), 0, H + .2, 0); box(g, W + .4, .8, D + .4, wall, 0, H + .7, 0);
  box(g, 3.4, 2.8, .2, faced(doorTex(2)), 0, 1.4, D / 2 + .1); sign(g, '급 식 소', 5.4, 1.25, 0, 5.2, D / 2 + .9);
  const st = tex(512, 32, (c) => { for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? '#f7f1df' : '#3f8a62'; c.fillRect(i * 512 / 24, 0, 22, 32); } });
  box(g, W * .9, .1, 2, Tx(st), 0, 3.3, D / 2 + 1).rotation.x = .3;
  box(g, 1.5, 5.4, 1.5, brick(2, 5), -5, 6.6, -2);
  for (let i = 0; i < 5; i++) {
    const s = new T.Mesh(new T.SphereGeometry(.7, 10, 8), new T.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); g.add(s);
    tick.push((t) => { const a = (t * .12 + i / 5) % 1; s.position.set(-5 + a * 3.4, 9.6 + a * 5, -2); s.scale.setScalar(.5 + a * 1.9); s.material.opacity = .36 * (1 - a); });
    cyl(g, .35, .35, .8, M('#a9b3b4', { roughness: .35, metalness: .5 }), 3 + i * .8, .4, D / 2 + 2.3);
  }
});
safe('계약동', () => {
  const g = place('contract', 33.5, -49, -.5), W = 12, H = 6.4, D = 8;
  box(g, W, H, D, faced(facade(4, 2)), 0, H / 2, 0); box(g, W + .8, .35, D + .8, wall, 0, H + .1, 0); box(g, W + .3, .7, D + .3, M(P.roof), 0, H + .5, 0); box(g, W + .6, .3, D + .5, wall, 0, 3.2, 0);
  box(g, 2.4, 2.5, .2, faced(doorTex(2)), 0, 1.25, D / 2 + .1); box(g, 3.4, .18, 1.4, M('#7d8a80'), 0, 2.8, D / 2 + .8); sign(g, '업체 계약 지원실', 6.4, 1, 0, 3.75, D / 2 + .45, { bg: '#f6efd9', fg: '#244a7a' });
  // 업체 트럭
  const t = new T.Group(), bl = M('#3c6a9c', { roughness: .5 }), k = M('#2b2b2b'); t.position.set(4.6, 0, 7.6); t.rotation.y = -.5; g.add(t);
  box(t, 1.8, 1.7, 1.5, bl, 0, 1.35, 2); box(t, 1.6, .7, .1, M('#2c3b44', { roughness: .2 }), 0, 1.7, 2.76); box(t, 1.9, .16, 3.2, bl, 0, .85, -.4);
  for (const x of [-.92, .92]) box(t, .07, .5, 3.2, bl, x, 1.15, -.4);
  for (const x of [-.8, .8]) for (const z of [1.9, -1.2]) cyl(t, .38, .38, .25, k, x, .38, z, 16).rotation.z = Math.PI / 2;
  for (let i = 0; i < 4; i++) box(t, .75, .6, .75, M('#c39a62'), i % 2 ? .42 : -.42, 1.25, -1.3 + (i >> 1) * .9);
  for (const x of [-.6, .6]) box(t, .3, .2, .05, M('#fff3c4'), x, .95, 2.77);
});
safe('교문', () => {
  const ir = M('#476554'), gt = M(toy ? '#2f8f73' : '#3d6450', { roughness: .6 }), leaves = [];
  for (const s of [-1, 1]) {
    const x = s * 6.1;
    box(yard, 1.5, 4.1, 1.5, brick(2.2, 6), x, 2.05, -1); box(yard, 1.9, .3, 1.9, wall, x, 4.25, -1); box(yard, 1.4, .25, 1.4, wall, x, 4.5, -1);
    mesh(new T.SphereGeometry(.42, 18, 14), M('#fff6d8', { emissive: '#ffe7a8', emissiveIntensity: .25 }), yard, x, 4.95, -1);
    box(yard, 36, 1.3, .5, brick(40, 2), s * 25, .65, -1); box(yard, 36, .18, .7, wall, s * 25, 1.38, -1); box(yard, 36, .07, .07, ir, s * 25, 2.35, -1);
    for (let i = 0; i < 60; i++) cyl(yard, .035, .035, 1, ir, s * (7.6 + i * .58), 1.9, -1, 5);
    // 철문 한 짝: 기둥 쪽 경첩을 축으로 안쪽으로 열려요
    const W = 5.28, H = 3.5, d = new T.Group(); d.position.set(s * 5.32, .12, -1); yard.add(d); leaves.push([d, s]);
    const face = Tx(tex(1024, 680, (g, w, h) => {
      g.fillStyle = toy ? '#37a080' : '#4a755f'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { const x = i * w / 26; g.fillStyle = 'rgba(255,255,235,.13)'; g.fillRect(x, 0, 6, h); g.fillStyle = 'rgba(10,30,20,.24)'; g.fillRect(x + 6, 0, 5, h); }
      stain(g, w, h, 46, .3);
      if (!toy) for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(135,72,36,${R() * .45})`; g.beginPath(); g.ellipse(R() * w, h - R() * R() * h * .4, 2 + R() * 9, 2 + R() * 6, 0, 0, 7); g.fill(); }
    }));
    box(d, W, H, .07, [gt, gt, gt, gt, face, face], -s * W / 2, H / 2, 0);
    for (const y of [.07, 1.2, 2.4, H]) box(d, W, .15, .17, gt, -s * W / 2, y, 0);
    for (const x of [.07, W / 2, W - .07]) box(d, .15, H, .17, gt, -s * x, H / 2, 0);
    for (let i = 0; i < 18; i++) { const x = .16 + i * (W - .32) / 17, top = .34 + .42 * (x / W) ** 2; box(d, .06, top, .06, gt, -s * x, H + top / 2, 0); mesh(new T.ConeGeometry(.085, .24, 6), M('#d9b65a', { roughness: .5 }), d, -s * x, H + top + .1, 0); }   // 창살 끝
    const gold = M('#e3bd58', { roughness: .45 });   // 무궁화 교표와 문고리
    for (const z of [-1, 1]) {
      const e = new T.Group(); e.position.set(-s * W * .74, 1.8, z * .06); e.rotation.x = z * Math.PI / 2; d.add(e);
      cyl(e, .46, .46, .05, M('#f4ecd2'), 0, 0, 0, 30); mesh(new T.TorusGeometry(.46, .045, 8, 30), gold, e).rotation.x = Math.PI / 2;
      for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 + Math.PI / 2; cyl(e, .15, .15, .07, M('#d0708d'), Math.cos(a) * .2, .01, -z * Math.sin(a) * .2, 16); } cyl(e, .1, .1, .1, gold, 0, .02, 0, 14);
      mesh(new T.TorusGeometry(.15, .032, 8, 22), gold, d, -s * (W - .32), 1.62, z * .12);
    }
  }
  gate = (k) => { for (const [d, s] of leaves) d.rotation.y = -s * 1.62 * k; };
  const f = '"Gowun Batang","Batang",serif';
  sign(yard, SCHOOL.name, .62, 2.3, -6.1, 2.4, -.2, { vert: 1, bg: '#efe7cf', fg: '#1f2a24', font: f }); sign(yard, '꿈을키우는곳', .5, 2.5, 6.1, 2.4, -.2, { vert: 1, bg: '#6b4a30', fg: '#f7ebcd', font: f });
});
safe('나무', () => {
  const spots = [[-12, -5, 1], [14, -5, 1.02], [-21, -6, 1.1], [24, -7, 1.05], [-33, -9, 1.1], [-50, -18, 1.2], [-52, -29, 1.15], [-53, -40, 1.2], [-58, -50, 1.1], [46, -18, 1.1], [48, -46, 1.2], [-34, -78, 1], [15.5, -80, 1], [54, -62, 1.2], [-62, -60, 1.2], [-37, -86, 1.3], [26, -94, 1.3]];
  const N = 560, o = new T.Object3D(), c = new T.Color(); let im = null;
  if (!toy) {
    const lt = tex(64, 64, (g) => { g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { g.save(); g.translate(12 + R() * 40, 12 + R() * 40); g.rotate(R() * 6); g.beginPath(); g.ellipse(0, 0, 13, 7, 0, 0, 7); g.fill(); g.restore(); } });
    im = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map: lt, alphaTest: .5, side: T.DoubleSide, roughness: 1 }), spots.length * N);
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; yard.add(im);
  }
  spots.forEach(([x, z, s], ti) => {
    const h = 7.4 * s; cyl(yard, .2 * s, .42 * s, h, M(P.trunk), x, h / 2, z, 9);
    for (let b = 0; b < 4; b++) { const a = b * 1.6 + ti; cyl(yard, .06, .15, 3.2, M(P.trunk), x + Math.cos(a) * 1.1, h - .6, z + Math.sin(a) * 1.1, 6).rotation.set(Math.sin(a) * .8, 0, -Math.cos(a) * .8); }
    const bl = [...Array(8)].map((_, i) => { const a = i * 2.4 + ti, d = i ? 1.9 * s : 0; return [Math.cos(a) * d, h + .6 + (i % 3) * 1.35 * s, Math.sin(a) * d, (1.75 + R() * .5) * s]; });
    if (toy) { bl.forEach((b, i) => mesh(new T.SphereGeometry(b[3], 20, 16), M(P.leaf[(ti + (i % 4 === 0 ? 1 : 0)) % 4]), yard, x + b[0], b[1], z + b[2])); return; }
    for (let i = 0; i < N; i++) {
      const b = bl[i % 8], u = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - u * u), r = b[3] * (.72 + R() * .36);
      o.position.set(x + b[0] + q * Math.cos(a) * r, b[1] + u * r * .85, z + b[2] + q * Math.sin(a) * r); o.rotation.set(R() * 6, R() * 6, R() * 6); o.scale.setScalar(.75 + R() * .65); o.updateMatrix();
      im.setMatrixAt(ti * N + i, o.matrix); im.setColorAt(ti * N + i, c.set(P.leaf[(ti + Math.floor(R() * 2.4)) % 4]).offsetHSL(0, 0, u * .07 + (R() - .5) * .05));
    }
  });
});
safe('만국기', () => {
  const p0 = [-9, 17.9, -72], lines = [[p0, [-33, 12, -11]], [p0, [24, 12, -8]], [p0, [-52, 12, -40]], [p0, [46, 12, -19]]], n = 46, cols = ['#d8433b', '#2f63ad', '#f4f0e2', '#efbd3c', '#3c8d5a', '#f4f0e2'], o = new T.Object3D(), c = new T.Color();
  const ft = tex(96, 64, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 96, 64); g.fillStyle = 'rgba(60,60,90,.5)'; g.beginPath(); g.arc(48, 32, 11, 0, 7); g.fill(); });
  const im = new T.InstancedMesh(new T.PlaneGeometry(.78, .54), new T.MeshStandardMaterial({ side: T.DoubleSide, map: ft }), lines.length * n); im.frustumCulled = false; im.castShadow = true; yard.add(im);
  const at = ([p, q], a) => new T.Vector3(p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a - Math.sin(a * Math.PI) * 1.5, p[2] + (q[2] - p[2]) * a);
  lines.forEach((l, i) => { yard.add(new T.Line(new T.BufferGeometry().setFromPoints([...Array(40)].map((_, j) => at(l, j / 39))), new T.LineBasicMaterial({ color: '#6d675c' }))); for (let j = 0; j < n; j++) im.setColorAt(i * n + j, c.set(cols[(j * 5 + i) % 6])); });
  tick.push((t) => { lines.forEach((l, i) => { for (let j = 0; j < n; j++) { const p = at(l, (j + .7) / (n + .4)); o.position.set(p.x, p.y - .3, p.z); o.rotation.set(Math.sin(t * 3 + j) * .35, [.3, -.3, .9, -.9][i], Math.sin(t * 2 + j * 1.7) * .12); o.updateMatrix(); im.setMatrixAt(i * n + j, o.matrix); } }); im.instanceMatrix.needsUpdate = true; });
});
safe('놀이기구', () => {
  const w = M('#f2f0e6'), st = M('#3f7fa8', { roughness: .5 }), yl = M('#e2b33a', { roughness: .5 }), hp = Math.PI / 2;
  const netT = tex(64, 64, (q, W) => { q.strokeStyle = '#fff'; q.lineWidth = 13; q.strokeRect(0, 0, W, W); }); netT.wrapS = netT.wrapT = T.RepeatWrapping;
  const netM = new T.MeshBasicMaterial({ map: netT, transparent: true, side: T.DoubleSide, depthWrite: false });   // 그물
  for (const s of [-1, 1]) {   // 축구 골대
    const g = new T.Group(); g.position.set(-2 + s * 24.5, 0, -31); g.rotation.y = -s * hp; yard.add(g);
    cyl(g, .08, .08, 6.1, w, 0, 2.4, 0, 8).rotation.z = hp; for (const x of [-3, 3]) { cyl(g, .08, .08, 2.4, w, x, 1.2, 0, 8); cyl(g, .05, .05, 2.8, w, x, 1.2, -.75, 6).rotation.x = .56; }
    const net = (pts, uv) => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3)); b.setAttribute('uv', new T.Float32BufferAttribute(uv.flat(), 2)); b.setIndex(pts.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]); b.computeVertexNormals(); const o = mesh(b, netM, g); o.castShadow = false; };
    net([[-3, 2.4, 0], [3, 2.4, 0], [3, 0, -1.5], [-3, 0, -1.5]], [[0, 11], [24, 11], [24, 0], [0, 0]]);
    for (const x of [-3, 3]) net([[x, 2.4, 0], [x, 0, 0], [x, 0, -1.5]], [[0, 10], [0, 0], [6, 0]]);
    cyl(g, .05, .05, 6, w, 0, .05, -1.5, 6).rotation.z = hp;
  }
  for (let i = 0; i < 4; i++) { const h = 1.3 + i * .3, x = -44, z = -14 - i * 2.2; cyl(yard, .06, .06, h, st, x, h / 2, z, 8); cyl(yard, .06, .06, h, st, x, h / 2, z - 2.1, 8); cyl(yard, .04, .04, 2.2, w, x, h, z - 1.05, 8).rotation.x = hp; }   // 철봉
  for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) {   // 정글짐
    cyl(yard, .05, .05, 3, a % 2 ? yl : st, -40 + a, 1.5, -44 + b, 6);
    for (let y = 1; y <= 3; y++) { if (a < 3) cyl(yard, .04, .04, 1, b % 2 ? yl : st, -39.5 + a, y, -44 + b, 6).rotation.z = hp; if (b < 3) cyl(yard, .04, .04, 1, st, -40 + a, y, -43.5 + b, 6).rotation.x = hp; }
  }
  ['#d9544a', '#f2c24a', '#4d93b8', '#5fa466', '#f0efe6'].forEach((c, i) => { for (const s of [-1, 1]) for (let k = 0; k < 2; k++) mesh(new T.TorusGeometry(.52, .19, 10, 22), M(c), yard, s * (9.4 + (i + k * 5) * 1.55), .12, -3.6); });   // 색칠한 타이어
});
safe('동물', () => makeAnimals(yard, tick));

// ---------- 본관 안 복도 ----------
safe('복도', () => {
  const wood = tex(1024, 1024, (g, w) => {
    for (let i = 0; i < 16; i++) {
      g.fillStyle = '#' + new T.Color(toy ? '#d99a5b' : '#a8713f').offsetHSL(0, 0, (R() - .5) * .07).getHexString(); g.fillRect(0, i * 64, w, 62);
      g.fillStyle = 'rgba(50,25,10,.5)'; g.fillRect(0, i * 64 + 62, w, 2); g.fillRect(R() * w, i * 64, 2, 62); g.strokeStyle = 'rgba(70,35,10,.14)';
      for (let k = 0; k < 5; k++) { const y = i * 64 + 8 + R() * 48; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 9, w * .6, y - 9, w, y); g.stroke(); }
    }
  });
  wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(3, 1.4);
  mesh(new T.PlaneGeometry(24, 12), new T.MeshStandardMaterial({ map: wood, roughness: .5 }), hall, 0, 0, 6).rotation.x = -Math.PI / 2;
  const mint = M(toy ? '#8fd0bd' : '#a9c2ae'), cream = M('#f5ecd6'), dk = M('#6a4426');
  box(hall, 24, 4.2, .3, cream, 0, 2.1, -.15); box(hall, 24, 1.15, .06, mint, 0, .575, .03); box(hall, 24, .07, .1, dk, 0, 1.17, .06); box(hall, 24, .16, .09, dk, 0, .08, .06);
  for (const s of [-1, 1]) { box(hall, .3, 4.2, 12, cream, s * 9.4, 2.1, 6); box(hall, .32, 1.15, 12, mint, s * 9.38, .575, 6); }
  box(hall, 24, .2, 12, M('#f3ecda', { emissive: '#f3ecda', emissiveIntensity: .35 }), 0, 4.2, 6);
  const glow = (o) => new T.MeshBasicMaterial(o);
  PLACES.filter((p) => p.where === 'hall').forEach((p, i) => {
    const x = p.tag[0], g = new T.Group(), wd = M(toy ? '#c98047' : '#8a5a34', { roughness: .55 }); g.position.set(x, 0, .05); g.userData.place = p.id; hall.add(g);
    box(g, 3.1, 2.75, .12, dk, 0, 1.37, 0);
    for (const s of [-1, 1]) {   // 나무 미닫이문
      const z = s > 0 ? .06 : 0; box(g, 1.4, 2.5, .1, wd, s * .71, 1.27, .06 + z);
      const w = tex(128, 160, (c) => { const q = c.createLinearGradient(0, 0, 128, 160); q.addColorStop(0, ['#ffe9b0', '#e3f0ea', '#ffd9b8'][i % 3]); q.addColorStop(1, '#c9d6cb'); c.fillStyle = q; c.fillRect(0, 0, 128, 160); c.fillStyle = '#6a4426'; c.fillRect(61, 0, 6, 160); c.fillRect(0, 77, 128, 6); });
      const m = new T.Mesh(new T.PlaneGeometry(1.05, 1.15), glow({ map: w })); m.position.set(s * .71, 1.72, .12 + z); g.add(m); box(g, .09, .3, .05, M('#d9b25a', { metalness: .5, roughness: .4 }), s * .16, 1.02, .14 + z);
    }
    sign(g, p.name, 1.7, .46, 0, 3.05, .16, { bg: '#fbf6e6', fg: '#25382f' });
    box(hall, 2.2, .1, .35, glow({ color: '#fffdf0' }), x, 4.05, 2.6);
    for (const k of [0, 1]) { const q = new T.Mesh(new T.PlaneGeometry(1, 2.1), glow({ color: '#fff0c0', transparent: true, opacity: .2, depthWrite: false })); q.rotation.x = -Math.PI / 2; q.rotation.z = .28; q.position.set(x + k * 1.15 - .4, .015, 3); hall.add(q); }
  });
  for (const x of [-2.6, 2.6]) {   // 게시판과 신발장
    box(hall, 1.7, 1.15, .08, M('#8a5a34'), x, 2.05, .06); box(hall, 1.55, 1, .04, M('#3f7a5a'), x, 2.05, .11);
    for (let i = 0; i < 5; i++) box(hall, .36, .3, .01, M(['#fff8df', '#ffe08a', '#f8c9c0', '#d6e8f2', '#fff8df'][i]), x - .5 + (i % 3) * .48, 2.28 - Math.floor(i / 3) * .45, .14).rotation.z = (R() - .5) * .14;
    box(hall, 1.6, .9, .42, M('#b07a48'), x, .45, .3); for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) box(hall, .34, .34, .04, dk, x - .57 + a * .38, .26 + b * .4, .5);
  }
  for (const x of [-7.9, 7.9]) { cyl(hall, .26, .2, .45, M('#b7603f'), x, .22, .8, 18); for (let i = 0; i < 9; i++) mesh(new T.SphereGeometry(.22, 8, 6), M(P.leaf[i % 4]), hall, x + (R() - .5) * .4, .7 + i * .1, .8 + (R() - .5) * .4).scale.set(.6, 1.5, .6); }
  cyl(hall, .13, .13, .48, M('#c43a30'), -3.62, .26, .4);
});
return { yard, hall, gate, step(t) { for (const f of tick) f(t); } };
};
