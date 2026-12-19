// 털이 부숭부숭한 동물 친구들 (청팀·백팀 모자)
// makeAnimals({ add, M, box... }) 대신 필요한 것만 받아요: parent(어디에 놓을지), tick(움직임 목록)
window.makeAnimals = function (parent, tick) {
const T = THREE, LAYERS = 13, noRay = () => {};

// ---------- 털: 얇은 껍질을 여러 겹 겹치고, 바깥으로 갈수록 성기게 ----------
const furGeo = (src) => {
  const n = src.attributes.position.count, P = [], N = [], L = [], I = [], idx = src.index.array;
  for (let k = 1; k <= LAYERS; k++) { for (const v of src.attributes.position.array) P.push(v); for (const v of src.attributes.normal.array) N.push(v); for (let i = 0; i < n; i++) L.push(k / LAYERS); for (const i of idx) I.push(i + (k - 1) * n); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aL', new T.Float32BufferAttribute(L, 1)); g.setIndex(I);
  src.computeBoundingSphere(); g.boundingSphere = src.boundingSphere.clone(); g.boundingSphere.radius += .2; return g;
};
const mats = {};
const furMat = (color, len) => mats[color + len] || (mats[color + len] = (() => {
  const m = new T.MeshStandardMaterial({ color, roughness: 1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uLen = { value: len };
    s.vertexShader = 'attribute float aL; uniform float uLen; varying float vL; varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal*aL*uLen; transformed.y -= aL*aL*uLen*.45; transformed.x += sin(position.y*23.+position.z*17.)*aL*aL*uLen*.3; vL=aL; vP=position;');
    s.fragmentShader = 'varying float vL; varying vec3 vP;\nfloat fh(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 fq=vP*34.; vec3 fc=floor(fq); float fr=length(fract(fq)-.5); float fv=fh(fc);
      if(fv<vL*.86 || fr>.8*(1.-vL*.62)) discard;
      diffuseColor.rgb*=mix(.6,1.16,vL)*(.86+.28*fh(fc+7.));`);
  };
  return m;
})());
const cores = {}, core = (c) => cores[c] || (cores[c] = new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(.62), roughness: 1 }));
const solid = (c, r = .6) => new T.MeshStandardMaterial({ color: c, roughness: r });
const geos = {}, ball = (x, y, z, fine) => { const k = [x, y, z, fine].join(); return geos[k] || (geos[k] = (() => { const g = new T.SphereGeometry(1, fine ? 26 : 16, fine ? 20 : 12); g.scale(x, y, z); return { g, f: furGeo(g) }; })()); };
const put = (p, o, x, y, z, shadow) => { o.position.set(x, y, z); o.raycast = noRay; o.castShadow = !!shadow; o.receiveShadow = true; p.add(o); return o; };
function fur(p, color, r, pos, len = .085, rot) {
  const b = ball(...r, r[0] > .2), o = new T.Group(); o.position.set(...pos); if (rot) o.rotation.set(...rot); p.add(o);
  put(o, new T.Mesh(b.g, core(color)), 0, 0, 0, true); put(o, new T.Mesh(b.f, furMat(color, len)), 0, 0, 0); return o;
}

// ---------- 동물 종류 ----------
const KIND = {
  rabbit: { c: '#f3ece0', belly: '#fffaf2', muz: '#fffaf2', limb: '#f3ece0', ear: 'long', tail: 'puff' },
  bear: { c: '#9c6337', belly: '#d9ab77', muz: '#e3bd90', limb: '#87522c', ear: 'round', tail: 'puff' },
  dog: { c: '#e2b273', belly: '#fff0d8', muz: '#fff0d8', limb: '#e2b273', ear: 'flop', tail: 'curl', earC: '#a86f3c' },
  cat: { c: '#a8a39c', belly: '#f4f0e8', muz: '#f4f0e8', limb: '#948f88', ear: 'point', tail: 'long' },
  fox: { c: '#dd7a35', belly: '#fff3e2', muz: '#fff3e2', limb: '#70402a', ear: 'point', tail: 'bush' },
  panda: { c: '#f6f1e8', belly: '#f6f1e8', muz: '#f6f1e8', limb: '#3b3735', ear: 'round', tail: 'puff', earC: '#3b3735', patch: '#3b3735' }
};
const dark = solid('#1d1714', .25), shine = new T.MeshBasicMaterial({ color: '#fff' }), pink = solid('#f09c98'), teamMat = { blue: solid('#2456b0', .7), white: solid('#fbfaf4', .7) }, trim = { blue: solid('#fbfaf4'), white: solid('#c9c6bb') };
function animal(kind, team) {
  const K = KIND[kind], g = new T.Group(); g.scale.setScalar(1.32); parent.add(g);
  fur(g, K.c, [.27, .31, .24], [0, .62, 0]); fur(g, K.belly, [.17, .21, .08], [0, .6, .2], .06);
  const head = new T.Group(); head.position.set(0, 1.13, .02); g.add(head);
  fur(head, K.c, [.33, .29, .28], [0, 0, 0]);
  for (const s of [-1, 1]) {
    fur(head, K.muz, [.095, .08, .07], [s * .075, -.085, .28], .04);
    if (K.patch) fur(head, K.patch, [.085, .1, .04], [s * .145, .035, .275], .03);
    put(head, new T.Mesh(ball(.047, .058, .036).g, dark), s * .14, .04, .345); put(head, new T.Mesh(ball(.016, .016, .01).g, shine), s * .14 + .014, .062, .38); put(head, new T.Mesh(ball(.045, .028, .02).g, pink), s * .225, -.06, .3);
    const ec = K.earC || K.c;
    if (K.ear === 'long') { fur(head, ec, [.07, .25, .05], [s * .2, .42, -.02], .05, [0, 0, -s * .22]); put(head, new T.Mesh(ball(.034, .17, .02).g, pink), s * .2, .42, .065).rotation.z = -s * .22; }
    if (K.ear === 'round') fur(head, ec, [.1, .1, .06], [s * .275, .235, -.02], .05);
    if (K.ear === 'flop') fur(head, ec, [.075, .18, .06], [s * .36, .03, .02], .06, [0, 0, s * .22]);
    if (K.ear === 'point') { const e = new T.ConeGeometry(.1, .24, 14, 3), o = new T.Group(); o.position.set(s * .25, .28, 0); o.rotation.z = -s * .42; head.add(o); put(o, new T.Mesh(e, core(ec)), 0, 0, 0, true); put(o, new T.Mesh(furGeo(e), furMat(ec, .04)), 0, 0, 0); put(o, new T.Mesh(new T.ConeGeometry(.055, .15, 10), pink), 0, -.02, .065); }
  }
  put(head, new T.Mesh(ball(.042, .03, .028).g, dark), 0, -.04, .375);
  // 팀 모자: 챙이 달린 체육 모자
  put(head, new T.Mesh(new T.SphereGeometry(.335, 26, 12, 0, 7, 0, 1.12), teamMat[team]), 0, .055, -.01, true);
  const brim = put(head, new T.Mesh(new T.CylinderGeometry(.2, .2, .022, 24), teamMat[team]), 0, .205, .29, true); brim.scale.z = .75; brim.rotation.x = .2;
  const band = put(head, new T.Mesh(new T.TorusGeometry(.306, .014, 6, 32), trim[team]), 0, .2, -.01); band.rotation.x = Math.PI / 2; put(head, new T.Mesh(ball(.03, .02, .03).g, trim[team]), 0, .395, -.01);
  // 꼬리
  if (K.tail === 'puff') fur(g, K.belly, [.09, .09, .09], [0, .48, -.27], .07);
  if (K.tail === 'bush') { fur(g, K.c, [.11, .12, .26], [0, .58, -.42], .1, [.5, 0, 0]); fur(g, K.belly, [.07, .07, .09], [0, .71, -.65], .07); }
  if (K.tail === 'curl') fur(g, K.c, [.07, .14, .07], [0, .78, -.28], .08, [.5, 0, 0]);
  if (K.tail === 'long') fur(g, K.c, [.05, .27, .05], [0, .78, -.33], .05, [-.35, 0, 0]);
  const limb = (x, y, r, rot) => { const p = new T.Group(); p.position.set(x, y, 0); if (rot) p.rotation.z = rot; g.add(p); fur(p, K.limb, r, [0, -r[1] * .85, 0], .05); return p; };
  const l = [-1, 1].map((s) => limb(s * .135, .36, [.09, .17, .1])), a = [-1, 1].map((s) => limb(s * .27, .8, [.07, .17, .075], s * .45));
  return { g, head, l, a };
}

// ---------- 트랙을 달리는 친구들 ----------
const S = 17, cx = -2, cz = -31, names = Object.keys(KIND);
names.forEach((n, i) => {
  const d = animal(n, i % 2 ? 'white' : 'blue'), r = 16 + (i % 3) * 1.75, arc = Math.PI * r, len = 4 * S + 2 * arc;
  tick.push((t) => {
    let p = (t * 3.2 + i * len / 6 + 12) % len, x, z, a;
    if (p < 2 * S) { x = S - p; z = r; a = -Math.PI / 2; }
    else if ((p -= 2 * S) < arc) { const q = p / r; x = -S - Math.sin(q) * r; z = Math.cos(q) * r; a = -Math.PI / 2 - q; }
    else if ((p -= arc) < 2 * S) { x = -S + p; z = -r; a = Math.PI / 2; }
    else { const q = (p - 2 * S) / r; x = S + Math.sin(q) * r; z = -Math.cos(q) * r; a = Math.PI / 2 - q; }
    const s = Math.sin((t + i) * 8); d.l[0].rotation.x = s * .9; d.l[1].rotation.x = -s * .9; d.a[0].rotation.x = -s * .9; d.a[1].rotation.x = s * .9; d.head.rotation.z = s * .05;
    d.g.position.set(cx + x, Math.abs(s) * .13, cz + z); d.g.rotation.y = a;
  });
});
// ---------- 반겨 주는 친구들 ----------
[['bear', 'blue', -10.2, -24.5, .42, 1], ['rabbit', 'white', -7.6, -24, .3, 0], ['dog', 'white', 7.2, -17.2, -.35, 1], ['cat', 'blue', 9.2, -17.6, -.45, 0], ['panda', 'white', 15, -56, .2, 1], ['fox', 'blue', 17.2, -55.5, -.5, 0], ['rabbit', 'blue', -27, -57, .5, 1]].forEach(([k, team, x, z, ry, wave], i) => {
  const d = animal(k, team); d.g.position.set(x, 0, z); d.g.rotation.y = ry;
  tick.push((t) => { const b = Math.sin(t * 3 + i * 1.3); d.g.position.y = Math.max(0, Math.sin(t * 5 + i * 2)) * .07; d.head.rotation.z = b * .09; if (wave) { d.a[1].rotation.z = 2.35 + Math.sin(t * 7 + i) * .3; } else d.a[0].rotation.x = b * .35; });
});
};
