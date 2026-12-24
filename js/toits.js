// Volumes des batiments : on vole autour, on se pose sur les toits, on ne traverse rien.
// data/toits.png (fait par outils/toits.py) donne, tous les 50 cm, la distance a la matiere : negative dedans, positive dehors.
import { packed } from './data.js?v=dd86f1b9';
import { KIT } from './structs.js?v=dd86f1b9';
const V = {}, K0 = 1.9 / 255; let job = null; // V : modele -> couches { a, x, y, z, nx, ny, nz, t niveau, r piece qui tourne, f fusee, g repousse }
export const pret = () => !!V.ok;
export function charge() { return job || (job = lit().catch(e => { console.warn('toits', e.message); setTimeout(() => { job = null; }, 20000); })); }
async function lit() {
  const b = await packed('data/toits.png'), dv = new DataView(b.buffer, b.byteOffset, b.byteLength), n = dv.getUint32(0, true), M = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), o = {};
  for (const m of M) { const [nx, ny, nz] = m.n, N = nx * ny * nz, a = b.slice(4 + n + m.a, 4 + n + m.a + N); for (let i = 0; i < N; i += nx) for (let k = i + 1; k < i + nx; k++) a[k] = a[k] + a[k - 1] & 255; (o[m.k] || (o[m.k] = [])).push({ a, x: m.o[0], y: m.o[1], z: m.o[2], nx, ny, nz, t: m.t || 0, r: m.r || 0, px: m.pv ? m.pv[0] : 0, pz: m.pv ? m.pv[1] : 0, f: m.f || 0, g: m.g || 0 }); await 0; }
  Object.assign(V, o); V.ok = 1;
}
// couches d'un batiment dans son etat du moment : la liste n'est refaite que quand il change
const cle = o => o.poi && V[o.poi.id] ? o.poi.id : o.k, RIEN = [];
export function couches(o) { if (!V.ok) return RIEN; const lv = o.lvb !== undefined ? Math.min(o.lv || 1, o.lvb) : o.lv || 1, f = o.noF || o.fly > 0 ? 1 : 0, c = (lv < 4 ? 0 : lv < 8 ? 1 : 2) * 2 + f; if (o.vc !== undefined && o.vc === c && o.vk === o.k) return o.vl_; o.vc = c; o.vk = o.k; const L = V[cle(o)]; return (o.vl_ = L ? L.filter(q => lv >= q.t && !(q.f && f)) : RIEN); }
export const plein = o => couches(o).length > 0, epave = o => !!(o.poi && V[o.poi.id]);
// ---------------------------------------------------------------- distance et pente en un point
let gu = 0, gw = 0, gv = 0; export const P = { d: 9, x: 0, y: 0, z: 0, g: 0, t: 0 };
function lire(L, u, w, v) {
  const a = (u - L.x) * 2, c = (v - L.z) * 2; let b = (w - L.y) * 2; if (a < 0 || c < 0 || a >= L.nx - 1 || c >= L.nz - 1 || b >= L.ny - 1) return 9; if (b < 0) b = 0; const i = a | 0, j = b | 0, k = c | 0, f = a - i, g = b - j, h = c - k, A = L.a, X = L.nx, Y = X * L.ny, n = i + X * j + Y * k;
  const v0 = A[n], v1 = A[n + 1], v2 = A[n + X], v3 = A[n + X + 1], v4 = A[n + Y], v5 = A[n + Y + 1], v6 = A[n + Y + X], v7 = A[n + Y + X + 1], p = v0 + (v1 - v0) * f, q = v2 + (v3 - v2) * f, r = v4 + (v5 - v4) * f, s = v6 + (v7 - v6) * f, m = p + (q - p) * g, o = r + (s - r) * g;
  gu = ((v1 - v0) * (1 - g) + (v3 - v2) * g) * (1 - h) + ((v5 - v4) * (1 - g) + (v7 - v6) * g) * h; gw = (q - p) * (1 - h) + (s - r) * h; gv = o - m; return (m + (o - m) * h) * K0 - .6;
}
// t0 : seulement les couches a partir de ce niveau (les agrandissements)
export function champ(o, x, y, z, t0 = 0) {
  const L = couches(o), dx = x - o.x, dy = y - o.y, dz = z - o.z, ep = epave(o), B = !ep && o.basis, S = 1 / (o.s || 1); let u, w, v, c = 1, s = 0; P.d = 9; P.x = P.y = P.z = P.g = P.t = 0;
  if (B) { u = B[0][0] * dx + B[0][1] * dy + B[0][2] * dz; w = B[1][0] * dx + B[1][1] * dy + B[1][2] * dz; v = B[2][0] * dx + B[2][1] * dy + B[2][2] * dz; } else if (ep) { u = dx; w = dy; v = dz; } else { c = Math.cos(o.ry || 0); s = Math.sin(o.ry || 0); u = (c * dx - s * dz) * S; w = dy * S; v = (s * dx + c * dz) * S; }
  let U = 0, W = 0, Z = 0; for (let i = 0; i < L.length; i++) { const l = L[i]; if (l.t < t0) continue; let d; if (l.r) { const a = l.r === 1 ? o.sun || 0 : o.ay || 0, e = Math.cos(a), f = Math.sin(a), p = u - l.px, q = v - l.pz; d = lire(l, l.px + e * p - f * q, w, l.pz + f * p + e * q); if (d < P.d) { P.d = d; P.g = l.g; P.t = l.t; U = e * gu + f * gv; W = gw; Z = -f * gu + e * gv; } } else { d = lire(l, u, w, v); if (d < P.d) { P.d = d; P.g = l.g; P.t = l.t; U = gu; W = gw; Z = gv; } } }
  if (P.d > 8) return 9; P.d /= S; if (o.b < 1) { const k = y - o.y - o.b * (KIT[o.k].h + .3); if (k > P.d) { P.d = k; U = Z = 0; W = 1; } } // chantier : seul ce qui est deja sorti de terre compte
  const l = Math.sqrt(U * U + W * W + Z * Z) || 1; U /= l; W /= l; Z /= l; if (B) { P.x = B[0][0] * U + B[1][0] * W + B[2][0] * Z; P.y = B[0][1] * U + B[1][1] * W + B[2][1] * Z; P.z = B[0][2] * U + B[1][2] * W + B[2][2] * Z; } else { P.x = c * U + s * Z; P.y = W; P.z = -s * U + c * Z; } return P.d;
}
// ---------------------------------------------------------------- se poser : premiere matiere sous un point, en descendant de haut a bas
export function dessous(o, x, z, haut, bas) {
  let h = haut, d = champ(o, x, h, z); if (d <= 0) return -1e9; for (let n = 0; n < 40; n++) { const e = Math.max(.05, Math.min(d, 1.3) * .93), q = champ(o, x, h - e, z); if (q <= 0) return h - e * d / (d - q); h -= e; d = q; if (h < bas) return -1e9; } return -1e9;
}
// ---------------------------------------------------------------- contourner : p sort de la matiere, a l'horizontale. f : hauteur des pieds
const CORPS = [[.62, .16], [.95, .42], [1.40, .42]];
export function contour(p, f, o, t0, max, mince) { // max : deplacement permis cette fois-ci, pour ne jamais etre jete ; mince : seulement ne pas entrer dans les murs (au sol, ou solids.js fait le reste)
  let hit = 0, reste = max; for (let n = 0; n < 5 && reste > .001; n++) { let m = 0, X = 0, Z = 0; for (let i = 0; i < 3; i++) { const C = CORPS[i], r = mince ? .16 : C[1], d = champ(o, p[0], f + C[0], p[2], t0); if (d >= r) continue; const l = Math.sqrt(P.x * P.x + P.z * P.z); if (l < .12) { if (d > -.3 && P.y < .5) continue; const a = p[0] - o.x, b = p[2] - o.z, e = Math.sqrt(a * a + b * b) || 1; if (m < .08) { m = .08; X = a / e; Z = b / e; } continue; } /* au coeur du plein : on s'eloigne du centre */ if (P.y > .5 && C[0] - d / P.y < .52) continue; /* un dessus qu'on peut enjamber : le sol s'en charge */ const q = (r - d) / Math.max(l, .5); if (q > m) { m = q; X = P.x / l; Z = P.z / l; } }
    if (m < .003) break; const q = Math.min(m, .22, reste); p[0] += X * q; p[2] += Z * q; reste -= q; hit = 1; } return hit;
}
// monter : jusqu'ou la tete peut aller sans entrer dans ce qui la surplombe
export function monte(o, x, y, z, dy) { let d = champ(o, x, y + 1.42, z); if (d > .5 + dy) return dy; for (let h = 0; h < dy;) { const n = Math.min(dy, h + .08), e = champ(o, x, y + 1.42 + n, z); if (e < .37 && e < d - .004) return h; d = e; h = n; } return dy; }
export const HAUT = { nid: 1.1, capsule: 2.2, boite: 1.35, caisse: .92, balise: 1.9 }; // petits objets sans volume
