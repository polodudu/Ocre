// Petites maths 3D (matrices colonne, comme WebGL)
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(b, a, Math.exp(-k * dt));
export const TAU = Math.PI * 2;
export const len = v => Math.hypot(v[0], v[1], v[2]);
export const norm = v => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const mat = () => new Float32Array(16);
export function ident(o) { o.fill(0); o[0] = o[5] = o[10] = o[15] = 1; return o; }
export function mul(o, a, b) {
  for (let c = 0; c < 4; c++) {
    const x = b[c * 4], y = b[c * 4 + 1], z = b[c * 4 + 2], w = b[c * 4 + 3];
    for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * x + a[4 + r] * y + a[8 + r] * z + a[12 + r] * w;
  }
  return o;
}
export function persp(o, fovy, asp, n, f) {
  o.fill(0); const t = 1 / Math.tan(fovy / 2);
  o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o;
}
export function ortho(o, l, r, b, t, n, f) {
  o.fill(0); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = 2 / (n - f);
  o[12] = (l + r) / (l - r); o[13] = (b + t) / (b - t); o[14] = (n + f) / (n - f); o[15] = 1; return o;
}
// base orthonormee droite/haut/-avant + position -> vue
export function viewFrom(o, r, u, b, p) {
  o[0] = r[0]; o[4] = r[1]; o[8] = r[2]; o[1] = u[0]; o[5] = u[1]; o[9] = u[2]; o[2] = b[0]; o[6] = b[1]; o[10] = b[2];
  o[3] = o[7] = o[11] = 0; o[15] = 1;
  o[12] = -dot(r, p); o[13] = -dot(u, p); o[14] = -dot(b, p); return o;
}
export function lookAt(o, eye, tgt, up = [0, 1, 0]) {
  const b = norm([eye[0] - tgt[0], eye[1] - tgt[1], eye[2] - tgt[2]]), r = norm(cross(up, b)), u = cross(b, r);
  return viewFrom(o, r, u, b, eye);
}
export function invert(o, m) {
  const a = m, b0 = a[0] * a[5] - a[1] * a[4], b1 = a[0] * a[6] - a[2] * a[4], b2 = a[0] * a[7] - a[3] * a[4], b3 = a[1] * a[6] - a[2] * a[5],
    b4 = a[1] * a[7] - a[3] * a[5], b5 = a[2] * a[7] - a[3] * a[6], b6 = a[8] * a[13] - a[9] * a[12], b7 = a[8] * a[14] - a[10] * a[12],
    b8 = a[8] * a[15] - a[11] * a[12], b9 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
  let d = b0 * b11 - b1 * b10 + b2 * b9 + b3 * b8 - b4 * b7 + b5 * b6; d = 1 / d;
  const r = [(a[5] * b11 - a[6] * b10 + a[7] * b9) * d, (a[2] * b10 - a[1] * b11 - a[3] * b9) * d, (a[13] * b5 - a[14] * b4 + a[15] * b3) * d, (a[10] * b4 - a[9] * b5 - a[11] * b3) * d,
    (a[6] * b8 - a[4] * b11 - a[7] * b7) * d, (a[0] * b11 - a[2] * b8 + a[3] * b7) * d, (a[14] * b2 - a[12] * b5 - a[15] * b1) * d, (a[8] * b5 - a[10] * b2 + a[11] * b1) * d,
    (a[4] * b10 - a[5] * b8 + a[7] * b6) * d, (a[1] * b8 - a[0] * b10 - a[3] * b6) * d, (a[12] * b4 - a[13] * b2 + a[15] * b0) * d, (a[9] * b2 - a[8] * b4 - a[11] * b0) * d,
    (a[5] * b7 - a[4] * b9 - a[6] * b6) * d, (a[0] * b9 - a[1] * b7 + a[2] * b6) * d, (a[13] * b1 - a[12] * b3 - a[14] * b0) * d, (a[8] * b3 - a[9] * b1 + a[10] * b0) * d];
  o.set(r); return o;
}
export function planes(m) { // 6 plans [a,b,c,d], positif = dedans
  const p = [];
  for (let i = 0; i < 6; i++) {
    const s = i & 1 ? -1 : 1, k = i >> 1, v = [m[3] + s * m[k], m[7] + s * m[4 + k], m[11] + s * m[8 + k], m[15] + s * m[12 + k]], l = Math.hypot(v[0], v[1], v[2]);
    p.push([v[0] / l, v[1] / l, v[2] / l, v[3] / l]);
  }
  return p;
}
export function boxIn(p, x0, y0, z0, x1, y1, z1) {
  for (let i = 0; i < 6; i++) { const q = p[i]; if (q[0] * (q[0] > 0 ? x1 : x0) + q[1] * (q[1] > 0 ? y1 : y0) + q[2] * (q[2] > 0 ? z1 : z0) + q[3] < 0) return false; }
  return true;
}
export function ballIn(p, x, y, z, r) { for (let i = 0; i < 6; i++) { const q = p[i]; if (q[0] * x + q[1] * y + q[2] * z + q[3] < -r) return false; } return true; }
export function trs(o, x, y, z, ry, s = 1) { const c = Math.cos(ry) * s, n = Math.sin(ry) * s; o[0] = c; o[1] = 0; o[2] = -n; o[3] = 0; o[4] = 0; o[5] = s; o[6] = 0; o[7] = 0; o[8] = n; o[9] = 0; o[10] = c; o[11] = 0; o[12] = x; o[13] = y; o[14] = z; o[15] = 1; return o; }
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
