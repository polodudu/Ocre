// Drone d'exploration : il part du toit de l'hotel de ville. Manche gauche pour avancer, pouce droit pour regarder, deux boutons pour monter et descendre
import { clamp, damp, lerp, smooth, TAU } from './math.js?v=dd86f1b9';
import { icon, dm } from './ui.js?v=dd86f1b9';
import { RES } from './content.js?v=dd86f1b9';
import { ecran, ecrit, COINS, haut, large, gros, sol } from './cameras.js?v=dd86f1b9';
import { viser } from './salle-mairie.js?v=dd86f1b9';
import * as T from './toits.js?v=dd86f1b9';
const HMIN = 2, HMAX = 120, VMAX = 46, VITE = 62, C = { p: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, fov: 66 }, PR = [], AR = [];
const D = { manches: true, e: null, p: [0, 0, 0], v: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, tan: 0, yr: 0, up: 0, dn: 0, t: 0, h: 0, ts: 0, te: 0, tp: 0, son: null, tours: 0 };
// ------------------------------------------------------------------ le bruit des helices : deux notes graves qui montent avec l'effort
function moteur(J) { const s = J.snd, c = s && s.c; if (!c || !s.m) return null; const g = c.createGain(), F = c.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = 1100; g.gain.value = 0; F.connect(g); g.connect(s.m); const O = [[96, 'sawtooth', .5], [143, 'sawtooth', .35], [287, 'triangle', .3]].map(([f, ty, k]) => { const o = c.createOscillator(), a = c.createGain(); o.type = ty; o.frequency.value = f; a.gain.value = k; o.connect(a); a.connect(F); o.start(); return [o, f]; }); return { c, g, O }; }
function regime(k, vol_) { const s = D.son; if (!s) return; const t = s.c.currentTime; s.g.gain.setTargetAtTime(vol_, t, .15); for (let i = 0; i < 3; i++) s.O[i][0].frequency.setTargetAtTime(s.O[i][1] * k, t, .12); }
// ------------------------------------------------------------------ ne rien traverser
function proches(J) { // batiments a portee, tries deux fois par seconde
  PR.length = 0; for (const o of J.st.list) { if (!gros(o) && !(T.pret() && o.poi)) continue; const a = o.x - D.p[0], b = o.z - D.p[2], r = large(o) + 75; if (a * a + b * b < r * r) PR.push(o); }
  AR.length = 0; const S = J.sc && J.sc.trees; if (S && S.c && D.h < 26) for (const c of S.c) { if (c.x > D.p[0] + 45 || c.x + 128 < D.p[0] - 45 || c.z > D.p[2] + 45 || c.z + 128 < D.p[2] - 45) continue; for (const i of c.i) if (S.g[i] > .3) { const a = S.x[i] - D.p[0], b = S.z[i] - D.p[2]; if (a * a + b * b < 2000) AR.push(i); } }
}
function pousse(J) { // sort de la matiere et enleve la vitesse qui y ramene
  const p = D.p, v = D.v; for (let k = 0; k < PR.length; k++) { const o = PR[k], a = p[0] - o.x, b = p[2] - o.z, r = large(o) + 6; if (a * a + b * b > r * r * 1.5) continue; let d, x, y, z; const m = 1.25;
    if (T.pret() && T.couches(o).length) { d = T.champ(o, p[0], p[1], p[2]); if (d >= m) continue; x = T.P.x; y = T.P.y; z = T.P.z; if (d < -.4 || x * x + y * y + z * z < .1) { const l = Math.hypot(a, b) || 1; x = a / l * .8; y = .6; z = b / l * .8; } d = Math.min(m - d, 1.4); } else { const R = r - 6 + m, l = Math.hypot(a, b) || .01, h = o.y + haut(J, o) + m; if (l > R || p[1] > h) continue; if (h - p[1] < Math.min(3, R - l)) { x = z = 0; y = 1; d = h - p[1]; } else { x = a / l; z = b / l; y = 0; d = R - l; } }
    p[0] += x * d; p[1] += y * d; p[2] += z * d; const w = v[0] * x + v[1] * y + v[2] * z; if (w < 0) { v[0] -= x * w; v[1] -= y * w; v[2] -= z * w; } }
  const S = J.sc && J.sc.trees; if (S) for (let k = 0; k < AR.length; k++) { const i = AR[k], s = S.s[i], a = p[0] - S.x[i], b = p[2] - S.z[i], y = p[1] - S.y[i], R = 1 + s * (y > s * 1.6 ? 1.5 : .35), q = a * a + b * b; if (y > s * 7.5 || q > R * R || q < 1e-5) continue; const l = Math.sqrt(q), x = a / l, z = b / l; p[0] += x * (R - l); p[2] += z * (R - l); const w = v[0] * x + v[2] * z; if (w < 0) { v[0] -= x * w; v[2] -= z * w; } }
}
// ------------------------------------------------------------------ ce qu'il decouvre
function voir(J) {
  const S = J.S, p = D.p, R = 85 + Math.min(D.h, 110) * 1.1; let n = null; const vu = (id, x, z, nom) => { if (S.seen[id] || Math.hypot(x - p[0], z - p[2]) > R) return; S.seen[id] = 1; D.tours++; n = nom; };
  for (const d of J.DEP) vu(d.id, d.x, d.z, `Gisement repéré : ${RES[d.r].n.toLowerCase()}`); for (const s of J.SITES) if (s.o) vu(s.id, s.x, s.z, `Repéré : ${s.n}`);
  for (const q of J.POI) { if (S.f[q.id]) continue; const d = Math.hypot(q.x - p[0], q.z - p[2]); if ((q.t === 'epave' || q.t === 'arche') && d < q.r + 26) { J.decouvre(q); return; } vu(q.id, q.x, q.z, q.t === 'epave' || q.t === 'arche' ? 'Signal inconnu, approche-toi' : `Repéré : ${q.n}`); }
  if (n) { J.bruit('ping'); J.ui.toast(n, true, 2600); }
}
const CAPS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
// ------------------------------------------------------------------ voler
D.pas = function (dt, i, J) {
  const p = this.p, v = this.v; if (dt > 0) {
    this.t += dt; const auto = this.t < 1.5, s0 = this.yaw; this.yaw += i.lx; this.pitch = clamp(this.pitch - i.ly, -1.35, .55); this.yr = damp(this.yr, (this.yaw - s0) / dt, 7, dt);
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), l = Math.min(1, Math.hypot(i.x, i.y)), g = l > .04 ? l * l * (i.run ? VITE : VMAX) / Math.max(l, .01) : 0, tx = (s * i.y + c * i.x) * g, tz = (s * i.x - c * i.y) * g, k = l > .04 ? 1.35 : .95; const ax = v[0], az = v[2]; v[0] = damp(v[0], tx, k, dt); v[2] = damp(v[2], tz, k, dt);
    const h0 = sol(J, p[0], p[2]); let bas = h0 + HMIN; for (let q = 1; q < 5; q++) { const u = q * .45; bas = Math.max(bas, sol(J, p[0] + v[0] * u, p[2] + v[2] * u) + HMIN + 1.5 + u * 2.5); } // il leve le nez avant la pente
    let vy = ((this.up || i.jump ? 1 : 0) - (this.dn ? 1 : 0)) * 15; if (auto) vy = lerp(2, 7, smooth(0, .8, this.t)); if (p[1] > h0 + HMAX) vy = Math.min(vy, (h0 + HMAX - p[1]) * 1.4); if (p[1] < bas) vy = Math.max(vy, Math.min(42, (bas - p[1]) * 2.6)); v[1] = damp(v[1], vy, vy > 16 ? 7 : 3.2, dt);
    if ((this.tp -= dt) < 0) { this.tp = .4; proches(J); } const n = Math.min(6, Math.ceil(Math.hypot(v[0], v[1], v[2]) * dt / .6)) || 1, e = dt / n; for (let q = 0; q < n; q++) { p[0] = clamp(p[0] + v[0] * e, -1980, 1980); p[1] += v[1] * e; p[2] = clamp(p[2] + v[2] * e, -1980, 1980); pousse(J); } const h1 = sol(J, p[0], p[2]) + HMIN * .8; if (p[1] < h1) { p[1] = h1; v[1] = Math.max(0, v[1]); } this.h = p[1] - h1 + HMIN * .8;
    // le nez plonge quand il accelere, l'aile s'incline dans les virages
    const fx = ((v[0] - ax) * s - (v[2] - az) * c) / dt, vs = Math.hypot(v[0], v[2]), vl = v[0] * c + v[2] * s; this.tan = damp(this.tan, clamp(-fx * .0055, -.16, .16), 5, dt); this.roll = damp(this.roll, clamp(-(this.yr * vs * .010 + vl * .0065), -.46, .46), 3.6, dt); C.fov = damp(C.fov, 62 + vs * .20, 3, dt);
    const w = this.t, f = .35 + J.tempete * 3 + vs * .006; C.p[0] = p[0] + Math.sin(w * 1.7) * .018 * f; C.p[1] = p[1] + Math.sin(w * 2.3 + 1) * .026 * f; C.p[2] = p[2] + Math.cos(w * 1.3) * .018 * f; C.yaw = this.yaw + Math.sin(w * .9) * .0012 * f; C.pitch = clamp(this.pitch + this.tan, -1.45, .8); C.roll = this.roll + Math.sin(w * 1.1) * .004 * f; regime(1 + vs * .009 + Math.max(0, v[1]) * .016 + Math.abs(this.yr) * .05, J.snd.on ? .030 + vs * .0004 : 0);
    if ((this.te -= dt) < 0) { this.te = .6; J.explore(p[0], p[2], 175); voir(J); }
    if ((this.ts -= dt) < 0 && this.e) { this.ts = .15; const m = this.m, u = ((this.yaw % TAU) + TAU) % TAU; ecrit(this.e.a, `${Math.round(this.h)} m`); ecrit(this.e.d, dm(m ? Math.hypot(m.x - p[0], m.z - p[2]) : 0)); ecrit(this.e.c, CAPS[Math.round(u / TAU * 8) % 8]); this.e.classList.toggle('bas', this.h < 4); }
  } return C;
};
D.fin = function (J) { if (this.e) this.e.remove(); this.e = null; this.up = this.dn = 0; document.body.classList.remove('vole'); const s = this.son; this.son = null; if (s) { s.g.gain.setTargetAtTime(0, s.c.currentTime, .12); for (const [o] of s.O) o.stop(s.c.currentTime + .8); } if (this.tours) { this.tours = 0; J.refresh(); } J.sauve(); };
export const enVol = () => !!D.e;
export function piloter(J) {
  const m = J.salle && J.salle.bat || J.S.b.find(b => b.k === 'mairie'); if (!m || !m.o) return; if (!T.pret()) T.charge(); J.fondu(() => {
    const c = Math.cos(m.ry || 0), s = Math.sin(m.ry || 0), x = 7.4, z = -5.4; D.p[0] = m.x + c * x + s * z; D.p[2] = m.z - s * x + c * z; D.p[1] = m.o.y + 27.4; D.v.fill(0); D.yaw = viser(J, m); D.pitch = -.12; D.roll = D.tan = D.yr = D.t = D.ts = D.te = D.tp = D.tours = 0; D.h = 20; D.m = m; C.fov = 62; C.yaw = D.yaw; C.pitch = D.pitch; C.roll = 0; C.p[0] = D.p[0]; C.p[1] = D.p[1]; C.p[2] = D.p[2]; if (!J.vue(D)) return; document.body.classList.add('vole'); J.bruit('vol'); D.son = moteur(J); if (!J.S.n.dro) { J.S.n.dro = 1; setTimeout(() => D.e && J.ui.toast('Pouce gauche pour avancer, pouce droit pour regarder', true, 5200), 1400); }
    const e = D.e = ecran('drone', `${COINS}<header><p><span>Altitude</span><b class="vx-a"></b></p><p><span>Distance</span><b class="vx-l"></b></p><p><span>Cap</span><b class="vx-o"></b></p></header><button class="vx-x" data-z="x">${icon('retour')}<b>Rappeler</b></button><div class="vx-m"><button data-v="up" aria-label="Monter">${icon('jump')}</button><button data-v="dn" aria-label="Descendre">${icon('jump')}</button></div>`, a => { if (a === 'x') { J.bruit('tap'); J.fondu(() => J.vue(null)); } }); e.a = e.querySelector('.vx-a'); e.d = e.querySelector('.vx-l'); e.c = e.querySelector('.vx-o');
    for (const b of e.querySelectorAll('[data-v]')) { const k = b.dataset.v; let q = null; const stop = ev => { if (!q || ev.pointerId !== q[0]) return; q = null; D[k] = 0; b.classList.remove('on'); }; b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); q = [ev.pointerId, ev.clientX, ev.clientY]; D[k] = 1; b.classList.add('on'); try { b.setPointerCapture(ev.pointerId); } catch (x_) { /* essai */ } }); b.addEventListener('pointermove', ev => { if (!q || ev.pointerId !== q[0]) return; J.inp.look(ev.clientX - q[1], ev.clientY - q[2], .0052); q[1] = ev.clientX; q[2] = ev.clientY; }); b.addEventListener('pointerup', stop); b.addEventListener('pointercancel', stop); }
  });
}
export const etat = () => D; // pour les essais
