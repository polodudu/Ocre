// Vue aerienne : la base vue du ciel. Un doigt fait glisser, deux doigts zooment et tournent, une touche choisit un batiment. On le deplace, on l'ameliore, on y va
import { clamp, damp, lerp, smooth, mat } from './math.js?v=dd86f1b9';
import { icon, costHtml, tf } from './ui.js?v=dd86f1b9';
import { B, START } from './content.js?v=dd86f1b9';
import { cost, can, slots, busy, maxLv } from './game.js?v=dd86f1b9';
import { ecran, ecrit, haut, large, gros, sol, nomBat } from './cameras.js?v=dd86f1b9';
import * as T from './toits.js?v=dd86f1b9';
const FOV = 42, D0 = 46, D1 = 470, C = { p: [0, 0, 0], yaw: 0, pitch: -1, roll: 0, fov: FOV }, DOIGT = new Map();
const A = { manches: false, e: null, t: [0, 0], w: [0, 0], y: 0, D: 230, Dt: 230, yaw: 0, yt: 0, v: [0, 0], g: [0, 0], intro: 1, sel: null, pose: null, ts: 0, cv: null };
let fete = null; // petits drones et poussiere apres un deplacement
const DROITE = [1, 0], AVANT = [0, -1]; const pente = D => lerp(.44, 1.02, smooth(60, 440, D)); // plus on est haut, plus on regarde a la verticale
const parPoint = () => 2 * A.D * Math.tan(FOV * Math.PI / 360) / innerHeight;
function centre(J) { let x = START[0], z = START[1], n = 1; for (const b of J.S.b) if (Math.hypot(b.x - START[0], b.z - START[1]) < 220) { x += b.x; z += b.z; n++; } return [x / n, z / n]; }
// ------------------------------------------------------------------ les doigts : le jeu donne les glissements, on garde en plus la place du doigt pour l'hologramme
const bas = e => { DOIGT.set(e.pointerId, [e.clientX, e.clientY]); if (A.pose) A.pose.g = null; A.v[0] = A.v[1] = 0; }, bouge = e => { const t = DOIGT.get(e.pointerId); if (t) { t[0] = e.clientX; t[1] = e.clientY; } }, leve = e => { DOIGT.delete(e.pointerId); if (A.pose) A.pose.g = null; };
const ecoute = on => { const c = A.cv = document.getElementById('c'), f = on ? 'addEventListener' : 'removeEventListener'; c[f]('pointerdown', bas); c[f]('pointermove', bouge); c[f]('pointerup', leve); c[f]('pointercancel', leve); DOIGT.clear(); };
function glisser(dx, dy) { const k = parPoint(), s = k / Math.sin(-C.pitch || 1), a = -dx * k, b = dy * s; const x = DROITE[0] * a + AVANT[0] * b, z = DROITE[1] * a + AVANT[1] * b; A.t[0] = clamp(A.t[0] + x, -1900, 1900); A.t[1] = clamp(A.t[1] + z, -1900, 1900); A.g[0] += x; A.g[1] += z; A.intro = 1; }
A.glisse = function (dx, dy) { if (!this.pose) glisser(dx, dy); };
A.pince = function (r, rot, dx, dy) { this.Dt = clamp(this.Dt / clamp(r || 1, .5, 2), D0, D1); this.yt -= rot || 0; glisser(dx || 0, dy || 0); };
function touche(J, px, py) { // le batiment sous le doigt
  const d = J.rayon(px, py), P = J.E.pos; let best = null, bt = 1e9, vague = null, mt = 1e9; const L = J.st.list; for (const o of L) { if (!(gros(o) || o.rov) || (o.poi && !o.bd)) continue; const r = Math.max(o.rov ? 3.4 : 4.4, large(o) * .92), h = haut(J, o), x = P[0] - o.x, z = P[2] - o.z, a = d[0] * d[0] + d[2] * d[2], b = x * d[0] + z * d[2], c = x * x + z * z - r * r, q = b * b - a * c; if (q < 0) continue; const s = Math.sqrt(q), t0 = Math.max(0, (-b - s) / a), t1 = (-b + s) / a; if (t1 < 0) continue; const y0 = P[1] + d[1] * t0, y1 = P[1] + d[1] * t1; if (Math.min(y0, y1) > o.y + h || Math.max(y0, y1) < o.y - 2) continue; let t = y0 > o.y + h ? t0 + (o.y + h - y0) / d[1] : t0; if (T.pret() && T.couches(o).length) { let k = 0, e = 9; for (; k < 90 && t < t1; k++) { e = T.champ(o, P[0] + d[0] * t, P[1] + d[1] * t, P[2] + d[2] * t); if (e < .3) break; t += Math.max(.25, Math.min(e, 1.2) * .9); } if (e >= .3) { if (t0 < mt) { mt = t0; vague = o; } continue; } } if (t < bt) { bt = t; best = o; } } // le doigt touche vraiment la matiere
  if (best) return best; const g = J.solEcran(px, py); if (!g) return vague; let bd = 5 + A.D * .03; for (const o of L) if ((gros(o) && !(o.poi && !o.bd)) || o.rov) { const k = Math.hypot(o.x - g[0], o.z - g[2]) - large(o); if (k < bd) { bd = k; best = o; } } return best || vague;
}
let derniere = 0; A.tape = function (px, py) {
  const J = A.J; if (this.pose) { const g = J.solEcran(px, py); if (g) { this.pose.x = g[0]; this.pose.z = g[2]; this.pose.k = 1; J.bruit('tap'); } return; } const o = touche(J, px, py), n = performance.now(); if (!o) { if (n - derniere < 330) { const g = J.solEcran(px, py); if (g) { this.w = [g[0], g[2]]; this.vers = 1; this.Dt = Math.max(D0, this.Dt * .55); } derniere = 0; } else derniere = n; choisir(J, null); return; } derniere = 0; J.bruit('tap'); choisir(J, o);
};
// ------------------------------------------------------------------ la fiche du batiment choisi
const FERME = { bouge: 'Une mine reste sur son gisement' };
function fiche(J) { // ce qu'on peut faire de lui, dit en une ligne
  const o = A.sel, b = o && o.bd, e = A.e; if (!e) return; e.f.hidden = !o || !!A.pose; e.p.hidden = !A.pose; e.a.hidden = !!o || !!A.pose; e.classList.toggle('pose', !!A.pose); if (!o) return; ecrit(e.n, o.rov ? 'Rover' : nomBat(o)); let s = '', t = '', up = 0, c = '';
  if (b) { const mx = b.lv >= maxLv(b.k); up = b.lv && !b.end && !b.dmg && !mx && b.k !== 'lanceur' && busy() < slots() && can(cost(B[b.k], b.lv)); s = b.end ? `${b.lv ? 'Niveau ' + b.lv : 'Chantier'}, encore ${tf((b.end - J.S.t) / 1000)}` : b.dmg ? 'Endommagé' : 'Niveau ' + b.lv + (mx ? ', le maximum' : ''); t = b.dmg && !b.end ? 'Réparer' : up ? 'Améliorer' : 'Gérer'; if (up) c = costHtml(cost(B[b.k], b.lv)); } else s = o.rov ? 'Prêt à partir' : 'Ton premier abri';
  ecrit(e.s, s); if (e.c.k !== c) { e.c.k = c; e.c.innerHTML = c; } e.u.hidden = !b; ecrit(e.u.firstChild, t); e.u.classList.toggle('go', !!up); e.u.f = up; e.b.hidden = !b; e.b.classList.toggle('non', !!(b && b.on));
}
function choisir(J, o) { A.sel = o; A.pose = null; holo(J); fiche(J); }
function holo(J) { const o = A.sel, p = A.pose; if (p) J.fantome({ k: p.b.k, x: p.x, z: p.z, ry: p.rv, lv: p.b.lv, why: p.why }); else if (o && o.bd) J.fantome({ k: o.k, x: o.x, z: o.z, ry: o.ry, lv: o.bd.lv, why: '' }); else J.fantome(null); }
function devant(J, o) { // une place libre devant sa porte
  const r = large(o) + (o.rov ? 2.5 : 5), L = J.st.list; for (const k of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.1]) { const a = (o.ry || 0) + k, x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r; if (J.gy(x, z) < J.E.seaAt(x, z) + .2 || Math.abs(J.gy(x, z) - o.y) > 4) continue; if (L.every(q => q === o || !gros(q) || Math.hypot(q.x - x, q.z - z) > large(q) + 1.2)) return [x, z]; } return [o.x + Math.sin(o.ry || 0) * r, o.z + Math.cos(o.ry || 0) * r];
}
function clic(J, a) {
  const o = A.sel, b = o && o.bd, p = A.pose; if (a === 'x') { J.bruit('tap'); J.fondu(() => J.vue(null)); return; }
  if (a === 'bouge') { if (b.on) { J.bruit('no'); J.ui.toast(FERME.bouge); return; } J.bruit('tap'); A.pose = { b, x: b.x, z: b.z, ry: b.ry, rv: b.ry, why: '', g: null, h: [b.x, b.z], k: 1 }; A.v[0] = A.v[1] = 0; if (A.Dt > 300) A.Dt = 260; fiche(J); holo(J); dit(J); return; }
  if (a === 'plus') { if (A.e.u.f) { if (J.ui.on.upgrade(b)) { J.ui.toast(`Chantier lancé : ${B[b.k].n.toLowerCase()}`, true); } fiche(J); } else { J.bruit('tap'); J.ui.open('bati', b); } return; }
  if (a === 'va') { const q = devant(J, o); J.bruit('tap'); J.aller(q[0], q[1]); setTimeout(() => { J.pl.yaw = Math.atan2(o.x - q[0], -(o.z - q[1])); J.pl.pitch = .06; }, 620); return; }
  if (!p) return; if (a === 'tour') { p.ry += Math.PI / 4; J.bruit('tap'); } else if (a === 'non') { A.pose = null; J.bruit('tap'); holo(J); fiche(J); } else if (a === 'oui') { if (p.why || Math.hypot(p.x - p.b.x, p.z - p.b.z) < .3 && Math.abs(p.ry - p.b.ry) < .01) { if (p.why) { J.bruit('no'); const w = A.e.w; w.classList.remove('non'); void w.offsetWidth; w.classList.add('non'); return; } A.pose = null; holo(J); fiche(J); return; } if (!J.deplace(p.b, p.x, p.z, p.ry)) { J.bruit('no'); J.ui.toast('Impossible pour le moment'); return; } A.pose = null; A.sel = p.b.o; fete = { x: p.b.x, y: p.b.o.y, z: p.b.z, r: B[p.b.k].r, h: Math.min(26, haut(J, p.b.o)), t: 0 }; A.bouge_ && A.bouge_(J, p.b); holo(J); fiche(J); J.ui.toast('C\'est posé', true, 1800); }
}
const dit = () => { const p = A.pose, e = A.e; if (!p || !e) return; ecrit(e.w, p.why || 'Emplacement valide'); e.w.classList.toggle('mal', !!p.why); e.o.classList.toggle('go', !p.why); };
// ------------------------------------------------------------------ chaque image
A.pas = function (dt, i, J) {
  const n = DOIGT.size; if (this.intro < 1) { this.intro = Math.min(1, this.intro + dt / 2.1); const u = smooth(0, 1, this.intro); this.t[0] = lerp(this.i0[0], this.i1[0], u); this.t[1] = lerp(this.i0[1], this.i1[1], u); this.D = this.Dt = lerp(this.i0[2], this.i1[2], u); } else this.D = damp(this.D, this.Dt, 9, dt);
  this.yaw = damp(this.yaw, this.yt, 11, dt); if (this.vers) { this.t[0] = damp(this.t[0], this.w[0], 5, dt); this.t[1] = damp(this.t[1], this.w[1], 5, dt); if (n || Math.hypot(this.t[0] - this.w[0], this.t[1] - this.w[1]) < .5) this.vers = 0; }
  if (dt > 0) { if (n && !this.pose) { this.v[0] = damp(this.v[0], this.g[0] / dt, 14, dt); this.v[1] = damp(this.v[1], this.g[1] / dt, 14, dt); } else if (!n) { const k = Math.exp(-3.6 * dt); this.t[0] = clamp(this.t[0] + this.v[0] * dt, -1900, 1900); this.t[1] = clamp(this.t[1] + this.v[1] * dt, -1900, 1900); this.v[0] *= k; this.v[1] *= k; } this.g[0] = this.g[1] = 0; }
  const p = this.pose; if (p) { // l'hologramme garde le meme ecart avec le doigt : on voit toujours ce qu'on pose
    if (n === 1) { const [x, y] = DOIGT.values().next().value, g = J.solEcran(x, y); if (g) { if (!p.g) { p.g = [g[0], g[2]]; p.h[0] = p.x; p.h[1] = p.z; } else { const a = p.h[0] + g[0] - p.g[0], b = p.h[1] + g[2] - p.g[1]; if (Math.abs(a - p.x) + Math.abs(b - p.z) > .02) { p.x = clamp(a, START[0] - 1500, START[0] + 1500); p.z = clamp(b, START[1] - 1500, START[1] + 1500); p.k = 1; } } } }
    const q = J.ecran(p.x, sol(J, p.x, p.z) + 3, p.z); if (q && n === 1) { const W = innerWidth, H = innerHeight, a = q[0] < W * .16 ? -1 : q[0] > W * .84 ? 1 : 0, b = q[1] < H * .2 ? 1 : q[1] > H * .70 ? -1 : 0, k = this.D * .55 * dt; this.t[0] += (DROITE[0] * a + AVANT[0] * b) * k; this.t[1] += (DROITE[1] * a + AVANT[1] * b) * k; }
    if (Math.abs(p.rv - p.ry) > .002) { p.rv = damp(p.rv, p.ry, 12, dt); p.k = 1; } if (p.k) { p.k = 0; p.why = J.place(p.b.k, p.x, p.z, p.b); holo(J); dit(); } }
  const s = Math.sin(this.yaw), c = Math.cos(this.yaw), el = this.el = damp(this.el, this.intro < 1 ? lerp(.34, pente(this.D), smooth(0, .9, this.intro)) : pente(this.D), 7, dt); DROITE[0] = c; DROITE[1] = s; AVANT[0] = s; AVANT[1] = -c; const x = this.t[0], z = this.t[1], h = sol(J, x, z); this.y = damp(this.y, h, 4, dt); const R = Math.cos(el) * this.D; C.p[0] = x - s * R; C.p[2] = z + c * R; C.p[1] = Math.max(this.y + 4 + Math.sin(el) * this.D, sol(J, C.p[0], C.p[2]) + 14); C.yaw = this.yaw; C.pitch = -Math.atan2(C.p[1] - this.y - 4, R);
  if ((this.ts -= dt || .016) < 0) { this.ts = .5; if (this.sel && !p) fiche(J); } return C;
};
A.fin = function () { ecoute(false); if (this.e) this.e.remove(); this.e = null; this.sel = this.pose = null; };
export function survoler(J, deplaceF) { // decolle de l'hotel de ville et s'arrete au dessus de la base
  const m = J.salle && J.salle.bat || J.S.b.find(b => b.k === 'mairie'), c = centre(J); let R = 60; for (const b of J.S.b) { const d = Math.hypot(b.x - c[0], b.z - c[1]); if (d < 230) R = Math.max(R, d); } J.fondu(() => {
    A.J = J; A.bouge_ = deplaceF; A.sel = A.pose = null; A.v[0] = A.v[1] = 0; A.vers = 0; A.ts = 0; A.i0 = [m ? m.x : c[0], m ? m.z : c[1], 74]; A.i1 = [c[0], c[1], clamp(R * 1.5, 120, 270)]; A.t = [A.i0[0], A.i0[1]]; A.yaw = A.yt = m ? Math.atan2(c[0] - m.x, -(c[1] - m.z)) : 0; A.D = A.Dt = A.i0[2]; A.y = sol(J, A.t[0], A.t[1]); A.el = .34; A.intro = 0; if (!J.vue(A)) return; ecoute(true);
    const e = A.e = ecran('aer', `<header><p><b>Vue aérienne</b></p></header><button class="vx-x" data-z="x">${icon('retour')}<b>Rentrer</b></button><p class="vx-i">Touche un bâtiment</p><div class="vx-f" hidden><div><b class="n"></b><span class="s"></span><span class="cost c"></span></div><button data-z="bouge">Déplacer</button><button data-z="plus"><b></b></button><button data-z="va">Y aller</button></div><div class="vx-p" hidden><p></p><div><button data-z="non">Annuler</button><button data-z="tour">Tourner</button><button data-z="oui" class="go">Poser</button></div></div>`, a => clic(J, a)); const q = k => e.querySelector(k); e.f = q('.vx-f'); e.p = q('.vx-p'); e.n = q('.n'); e.s = q('.s'); e.c = q('.c'); e.b = q('[data-z=bouge]'); e.u = q('[data-z=plus]'); e.o = q('[data-z=oui]'); e.w = q('.vx-p p'); e.a = q('.vx-i'); if (!J.S.n.aer) { J.S.n.aer = 1; setTimeout(() => A.e && J.ui.toast('Un doigt pour glisser, deux pour zoomer et tourner', true, 5200), 2300); }
  });
}
// ------------------------------------------------------------------ les petits drones qui finissent le travail
const MD = [mat(), mat(), mat(), mat()], PD = { pw: 1, lod: 0 };
export function pas(dt) { if (fete && (fete.t += dt) > 6.5) fete = null; }
export function pieces(trace, J, ombre) {
  if (!fete || ombre) return; const f = fete, u = smooth(0, .8, f.t) * smooth(6.5, 5.2, f.t); for (let i = 0; i < 4; i++) { const a = f.t * .9 + i * 1.571, r = (f.r + 2.6) + (1 - u) * 26, x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r, y = f.y + f.h * (.35 + .45 * (.5 + .5 * Math.sin(f.t * 1.7 + i * 2))) + 2 + (1 - u) * 24, b = -a, c = Math.cos(b) * 1.5, s = Math.sin(b) * 1.5, M = MD[i]; M[0] = c; M[1] = 0; M[2] = -s; M[3] = 0; M[4] = 0; M[5] = 1.5; M[6] = 0; M[7] = 0; M[8] = s; M[9] = 0; M[10] = c; M[11] = 0; M[12] = x; M[13] = y; M[14] = z; M[15] = 1; trace('drone', M, PD); if (f.t > .6 && f.t < 5 && Math.sin(f.t * 3 + i * 1.7) > -.2) J.fx.beams.push({ a: [x, y - .4, z], b: [f.x + Math.cos(a + .4) * f.r * .5, f.y + f.h * .4, f.z + Math.sin(a + .4) * f.r * .5], r: .05, c: [.2, .8, 1], i: .9 / Math.sqrt(J.E.expo || 1), once: 1 }); }
}
export const etat = () => A; // pour les essais
