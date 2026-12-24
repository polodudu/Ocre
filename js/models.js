// Modeles empaquetes -> tampons graphiques
import { gl, buffer, vao } from './gl.js?v=2fa714e5';
import { packed } from './data.js?v=2fa714e5';
export const M = {};
export async function loadModels(url) {
  const b = await packed(url), dv = new DataView(b.buffer, b.byteOffset, b.byteLength), n = dv.getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), base = 4 + n;
  for (const m of meta) {
    const N = m.nv, src = base + m.v, v = new Uint8Array(N * 16); for (let k = 0; k < 16; k++) for (let i = 0, p = src + k * N, q = k; i < N; i++, p++, q += 16) v[q] = b[p];
    const ix = m.w ? new Uint32Array(m.ni) : new Uint16Array(m.ni); let c = 0; if (m.w) for (let i = 0, p = base + m.i; i < m.ni; i++, p++) { const z = b[p] << 16 | b[p + m.ni] << 8 | b[p + 2 * m.ni]; c += z & 1 ? -((z + 1) >> 1) : z >> 1; ix[i] = c; } else for (let i = 0, p = base + m.i; i < m.ni; i++, p++) { const z = b[p] << 8 | b[p + m.ni]; c = (c + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & 65535; ix[i] = c; }
    m.vb = buffer(v); m.ib = buffer(ix, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER); m.r = Math.hypot(m.s[0], m.s[1], m.s[2]); M[m.n] = m;
    if (m.cpu) { m.pos = new Int16Array(v.buffer).slice(); m.idx = ix; }
  }
  return meta;
}
const VA = () => [[0, 3, gl.SHORT, 1, 16, 0], [1, 2, gl.UNSIGNED_BYTE, 0, 16, 6], [2, 3, gl.BYTE, 1, 16, 8], [3, 1, gl.UNSIGNED_BYTE, 1, 16, 11], [4, 2, gl.SHORT, 0, 16, 12]];
export function instVao(m, ib) { return vao([[m.vb, VA()], [ib, [[5, 4, gl.FLOAT, 0, 32, 0, 1], [6, 4, gl.FLOAT, 0, 32, 16, 1]]]], m.ib); }
export function plainVao(m) { return m.va || (m.va = vao([[m.vb, VA()]], m.ib)); }
export const VIN = `layout(location=0) in vec3 aPos;layout(location=1) in vec2 aMA;layout(location=2) in vec3 aNor;layout(location=3) in float aEx;layout(location=4) in vec2 aUV;uniform vec3 uS,uO;uniform float uUK;
`;
