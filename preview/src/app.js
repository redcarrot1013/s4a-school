// 걷기(화면 이동), 누르기, 게시판 창
(async function () {
window.__started = true;
const T = THREE, q = new URLSearchParams(location.search), key = LOOKS[q.get('look')] ? q.get('look') : 'film', look = LOOKS[key];
const $ = (s) => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;   // calm: 움직임 줄이기가 켜진 컴퓨터 → 장면은 똑같이 움직이되 걸음 흔들림만 빼요
document.body.className = key;
document.querySelectorAll('#looks a').forEach((a) => { if (a.dataset.look === key) a.setAttribute('aria-current', 'page'); });
const toast = (m) => { const e = $('#toast'); e.textContent = m; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { e.hidden = true; }, 6000); };
const words = PLACES.map((p) => p.name).join('') + SCHOOL.name + SCHOOL.motto.join('') + '체 육 관 급 식 소 꿈을키우는곳';   // 간판에 쓰는 글자
// 간판 글씨체를 기다리되, 인터넷이 느리면 기본 글씨로 시작
await Promise.race([Promise.allSettled([document.fonts.load('20px "Black Han Sans"', words), document.fonts.load('700 20px "Gowun Batang"', words)]), new Promise((r) => setTimeout(r, 2500))]);

let renderer = null, world = { step() {}, gate() {}, yard: new T.Group(), hall: new T.Group() }, rt, post, quad, pcam;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .3, 900);
let slow = 0;   // 0 보통, 1·2 가벼운 그림, 3 사진
// 입체 화면이 안 되거나 너무 느린 컴퓨터: 같은 자리에서 찍어 둔 사진으로 보여 줘요. 누르기와 게시판은 그대로 돼요
function photo(code) {
  if (slow === 3) return; slow = 3; renderer = null; const im = document.createElement('div'); im.id = 'photo'; $('#view').before(im); $('#view').style.opacity = 0; scenery();
  toast('이 컴퓨터에 맞춰 사진 화면으로 보여 드려요. 게시판은 그대로 쓸 수 있어요. (' + code + ')');
}
function scenery() { const im = $('#photo'); if (im) im.style.backgroundImage = `url(lib/photo/${at}.jpg)`; }
try { if (q.get('photo')) throw Error('사진 화면 점검'); renderer = new T.WebGLRenderer({ canvas: $('#view'), powerPreference: 'high-performance' }); } catch (e) { console.warn(e); }
if (renderer) {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; scene.fog = new T.Fog(...look.fog);
  const sun = new T.DirectionalLight(...look.sun); sun.position.set(-55, 62, 38); sun.target.position.set(0, 0, -38); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 62, bottom: -62, near: 1, far: 230 }); sun.shadow.normalBias = .06; scene.add(sun, sun.target, new T.HemisphereLight(...look.hemi));
  world = buildWorld(scene, look, (c) => toast('일부 그림을 못 그렸어요. (' + c + ')'));
  rt = new T.WebGLRenderTarget(4, 4, { samples: 4, type: renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float') ? T.HalfFloatType : T.UnsignedByteType, depthTexture: new T.DepthTexture(4, 4) });
  post = new T.ShaderMaterial({ uniforms: { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, px: { value: new T.Vector2() }, time: { value: 0 }, near: { value: cam.near }, far: { value: cam.far } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: look.frag, depthTest: false });
  quad = new T.Scene(); quad.add(new T.Mesh(new T.PlaneGeometry(2, 2), post)); pcam = new T.Camera();
}

const V = (a) => new T.Vector3(...a);
const views = { gate: { pos: [0, 1.7, innerWidth < innerHeight * .8 ? 9 : 7], look: [0, 6.2, -60] }, yard: { pos: [0, 3.7, -2.5], look: [-1, 5.2, -60] }, hall: { pos: [0, 1.75, 8.6], look: [0, 1.95, 0] } };
let at = 'gate', open = null, pos = V(views.gate.pos), tgt = V(views.gate.look), anim = null, yaw = 0, pitch = 0, yawT = 0, pitchT = 0;

const tags = PLACES.map((p) => {
  const make = (box, cls) => { const b = document.createElement('button'); b.className = cls; b.textContent = p.name; b.onclick = () => go(p); $(box).append(b); return b; };
  const b = make('#tags', 'tag'); make('#quick', ''); b.hidden = true; b.onmouseenter = () => hover(p.id); b.onmouseleave = () => hover(null); return { p, b };
});
function hover(id) { for (const t of tags) t.b.classList.toggle('on', t.p.id === id); $('#view').style.cursor = id ? 'pointer' : ''; }
let doorT = 0, door = 0, doorAt = 0;   // 교문: 0 닫힘, 1 열림 (doorT 는 가려는 쪽)
function swing(k, now) { doorT = k; if (now) { door = k; world.gate(k); } doorAt = performance.now(); }
function fly(p, l, ms, done, wait = 0) {
  yawT = pitchT = 0;
  if (!ms) { pos.copy(V(p)); tgt.copy(V(l)); yaw = pitch = 0; anim = null; if (done) done(); return; }
  anim = { p0: pos.clone(), l0: tgt.clone(), p1: V(p), l1: V(l), t0: performance.now() + wait, ms, done };
}
function ui() {
  $('#back').hidden = at === 'gate'; $('#back').textContent = open ? '← 뒤로' : at === 'hall' ? '← 운동장으로' : '← 교문 밖으로';
  $('#start').hidden = at !== 'gate'; $('#quick').hidden = at === 'gate'; $('#where').textContent = { gate: '교문 앞', yard: '운동장', hall: '본관 1층' }[at];
}
function enter(w) { at = w; scenery(); world.hall.visible = w === 'hall'; world.yard.visible = w !== 'hall'; }
function to(w, ms = 1700) {
  const cut = (at === 'hall') !== (w === 'hall'), opening = ms && at === 'gate' && w === 'yard';
  if (w !== 'gate') swing(1, !ms);   // 들어갈 때는 열고, 나오면 닫아요
  const set = () => { enter(w); if (cut) { pos = V(views[w].pos); tgt = V(views[w].look); if (w === 'hall') pos.z += 2.2; } ui(); fly(views[w].pos, views[w].look, ms, w === 'gate' ? () => swing(0, !ms) : null, opening ? 1500 : 0); };
  if (!cut || !ms) return set();
  anim = null; $('#fade').classList.add('on'); setTimeout(() => { set(); $('#fade').classList.remove('on'); }, 380);
}
function go(p, ms = 1700) {
  close(); swing(1, !ms);
  if (p.enter) { if (at === 'hall') { ui(); fly(views.hall.pos, views.hall.look, ms); return; } at = 'yard'; ui(); fly(p.cam, p.look, ms, () => to(p.enter, ms && 1100)); return; }
  if ((p.where === 'hall') !== (at === 'hall')) to(p.where, 0);
  at = p.where; open = p; ui(); fly(p.cam, p.look, ms, () => { if (open === p) board(p); });
}
function board(p) {
  const b = p.board; $('#bt').textContent = b.title;
  const rows = (k) => $('#brows').replaceChildren(...b.rows.slice(k).concat(b.rows.slice(0, k)).map((r) => { const l = document.createElement('li'); r.forEach((c, i) => { const s = document.createElement(['b', 'span', 'time'][i]); s.textContent = c; l.append(s); }); return l; }));
  const show = (i) => {   // 프로그램이 달린 탭이면 글 대신 여는 단추
    const a = (b.apps || {})[b.tabs[i]]; if (!a) return rows(i);
    const l = document.createElement('li'), t = document.createElement('p'), g = document.createElement('a'); l.className = 'app'; t.textContent = a.text;
    g.href = location.protocol === 'file:' ? a.local : a.url; g.textContent = a.button; l.append(t, g);
    $('#brows').replaceChildren(l);
  };
  $('#btabs').replaceChildren(...b.tabs.map((t, i) => { const x = document.createElement('button'); x.textContent = t; x.setAttribute('aria-pressed', i === 0); x.onclick = () => { [...$('#btabs').children].forEach((c) => c.setAttribute('aria-pressed', c === x)); show(i); }; return x; }));
  rows(0); $('#board').hidden = false; $('#bx').focus({ preventScroll: true });
}
function close() { $('#board').hidden = true; open = null; }
function back() { if (open) { close(); ui(); fly(views[at].pos, views[at].look, 1100); } else to(at === 'hall' ? 'yard' : 'gate'); }
$('#start').onclick = () => to('yard', 2600); $('#back').onclick = back; $('#bx').onclick = back;
addEventListener('keydown', (e) => { if (e.key === 'Escape' && at !== 'gate') back(); });

// 건물 누르기, 끌어서 둘러보기
const ray = new T.Raycaster(), m = new T.Vector2(), cv = $('#view');
function hit(e) {
  if (!renderer) return null;
  m.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(m, cam);
  for (const h of ray.intersectObject(at === 'hall' ? world.hall : world.yard, true)) { if (!h.object.isMesh || h.object.isInstancedMesh) continue; let o = h.object; while (o && !o.userData.place) o = o.parent; return o ? PLACES.find((p) => p.id === o.userData.place) : null; }
  return null;
}
let down = null, last = 0;
cv.onpointerdown = (e) => { down = { x: e.clientX, y: e.clientY, yaw: yawT, pitch: pitchT, mv: false }; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = (e) => {
  if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 6) down.mv = true; if (down.mv) { yawT = Math.max(-.75, Math.min(.75, down.yaw + dx * .0022)); pitchT = Math.max(-.2, Math.min(.3, down.pitch + dy * .0016)); } }
  else if (at !== 'gate' && !open && !anim && performance.now() - last > 60) { last = performance.now(); const p = hit(e); hover(p && p.id); }
};
cv.onpointerup = (e) => { const d = down; down = null; if (!d || d.mv || open || anim) return; if (at === 'gate') return to('yard', 2600); const p = hit(e); if (p) go(p); };
cv.onpointercancel = () => { down = null; };

function size() {
  const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.fov = Math.min(78, Math.max(46, 2 * Math.atan(Math.tan(41 * Math.PI / 180) / cam.aspect) * 180 / Math.PI)); cam.updateProjectionMatrix();
  if (!renderer) return; const r = Math.min(devicePixelRatio || 1, [1.5, 1, .6][slow]); renderer.setPixelRatio(r); renderer.setSize(w, h, false); rt.setSize(Math.floor(w * r), Math.floor(h * r)); post.uniforms.px.value.set(1 / w, 1 / h);
}
addEventListener('resize', size); size();

// 그림이 느리면 한 단계씩 가볍게, 그래도 느리면 사진으로
let t0 = 0, n = 0, rest = 0;
function pace(now) {
  if (document.hidden || !t0) { t0 = now; n = 0; return; }
  n++; if (now - t0 < 2500) return;
  const ms = (now - t0) / n; t0 = now; n = 0; window.__ms = ms; if (++rest < 2) return;   // 처음 한 번은 준비 시간이라 세지 않아요
  if (ms < (slow ? 90 : 60)) return;
  if (ms > 450) photo('화면-05'); else if (slow < 2) { slow++; rest = 0; renderer.shadowMap.autoUpdate = false; if (slow === 1) { rt.samples = 0; rt.dispose(); } size(); } else if (ms > 200) photo('화면-05');
}
document.addEventListener('visibilitychange', () => { t0 = 0; });
$('#view').addEventListener('webglcontextlost', (e) => { e.preventDefault(); photo('화면-06'); });

const v = new T.Vector3(), eu = new T.Euler(0, 0, 0, 'YXZ');
function frame(now) {
  const t = now / 1000;
  if (anim) {
    const a = anim, k = Math.min(1, Math.max(0, (now - a.t0) / a.ms)), s = k * k * (3 - 2 * k); pos.lerpVectors(a.p0, a.p1, s); tgt.lerpVectors(a.l0, a.l1, s);
    if (k < 1) pos.y += calm ? 0 : Math.sin(k * a.ms / 1000 * 8) * .05 * Math.sin(k * Math.PI); else { anim = null; if (a.done) a.done(); }
  }
  if (door !== doorT) { const st = Math.min(.1, (now - doorAt) / 1000); doorAt = now; door = doorT ? Math.min(1, door + st / 2.2) : Math.max(0, door - st / 1.6); world.gate(door * door * (3 - 2 * door)); }
  yaw += (yawT - yaw) * .14; pitch += (pitchT - pitch) * .14;
  const ox = at === 'hall' ? 1000 : 0; cam.position.copy(pos); cam.position.x += ox; v.copy(tgt); v.x += ox; cam.lookAt(v); eu.setFromQuaternion(cam.quaternion, 'YXZ'); eu.y += yaw; eu.x += pitch; cam.quaternion.setFromEuler(eu); cam.updateMatrixWorld();
  for (const { p, b } of tags) {
    v.set(p.tag[0] + (p.where === 'hall' ? 1000 : 0), p.tag[1], p.tag[2]).project(cam); const show = p.where === at && !open && !anim && v.z < 1 && Math.abs(v.x) < 1.02; b.hidden = !show;
    if (show) { const hw = b.offsetWidth / 2 + 8, x = Math.max(hw, Math.min(innerWidth - hw, (v.x + 1) / 2 * innerWidth)); b.style.transform = `translate(${x}px,${Math.max(130, (1 - v.y) / 2 * innerHeight - 14)}px) translate(-50%,-100%)`; }
  }
  if (renderer) try { pace(now); if (slow === 1 || slow === 2) renderer.shadowMap.needsUpdate = (window.__frames || 0) % 8 === 0; if (renderer) { world.step(t); post.uniforms.time.value = t; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(quad, pcam); } } catch (e) { console.warn(e); photo('화면-04'); }
  window.__frames = (window.__frames || 0) + 1; requestAnimationFrame(frame);
}
$('#view').style.cursor = 'pointer';
if (!renderer) photo('화면-01');
ui(); const w = q.get('at'), wp = PLACES.find((x) => x.id === w); const spot = (q.get('cam') || '').split(',').map(Number);   // ?cam=x,y,z,보는x,y,z : 점검용
if (spot.length === 6) { to('yard', 0); fly(spot.slice(0, 3), spot.slice(3), 0); } else if (w === 'yard' || w === 'hall') to(w, 0); else if (wp) go(wp, 0);   // 주소로 바로 보기
window.__state = () => ({ at, open: open && open.id, anim: !!anim, door, board: !$('#board').hidden, toast: !$('#toast').hidden, slow });
requestAnimationFrame(frame);
})();
