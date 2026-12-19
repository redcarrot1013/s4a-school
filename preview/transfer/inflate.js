// 압축 풀기(DEFLATE). 브라우저의 새 기능에 기대지 않아서 오래된 크롬·엣지·사파리에서도 됩니다.
window.INFLATE = (() => {
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], bad = () => { throw Error('압축 자료가 깨졌어요'); };
  function tree(lens) {
    const count = new Uint16Array(16), at = new Uint16Array(16), sym = new Uint16Array(lens.length);
    for (const l of lens) count[l]++; count[0] = 0;
    for (let i = 1; i < 16; i++) at[i] = at[i - 1] + count[i - 1];
    lens.forEach((l, s) => { if (l) sym[at[l]++] = s; });
    return { count, sym };
  }
  const fixedL = tree(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)), fixedD = tree(Array(30).fill(5));
  return (src) => {   // src: 압축된 바이트 → 풀린 바이트
    let out = new Uint8Array(Math.max(1024, src.length * 4)), n = 0, p = 0, hold = 0, have = 0, end = 0;
    const need = (k) => { if (n + k > out.length) { const b = new Uint8Array(Math.max(out.length * 2, n + k)); b.set(out.subarray(0, n)); out = b; } };
    const bits = (k) => { while (have < k) { if (p >= src.length) bad(); hold |= src[p++] << have; have += 8; } const v = hold & ((1 << k) - 1); hold >>>= k; have -= k; return v; };
    const code = (t) => { let c = 0, first = 0, i = 0; for (let l = 1; l < 16; l++) { c |= bits(1); const k = t.count[l]; if (c - k < first) return t.sym[i + c - first]; i += k; first = (first + k) << 1; c <<= 1; } return bad(); };
    while (!end) {
      end = bits(1); const type = bits(2);
      if (type === 0) { hold = have = 0; const k = src[p] | src[p + 1] << 8; p += 4; if (p + k > src.length) bad(); need(k); out.set(src.subarray(p, p + k), n); n += k; p += k; continue; }
      if (type === 3) bad();
      let L = fixedL, Dt = fixedD;
      if (type === 2) {
        const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = Array(19).fill(0); for (let i = 0; i < nc; i++) cl[ORDER[i]] = bits(3);
        const ct = tree(cl), lens = [];
        while (lens.length < nl + nd) { const s = code(ct); if (s < 16) lens.push(s); else { const v = s === 16 ? lens[lens.length - 1] : 0; for (let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); k--;) lens.push(v); } }
        L = tree(lens.slice(0, nl)); Dt = tree(lens.slice(nl, nl + nd));
      }
      for (let s; (s = code(L)) !== 256;) {
        if (s < 256) { need(1); out[n++] = s; continue; }
        const k = LB[s - 257] + bits(LX[s - 257]), d = code(Dt), back = DB[d] + bits(DX[d]); if (back > n) bad(); need(k);
        for (let i = 0; i < k; i++, n++) out[n] = out[n - back];
      }
    }
    return out.slice(0, n);
  };
})();
