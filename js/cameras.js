// Cameras de surveillance : une par batiment important, placee toute seule, plus la base entiere, le village et le rover. En plein ecran, ou en petit sur le mur de l'hotel de ville
import { B } from './content.js?v=2fa714e5';
import { clamp, damp, smooth, TAU } from './math.js?v=2fa714e5';
import { icon, hm } from './ui.js?v=2fa714e5';
import { ECR } from './salle-mairie.js?v=2fa714e5';
// ------------------------------------------------------------------ outils communs a la vue aerienne, au drone et aux cameras
export function ecran(cls, html, f) { // un affichage a soi, par dessus le monde. Les boutons portent data-z
  const e = document.createElement('div'); e.className = 'vx ' + cls; e.innerHTML = html; e.addEventListener('click', ev => { const b = ev.target.closest('[data-z]'); if (!b || b.disabled) return; ev.stopPropagation(); f(b.dataset.z, b); }); document.getElementById('hud').after(e); return e;
}
export const ecrit = (e, t) => { if (e && e.t_ !== t) { e.t_ = t; e.textContent = t; } }; // on ne touche a la page que si le texte change
export const COINS = '<i class="vx-c"></i>';
export const haut = (J, o) => (J.KIT[o.k] ? J.KIT[o.k].h : 6) * (o.s || 1) * (o.lv >= 8 ? 1.12 : 1);
export const large = o => B[o.k] ? B[o.k].r : o.k === 'module' ? 6 : o.poi ? Math.min(o.poi.r, 24) : 3;
export const gros = o => !o.hide && !o.dep && !o.site && (o.bd || o.k === 'module' || (o.poi && o.poi.r > 5));
export const sol = (J, x, z) => Math.max(J.gy(x, z), J.E.seaAt(x, z));
export const nomBat = o => o.k === 'module' ? 'Le module' : B[o.k] ? B[o.k].n : 'Bâtiment';
// ------------------------------------------------------------------ ou mettre une camera
function libre(L, J, x, y, z, m, sauf) { // hors du relief et des autres batiments
  if (y < sol(J, x, z) + m) return false; for (const q of L) { if (q.o === sauf) continue; const a = x - q.o.x, b = z - q.o.z, r = q.r * .86 + m; if (a * a + b * b < r * r && y < q.o.y + q.h + m) return false; } return true;
}
function voit(L, J, p, t, sauf) { for (let i = 1; i < 14; i++) { const u = i / 14; if (!libre(L, J, p[0] + (t[0] - p[0]) * u, p[1] + (t[1] - p[1]) * u, p[2] + (t[2] - p[2]) * u, u > .8 ? -.6 : .35, sauf)) return false; } return true; }
function arbres(J, x, z, R) { const T = J.sc && J.sc.trees, O = []; if (!T || !T.c) return O; for (const c of T.c) { if (c.x > x + R || c.x + 128 < x - R || c.z > z + R || c.z + 128 < z - R) continue; for (const i of c.i) { const a = T.x[i] - x, b = T.z[i] - z; if (a * a + b * b < R * R && T.g[i] > .2) O.push(T.x[i], T.z[i], T.s[i]); } } return O; }
function cadrer(J, L, c, o) { // c : { x, y, z, r, h, ry } ce qu'on filme. Rend une camera { p, yaw, pitch, fov }
  const R0 = Math.max(c.h * 1.42, c.r * 2.1, 13) + 2, A = arbres(J, c.x, c.z, R0 * 1.7 + 6), sx = Math.sin(c.ry || 0), cx = Math.cos(c.ry || 0); let best = null, bs = -1e9; const t = [c.x, c.y + c.h * (c.v || .33), c.z], G = L.filter(q => q.o !== o && Math.hypot(q.o.x - c.x, q.o.z - c.z) < 260);
  for (const f of [1, 1.28, 1.62]) for (const e of c.e || [.42, .80]) for (let i = 0; i < 20; i++) {
    const a = i / 20 * TAU, dx = Math.sin(a), dz = Math.cos(a), R = R0 * f, x = c.x + dx * R, z = c.z + dz * R; let y = Math.max(c.y + 3 + Math.min(24, c.h * e), sol(J, x, z) + 3.4); if (!libre(L, J, x, y, z, 2.6, o)) continue; const p = [x, y, z]; let s = (dx * sx + dz * cx) * .55 - (f - 1) * .9 - Math.max(0, y - c.y - c.h) * .03;
    for (const q of [t, [c.x, c.y + c.h * .85, c.z], [c.x + dz * c.r * .8, c.y + c.h * .35, c.z - dx * c.r * .8], [c.x - dz * c.r * .8, c.y + c.h * .35, c.z + dx * c.r * .8]]) if (!voit(L, J, p, q, o)) s -= q === t ? 2.2 : .8;
    for (let k = 0; k < A.length; k += 3) { const u = A[k] - x, v = A[k + 1] - z, l = u * -dx + v * -dz; if (l > -1 && l < R - c.r * .6 && Math.abs(u * dz - v * dx) < 1.2 + l * .22) s -= l < 9 ? 1.6 : .35; }
    let n = 0; for (const q of G) { const u = q.o.x - x, v = q.o.z - z, l = Math.hypot(u, v) || 1, k = (u * -dx + v * -dz) / l; if (l > R + c.r && k > .72) n += q.r; else if (l < R && k > .5) s -= .12; } s += Math.min(.5, n * .012); if (s > bs) { bs = s; best = p; }
  }
  if (!best) best = [c.x + sx * R0, Math.max(c.y + c.h * .8 + 6, sol(J, c.x + sx * R0, c.z + cx * R0) + 6), c.z + cx * R0]; return viserVers(best, t, c.fov || 46);
}
const viserVers = (p, t, fov) => ({ p, yaw: Math.atan2(t[0] - p[0], -(t[2] - p[2])), pitch: Math.atan2(t[1] - p[1], Math.hypot(t[0] - p[0], t[2] - p[2])), roll: 0, fov });
// ------------------------------------------------------------------ la liste
const RANG = ['mairie', 'station', 'village', 'spatioport', 'serre', 'fusion', 'rover', 'quartiers', 'arsenal', 'lanceur', 'labo', 'atmos', 'bouclier', 'foreuse'], PLUS_ = ['ecran', 'algues', 'atelier', 'silice', 'glace', 'chauffe', 'hangar', 'solaire', 'relais'], CADRE = { station: { v: .10, e: [.9, 1.5], fov: 50 }, spatioport: { v: .10, e: [1.1, 1.7], fov: 50 }, solaire: { fov: 40 } };
const HORIZON = [['Vers le nord', 0], ['Vers l\'est', Math.PI / 2], ['Vers le sud', Math.PI], ['Vers l\'ouest', -Math.PI / 2]]; let CAM = [], cle = '', sale = 1; export const perime = () => { sale = 1; }; // la base a change : la liste sera revue
const VR = { p: [0, 0, 0], yaw: 0, pitch: -.2, roll: 0, fov: 56 }; // derriere le rover, ou qu'il soit
function rover(J) { const r = J.rover; if (!r) return VR; const s = Math.sin(r.yaw - .42), c = -Math.cos(r.yaw - .42); let d = 11, x, z, y; do { x = r.x - s * d; z = r.z - c * d; y = Math.max(sol(J, r.x, r.z) + 4.6, sol(J, x, z) + 2.4); d -= 1.5; } while (d > 5 && y > r.y + 8); VR.p[0] = x; VR.p[1] = y; VR.p[2] = z; VR.yaw = Math.atan2(r.x - x, -(r.z - z)); VR.pitch = Math.atan2(r.y + 1.6 - y, Math.hypot(r.x - x, r.z - z)); return VR; }
const TOIT = { p: [0, 0, 0], yaw: 0, pitch: -.16, roll: 0, fov: 62 }; function toit(J) { const m = J.S.b.find(b => b.k === 'mairie'); if (m && m.o) { TOIT.p[0] = m.x; TOIT.p[1] = m.o.y + 31; TOIT.p[2] = m.z; } TOIT.yaw = J.temps * .06; return TOIT; } // tout en haut de la tour, il tourne sur lui meme
export function liste(J) { // refaite seulement quand la base change
  if (!sale && CAM.length) return CAM; sale = 0; const S = J.S, k = S.b.map(b => b.id + b.k + (b.lv > 0) + (b.x | 0) + (b.z | 0)).join() + (J.rover ? 'r' : '') + (S.co ? 'v' + J.viv.esp : ''); if (k === cle && CAM.length) return CAM; cle = k; CAM = []; const L = J.st.list.filter(gros).map(o => ({ o, r: large(o), h: haut(J, o) * (o.b < 1 ? Math.max(.15, o.b) : 1) }));
  // la base entiere : du cote ou rien ne bouche la vue
  let x = J.START[0], z = J.START[1], n = 1; for (const b of S.b) if (Math.hypot(b.x - J.START[0], b.z - J.START[1]) < 240) { x += b.x; z += b.z; n++; } x /= n; z /= n; let R = 45; for (const b of S.b) { const d = Math.hypot(b.x - x, b.z - z); if (d < 240) R = Math.max(R, d + 12); } R = Math.min(R, 170); const y = sol(J, x, z);
  { let bs = -1e9, bp = null; const t = [x, y + 6, z]; for (const h of [30, 46]) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, px = x + Math.sin(a) * R * 1.06, pz = z + Math.cos(a) * R * 1.06, p = [px, Math.max(y + h, sol(J, px, pz) + 9), pz]; if (!libre(L, J, p[0], p[1], p[2], 6)) continue; let s = -h * .01 - Math.max(0, p[1] - y - h) * .03; for (const q of L) { const u = q.o.x - px, v = q.o.z - pz, l = Math.hypot(u, v); if (l < 46 && q.o.y + q.h > p[1] - 6) s -= 1; } if (!voit(L, J, p, [x, y + 30, z])) s -= 1.5; if (s > bs) { bs = s; bp = p; } } CAM.push({ id: 'base', n: 'La base', c: viserVers(bp || [x + R, y + 50, z], t, 52) }); }
  const mets = k_ => { let b = null; for (const q of S.b) if (q.k === k_ && q.o && (!b || q.lv > b.lv)) b = q; if (!b) return; const q = { x: b.x, y: b.o.y, z: b.z, r: B[k_].r, h: Math.max(4, haut(J, b.o)), ry: b.ry, ...CADRE[k_] }; CAM.push({ id: b.id, b, n: B[k_].n, c: cadrer(J, L, q, b.o) }); };
  const village = () => { const V = J.viv, M = V && (V.dh ? V.dh.M : V.M); if (!S.co || !M || !M.length) return; let a = 0, c = 0; for (const h of M) { a += h.x; c += h.z; } a /= M.length; c /= M.length; let r = 10; for (const h of M) r = Math.max(r, Math.hypot(h.x - a, h.z - c)); CAM.push({ id: 'village', n: 'Le village', c: cadrer(J, L, { x: a, y: sol(J, a, c), z: c, r: Math.min(26, r * .8), h: 9, ry: Math.atan2(J.START[0] - a, J.START[1] - c), v: .2 }, null) }); };
  for (const k_ of RANG) if (k_ === 'village') village(); else if (k_ === 'rover') { if (J.rover) CAM.push({ id: 'rover', n: 'Le rover', c: null, f: rover }); } else mets(k_); for (const k_ of PLUS_) if (CAM.length < 9) mets(k_);
  const m = S.b.find(b => b.k === 'mairie' && b.o); if (m) { CAM.push({ id: 'toit', n: 'Depuis le toit', c: null, f: toit }); if (CAM.length < 8) for (const [t, a] of HORIZON) CAM.push({ id: 'h' + a.toFixed(1), n: t, c: { p: [m.x + Math.sin(a) * 9, m.o.y + 29.5, m.z - Math.cos(a) * 9], yaw: a, pitch: -.09, roll: 0, fov: 56 } }); } return CAM;
}
const voirCam = (J, q) => q.c || q.f(J);
// ------------------------------------------------------------------ en plein ecran
const C = { p: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, fov: 50 }, V = { manches: false, e: null, i: 0, a: 0, b: 0, ta: 0, tb: 0, z: 1, r: 0, t: 0, ts: 0, fin_: null };
V.pas = function (dt, i, J) {
  const L = liste(J), q = L[this.i % L.length], c = voirCam(J, q); this.t += dt; this.r += dt; const k = smooth(5, 9, this.r) * .10, s = Math.sin(this.t * .11); this.a = damp(this.a, this.ta, 7, dt); this.b = damp(this.b, this.tb, 7, dt); C.p[0] = c.p[0]; C.p[1] = c.p[1]; C.p[2] = c.p[2]; C.yaw = c.yaw + this.a + s * k; C.pitch = clamp(c.pitch + this.b, -1.3, .7); C.fov = damp(C.fov, c.fov * this.z, 6, dt);
  if ((this.ts -= dt) < 0 && this.e) { this.ts = .5; ecrit(this.e.h, `Caméra ${this.i % L.length + 1} sur ${L.length} · ${hm(J.E.hour)}`); ecrit(this.e.n, q.n); this.e.n.nextElementSibling && ecrit(this.e.s, q.b ? (q.b.end ? 'Chantier en cours' : q.b.dmg ? 'Endommagé' : 'Niveau ' + q.b.lv) : ''); } return C;
};
V.glisse = function (dx, dy) { const k = .0042 * C.fov / 50; this.ta = clamp(this.ta + dx * k, -1.15, 1.15); this.tb = clamp(this.tb - dy * k, -.55, .55); this.r = 0; };
V.pince = function (r) { this.z = clamp(this.z / r, .32, 1.15); this.r = 0; };
V.fin = function (J) { if (this.saut) { this.saut = 0; return; } if (this.e) this.e.remove(); this.e = null; };
function change(J, d) { const n = liste(J).length; V.i = (V.i + d + n) % n; V.a = V.b = V.ta = V.tb = 0; V.z = 1; V.r = V.ts = 0; V.t = 0; C.fov = voirCam(J, liste(J)[V.i]).fov; V.saut = 1; J.vue(V); J.bruit('tap'); if (V.e) { V.e.classList.remove('neige'); void V.e.offsetWidth; V.e.classList.add('neige'); } }
export function regarder(J, id) { // ouvre la camera voulue, ou celle du grand ecran
  const L = liste(J); let i = L.findIndex(q => q.id === id); if (i < 0) i = grand % L.length; J.fondu(() => {
    V.i = i; V.a = V.b = V.ta = V.tb = V.r = V.ts = V.t = V.saut = 0; V.z = 1; C.fov = voirCam(J, L[i]).fov; if (!J.vue(V)) return;
    V.e = ecran('cam', `${COINS}<header><p><b class="dir">Direct</b><span class="vx-h"></span></p></header><button class="vx-x" data-z="x">${icon('retour')}<b>Rentrer</b></button><button class="vx-g" data-z="-" aria-label="Caméra précédente">${icon('retour')}</button><div class="vx-t"><b class="vx-n"></b><span class="vx-s"></span></div><button class="vx-d" data-z="+" aria-label="Caméra suivante">${icon('retour')}</button>`, z => { if (z === 'x') { J.bruit('tap'); J.fondu(() => J.vue(null)); } else change(J, z === '+' ? 1 : -1); }); V.e.h = V.e.querySelector('.vx-h'); V.e.n = V.e.querySelector('.vx-n'); V.e.s = V.e.querySelector('.vx-s');
  });
}
// ------------------------------------------------------------------ le mur : une petite image a la fois, seulement quand on le regarde
let grand = 0, tg = 0, tp = 0, ip = 0, at = 0, cap0 = 0; const ORDRE = [0, 1, 0, 2, 0, 3, 0, 4, 0, 5, 0, 6];
export function eteindre() { grand = 0; tg = tp = ip = at = 0; sale = 1; cle = ''; CAM = []; }
const petit = (L, k) => { const n = L.length - 1; return n < 1 ? 0 : 1 + (k - 1) % n; }; // ecran 1 a 6 : les cameras suivantes ; le grand passe de l'une a l'autre
export function mur(J, I, dt, M, DR) { // M : centre du mur, DR : centre du poste de drone, dans la salle
  if (!dt || J.enVue || !(J.E.expo > 0)) return; const L = liste(J), j = I.j, n = L.length; if (ip === 0 || !ECR.cam) ECR.cam = L[grand % n].n; tp -= dt; const deb = ip < 8, s = Math.sin(j.yaw), k = -Math.cos(j.yaw), x = M[0] - j.p[0], z = M[1] - j.p[2], l = Math.hypot(x, z) || 1, a = l < 27 && (x * s + z * k) / l > .45; if (a && !deb && (tg += dt) > 9) { tg = 0; grand = (grand + 1) % n; tp = 0; ip &= ~1; ECR.cam = L[grand].n; } if (tp > 0) return;
  const vif = Math.abs(j.yaw - cap0) > .004 || j.spd > .5; cap0 = j.yaw; if (!deb && vif && (at += dt) < 2.4) return; at = 0; // une image de plus se voit moins quand on ne bouge pas
  let c, q; if (deb) c = ip; else if (a) c = ORDRE[ip % ORDRE.length]; else { const u = DR[0] - j.p[0], v = DR[1] - j.p[2], d = Math.hypot(u, v) || 1; if (d < 9 && (u * s + v * k) / d > .3) c = 7; else { tp = .2; return; } }
  q = c === 7 ? toit(J) : voirCam(J, L[c ? petit(L, c) : grand % n]); if (J.photo(q, c)) { ip++; tp = deb ? 0 : .5; } else tp = 1;
}
// ------------------------------------------------------------------ la longue vue du salon : un rond d'image, tres loin
const LV = { manches: false, e: null, ta: 0, tb: 0, a: 0, b: 0, tz: 15, o: null }, CL = { p: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, fov: 15 };
LV.pas = function (dt, i, J) { const o = this.o, w = J.temps; this.a = damp(this.a, this.ta, 9, dt); this.b = damp(this.b, this.tb, 9, dt); CL.fov = damp(CL.fov, this.tz, 8, dt); CL.p[0] = o.p[0]; CL.p[1] = o.p[1]; CL.p[2] = o.p[2]; CL.yaw = o.yaw + this.a + Math.sin(w * .8) * .0006; CL.pitch = this.b + Math.sin(w * 1.1 + 1) * .0005; if (this.e && (this.ts = (this.ts || 0) - dt) < 0) { this.ts = .2; ecrit(this.e.g_, `× ${Math.round(58 / CL.fov)}`); } return CL; };
LV.glisse = function (dx, dy) { const k = CL.fov * Math.PI / 180 / innerHeight * 1.5; this.ta = clamp(this.ta + dx * k, -1.25, 1.25); this.tb = clamp(this.tb - dy * k, -.42, .6); }; LV.pince = function (r) { this.tz = clamp(this.tz / r, 2.6, 30); }; LV.fin = function () { if (this.e) this.e.remove(); this.e = null; };
export function lunette(J, o) { J.fondu(() => { LV.o = o; LV.a = LV.ta = 0; LV.b = LV.tb = -.02; LV.tz = CL.fov = 15; LV.ts = 0; if (!J.vue(LV)) return; LV.e = ecran('lun', `<i class="vx-r"></i><button class="vx-x" data-z="x">${icon('retour')}<b>Rentrer</b></button><b class="vx-z"></b><div class="vx-m"><button data-z="+" aria-label="Plus près">+</button><button data-z="-" aria-label="Plus loin">−</button></div>`, z => { J.bruit('tap'); if (z === 'x') J.fondu(() => J.vue(null)); else LV.pince(z === '+' ? 1.6 : 1 / 1.6); }); LV.e.g_ = LV.e.querySelector('.vx-z'); }); }
