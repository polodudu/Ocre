// La station d'atterrissage : le sol s'ouvre, un plateau monte et descend, les vaisseaux civils apportent et emportent des marchandises.
// Une seule manoeuvre a la fois ; les vaisseaux attendent sous terre, rien ne se perd quand le joueur n'est pas la.
import { S, ev, hooks, VITE, totals, dirty } from './game.js?v=dd86f1b9';
import { RES } from './content.js?v=dd86f1b9';
import { trs, mat, clamp, lerp, smooth, TAU } from './math.js?v=dd86f1b9';
import * as Stock from './stock.js?v=dd86f1b9';
import * as Pe from './peuple.js?v=dd86f1b9';
import { icon, nf, tf } from './ui.js?v=dd86f1b9';
// ------------------------------------------------------------------ etat garde dans la partie : S.sta
const INIT = () => ({ v: [], r: [], o: null, q: 0, n: 0 }); // v : vaisseaux, r : retours promis, o : demande en cours, q : heure de jeu de la prochaine, n : compteur
const sta = () => S.sta && S.sta.v ? S.sta : (S.sta = Object.assign(INIT(), S.sta || {}));
const SOUTES = [0, 2000, 4500, 10000, 22000, 45000, 90000], QUATRE = ['fe', 'si', 'gl', 'vi'], TOUT = ['fe', 'si', 'gl', 'da', 'vi', 'ha'], VAL = { fe: 1, si: 1.3, gl: 1.7, da: 60, vi: 4, ha: 0 };
const DE = r => ({ fe: 'de fer', si: 'de silice', gl: 'de glace', da: 'données', vi: 'vivres', ha: 'habitants' })[r], NOM = r => r === 'vi' ? 'vivres' : r === 'ha' ? 'habitants' : RES[r].n.toLowerCase(), COUL = r => r === 'vi' ? '#a6dc6a' : r === 'ha' ? '#f0c9a0' : RES[r].c, IC = r => r === 'vi' ? 'serre' : r === 'ha' ? 'peuple' : r;
export const batiment = () => S.b.find(b => b.k === 'station'), ouverte = () => { const b = batiment(); return !!(b && b.lv && !b.dmg); };
export const niveau = () => { const b = batiment(); return b && b.lv ? Math.min(6, b.lv) : 0; };
const total = () => niveau() ? 1 + niveau() : 0, soute = () => SOUTES[niveau()], sieges = () => 4 + 2 * niveau();
const poids = c => { let s = 0; for (const r in c || {}) if (r !== 'ha') s += c[r] * (r === 'da' ? 5 : 1); return s; }, vide = c => !Object.values(c || {}).some(v => v >= .5);
const propre = c => { const o = {}; for (const r of TOUT) if (c && c[r] >= .5) o[r] = Math.round(c[r]); return o; };
export const texte = lv => `${1 + Math.min(6, lv)} quais, soutes de ${nf(SOUTES[Math.min(6, lv)])}`; // sur la fiche du batiment
const aQuai = () => sta().v.filter(v => v.s !== 'ciel').length;
// ------------------------------------------------------------------ ce que les autres modules utilisent
export const quais = () => ({ libres: Math.max(0, total() - aQuai()), total: total(), soute: soute() });
export function arrive({ id, de, esp, cargo, mot, vers } = {}) { // un vaisseau vient se poser. Faux s'il est deja venu, ou sans station
  if (!niveau()) return false; const s = sta(); id = id || 'v' + (++s.n).toString(36) + Date.now().toString(36); if (s.v.some(v => v.id === id)) return false; const c = propre(cargo), v = { id, de: de || 'Un inconnu', esp: esp || '', c, mot: mot || '', s: 'ciel', k: c.ha ? 'p' : 'f' }; if (vers) v.vers = vers; s.v.push(v); return v;
}
export function envoie({ vers, n, cargo, id } = {}) { // un vaisseau part avec ce qu'on lui confie. Rend le vol, ou la raison en clair
  if (!batiment() || !niveau()) return "Il faut d'abord une station d'atterrissage"; if (!ouverte()) return 'La station est abîmée : répare-la'; const c = propre(cargo), s = sta(); if (id && s.v.some(v => v.id === id)) return 'Ce vaisseau est déjà en route';
  if (poids(c) > soute() + .5) return `La soute ne prend que ${nb(soute())} unités`; if ((c.ha || 0) > sieges()) return `Pas plus de ${sieges()} passagers`; const m = manque(c); if (m) return m;
  let v = s.v.find(q => q.s === 'quai' && !q.d && vide(q.c) && (q.vers && q.vers === vers || n && q.de === n)); if (!v && !quais().libres) { v = s.v.find(q => q.s === 'quai' && !q.d && vide(q.c) && q.p); if (!v) return 'Tous les quais sont pris'; }
  payer(c); if (!v) { v = { id: id || 'e' + (++s.n).toString(36) + Date.now().toString(36), de: n || 'Toi', esp: '', c: {}, mot: '', k: c.ha ? 'p' : 'f', moi: 1 }; s.v.push(v); } v.s = 'part'; v.e = c; v.pour = n || v.de; if (vers) v.vers = vers; if (id) v.id = id; return v;
}
function manque(c) { if (VITE.on) return ''; for (const r in c) { const a = r === 'vi' ? Pe.rations() : r === 'ha' ? (S.co ? Math.max(0, Pe.libres() - 1) : 0) : S.res[r]; if (a < c[r] - .5) return r === 'ha' ? "Pas assez d'habitants libres" : `Il te manque ${nb(c[r] - a)} ${DE(r)}`; } return ''; }
function payer(c) { if (VITE.on) return; for (const r in c) if (r === 'vi') S.vi = Math.max(0, S.vi - c.vi); else if (r === 'ha') { S.co.n = Math.max(1, S.co.n - c.ha); Pe.repartir(); } else S.res[r] = Math.max(0, S.res[r] - c[r]); }
const nb = v => Math.round(v).toLocaleString('fr-FR');
function prend(r, q) { // decharge : ce qui tient vraiment dans les reserves
  if (VITE.on) return q; if (r === 'da') { S.res.da += q; return q; } if (r === 'vi') return Pe.donnerVivres(q); if (r === 'ha') return Pe.accueillir(q); const a = clamp(totals().cap - S.res[r], 0, q); S.res[r] += a; return a;
}
// ------------------------------------------------------------------ dechargement : il avance avec le temps, meme jeu ferme
export function decharger(v) {
  if (!v || v.s !== 'quai' || v.d || vide(v.c)) return '';
  const p = {}; for (const r in v.c) if (r === 'ha' ? Pe.place() > 0 || VITE.on : r === 'da' || VITE.on || (r === 'vi' ? Pe.viMax() - S.vi > .5 : totals().cap - S.res[r] > .5)) p[r] = v.c[r]; if (!Object.keys(p).length) return v.c.ha ? "Pas de logement libre : agrandis les quartiers" : 'Tes réserves sont pleines'; if (v.x) { const m = manque(v.x); if (m) return m; payer(v.x); v.e = v.x; v.troc = 1; delete v.x; } const T = 22 + 34 * clamp(poids(v.c) / Math.max(1, soute())); v.d = { a: S.t, b: S.t + T * 1000, u: 0, p }; delete v.plein; return '';
}
function avance(v, u) { const d = v.d, k = u - d.u; if (k <= 0) return; for (const r in d.p) if (r !== 'ha' && v.c[r]) v.c[r] = Math.max(0, v.c[r] - prend(r, d.p[r] * k)); d.u = u; }
function termine(v, quiet) {
  avance(v, 1); if (v.d.p.ha && v.c.ha) v.c.ha -= prend('ha', v.c.ha); const eu = v.d.p; delete v.d; for (const r in v.c) if (v.c[r] < .5) delete v.c[r]; if (vide(v.c)) { v.c = {}; v.f = S.t; if (v.e) v.s = 'part'; } else v.plein = 1; dirty(); if (eu.ha && !quiet && JJ) debarque(JJ, Math.round(eu.ha)); ev.emit('station', 'decharge', v, quiet, eu);
}
hooks.push({ next: () => { let t = 0; const s = S.sta; if (!s || !s.v) return 0; for (const v of s.v) if (v.d && (!t || v.d.b < t)) t = v.d.b; for (const r of s.r) if (!t || r.t < t) t = r.t; return t; }, run: quiet => { const s = sta(); for (const v of s.v) if (v.d && v.d.b <= S.t + 1) return termine(v, quiet); const i = s.r.findIndex(r => r.t <= S.t + 1); if (i >= 0) { const r = s.r.splice(i, 1)[0]; arrive({ de: r.de, esp: r.esp, cargo: r.c, mot: r.mot }); const v = s.v[s.v.length - 1]; if (v) v.p = 1; } } });
// ------------------------------------------------------------------ vaisseaux de passage : ils demandent, on accepte ou pas
const NOMS = ['Aldébaran', 'Corvus', 'Sirocco', 'Tramontane', 'Borée', 'Harmattan', 'Cassiope', 'Orphée', 'Fomalhaut', 'Antarès', 'Mistral', 'Persée', 'Capella', 'Vendémiaire'], ESP = ['echa', 'naut', 'grav'];
const rond = v => v < 100 ? Math.max(5, Math.round(v / 5) * 5) : v < 1000 ? Math.round(v / 10) * 10 : v < 10000 ? Math.round(v / 50) * 50 : Math.round(v / 500) * 500;
export function demande(force) { // force : 'don', 'troc' ou 'gens'
  const s = sta(), T = totals(), h = Math.random, L = [['don', 1], ['troc', 1.2], ['gens', S.co && Pe.place() > 1 ? 1 : 0]], k = force || (() => { const p = L.filter(q => q[1] && q[0] !== s.dk), t = p.reduce((a, q) => a + q[1], 0); let r = h() * t; for (const q of p) if ((r -= q[1]) <= 0) return q[0]; return 'don'; })(); s.dk = k; const o = { k, de: NOMS[Math.floor(h() * NOMS.length)], esp: k === 'gens' ? Pe.espece() : ESP[Math.floor(h() * 3)], c: {}, f: S.t + 300e3, vu: 0 }, base = clamp(T.cap * (.06 + .05 * h()), 150, soute());
  if (k === 'don') o.c.vi = S.co ? rond(clamp(Pe.viMax() * (.18 + .15 * h()), 20, 900)) : 40; else if (k === 'gens') o.c.ha = Math.max(2, Math.min(sieges(), Pe.place(), 2 + Math.floor(h() * 4))); else { const [a, b] = [['gl', 'fe'], ['gl', 'fe'], ['si', 'fe'], ['fe', 'si']][Math.floor(h() * 4)]; o.c[a] = rond(base / VAL[a]); o.x = { [b]: rond(base * .84 / VAL[b]) }; } return (s.o = o);
}
const phrase = o => o.k === 'don' ? `Le cargo ${o.de} a ${nb(o.c.vi)} vivres en trop. Il te les offre.` : o.k === 'gens' ? `Le ${o.de} transporte une famille de ${o.c.ha} personnes. Elle aimerait s'installer ici.` : (() => { const a = Object.keys(o.c)[0], b = Object.keys(o.x)[0]; return `Le cargo ${o.de} échange ${nb(o.c[a])} ${DE(a)} contre ${nb(o.x[b])} ${DE(b)}.`; })();
const court = o => o.k === 'don' ? `Offre ${nb(o.c.vi)} vivres` : o.k === 'gens' ? `Une famille de ${o.c.ha}` : (() => { const a = Object.keys(o.c)[0], b = Object.keys(o.x)[0]; return `${nf(o.c[a])} ${NOM(a)} contre ${nf(o.x[b])} ${NOM(b)}`; })();
export function accepter() { const s = sta(), o = s.o; if (!o) return; s.o = null; const v = arrive({ de: o.de, esp: o.esp, cargo: o.c, mot: phrase(o) }); if (v) { v.p = 1; if (o.x) v.x = o.x; } return v; }
export function refuser() { sta().o = null; }
// ------------------------------------------------------------------ la manoeuvre : portes, plateau, vaisseau
const HZ = -9, LARG = 5.6, FOND = -16.8; // plateau en bas ; course d'un vantail ; place d'un vaisseau dans la galerie
let B0 = null, O = null, JJ = 0; // batiment, objet dessine
const M = { on: 0, k: 0, v: null, e: 0, t: 0, a: 0, ac: 0, h: HZ, hv: 0, hc: HZ, q: 0, qc: 0, gal: 1, x: 0, y: 0, z: 0, ry: 0, pi: 0, g: 1, f: 0, fa: 0, vu: 0, dz: 0, az: 0, att: 0, sort: 0 };
export const manoeuvre = () => M.on ? M : null;
const glisser = () => Math.max(0, (M.a - .15) / .85), course = () => { const q = glisser(); return LARG * q * q * (3 - 2 * q); }, chute = () => Math.min(1, M.a / .15) * .5;
const px = (u, v) => O.x + O.C * u + O.S * v, pz = (u, v) => O.z - O.S * u + O.C * v;
function poser(b) { // le batiment a change : on repart de lui
  B0 = b || null; O = b && b.o || null; if (!O) return; O.C = Math.cos(O.ry || 0); O.S = Math.sin(O.ry || 0); const J = JJ, h = (u, v) => J ? J.gy(px(u, v), pz(u, v)) - O.y : 0; M.gal = Math.min(h(5.8, -17), h(-5.8, -17), h(5.8, -25.6), h(-5.8, -25.6), h(0, -21)) > -2.45 ? 1 : 0; // le terrain descend trop derriere : pas de galerie, le vaisseau reste sur le plateau
}
function raz() { M.on = 0; M.v = null; M.a = M.ac = 0; M.h = M.hc = HZ; M.hv = 0; M.q = M.qc = 0; M.sort = 0; M.att = 0; FO.dedans = 0; }
// le puits et ses pieces, pour les pas du joueur (player.js)
const FO = { o: null, dedans: 0, plein: 0,
  loc(x, z) { const dx = x - O.x, dz = z - O.z; this.u = O.C * dx - O.S * dz; this.v = O.S * dx + O.C * dz; },
  nav(u, v) { const c = Math.cos(M.ry - O.ry), s = Math.sin(M.ry - O.ry), a = u - M.lx, b = v - M.lz; this.a = c * a - s * b; this.b = s * a + c * b; },
  sol(x, z, haut) { // hauteur sous les pieds : vantail, plateau, dessus du vaisseau, fond du puits
    this.plein = 0; this.loc(x, z); const u = this.u, v = this.v, U = Math.abs(u); let y = -1e9; if (M.on && M.pres) { this.nav(u, v); const t = M.y + 5.25; if (Math.abs(this.a) < 1.7 && Math.abs(this.b) < 6.6 && haut >= t) y = t; }
    if (U < 5.75 && Math.abs(v) < 8.45) { const t = O.y + 1 - chute(); if (M.a <= .001 || (U > course() - .05 && haut >= t)) return Math.max(y, t); this.plein = 1; const p = O.y + M.h; return Math.max(y, haut >= p ? p : O.y + HZ); } if (U < 5.2 && v < -8.3 && v > -25.4 && haut < O.y - 2.6 && M.a > 0) { this.plein = 1; return O.y + HZ; } return y; },
  mur(p, r, max) { // parois du puits, de la galerie, et coque du vaisseau
    this.loc(p[0], p[2]); let u = this.u, v = this.v, m = 0; const y = p[1] - O.y; this.dedans = 0; if (M.a > .001 && y < .3 && Math.abs(u) < 6.3 && v < 9 && v > -26 && (v > -9 || y < -2.4)) { this.dedans = 1; const bas = y < -4.8 && M.q > .85, u0 = u, v0 = v, dessous = M.h > y + .7; if (v < -8.3 - (dessous ? -.5 : .05) && bas) { u = clamp(u, -4.8 + r, 4.8 - r); v = clamp(v, -24.7 + r, dessous ? -8.4 - r : 9); } else { u = clamp(u, -5.62 + r, 5.62 - r); v = clamp(v, bas && Math.abs(u) < 4.8 - r ? -9 : -8.32 + r, 8.32 - r); } if (u !== u0 || v !== v0) m = 1; }
    if (M.on && M.pres) { this.nav(u, v); const f = p[1], lo = f + .3, hi = f + 1.55; let a = this.a, b = this.b, k = 0; if (hi > M.y + 1.75 && lo < M.y + 4.9) { const A = 2.05 + r, Z = 7.1 + r; if (Math.abs(a) < A && Math.abs(b) < Z) { if (A - Math.abs(a) < Z - Math.abs(b)) a = Math.sign(a || 1) * A; else b = Math.sign(b || 1) * Z; k = 1; } }
      if (hi > M.y + 2.45 && lo < M.y + 4.75) for (let i = 0; i < 4; i++) { const cx = i & 1 ? 4.15 : -4.15, cz = i & 2 ? 2.95 : -3.55, d = Math.hypot(a - cx, b - cz), R = 1.06 + r; if (d < R && d > 1e-3) { a = cx + (a - cx) / d * R; b = cz + (b - cz) / d * R; k = 1; } } if (k) { const c = Math.cos(M.ry - O.ry), s = Math.sin(M.ry - O.ry), da = a - this.a, db = b - this.b, l = Math.hypot(da, db), q = l > max ? max / l : 1; u += (c * da + s * db) * q; v += (-s * da + c * db) * q; m = 1; } }
    if (m) { p[0] = px(u, v); p[2] = pz(u, v); } return m; },
  haut(p, dy) { // plafond : galerie, vantaux entrouverts, ventre du vaisseau
    this.loc(p[0], p[2]); const t = p[1] + 1.8; let l = 1e9; if (this.dedans) { if (this.v < -8.3) l = O.y - 3.15; else if (M.a > .001 && Math.abs(this.u) > course() + .1) { const b = O.y + 1 - chute() - .44; if (t <= b + .1) l = b; } } if (M.on && M.pres) { this.nav(this.u, this.v); const b = M.y + 1.75; if (Math.abs(this.a) < 2.1 && Math.abs(this.b) < 7 && t <= b + .15) l = Math.min(l, b); } return Math.max(0, Math.min(dy, l - t)); } };
const joueur = J => J.pl && J.pl.p && !J.dedans ? J.pl.p : null;
function libre(J, m = 0) { const p = joueur(J); if (!p) return true; FO.loc(p[0], p[2]); return !(Math.abs(FO.u) < 6.4 + m && Math.abs(FO.v) < 9 + m && p[1] - O.y < 12); } // personne sur l'aire d'atterrissage
const sur = J => { const p = joueur(J); if (!p) return false; FO.loc(p[0], p[2]); return Math.abs(FO.u) < 5.8 && Math.abs(FO.v) < 8.5 && p[1] < O.y + .8; }; // dans le puits ou sur le plateau
const dessus = J => { const p = joueur(J); if (!p) return false; FO.loc(p[0], p[2]); return Math.abs(FO.u) < 5.9 && Math.abs(FO.v) < 8.6 && p[1] < O.y + 4; };
const son = (J, k, x = 1) => { if (!J.chezMoi) return; const c = J.E && J.E.pos; if (!c || !O) return; const n = k === 'stavol' || k === 'stapose' || k === 'stadecolle', d = n ? Math.hypot(c[0] - M.x, c[1] - M.y, c[2] - M.z) : Math.hypot(c[0] - O.x, c[1] - O.y, c[2] - O.z), g = (J.dedans ? .25 : 1) * x / (1 + d / 90) * (1 - smooth(500, 1100, d)); if (g > .02) J.bruit(k, g); };
function commence(J, k, v) { const h = [...v.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); M.on = 1; M.k = k; M.v = v; M.e = 0; M.t = 0; M.pi = 0; M.g = k === 1 ? 0 : 1; M.f = k === 1 ? 1 : 0; M.fa = M.f; M.az = O.ry + Math.PI + ((h % 100) / 100 - .5) * 2.2; M.vu = 0; M.att = 0; M.lx = 0; M.lz = k === 1 ? 0 : M.gal ? FOND : 0; M.dz = M.lz; M.ry = O.ry; M.x = px(0, M.lz); M.z = pz(0, M.lz); M.y = O.y + (k === 1 ? 500 : HZ); M.pres = 0; }
const vers = (c, v, m, dt) => { const d = c - v; return Math.abs(d) < m * dt ? c : v + Math.sign(d) * m * dt; };
function etape(e) { M.e = e; M.t = 0; }
function plateau(dt) { const d = M.hc - M.h, f = Math.sqrt(2 * .9 * Math.abs(d)), c = Math.sign(d) * Math.min(1.9, f); M.hv = vers(c, M.hv, 1.4, dt); if (Math.abs(d) < .02 && Math.abs(M.hv) < .3) { M.h = M.hc; M.hv = 0; } else M.h += M.hv * dt; }
function bouge(J, dt) { // tout avance ici, que le joueur regarde ou non
  const a0 = M.a, q0 = M.q, h0 = M.h, dans = sur(J); M.a = vers(M.ac, M.a, .20, dt); M.q = vers(M.qc, M.q, .42, dt); if (M.ac < M.a && (dans || M.h > -.7)) M.a = a0; plateau(dt); if (M.a !== a0 && !M.sa) { M.sa = 1; son(J, 'staporte'); } else if (M.a === a0 && M.sa) { M.sa = 0; son(J, 'stachoc'); } if (M.h !== h0 && !M.sh) { M.sh = 1; son(J, 'staplat'); } else if (M.h === h0 && M.sh) { M.sh = 0; son(J, 'stachoc', .7); } if (M.q !== q0 && !M.sq) { M.sq = 1; son(J, 'staporte', .5); } else if (M.q === q0) M.sq = 0;
  if (!M.on) { // au repos : tout se referme, sauf si quelqu'un est en bas ; on le remonte
    if (dans || FO.dedans) { if (Math.abs(FO.v) < 8.3 && (M.sort += dt) > 2.5) { M.ac = 1; if (M.a > .98) M.hc = 1; } else if (FO.v < -8.3) { M.ac = 1; M.qc = 1; } } else if (M.h > -.6 && dessus(J)) M.hc = 1; /* il est sur le plateau, en haut : on attend qu'il s'ecarte */ else { M.sort = 0; M.hc = HZ; M.qc = 0; if (M.h < -.7) M.ac = 0; } return; }
  M.t += dt; const y0 = O.y + 1; M.fa += (M.f - M.fa) * Math.min(1, dt * 2.2);
  if (M.k === 1) { if (M.e < 2 && M.t > (M.e ? 0 : 3)) { M.ac = 1; if (M.a > .97) M.hc = 1; }
    if (M.e === 0) { if (!M.vu) { M.vu = 1; son(J, 'staalarme'); } const T = 15, w = clamp(M.t / T), q = 1 - w, D = 1500 * Math.pow(q, 2.1), A = 30 + 520 * Math.pow(q, 1.7), dx = Math.sin(M.az), dz = Math.cos(M.az); M.x = O.x + dx * D; M.z = O.z + dz * D; M.y = y0 + A; const c = Math.atan2(-dx, -dz), k = smooth(.70, .98, w); let e = O.ry - c; e = Math.atan2(Math.sin(e), Math.cos(e)); M.ry = c + e * k; M.pi = .05 + .20 * smooth(.25, .6, w) * (1 - smooth(.75, 1, w)); M.g = smooth(.80, .97, w); M.f = 1; if (w > .45 && M.vu === 1) { M.vu = 2; son(J, 'stavol', 3); } if (w >= 1) etape(1); }
    else if (M.e === 1) { const pret = M.a >= .999 && M.h === 1 && (M.d0 || libre(J)); if (!M.d0) { M.x = O.x; M.z = O.z; M.y = y0 + 30 + Math.sin(M.t * 1.1) * .5; M.ry = O.ry; M.pi *= .97; if (pret) { M.d0 = 1; M.t = 0; M.yd = M.y - y0; son(J, 'stapose', 1.6); } else if (M.a >= .999 && M.h === 1 && !libre(J) && (M.att -= dt) <= 0) { M.att = 14; J.ui.toast('Écarte-toi : un vaisseau veut se poser'); } } else { const w = clamp(M.t / 8.5), q = 1 - w; M.y = y0 + M.yd * (q * q * (1.6 - .6 * q)); M.pi *= .96; M.f = .55 + .45 * q; if (w >= 1) { M.d0 = 0; M.y = y0; M.f = 0; etape(2); son(J, 'stachoc', 1.4); secousse(J, .02); M.v.s = 'quai'; M.v.t = S.t; ev.emit('station', 'pose', M.v, false); } } M.g = 1; }
    else if (M.e === 2) { M.y = y0 - .10 * Math.sin(Math.min(1, M.t / .5) * Math.PI); if (M.t > 1.8) { M.hc = HZ; etape(3); } }
    else if (M.e === 3) { M.y = O.y + M.h; if (M.h < -7.5 && M.gal) M.qc = 1; if (M.h === HZ && M.t > 1) etape(M.gal ? 4 : 6); }
    else if (M.e === 4) { M.y = O.y + HZ - 1.05 * (1 - M.g); M.g = vers(.32, M.g, .55, dt); if (M.g < .33 && M.q > .98) { etape(5); son(J, 'staroule'); } }
    else if (M.e === 5) { const w = clamp(M.t / 6.5); M.lz = FOND * smooth(0, 1, w); M.y = O.y + HZ - 1.05 * (1 - M.g); if (w >= 1) { M.qc = 0; etape(6); } }
    else if (M.e === 6) { M.ac = dans ? 1 : 0; if (M.t > .5 && (M.q === 0 || !M.gal) && (M.a === 0 || dans)) fini(J); }
  } else { M.ac = M.e < 5 ? 1 : M.ac;
    if (M.e === 0) { if (!M.vu) { M.vu = 1; son(J, 'staalarme'); } M.y = O.y + HZ - 1.05 * (1 - M.g); if (M.gal) { M.g = .32; M.qc = 1; if (M.q > .98 && M.a > .5) { etape(1); son(J, 'staroule'); } } else if (M.a > .98) etape(2); }
    else if (M.e === 1) { const w = clamp(M.t / 6.5); M.lz = FOND * (1 - smooth(0, 1, w)); M.g = .32; M.y = O.y + HZ - 1.05 * (1 - M.g); if (w >= 1) { M.qc = 0; etape(2); } }
    else if (M.e === 2) { M.g = vers(1, M.g, .6, dt); M.y = O.y + M.h - 1.05 * (1 - M.g); if (M.g === 1 && M.a > .98) M.hc = 1; if (M.h === 1) etape(3); }
    else if (M.e === 3) { M.y = y0; M.f = smooth(.6, 2.6, M.t); if (M.t > .5 && M.vu === 1) { M.vu = 2; son(J, 'stadecolle', 2); } if (M.t > 2.9) { etape(4); secousse(J, .018); } }
    else if (M.e === 4) { const t = M.t, w = Math.max(0, t - 5), hh = t < 5 ? 1.25 * t * t : 31.25 + 12.5 * w + 1.3 * w * w, D = 9.5 * w * w; M.f = 1; M.g = 1 - smooth(1.6, 3.4, t); M.pi = .30 * smooth(4.4, 7, t); M.ry = O.ry + .5 * smooth(5, 11, t); const c = Math.sin(O.ry + .25 * smooth(5, 11, t)), s = Math.cos(O.ry + .25 * smooth(5, 11, t)); M.x = O.x + c * D; M.z = O.z + s * D; M.y = y0 + hh; M.lx = 0; M.lz = D > .01 ? 1e5 : 0; if (t > 6.5) { if (M.h < .9 || !dessus(J)) M.hc = HZ; if (M.h < -.7) M.ac = 0; } if (t > 17 && (M.a === 0 || dans || M.h > .9)) fini(J); }
  }
  if (M.lz < 1e4) { M.x = M.k === 1 && M.e === 0 ? M.x : px(M.lx = 0, M.lz); M.z = M.k === 1 && M.e === 0 ? M.z : pz(0, M.lz); } if (M.k === 1 && M.e === 0) { M.lx = 0; M.lz = 0; } M.pres = M.lz < 1e4 && M.y < O.y + 45 && !(M.k === 1 && M.e === 0) ? 1 : 0;
}
function fini(J) { const v = M.v, k = M.k; M.on = 0; M.v = null; M.pres = 0; M.sort = 0; if (k === 2) { const s = sta(), i = s.v.indexOf(v); if (i >= 0) s.v.splice(i, 1); if (v.p && v.e && !vide(v.e) && !v.troc) promesse(v); ev.emit('station', 'decolle', v, false); } if (J.chezMoi) J.sauve(); }
function promesse(v) { // on lui a confie des marchandises de bon coeur : il revient avec un peu mieux
  let val = 0; for (const r in v.e) val += v.e[r] * VAL[r]; if (val < 20) return; const T = totals(), L = ['fe', 'si', 'gl'].filter(r => !v.e[r]).sort((a, b) => S.res[a] / T.cap - S.res[b] / T.cap), r = L[0]; const c = r ? { [r]: rond(Math.min(soute(), val * 1.18 / VAL[r])) } : { da: Math.max(1, Math.round(val / VAL.da)) }; sta().r.push({ t: S.t + (8 + Math.random() * 6) * 60e3, de: v.de, esp: v.esp, c, mot: `Le ${v.de} est de retour. En échange de ton chargement, il te rapporte ce que tu vois.` });
}
const secousse = (J, k) => { const c = J.E && J.E.pos; if (!c || J.dedans) return; const d = Math.hypot(c[0] - O.x, c[2] - O.z); J.E.shake = Math.max(J.E.shake || 0, k * Math.max(0, 1 - d / 110)); };
// ------------------------------------------------------------------ poussiere, flammes, feux
const POT = [[4.15, 2.95], [-4.15, 2.95], [4.15, -3.55], [-4.15, -3.55]], TUY = [1.05, -1.05], FL = []; for (let i = 0; i < 14; i++) FL.push({ a: [0, 0, 0], b: [0, 0, 0], r: 1, c: [.45, .62, 1], i: 1, once: 1 });
function effets(J, dt) {
  const c = J.E.pos, fx = J.fx, d0 = Math.hypot(O.x - c[0], O.z - c[2]), ie = 1 / Math.sqrt(J.E.expo || 1); if (M.a > 0 && d0 < 260) { // gyrophares et buee du puits
    const t = J.temps * 3.6, n = J.E.night; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, a = t + i * Math.PI, x = px(13.6 * s, 4.4 * s), z = pz(13.6 * s, 4.4 * s), y = O.y + 9.05, e = Math.max(0, Math.cos(a)); if (e > .55 && (fi2[i] -= dt) < 0) { fi2[i] = .05; fx.add(x, y, z, { s: .5 + d0 * .006, l: .12, c: [1, .40, .07], a: 1.5 * ie * e, k: 1 }); } if (n > .25) { const f = FL[i]; f.a[0] = x; f.a[1] = y; f.a[2] = z; f.b[0] = x + Math.sin(a) * 7; f.b[1] = y - .6; f.b[2] = z + Math.cos(a) * 7; f.r = .8; f.c[0] = 1; f.c[1] = .42; f.c[2] = .08; f.i = .10 * ie * n; fx.beams.push(f); } }
    if (M.a < .999 && M.a > .1 && M.ac > M.a) fx.emit('stabu', dt, 16, () => { const s = Math.random() < .5 ? 1 : -1, u = s * course(), v = (Math.random() - .5) * 15; fx.add(px(u, v), O.y + .4, pz(u, v), { vx: -O.C * s * 1.2, vz: O.S * s * 1.2, vy: 1.1 + Math.random(), s: .7, g: 1.5, l: 2.2, dr: .8, wd: .3, c: [.62, .60, .58], a: .22 }); });
    if (M.a > .3 && d0 < 160) fx.emit('stalu', dt, 5, () => { const u = (Math.random() - .5) * 7, v = (Math.random() - .5) * 12; fx.add(px(u, v), O.y - 4 + Math.random() * 3.6, pz(u, v), { vy: .25, s: 4.5, g: .5, l: 1.8, c: [1, .66, .36], a: .035 * ie, k: 1, fi: .4 }); }); }
  if (!M.on || M.fa < .02 || (M.k === 1 && M.e > 2)) return; const cd = Math.hypot(M.x - c[0], M.y - c[1], M.z - c[2]); if (cd > 2600) return; const C = Math.cos(M.ry), Z = Math.sin(M.ry), cp = Math.cos(M.pi), sp = Math.sin(M.pi), W = (u, y, v, o) => { const y1 = y * cp + v * sp, v1 = v * cp - y * sp; o[0] = M.x + C * u + Z * v1; o[1] = M.y + y1; o[2] = M.z - Z * u + C * v1; }; let n = 2; const vol = M.k === 1 ? (M.e === 0 ? 1 - smooth(9, 14, M.t) : 0) : M.e === 4 ? smooth(4.2, 6, M.t) : 0, por = M.k === 1 ? (M.e === 0 ? smooth(6, 12, M.t) : 1) * M.fa : M.fa * (M.e === 4 ? 1 - .8 * smooth(5, 9, M.t) : 1), tr = 1 + .16 * Math.sin(J.temps * 47) + .10 * Math.sin(J.temps * 71), g = Math.max(1, cd * .0022);
  if (por > .03) for (let i = 0; i < 4; i++) { const f = FL[n++], [u, v] = POT[i]; W(u, 2.42, v, f.a); W(u, 2.42 - (1.4 + 2.6 * por) * tr, v, f.b); f.r = .62 * g; f.c[0] = .42; f.c[1] = .62; f.c[2] = 1; f.i = 1.35 * por * ie; fx.beams.push(f); const e = FL[n++]; W(u, 2.42, v, e.a); W(u, 2.42 - (.7 + 1.1 * por) * tr, v, e.b); e.r = .30 * g; e.c[0] = 1; e.c[1] = .92; e.c[2] = .86; e.i = 2.2 * por * ie; fx.beams.push(e); }
  if (vol > .03) for (const u of TUY) { const f = FL[n++]; W(u, 3.5, -7.5, f.a); W(u, 3.5, -7.5 - (3 + 7 * vol) * tr, f.b); f.r = .95 * g; f.c[0] = .45; f.c[1] = .62; f.c[2] = 1; f.i = 1.6 * vol * ie; fx.beams.push(f); }
  if (cd < 900 && J.E.night > .2) fx.emit('stafeu', dt, 14, () => { W(0, 1.6, 0, TMP); fx.add(TMP[0], TMP[1], TMP[2], { s: 3.2 * g, l: .14, c: [.55, .7, 1], a: .10 * ie, k: 1 }); });
  const h = M.y - O.y - 1; if (h < 26 && h > -1 && M.fa > .15 && cd < 420) { const k = (1 - h / 26) * M.fa, T = J.dust(); fx.emit('stapou', dt, 34 * k, () => { const a = Math.random() * TAU, r = 5 + Math.random() * 9 + h * .25, v = 7 + 12 * Math.random(); fx.add(O.x + Math.cos(a) * r, O.y + 1.2 + Math.random() * .6, O.z + Math.sin(a) * r, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: .5 + Math.random() * 1.6, s: 1.1, g: 3.2, l: 2.8, dr: 1.15, wd: .3, c: T, a: .34 * k }); }); }
}
const TMP = [0, 0, 0], fi2 = [0, 0];
// de vraies lampes dans le puits, et la lueur des reacteurs sur tout ce qu'ils survolent
function lampes(A, J) {
  if (!O || !J.E) return; const c = J.E.pos, d = Math.hypot(O.x - c[0], O.z - c[2]), k = 1 / Math.max(.02, J.E.expo || 1); let n = 0; const pose = (x, y, z, r, a, b, e) => { const i = (5 - n++) * 8; A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = r; A[i + 4] = a * k; A[i + 5] = b * k; A[i + 6] = e * k; A[i + 7] = 0; };
  if (M.a > 0 && d < 170) { const q = smooth(0, .35, M.a) * LUM; pose(px(4.4, 4.6), O.y - 3.6, pz(4.4, 4.6), 15, 1.0 * q, .74 * q, .46 * q); pose(px(-4.4, -4.6), O.y - 3.6, pz(-4.4, -4.6), 15, 1.0 * q, .74 * q, .46 * q); pose(px(0, 0), O.y - 8.2, pz(0, 0), 13, .30 * q, .62 * q, .80 * q); if (M.q > 0) pose(px(0, -15), O.y - 4.4, pz(0, -15), 17, .95 * q * M.q, .70 * q * M.q, .42 * q * M.q); }
  if (M.on && M.fa > .05 && !(M.k === 1 && M.e > 2) && M.y - O.y < 60 && d < 400) { const q = 2.1 * LUM * M.fa * (.92 + .16 * Math.random()); pose(M.x, M.y + 1.2, M.z, 30, .46 * q, .66 * q, 1.0 * q); }
}
const LUM = 1.5;
// ------------------------------------------------------------------ petite carte de demande, en bas de l'ecran
let D = null; function carte(J) {
  const o = S.sta && S.sta.o, ok = o && J.chezMoi && J.mode === 'play' && !J.pause && !J.enVue && !J.conduit && !J.attaque && !J.raid && o.vu < 42 && !document.getElementById('hud').hidden && !document.querySelector('#hud.placing'); if (!ok) { if (D && !D.hidden) { D.hidden = true; document.body.classList.remove('offre'); } return; }
  if (!D) { D = document.createElement('div'); D.id = 'sta-o'; D.className = 'glass'; D.hidden = true; document.getElementById('hud').append(D); D.addEventListener('pointerdown', e => e.stopPropagation()); D.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; e.stopPropagation(); J.bruit('tap'); if (b.dataset.s === '1') { accepter(); J.ui.toast('Accordé : il arrive'); } else if (b.dataset.s === '0') refuser(); else J.ui.open('station'); D.hidden = true; document.body.classList.remove('offre'); }); }
  if (D.o !== o) { D.o = o; D.innerHTML = `<button data-s="2" class="tx"><b>${o.k === 'gens' ? "Une famille veut s'installer" : 'Un cargo veut se poser'}</b><small>${court(o)}</small></button><button data-s="0" class="n">Non</button><button data-s="1" class="o">Oui</button>`; } if (D.hidden) { D.hidden = false; document.body.classList.add('offre'); }
}
// ------------------------------------------------------------------ panneau
let choix = null; const PAS = () => { const s = soute(); return s < 3000 ? 100 : s < 12000 ? 250 : s < 50000 ? 1000 : 2500; };
const puces = c => Object.keys(c).filter(r => c[r] >= .5).map(r => `<span>${icon(IC(r), COUL(r))}${nb(c[r])} ${NOM(r)}</span>`).join('');
const etat = v => M.on && M.v === v ? (M.k === 1 ? (M.e < 2 ? 'Il se pose' : 'Il rejoint son quai') : M.e < 4 ? 'Il monte vers la surface' : 'Il décolle') : v.s === 'ciel' ? (quais().libres ? 'Il attend son tour pour se poser' : 'Il attend un quai libre') : v.s === 'part' ? 'Prêt à partir' : v.d ? 'Déchargement' : vide(v.c) ? 'Soute vide' : v.plein ? (v.c.ha ? 'Ils attendent un logement' : 'Réserve pleine : le reste attend à bord') : 'À quai';
const img = v => v.esp ? `<img src="img/${v.esp}.jpg" alt="">` : `<i>${icon('navette')}</i>`;
function fiche(v) {
  const q = v.s === 'quai' && !(M.on && M.v === v), plein = !vide(v.c), ch = choix && choix.id === v.id; let h = `<div class="sv"><header>${img(v)}<div><h3>${v.moi ? 'Navette pour ' + esc(v.pour) : esc(v.de)}</h3><small data-e="${v.id}">${etat(v)}</small></div></header>`; if (v.mot && plein && q) h += `<p>${esc(v.mot)}</p>`; const c = v.s === 'part' ? v.e || {} : v.c; if (!vide(c)) h += `<div class="pu" data-c="${v.id}">${puces(c)}</div>`;
  if (v.d) h += `<div class="pg"><u data-p="${v.id}"></u></div>`; else if (q && plein) { const b = v.x && Object.keys(v.x)[0]; h += `<div class="two">${v.x ? '<button class="btn alt" data-a="renvoie" data-v="' + v.id + '">Refuser</button>' : ''}<button class="btn" data-a="decharge" data-v="${v.id}">${v.x ? `Échanger contre ${nf(v.x[b])} ${DE(b)}` : v.c.ha && Object.keys(v.c).length === 1 ? 'Accueillir' : 'Décharger'}</button></div>`; }
  else if (q && ch) { const L = QUATRE.map(r => { const a = VITE.on ? 1e9 : r === 'vi' ? Pe.rations() : S.res[r], n = choix.c[r] || 0, plus = Math.min(a, soute()) - n >= 1 && poids(choix.c) < soute() - 1; return `<div>${icon(IC(r), COUL(r))}<span>${NOM(r)[0].toUpperCase() + NOM(r).slice(1)}</span><button data-a="qte" data-v="${r}:-1" aria-label="Moins" ${n ? '' : 'disabled'}>−</button><strong>${nf(n)}</strong><button data-a="qte" data-v="${r}:1" aria-label="Plus" ${plus ? '' : 'disabled'}>+</button></div>`; }).join(''), p = poids(choix.c); h += `<div class="ql">${L}</div><p>Soute : ${nb(p)} sur ${nb(soute())}.${v.p && p ? ' Il te rapportera un peu plus que la valeur de ce chargement.' : ''}</p><div class="two"><button class="btn alt" data-a="charger" data-v="">Annuler</button><button class="btn" data-a="partir" data-v="${v.id}">Faire décoller</button></div>`; }
  else if (q) h += `<div class="two"><button class="btn alt" data-a="charger" data-v="${v.id}">Charger</button><button class="btn" data-a="partir" data-v="${v.id}">Faire décoller</button></div>`; return h + '</div>';
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function html(ui) {
  const b = batiment(); if (!b) return `<p class="note">Construis une station d'atterrissage : le sol s'ouvrira, et des vaisseaux viendront décharger leurs marchandises.</p><button class="btn" data-a="batir">Construire</button>`; if (!b.lv) return `<p class="note">La station est en chantier. Les premiers vaisseaux viendront dès qu'elle sera prête.</p>`; if (b.dmg) return `<p class="note">La station est abîmée. Les vaisseaux attendent en orbite, rien n'est perdu.</p><button class="btn" data-a="gerer">Réparer</button>`;
  const s = sta(), q = quais(), o = s.o; let h = `<div class="sq"><div><b>${q.libres}</b><small>quai${q.libres > 1 ? 's' : ''} libre${q.libres > 1 ? 's' : ''} sur ${q.total}</small></div><div><b>${nf(q.soute)}</b><small>par soute</small></div><button data-a="gerer">Améliorer</button></div>`; if (ui.on.essai()) h += `<div class="two" style="margin-bottom:10px"><button class="btn alt" data-a="essai" data-v="troc">Faire venir une navette</button><button class="btn alt" data-a="essai" data-v="gens">Une famille</button></div>`;
  if (o) h += `<div class="sv dem"><header><img src="img/${o.esp}.jpg" alt=""><div><h3>Il demande à se poser</h3><small>${o.k === 'troc' ? 'Échange' : o.k === 'gens' ? 'Passagers' : 'Cadeau'}</small></div></header><p>${phrase(o)}</p><div class="two"><button class="btn alt" data-a="non">Refuser</button><button class="btn" data-a="oui">Accepter</button></div></div>`;
  const L = [...s.v].sort((a, c) => (M.v === c) - (M.v === a) || (a.s === 'ciel') - (c.s === 'ciel')); h += L.map(fiche).join(''); if (s.r.length) h += `<p class="note">${s.r.length > 1 ? `${s.r.length} vaisseaux doivent` : `Le ${esc(s.r[0].de)} doit`} revenir avec des marchandises.</p>`; if (!L.length && !o) h += `<p class="note">Aucun vaisseau pour l'instant. De temps en temps, un vaisseau de passage demande à se poser : tu acceptes ou tu refuses, comme tu veux.</p>`; return h;
}
const trouve = id => sta().v.find(v => v.id === id);
function action(ui, a, v) {
  const J = JJ, dit = t => { if (t) { ui.toast(t); ui.on.sound('no'); } }; switch (a) {
    case 'batir': ui.open('construire'); ui.vers('station'); return 1; case 'gerer': ui.open('bati', batiment()); return 1; case 'oui': accepter(); break; case 'non': refuser(); break;
    case 'decharge': dit(decharger(trouve(v))); break; case 'renvoie': { const q = trouve(v); q.s = 'part'; q.e = q.c; q.c = {}; q.troc = 1; delete q.x; break; }
    case 'charger': choix = v ? { id: v, c: {} } : null; break; case 'qte': { const [r, d] = v.split(':'), n = choix.c[r] || 0, p = PAS(), m = Math.min(VITE.on ? 1e9 : r === 'vi' ? Math.floor(Pe.rations()) : Math.floor(S.res[r]), n + soute() - poids(choix.c)); choix.c[r] = clamp(+d > 0 ? Math.floor(n / p) * p + p : Math.ceil(n / p) * p - p, 0, m); break; }
    case 'partir': { const q = trouve(v), c = propre(choix && choix.id === v ? choix.c : {}), m = manque(c); if (m) { dit(m); break; } payer(c); q.e = c; q.s = 'part'; q.pour = q.de; choix = null; break; }
    case 'essai': { const o = demande(v), q = accepter(); if (!q) sta().o = null; void o; if (J) { ui.close(); ui.toast('Il arrive : regarde le ciel'); } return 1; } default: return 0; } ui.garde(); return 1;
}
const signe = () => { const s = S.sta; return s ? JSON.stringify([s.o && s.o.de, s.r.length, choix, M.on && M.v ? M.v.id : 0, s.v.map(v => [v.id, v.s, !!v.d, v.plein, vide(v.c)])]) : ''; };
function vivant() { const P = document.getElementById('p-body'); for (const e of P.querySelectorAll('[data-e]')) { const v = trouve(e.dataset.e); if (!v) continue; const t = v.d ? `Déchargement, encore ${tf((v.d.b - S.t) / 1000)}` : etat(v); if (e.T !== t) { e.T = t; e.textContent = t; } } for (const e of P.querySelectorAll('[data-p]')) { const v = trouve(e.dataset.p); if (v && v.d) e.style.width = (100 * clamp((S.t - v.d.a) / (v.d.b - v.d.a))).toFixed(1) + '%'; } for (const e of P.querySelectorAll('[data-c]')) { const v = trouve(e.dataset.c); if (v && v.d) { const t = puces(v.c); if (e.T !== t) { e.T = t; e.innerHTML = t; } } } }
// ------------------------------------------------------------------ dessin des pieces mobiles
const Q = [mat(), mat(), mat(), mat(), mat(), mat(), mat()], PQ = { b: 1, pw: 1, usure: 0, lod: 0 };
function pieces(trace, J, ombre) {
  if (!B0 || !O || O.b < .06 || !J.KIT.sporte) return; const c = J.E.pos, f = J.E.fwd, dx = O.x - c[0], dy = O.y - c[1], dz = O.z - c[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > 1800 || (!ombre && dx * f[0] + dy * f[1] + dz * f[2] < -34) || (ombre && d > 130)) return; PQ.usure = B0.dmg ? .42 : 0; PQ.pw = B0.lv && !B0.dmg ? 1 : .05;
  const s = course(), y = O.y + 1 - chute(); PQ.lod = ombre ? 1 : d < 55 ? 0 : d < 190 ? 1 : 2; trs(Q[0], px(s, 0), y, pz(s, 0), O.ry); trace('sporte', Q[0], PQ); trs(Q[1], px(-s, 0), y, pz(-s, 0), O.ry + Math.PI); trace('sporte', Q[1], PQ); if (M.a <= .001 || d > 700) return;
  trs(Q[2], O.x, O.y + M.h, O.z, O.ry); trace('splateau', Q[2], PQ); trs(Q[3], O.x, O.y, O.z, O.ry); trace('spuits', Q[3], PQ); if (ombre) return; if (M.gal && M.q > 0) trace('sgalerie', Q[3], PQ); const q = 5.35 * smooth(0, 1, M.q); trs(Q[4], px(q, -8.56), O.y + HZ, pz(q, -8.56), O.ry); trace('squai', Q[4], PQ); trs(Q[5], px(-q, -8.56), O.y + HZ, pz(-q, -8.56), O.ry + Math.PI); trace('squai', Q[5], PQ);
}
function visite(J) { // chez un ami : ses portes sont fermees
  const W = J.W; if (!W || !W.b || !J.KIT.sporte) return; for (const b of W.b) if (b.k === 'station' && b.o && !b.o.vantaux) { b.o.vantaux = 1; for (const a of [0, Math.PI]) J.st.add({ k: 'sporte', x: b.o.x, y: b.o.y + 1, z: b.o.z, ry: (b.o.ry || 0) + a, seed: .3, far: 900 }); }
}
// ------------------------------------------------------------------ branchement
let tA = 0, tE = 0, fi = 0; const TR = { x: 0, z: 0, c: 1, s: 0, a: LARG, b: 8.3, r: 15.4 };
export const STATION = {
  k: 'station',
  async charge(J) { JJ = J; if (J.un && J.un.load && !J.un.K.navette) await J.un.load(null, 'data/navettes.png'); },
  zero(J) { JJ = J || JJ; Stock.zero(); raz(); choix = null; poser(null); if (J && J.pl && J.pl.w) J.pl.w.fosse = null; if (D) { D.hidden = true; document.body.classList.remove('offre'); } },
  refresh(J) { JJ = J || JJ; Stock.refresh(); const b = batiment(), o = b && b.o; if (b !== B0 || o !== O) { if (M.on || M.a) raz(); poser(b); } else if (o && (o.C !== Math.cos(o.ry || 0) || o.x !== TR.x || o.z !== TR.z)) poser(b); },
  alerte() { fi = 0; if (D) D.hidden = true; if (S.sta) S.sta.o = null; },
  tic(J) {
    Stock.tic(J); const s = sta(); if (!ouverte()) return; if (s.o && S.t > s.o.f) s.o = null; for (const v of s.v) if (v.d) avance(v, clamp((S.t - v.d.a) / (v.d.b - v.d.a)) * .995); if (s.o && !J.pause) s.o.vu += .5;
    if (J.attaque || J.raid) return; const q = S.n.play || 0; if (!s.q || s.q > q + 900) s.q = q + 40; if (q > s.q && !s.o) { s.q = q + 360 + Math.random() * 360; if (s.v.filter(v => v.p).length < 2 && quais().libres > (total() > 2 ? 1 : 0)) { demande(); J.bruit('staappel', .8); } } // toutes les 6 a 12 minutes de jeu
    for (const v of s.v) if (v.s === 'quai' && v.p && !v.d && !v.e && vide(v.c) && !(M.on && M.v === v) && !(choix && choix.id === v.id) && (S.t - (v.f || S.t) > 480e3 || (!quais().libres && s.v.some(w => w.s === 'ciel') && S.t - (v.f || S.t) > 45e3))) { v.s = 'part'; v.e = {}; } // vide depuis longtemps : il repart tout seul
  },
  pas(dt, J) {
    JJ = J; Stock.pas(dt, J); if (!J.chezMoi) { if (J.W !== J.S) { J.Ter.percer(null); if (J.sc && J.sc.trou) J.sc.trou[2] = 0; if (J.pl && J.pl.w) J.pl.w.fosse = null; if ((tE -= dt || .016) < 0) { tE = .7; visite(J); } } carte(J); return; }
    { const b = batiment(); if (B0 !== (b || null) || O !== (b && b.o || null)) poser(b); } const ok = O && B0.lv > 0 && O.b >= 1, w = J.pl && J.pl.w; if (!ok) { J.Ter.percer(null); if (J.sc && J.sc.trou) J.sc.trou[2] = 0; if (w) w.fosse = null; if ((tA -= dt || .016) < 0) { tA = .4; carte(J); } return; }
    if (TR.x !== O.x || TR.z !== O.z || TR.s !== O.S) { TR.x = O.x; TR.z = O.z; TR.c = O.C; TR.s = O.S; J.Ter.percer(null); } J.Ter.percer(TR); if (J.sc) { const q = J.sc.trou || (J.sc.trou = [0, 0, 0]); q[0] = O.x; q[1] = O.z; q[2] = 196; } FO.o = O; if (w) w.fosse = FO; if (J.dedans || J.conduit) FO.dedans = 0;
    if (dt > 0) { if (!M.on && !(J.attaque || J.raid) && !B0.dmg && M.a === 0 && !FO.dedans && (fi += dt) > 1.2) { fi = 0; const s = sta(), v = s.v.find(q => q.s === 'part') || (quais().libres > 0 ? s.v.find(q => q.s === 'ciel') : null); if (v) commence(J, v.s === 'part' ? 2 : 1, v); } if (M.on || M.a > 0 || M.h !== HZ || M.ac) { bouge(J, Math.min(dt, .1)); if (!J.dedans && J.fx && J.E) effets(J, dt); } } if ((tA -= dt || .05) < 0 || (D && !D.hidden && (J.pause || J.enVue || J.mode !== 'play'))) { tA = .3; carte(J); }
  },
  dessine(un) { if (M.on && O && !(M.k === 1 && M.e === 6 && (M.gal ? M.q === 0 : M.a === 0)) && !(M.k === 2 && M.e === 4 && M.t > 16.5)) un.add(M.v.k === 'p' ? 'navettep' : 'navette', M.x, M.y, M.z, M.ry, M.g, M.pi, 0, 0, 1); },
  pieces, lampes,
  focus(bon, set, J) {
    if (!O || !B0 || !B0.lv || B0.dmg) return; if (FO.dedans) { if (!M.on) set({ t: 'Remonter', i: 'monte', f: () => remonte(J) }); return; }
    if (bon(O.x, O.z, 15.3, 4.6, 1)) set({ t: 'Quais', i: 'navette', f: () => J.ui.open('station') }); // la fiche du batiment s'ouvre depuis ce panneau
  },
  marques(T) { if (M.on && O && (M.k === 1 ? M.e < 2 : M.e < 4)) T.push({ id: 'sta', x: O.x, z: O.z, y: O.y + 6, n: M.k === 1 ? 'Atterrissage' : 'Décollage', c: '#8fd6ff' }); },
  epingles(L) { const b = batiment(), s = S.sta; if (!b || !s) return; const n = s.v.filter(v => v.s === 'quai').length, p = L.find(q => q.b === b || q.id === b.id); if (p && n) p.nb = n; },
  cases() { const b = batiment(); if (!b) return []; const s = S.sta || INIT(), n = s.v.filter(v => v.s === 'quai').length, c = s.v.filter(v => v.s === 'quai' && !v.d && !vide(v.c)).length; return [['station', 'Station', 'navette', !b.lv ? 'En chantier' : b.dmg ? 'À réparer' : s.o ? 'On demande à se poser' : c ? `${c} à décharger` : n ? `${n} à quai` : 'Vaisseaux et cargaisons', b.lv && !b.dmg && (s.o || c) ? 1 : 0]]; },
  panneaux: { station: { t: "Station d'atterrissage", html, sig: signe, action, vivant } },
  sons: {
    staappel(s, x = 1) { s.tone(880, 0, .16, .07 * x, 'sine', 0, 1); s.tone(1174, .19, .16, .07 * x, 'sine', 0, 1); s.tone(988, .38, .34, .07 * x, 'sine', 0, 1); },
    staalarme(s, x = 1) { for (let i = 0; i < 4; i++) { s.tone(208, i * 1.05, .62, .13 * x, 'sawtooth', 277); s.tone(104, i * 1.05, .62, .09 * x, 'square', 138); } },
    staporte(s, x = 1) { s.tone(44, 0, 4.8, .22 * x, 'sawtooth', 58); s.hiss(0, 4.9, 260, .55 * x, 'lowpass', .8, 170); s.hiss(.05, .5, 1900, .35 * x, 'bandpass', .8, 500); for (let i = 0; i < 9; i++) s.hiss(.7 + i * .47, .16, 640, .20 * x, 'bandpass', 1.6, 280); s.hiss(0, 1.4, 4200, .12 * x, 'highpass', .5, 1500); },
    staplat(s, x = 1) { s.tone(58, 0, 6.2, .15 * x, 'sawtooth', 79); s.tone(116, .1, 6, .06 * x, 'triangle', 158); s.hiss(0, 6.4, 420, .30 * x, 'lowpass', .7, 190); },
    stachoc(s, x = 1) { s.tone(62, 0, .55, .34 * x, 'sine', 27); s.hiss(0, .34, 900, .55 * x, 'bandpass', .7, 160); s.tone(410, 0, .5, .035 * x, 'triangle', 290, 1); s.hiss(.12, 1.1, 3400, .10 * x, 'highpass', .5, 900); },
    staroule(s, x = 1) { s.tone(38, 0, 6.2, .12 * x, 'sawtooth', 46); s.hiss(0, 6.4, 320, .30 * x, 'bandpass', .9, 210); },
    stavol(s, x = 1) { s.hiss(0, 9.5, 240, .5 * x, 'lowpass', .5, 760); s.hiss(.4, 9, 900, .26 * x, 'bandpass', .7, 1900); s.tone(41, 0, 9.4, .11 * x, 'sawtooth', 63); },
    stapose(s, x = 1) { s.hiss(0, 9.6, 620, .75 * x, 'lowpass', .5, 180); s.hiss(0, 9.2, 2100, .30 * x, 'bandpass', .6, 520); s.tone(66, 0, 9.2, .14 * x, 'sawtooth', 34); s.tone(38, 0, 9, .20 * x, 'sine', 25); },
    stadecolle(s, x = 1) { s.hiss(0, 13, 260, .95 * x, 'lowpass', .4, 640); s.hiss(.3, 12, 900, .75 * x, 'bandpass', .5, 1700); s.hiss(.2, 9, 2500, .25 * x, 'bandpass', .7, 3600); s.tone(36, 0, 11, .30 * x, 'sine', 52); s.tone(72, 1, 10, .10 * x, 'sawtooth', 128); } }
};
function remonte(J) { FO.loc(J.pl.p[0], J.pl.p[2]); if (Math.abs(FO.v) < 8.2 && M.h < -8.9) { M.ac = 1; M.hc = 1; M.sort = 9; return; } J.fondu(() => { J.pl.p = [px(0, 12.4), O.y + 1.05, pz(0, 12.4)]; J.pl.v = [0, 0, 0]; FO.dedans = 0; }); }
const nomV = v => v.p ? `Le ${v.de}` : v.moi ? 'La navette' : `Un vaisseau ${/^[aeiouyéèêîâ]/i.test(v.de) ? "d'" : 'de '}${v.de}`;
// un mot quand quelque chose vient d'arriver, seulement si on joue
ev.sub('station', (t, v, quiet) => { const J = JJ; if (quiet || !J || !J.ui || !J.chezMoi || (v.auto && (t === 'pose' || (t === 'decharge' && !v.plein)))) return; if (t === 'pose') { J.ui.toast(vide(v.c) ? `${nomV(v)} est à quai` : v.c.ha ? `${nomV(v)} amène ${nb(v.c.ha)} passagers à accueillir` : `${nomV(v)} s'est posé, sa soute est à décharger`, false, 4600); J.sauve(); } else if (t === 'decharge') { J.bruit('get'); J.ui.toast(v.plein ? (v.c.ha ? 'Il manque des logements : ils attendent à la station' : 'Réserve pleine : le reste attend à bord') : v.c && Object.keys(v.c).length ? 'Déchargement terminé' : 'Tout est déchargé', false, 4200); J.sauve(); } });
function debarque(J, n) { // la famille sort a pied par la rampe : des habitants loin du regard prennent sa place, puis vont ou bon leur semble
  const V = J.viv, c = casemate(); if (!V || !V.A || !V.co || V.dd || !c || !J.chezMoi) return; const p = J.E.pos; if (!p || Math.hypot(c.bas[0] - p[0], c.bas[2] - p[2]) > 160) return; let k = 0; for (const a of V.A) { if (k >= Math.min(n, 5)) break; if (Math.hypot(a.x - p[0], a.z - p[2]) < 50) continue; const b = V.naitre(a.i), u = 6 + (k % 2 ? 1.1 : -1.1), v = 24.4 + k * 1.5; Object.assign(a, b); a.x = px(u, v); a.z = pz(u, v); a.y = J.gy(a.x, a.z); a.yaw = O.ry; a.L = null; a.but = null; a.att = 1.2 + k * .8; a.sal = k === 0 ? 2.6 : 0; k++; }
}
// ------------------------------------------------------------------ pour les porteurs : ou sont la casemate et la rampe, et s'il y a du travail
export const casemate = () => O && B0 && B0.lv && !B0.dmg && O.b >= 1 ? { o: O, fond: [px(6, 10.6), O.y + 1, pz(6, 10.6)], porte: [px(6, 15.2), O.y + 1, pz(6, 15.2)], bas: [px(6, 25.6), 0, pz(6, 25.6)], travail: S.sta && S.sta.v ? (S.sta.v.some(v => v.d) ? 1 : S.sta.v.some(v => v.s === 'part' && !vide(v.e)) ? -1 : 0) : 0 } : null;
export const essaiM = M, essaiF = FO, pret = () => !!O; void lerp;
