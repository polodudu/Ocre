// Lecture des donnees empaquetees : PNG gris dont les pixels sont des octets
const wait = (ms) => new Promise(r => setTimeout(r, ms));
export const progress = { total: 0, got: 0, cb: null };
export async function bytes(url, size = 0) { // avec progression et reprises
  for (let t = 0; ; t++) {
    let mine = 0;
    try {
      const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url);
      if (!r.body || !r.body.getReader) { const b = new Uint8Array(await r.arrayBuffer()); progress.got += size || b.length; progress.cb && progress.cb(); return b; }
      const rd = r.body.getReader(), parts = []; let n = 0;
      for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; mine += value.length; progress.got += value.length; progress.cb && progress.cb(); }
      const o = new Uint8Array(n); let k = 0; for (const p of parts) { o.set(p, k); k += p.length; } return o;
    } catch (e) { progress.got -= mine; if (t >= 3) throw e; await wait(400 * (t + 1) * (t + 1)); }
  }
}
export async function inflate(u8) {
  if (typeof DecompressionStream !== 'undefined') {
    const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate')); return new Uint8Array(await new Response(s).arrayBuffer());
  }
  return inflateSoft(u8);
}
// Secours pour les tres vieux Safari
export function inflateSoft(src) {
  let p = 2, bit = 0, nb = 0, out = new Uint8Array(src.length * 4), n = 0;
  const need = k => { if (n + k > out.length) { const o = new Uint8Array(Math.max(out.length * 2, n + k)); o.set(out.subarray(0, n)); out = o; } };
  const bits = k => { while (nb < k) { bit |= src[p++] << nb; nb += 8; } const v = bit & ((1 << k) - 1); bit >>>= k; nb -= k; return v; };
  const tree = L => { const c = new Uint16Array(16), of = new Uint16Array(16), s = new Uint16Array(L.length); for (const l of L) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) of[i] = of[i - 1] + c[i - 1]; for (let i = 0; i < L.length; i++) if (L[i]) s[of[L[i]]++] = i; return { c, s }; };
  const sym = t => { let code = 0, first = 0, idx = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.c[l]; if (code - c < first) return t.s[idx + code - first]; idx += c; first = (first + c) << 1; code <<= 1; } throw new Error('inflate'); };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  let last = 0, fl, fd;
  while (!last) {
    last = bits(1); const ty = bits(2);
    if (ty === 0) { bit = nb = 0; const l = src[p] | src[p + 1] << 8; p += 4; need(l); out.set(src.subarray(p, p + l), n); n += l; p += l; continue; }
    let lt, dt;
    if (ty === 1) { if (!fl) { const a = new Uint8Array(288); a.fill(8, 0, 144); a.fill(9, 144, 256); a.fill(7, 256, 280); a.fill(8, 280); fl = tree(a); fd = tree(new Uint8Array(30).fill(5)); } lt = fl; dt = fd; }
    else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = new Uint8Array(19); for (let i = 0; i < hc; i++) cl[ORD[i]] = bits(3); const ct = tree(cl), L = new Uint8Array(hl + hd); let i = 0; while (i < hl + hd) { const s = sym(ct); if (s < 16) L[i++] = s; else { let v = 0, r; if (s === 16) { v = L[i - 1]; r = 3 + bits(2); } else if (s === 17) r = 3 + bits(3); else r = 11 + bits(7); while (r--) L[i++] = v; } } lt = tree(L.subarray(0, hl)); dt = tree(L.subarray(hl)); }
    for (; ;) { const s = sym(lt); if (s === 256) break; if (s < 256) { need(1); out[n++] = s; } else { const l = LB[s - 257] + bits(LX[s - 257]), d = sym(dt), q = DB[d] + bits(DX[d]); need(l); for (let i = 0; i < l; i++, n++) out[n] = out[n - q]; } }
  }
  return out.subarray(0, n);
}
export async function packed(url) { // -> Uint8Array utile
  const b = await bytes(url), dv = new DataView(b.buffer, b.byteOffset); let p = 8, W = 0, H = 0; const idat = [];
  while (p < b.length) { const l = dv.getUint32(p), t = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]); if (t === 'IHDR') { W = dv.getUint32(p + 8); H = dv.getUint32(p + 12); } else if (t === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + l)); p += 12 + l; }
  let z = idat[0]; if (idat.length > 1) { let n = 0; for (const x of idat) n += x.length; z = new Uint8Array(n); n = 0; for (const x of idat) { z.set(x, n); n += x.length; } }
  const raw = await inflate(z), o = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) o.set(raw.subarray(y * (W + 1) + 1, y * (W + 1) + 1 + W), y * W); // filtre 0 partout
  const n = o[0] | o[1] << 8 | o[2] << 16 | o[3] * 16777216; return o.slice(4, 4 + n);
}
export function unpack16(u, N, lo, step) { // predicteur gradient -> Float32Array
  const M = N * N, q = new Uint16Array(M), h = new Float32Array(M);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const z = u[k] << 8 | u[k + M], r = z & 1 ? -((z + 1) >> 1) : z >> 1;
    const p = j ? (i ? q[k - 1] + q[k - N] - q[k - N - 1] : q[k - N]) : (i ? q[k - 1] : 0); q[k] = p + r; h[k] = lo + q[k] * step;
  }
  return h;
}
export async function image(url) { // ImageBitmap brut (sans conversion de couleur)
  const b = await bytes(url), blob = new Blob([b], { type: /png$/.test(url) ? 'image/png' : 'image/jpeg' });
  try { return await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (e) { /* vieux Safari */ }
  const im = new Image(); im.src = URL.createObjectURL(blob); await im.decode(); return im;
}
