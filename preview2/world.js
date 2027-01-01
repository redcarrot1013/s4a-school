// 산 아래 땅 위의 80~90년대 블록 학교. 모두 직접 쌓은 것(남의 그림·모델을 쓰지 않음).
window.makeWorld = (canvas) => {
const T = THREE, U = 0.5; // 블록 한 칸
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; // 그림자는 한 번만 계산 renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(38, 1, 1, 900), world = new T.Group(); scene.add(world);
scene.fog = new T.Fog(0xcfe8f5, 120, 330);
const hemi = new T.HemisphereLight(0xeaf5ff, 0x9a8f78, 1), sun = new T.DirectionalLight(0xfff1d8, 1);
sun.position.set(-34, 60, 30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 10, far: 160 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; scene.add(hemi, sun);

// ── 블록 모으기 (격자 좌표: 한 칸 = U)
const solid = new Map(), glow = new Map(); let owner = '';
// 계절 색: 이름은 ui.js 의 SEASONS 와 같아요. 봄은 원래 색 그대로.
const season = window.SEASON || 'spring';
const paint = (keys, vals) => Object.fromEntries(keys.map((k, i) => [k, vals[i % vals.length]]));
const GRASS = [0x9cc464, 0xa6cb6b, 0x93bb5c], GREEN = [0x4fae4a, 0x62c255, 0x3f9a45], PINK = [0xffc2d6, 0xffadc8, 0xffdbe7], SAND = [0xeccb93, 0xe6c288], OUT = [0x86ad55, 0xb7c95a, 0x9dbb4e, 0xd3c15f, 0x6fa05a, 0x7dac62, 0x5f9267];
const SWAP = {
  spring: {},
  summer: paint(PINK, GREEN),
  autumn: { ...paint(GRASS, [0xb9b862, 0xc4bf6c, 0xada856]), ...paint(GREEN, [0xe8892f, 0xf0b030, 0xc8572c]), ...paint(PINK, [0xd9472f, 0xef7a2f, 0xf2b13a]), ...paint(OUT, [0xa8a452, 0xe0b84a, 0xcfa23f, 0xd98f3a, 0xb08a3a, 0xc2703a, 0x8f8a3e]) },
  winter: { ...paint(GRASS, [0xe9eff3, 0xf3f6f8, 0xdfe8ee]), ...paint(GREEN, [0xd5e2df, 0xeef3f4, 0x7f9a8c]), ...paint(PINK, [0xf2f6f9, 0xd9e4ec, 0xffffff]), ...paint(SAND, [0xece3d3, 0xe4dac8]), ...paint(OUT, [0xdde5ea, 0xd3dbe0, 0xcbd6dc, 0xe6e3d6, 0xc7d5da, 0xd6e1e5, 0xb3c6c9]) }
}[season];
const tint = (c) => SWAP[c] ?? c;
const seed = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
const put = (x, y, z, c, map = solid) => map.set(x + ',' + y + ',' + z, [x, y, z, tint(c), owner]);
const box = (x0, y0, z0, w, h, d, c, map) => { for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) { if (w > 2 && h > 2 && d > 2 && x && y && z && x < w - 1 && y < h - 1 && z < d - 1) continue; put(x0 + x, y0 + y, z0 + z, typeof c === 'function' ? c(x, y, z) : c, map); } };
const RX = 50, RZ = 36;

for (let x = -RX; x <= RX; x++) for (let z = -RZ; z <= RZ; z++) put(x, 0, z, seed(x, 0, z) < .5 ? 0x9cc464 : seed(z, 2, x) < .5 ? 0xa6cb6b : 0x93bb5c);
const inside = (x, z) => solid.has(x + ',0,' + z);

// 운동장: 모래와 흰 트랙
for (let x = -30; x <= 14; x++) for (let z = -2; z <= 28; z++) {
  const a = (x + 8) / 21, b = (z - 13) / 14, r = Math.pow(Math.abs(a), 3.2) + Math.pow(Math.abs(b), 3.2); if (r > 1.16 || !inside(x, z)) continue;
  let c = seed(x, 3, z) < .5 ? 0xeccb93 : 0xe6c288; const q = (k) => Math.pow(Math.abs((x + 8) / (21 - k)), 3.2) + Math.pow(Math.abs((z - 13) / (14 - k)), 3.2);
  for (const k of [1, 4]) if (q(k) > 1 && q(k + 1) <= 1) c = 0xfffaf0;
  put(x, 0, z, c);
}
// 길: 교문 → 운동장 → 본관
for (let z = -8; z <= RZ; z++) for (let x = 15; x <= 20; x++) if (inside(x, z)) put(x, 0, z, (x + z) % 2 ? 0xf3e3c3 : 0xead5ac);
for (let x = -30; x <= 20; x++) for (let z = -8; z <= -4; z++) if (inside(x, z)) put(x, 0, z, (x + z) % 2 ? 0xf3e3c3 : 0xead5ac);

// ── 건물
const windows = (x0, z, y, n, gap, w = 3, h = 3) => { for (let i = 0; i < n; i++) { const x = x0 + i * gap; for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) { solid.delete([x + a, y + b, z].join()); put(x + a, y + b, z, b === h - 1 ? 0xcdeeff : 0x8fd0f5, glow); } box(x - 1, y - 1, z + 1, w + 2, 1, 1, 0xffffff); } };
const roof = (x0, y0, z0, w, d, h, c1, c2) => { for (let k = 0; k < h; k++) box(x0 - 1 + k, y0 + k, z0 - 1 + k * 2, w + 2 - k * 2, 1, Math.max(1, d + 2 - k * 4), k % 2 ? c1 : c2); };

owner = 'main'; // 본관 (3층, 가운데 시계탑)
box(-24, 1, -28, 38, 17, 11, (x, y) => y % 6 === 0 ? 0xfff6e6 : y < 2 ? 0xb9704f : seed(x, y, 7) < .5 ? 0xf6dcb4 : 0xf2d5a8);
for (let f = 0; f < 3; f++) { windows(-22, -18, 3 + f * 5, 3, 5); windows(0, -18, 3 + f * 5, 3, 5); }
roof(-24, 18, -28, 38, 11, 4, 0x3f6fb5, 0x4d82c9);
box(-10, 1, -19, 10, 25, 4, (x, y) => y % 6 === 0 ? 0xfff6e6 : 0xfbe8c8); roof(-10, 26, -19, 10, 4, 3, 0x3f6fb5, 0x4d82c9);
box(-8, 1, -15, 6, 7, 1, 0x8a5636); box(-5, 1, -15, 1, 7, 1, 0x6d4028); box(-11, 8, -16, 12, 1, 3, 0xe4574c); for (const x of [-11, 0]) box(x, 1, -14, 1, 7, 1, 0xffffff);
windows(-8, -16, 11, 1, 5, 6, 4);
for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (x * x + y * y <= 10) put(-5 + x, 21 + y, -15, x * x + y * y > 5 ? 0x2b3a55 : 0xffffff);
for (const x of [-23, -19, -15, 4, 8, 12]) { box(x, 1, -16, 2, 1, 1, 0x4e9a3a); put(x, 2, -16, 0xff8fab); put(x + 1, 2, -16, 0xffd24a); }

owner = 'gym'; // 체육관 (둥근 초록 지붕)
box(23, 1, -24, 20, 10, 16, (x, y) => y < 2 ? 0x8a8f9c : (x % 5 === 0 ? 0xdfe7f2 : 0xf4f7fc));
for (let i = 0; i < 20; i++) { const h = Math.round(Math.sin((i + .5) / 20 * Math.PI) * 6); box(23 + i, 11, -25, 1, h + 1, 18, (x, y) => y === h ? (i % 4 < 2 ? 0x2fae86 : 0x38c196) : 0xe8eef7); }
windows(26, -9, 6, 4, 4, 2, 3); box(30, 1, -9, 6, 5, 1, 0x36597f); box(32, 1, -8, 1, 5, 1, 0x24405f);

owner = 'meal'; // 급식소 (주황 지붕, 굴뚝)
box(-46, 1, -8, 14, 9, 14, (x, y) => y < 2 ? 0x9b6a4d : 0xfff1d6);
roof(-46, 10, -8, 14, 14, 5, 0xf08a3c, 0xff9f4f); box(-43, 11, -4, 3, 7, 3, 0xb0553a); box(-43, 18, -4, 3, 1, 3, 0x6e6a70);
windows(-44, 5, 3, 3, 4, 2, 3); for (let x = -45; x < -33; x++) box(x, 7, 6, 1, 1, 2, x % 2 ? 0xffffff : 0xe4574c);

owner = 'contract'; // 계약 지원실 (보라 지붕)
box(25, 1, 2, 13, 8, 10, (x, y) => y < 2 ? 0x7a6f8f : 0xefe7ff);
roof(25, 9, 2, 13, 10, 4, 0x7b5cc4, 0x8d6fd6); windows(27, 11, 3, 2, 7, 3, 3); box(30, 1, 11, 3, 5, 1, 0x5a4a80); box(29, 6, 11, 5, 2, 1, 0xffd24a);

owner = ''; // 교문
for (const x of [12, 22]) { box(x, 1, 30, 2, 9, 2, 0xd98b6a); box(x - 1, 10, 29, 4, 1, 4, 0xfff6e6); put(x, 11, 30, 0xffe9a8, glow); put(x + 1, 11, 31, 0xffe9a8, glow); }
box(14, 10, 31, 8, 1, 1, 0x2b3a55); for (const x of [12, 22]) for (let i = 1; i <= 6; i++) box(x === 12 ? x - i : x + 1 + i, 1, 31, 1, i % 2 ? 4 : 3, 1, 0x3c4a66);
// 골대
for (const [gx, dir] of [[-28, -1], [12, 1]]) { for (const z of [9, 17]) box(gx, 1, z, 1, 5, 1, 0xffffff); box(gx, 6, 9, 1, 1, 9, 0xffffff); for (const z of [9, 11, 13, 15, 17]) for (let y = 1; y <= 5; y += 2) put(gx + dir * 2, y, z, 0xe9eef5); for (const z of [9, 17]) put(gx + dir, 6, z, 0xffffff); }
// 연못
for (let x = -7; x <= 7; x++) for (let z = -5; z <= 5; z++) { const r = x * x / 49 + z * z / 25; if (r > 1 || !inside(x + 33, z + 22)) continue; put(x + 33, 0, z + 22, seed(x, 8, z) < .2 ? 0x9fe3ff : 0x55bdf0); if (r > .66) put(x + 33, 1, z + 22, seed(x, 9, z) < .5 ? 0xb9bcc4 : 0xd3d6dd); }
// 나무 (벚나무와 초록 나무)
const tree = (x, z, pink, s = 4) => { if (!inside(x, z)) return; box(x, 1, z, 2, 5, 2, 0x8a5c39); for (let a = -s; a <= s; a++) for (let b = -s; b <= s; b++) for (let c = -s; c <= s; c++) { const r = a * a + b * b * 1.5 + c * c; if (r > s * s || r < (s - 2) * (s - 2) || seed(a + x, b, c + z) < .12) continue; const v = seed(c, a, b + x); put(x + a, 8 + b, z + c, pink ? (v < .34 ? 0xffc2d6 : v < .67 ? 0xffadc8 : 0xffdbe7) : (v < .34 ? 0x4fae4a : v < .67 ? 0x62c255 : 0x3f9a45)); } };
for (const [x, z, p, s] of [[-38, -20, 1, 5], [-30, -27, 0, 4], [19, -28, 1, 5], [46, -24, 0, 4], [-24, 29, 0, 3], [-33, 27, 1, 3], [30, -30, 0, 3]]) tree(x, z, p, s);
// 꽃, 가로등, 의자
for (let i = 0; i < 520; i++) { const x = Math.round((seed(i, 1, 2) - .5) * RX * 2), z = Math.round((seed(i, 3, 4) - .5) * RZ * 2), g = solid.get(x + ',0,' + z); if (!g || ![0x8fd35a, 0x9ddc63, 0x83c952].includes(g[3]) || solid.has(x + ',1,' + z)) continue; put(x, 1, z, [0xff7a9c, 0xffd24a, 0xffffff, 0xb28dff, 0x5fae45, 0x5fae45][i % 6]); }
for (const [x, z] of [[22, -4], [22, 10], [13, -10], [-31, -2], [13, 25]]) { box(x, 1, z, 1, 7, 1, 0x35415c); put(x, 8, z, 0xffe9a8, glow); box(x - 1, 9, z - 1, 3, 1, 3, 0x35415c); }
for (const z of [6, 16]) { box(22, 1, z, 2, 1, 5, 0xc98f5a); box(24, 2, z, 1, 2, 5, 0xb57c48); }

// 학교 담장 (교문 자리만 열림)
owner = '';
const wall = (x, z, w, d) => { box(x, 1, z, w, 3, d, (a, b) => b === 2 ? 0x8b8f99 : seed(x + a, b, z) < .5 ? 0xc9c2b4 : 0xbab3a6); };
wall(-RX, -RZ - 1, RX * 2 + 1, 1); wall(-RX - 1, -RZ, 1, RZ * 2 + 1); wall(RX + 1, -RZ, 1, RZ * 2 + 1); wall(-RX, RZ + 1, RX + 4, 1); wall(30, RZ + 1, RX - 29, 1);
// 철봉, 정글짐, 반쯤 묻은 타이어, 수돗가, 아름드리 나무
for (let i = 0; i < 3; i++) { const h = 5 + i * 2, x = -47 + i * 5; for (const a of [x, x + 5]) box(a, 1, 24, 1, h, 1, 0x3f6fb5); box(x, h, 24, 6, 1, 1, 0xd9dde5); }
for (let x = 0; x <= 8; x += 4) for (let z = 0; z <= 8; z += 4) box(41 + x, 1, 14 + z, 1, 9, 1, 0xe4574c); for (const y of [4, 8]) { for (let z = 0; z <= 8; z += 4) box(41, y, 14 + z, 9, 1, 1, 0xffd24a); for (let x = 0; x <= 8; x += 4) box(41 + x, y, 14, 1, 1, 9, 0xffd24a); }
for (let i = 0; i < 7; i++) { const x = -44 + i * 5, c = [0xe4574c, 0x2f6bff, 0xffd24a][i % 3]; box(x, 1, 31, 1, 2, 1, c); box(x + 2, 1, 31, 1, 2, 1, c); box(x, 3, 31, 3, 1, 1, c); }
box(36, 1, 6, 10, 3, 3, 0xbfc4cc); box(36, 4, 6, 10, 1, 3, 0x8f96a3); for (let x = 37; x < 46; x += 2) { box(x, 5, 7, 1, 2, 1, 0xd9dde5); put(x, 6, 8, 0xd9dde5); }

// ── 블록을 한 번에 그리기
const dummy = new T.Object3D(), col = new T.Color(), meshes = [];
function build(map, mat, parent, size = U) {
  const list = [...map.values()].filter(([x, y, z]) => !(map.has((x+1)+','+y+','+z) && map.has((x-1)+','+y+','+z) && map.has(x+','+(y+1)+','+z) && map.has(x+','+y+','+(z+1)) && map.has(x+','+y+','+(z-1)))), m = new T.InstancedMesh(new T.BoxGeometry(size, size, size), mat, list.length);
  list.forEach(([x, y, z, c], i) => { dummy.position.set(x * size, y * size, z * size); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); col.setHex(c); col.offsetHSL(0, 0, (seed(x, z, y) - .5) * .035); m.setColorAt(i, col); });
  m.userData.owners = list.map((v) => v[4]); parent.add(m); return m;
}
const mat = new T.MeshLambertMaterial(), lit = new T.MeshLambertMaterial({ emissive: 0x000000 });
const ground = build(solid, mat, world); ground.castShadow = ground.receiveShadow = true; meshes.push(ground, build(glow, lit, world));

// 학교 밖: 들판, 산, 논, 지붕 낮은 집
const flat = (w, h, d, c, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color: tint(c) })); m.position.set(x, y, z); m.matrixAutoUpdate = false; m.updateMatrix(); m.receiveShadow = true; world.add(m); return m; };
flat(600, 1, 600, 0x86ad55, 0, -.8, 0);
flat(8, .2, 80, 0xd9c49a, 8.7, -.2, 58);
for (let i = 0; i < 24; i++) { const x = -75 + (i % 6) * 13 + (i % 6 > 2 ? 70 : 0), z = -10 + Math.floor(i / 6) * 13; flat(12, .2, 12, [0xb7c95a, 0x9dbb4e, 0xd3c15f][i % 3], x, -.2, z); }
// 둥근 뒷산
const hill = new T.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
for (let i = 0; i < 9; i++) { const h = new T.Mesh(hill, new T.MeshLambertMaterial({ color: tint([0x6fa05a, 0x7dac62, 0x5f9267][i % 3]), flatShading: true })); h.position.set(-112 + i * 28 + seed(i, 2, 2) * 10, -1, -78 - seed(i, 3, 3) * 30 - (i % 3) * 8); h.scale.set(22 + seed(i, 5, 5) * 10, 13 + seed(i, 4, 4) * 13, 16); world.add(h); }
for (const [x, z, c] of [[-40, 25, 0xc4553f], [-33, 31, 0x4a6fa8], [36, 24, 0x5b8c5a], [43, 14, 0xc4553f], [-42, 6, 0x6a6f7d]]) { flat(5, 3, 4, 0xf1e4c8, x, 1.2, z); flat(6, 1, 5, c, x, 3.1, z); flat(4, .9, 3, c, x, 4, z); }
// 건물마다 이름 간판
function nameSign(text, x, y, z, width, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'), tex = new T.CanvasTexture(c);
  const draw = () => { g.fillStyle = color; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fdf8ea'; g.fillRect(10, 10, 492, 108); g.fillStyle = '#1b2a4a'; g.font = '700 ' + (text.length > 4 ? 66 : 78) + 'px P, "Malgun Gothic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68); tex.needsUpdate = true; };
  draw(); document.fonts.ready.then(draw);
  const m = new T.Mesh(new T.PlaneGeometry(width, width / 4), new T.MeshBasicMaterial({ map: tex, fog: false })); m.position.set(x, y, z); world.add(m);
}
nameSign('본 관', -2.75, 5, -6.7, 5.6, '#3f6fb5'); nameSign('체육관', 16.25, 6.7, -3.65, 7, '#2fae86'); nameSign('급식소', -19.75, 4.4, 3.85, 5.8, '#f08a3c'); nameSign('계약 지원실', 15.5, 3.4, 6.35, 5.8, '#7b5cc4');
// 꽃잎(봄)·낙엽(가을), 비·눈
const falling = (geo, color, n, opacity = 1) => { const m = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity }), n); m.frustumCulled = false; world.add(m); return m; };
// 본관 시계: 서울(한국) 시각
const hand = (w, len, color, z) => { const g = new T.BoxGeometry(w, len, .04); g.translate(0, len / 2 - .12, 0); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color, fog: false })); m.position.set(-2.5, 10.5, z); world.add(m); return m; };
const hands = [hand(.17, .8, 0x1b2a4a, -7.2), hand(.11, 1.18, 0x1b2a4a, -7.15), hand(.04, 1.25, 0xe4574c, -7.1)];
const tick = () => { const k = new Date(Date.now() + 9 * 3600000), s = k.getUTCSeconds(), m = k.getUTCMinutes() + s / 60, h = k.getUTCHours() % 12 + m / 60; [h / 12, m / 60, s / 60].forEach((v, i) => { hands[i].rotation.z = -v * Math.PI * 2; }); };
let clockOk = true;
const petals = falling(new T.BoxGeometry(.22, .06, .22), season === 'autumn' ? 0xe07a24 : 0xffb7ce, 50); petals.visible = season === 'spring' || season === 'autumn';
const rain = falling(new T.BoxGeometry(.06, .9, .06), 0x6f93bd, 450, .65), snow = falling(new T.BoxGeometry(.2, .2, .2), 0xffffff, 450); rain.visible = snow.visible = false;
let wet = 0, wantWet = 0;

const cloudMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .92 }), clouds = [];
for (const [x, y, z, s] of [[22, 34, -90, 1.4], [62, 28, -80, 1.2], [-60, 30, -95, 1.5], [-15, 40, -110, 1.2]]) { const g = new T.Group(); for (const [dx, dy, w] of [[0, 0, 11], [2, 1.4, 6], [-3, 1.4, 3], [1, -1.2, 7]]) { const b = new T.Mesh(new T.BoxGeometry(w, 1.4, 3), cloudMat); b.position.set(dx, dy, 0); g.add(b); } g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); clouds.push(g); }

// 동물 친구들 (청팀·백팀 모자)
function animal(kind, team, scale = 1) {
  const C = { 고양이: [0xffb35c, 0xfff0d8], 강아지: [0xc98b55, 0xf7e3c4], 토끼: [0xffffff, 0xffd3df], 곰: [0x9a6a48, 0xe9cfa8] }[kind], m = new Map(), keep = new Map(solid); solid.clear();
  for (const x of [-2, 1]) box(x, 0, -1, 2, 2, 2, C[0]); box(-2, 2, -2, 5, 4, 4, C[0]); box(-1, 2, 2, 3, 3, 1, C[1]); box(-3, 6, -2, 7, 5, 5, C[0]); box(-1, 7, 3, 3, 2, 1, C[1]);
  put(-2, 9, 3, 0x1b2a4a); put(2, 9, 3, 0x1b2a4a); put(0, 8, 4, 0x5a3a34); put(-3, 8, 3, 0xff9bb0); put(3, 8, 3, 0xff9bb0);
  const cap = team === '청' ? 0x2f6bff : 0xffffff; box(-3, 11, -2, 7, 1, 5, cap); box(-2, 12, -1, 5, 1, 3, cap); box(-2, 11, 3, 5, 1, 2, team === '청' ? 0x1e4fd0 : 0xe4574c);
  for (const x of [-3, 2]) { if (kind === '토끼') box(x, 12, -2, 2, 5, 1, C[0]); else if (kind === '강아지') box(x < 0 ? -4 : 4, 8, -1, 1, 4, 2, 0x8a5c39); else box(x, 12, -2, 2, 2, 1, C[0]); }
  box(0, 2, -3, 1, 2, 1, C[0]);
  const g = new T.Group(); build(solid, mat, g, .34 * scale); solid.clear(); for (const [k, v] of keep) solid.set(k, v); world.add(g); return g;
}
const runners = [['고양이', '청', 0], ['토끼', '백', 2.1], ['강아지', '청', 4.2]].map(([k, t, o]) => ({ g: animal(k, t), o }));
for (const [k, t, x, z, r] of [['곰', '백', 10.5, 12.5, -.5], ['토끼', '청', -19.5, 8.5, .6], ['고양이', '백', 1.5, -5.5, .2]]) { const g = animal(k, t, .9); g.position.set(x, .25, z); g.rotation.y = r; }

// 건물마다 이름표 자리와 다가가는 위치
const spots = { home: { at: [0, 3, -2], d: 100, a: .16, h: .27 }, main: { at: [-2.5, 6, -10], d: 52, a: .06, h: .3 }, gym: { at: [16.5, 4.5, -8], d: 40, a: .14, h: .54 }, meal: { at: [-19.5, 4, 0], d: 38, a: -.1, h: .42 }, contract: { at: [15.5, 3, 3.5], d: 34, a: .2, h: .4 } };
const tags = { main: [-2.5, 14.8, -8], gym: [16.5, 11, -8], meal: [-19.5, 10.5, 0], contract: [20.5, 5.6, 4] };

const cam = { x: 0, y: 0, z: 1, d: 103, a: .34, h: .27, lift: .005 }; let goal = { ...spots.home, lift: .005 }, drag = null, turn = 0, night = 0, wantNight = 0;
const ray = new T.Raycaster(), pt = new T.Vector2();
const hit = (e) => { pt.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(pt, camera); const h = ray.intersectObjects(meshes)[0]; return h ? h.object.userData.owners[h.instanceId] : ''; };
const api = { tags, spots, onPick: null, focus(k, lift) { goal = { ...spots[k], lift }; turn = 0; }, night(v) { wantNight = v; }, weather(w) { rain.visible = w === 'rain'; snow.visible = w === 'snow'; wantWet = w === 'clear' ? 0 : 1; },
  screen(p) { const v = new T.Vector3(...p).applyMatrix4(world.matrixWorld).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, frame: null };
canvas.onpointerdown = (e) => { drag = { x: e.clientX, t: turn, moved: 0 }; canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = (e) => { if (drag) { const dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx)); turn = Math.max(-.9, Math.min(.9, drag.t - dx * .005)); } else canvas.classList.toggle('point', !!hit(e)); };
canvas.onpointerup = (e) => { if (drag && drag.moved < 6) { const o = hit(e); if (o) api.onPick?.(o); } drag = null; };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function size() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();
let last = 0;
renderer.setAnimationLoop((ms) => {
  const t = still ? 0 : ms / 1000, dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms;
  const k = still ? 1 : 1 - Math.pow(.004, dt);
  cam.x += (goal.at[0] - cam.x) * k; cam.y += (goal.at[1] - cam.y) * k; cam.z += (goal.at[2] - cam.z) * k; cam.d += (goal.d - cam.d) * k; cam.a += (goal.a + turn + Math.sin(t * .18) * .05 - cam.a) * k; cam.lift += (goal.lift - cam.lift) * k; cam.h += (goal.h - cam.h) * k;
  const fit = Math.max(1, 1.62 / camera.aspect), d = cam.d * fit * .72; // 넓은 화각: 하늘과 산이 보이게
  camera.position.set(cam.x + Math.sin(cam.a) * Math.cos(cam.h) * d, cam.y + Math.sin(cam.h) * d, cam.z + Math.cos(cam.a) * Math.cos(cam.h) * d); camera.lookAt(cam.x, cam.y, cam.z);
  camera.setViewOffset(innerWidth, innerHeight, -56, cam.lift * innerHeight, innerWidth, innerHeight);
  night += (wantNight - night) * k; wet += (wantWet - wet) * k;
  const dusk = Math.max(0, 1 - Math.abs(night - .5) * 2); hemi.intensity = (1.9 - night * 1.25); hemi.color.setRGB(.95 - night * .5 + dusk * .08, .95 - night * .47 - dusk * .1, .96 - night * .16 - dusk * .22); sun.intensity = 1.7 - night * 1.45; sun.color.setRGB(1, .94 - dusk * .3, .85 - dusk * .45); const on = Math.max(0, night - .4) / .6; lit.emissive.setRGB(on * .95, on * .7, on * .25); hemi.intensity *= 1 - wet * .14; sun.intensity *= 1 - wet * .65; cloudMat.opacity = .92 - night * .72; scene.fog.color.setHex(0xcfe8f5).lerp(col.setHex(0xe8a878), dusk).lerp(col.setHex(0x2b3a66), Math.max(0, night * 2 - 1)).lerp(col.setHex(night > .7 ? 0x343d56 : 0xc3ccd4), wet * .8);
  for (const [m, speed, sway] of [[rain, 26, 0], [snow, 3.2, 1]]) { if (!m.visible) continue; for (let i = 0; i < 450; i++) { const o = seed(i, 9, 1) * 30, f = (o + t * speed * (.8 + seed(i, 9, 2) * .4)) % 30; dummy.position.set((seed(i, 9, 3) - .5) * 70 + Math.sin(t + o) * sway, 30 - f, (seed(i, 9, 4) - .5) * 52); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; }
  
  clouds.forEach((c, i) => { c.position.x += still ? 0 : dt * (.4 + i * .1); if (c.position.x > 70) c.position.x = -70; });
  for (let i = 0; i < 50; i++) { const o = seed(i, 4, 4) * 12, v = .5 + seed(i, 4, 3), f = (o + t * v) % 12; dummy.position.set((seed(i, 4, 1) - .5) * 48 + Math.sin(t + o) * 1.2, 12 - f, (seed(i, 4, 2) - .5) * 34 + f * .3); dummy.rotation.set(t + o, t * v, 0); dummy.updateMatrix(); petals.setMatrixAt(i, dummy.matrix); } petals.instanceMatrix.needsUpdate = true;
  for (const r of runners) { const a = t * .45 + r.o, x = Math.cos(a), z = Math.sin(a); r.g.position.set(-4 + Math.sign(x) * Math.pow(Math.abs(x), .62) * 8.4, .25 + Math.abs(Math.sin(t * 7 + r.o)) * .35, 6.5 + Math.sign(z) * Math.pow(Math.abs(z), .62) * 5.4); r.g.rotation.y = Math.atan2(-Math.sin(a) * 8.4, Math.cos(a) * 5.4); }
  if (clockOk) clockOk = window.safe('시계-01', () => (tick(), true), false);
  renderer.render(scene, camera); api.frame?.();
});
return api;
};
