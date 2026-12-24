// Caractere de chaque planete : orbite, sol et particularite, tires au sort une fois pour toutes
import { rng } from './math.js?v=dd86f1b9';
export const SOLS = {
  equilibre: { t: [1, 1, 1, 0], d: [.976, .868, .665], a: [.80, .46, .24], n: 'Sol équilibré', m: { fe: 1.08, si: 1.08, gl: 1.08 }, c: [1, 1, 1] },
  ferreux: { t: [1.45, .72, .46, .55], d: [.980, .835, .600], a: [.86, .40, .20], n: 'Sol ferreux', m: { fe: 1.35, si: .9 }, c: [1.05, .90, .80] },
  vitreux: { t: [1.75, 1.62, 1.36, .82], d: [.985, .935, .820], a: [.88, .72, .48], n: 'Sol vitreux', m: { si: 1.35, fe: .9 }, c: [1.1, 1.15, 1.2] },
  volcanique: { t: [.52, .50, .50, .88], d: [.935, .905, .870], a: [.50, .46, .43], n: 'Sol volcanique', m: { fe: 1.12, e: 1.15, w: .9 }, c: [.6, .6, .6] },
  fossile: { t: [1.42, 1.08, .52, .72], d: [.975, .900, .690], a: [.82, .60, .31], n: 'Sol fossile', m: { v: 1.25, da: 1.3, fe: .92 }, c: [1.02, 1.05, .8] },
  cristallin: { t: [.92, .88, 1.32, .84], d: [.930, .880, .955], a: [.62, .52, .76], n: 'Sol cristallin', m: { si: 1.15, e: 1.08, gl: .9, da: 1.1 }, c: [.9, .9, 1.1] } };
export const TRAITS = {
  leger: { n: 'Gravité faible', m: { jet: 1.35, vit: 1.1 } }, magnet: { n: 'Magnétosphère active', m: { ecr: 1.3, p: 1.08 } }, geyser: { n: 'Geysers de glace', m: { gl: 1.25, w: 1.1 } },
  vents: { n: 'Vents réguliers', m: { e: 1.12 } }, lourd: { n: 'Gravité forte', m: { fe: 1.12, si: 1.08, jet: .85 } }, lune: { n: 'Lune toute proche', m: { vit: 1.2, da: 1.1 } } };
export const NM = { fe: 'fer', si: 'silice', gl: 'glace', da: 'données', e: 'énergie', p: 'pression', t: 'chaleur', w: 'eau', o: 'oxygène', v: 'vie', jet: 'jetpack', vit: 'vitesse des vaisseaux', ecr: 'bouclier de base', pop: 'population', rob: 'solidité des robots', hum: 'solidité des soldats', tf: 'terraformation' };
export const ORB = 9;
// proche du soleil : energie et chaleur ; loin : glace et eau
export const orbitMods = o => { const u = (o - 1) / (ORB - 1); return { e: 1.35 - .60 * u, t: 1.22 - .36 * u, gl: .75 + .60 * u, w: .90 + .22 * u }; };
export function tirage(seed, ancien, pris = []) { // ancien : partie deja commencee, on garde des couleurs proches
  const r = rng(seed), libre = [...Array(ORB).keys()].map(i => i + 1).filter(i => !pris.includes(i)), so = ancien ? ['equilibre', 'ferreux', 'fossile'] : Object.keys(SOLS), tr = Object.keys(TRAITS); r(); r();
  return { o: (libre.length ? libre : [...Array(ORB).keys()].map(i => i + 1))[Math.floor(r() * (libre.length || ORB))], s: so[Math.floor(r() * so.length)], x: tr[Math.floor(r() * tr.length)], seed };
}
export function worldMods(pl) { const m = {}; if (!pl) return m; for (const q of [orbitMods(pl.o), (SOLS[pl.s] || SOLS.equilibre).m, (TRAITS[pl.x] || { m: {} }).m]) for (const k in q) m[k] = (m[k] || 1) * q[k]; return m; }
export const pct = v => (v >= 1 ? '+' : '−') + Math.round(Math.abs(v - 1) * 100) + ' %';
export function lignes(pl) { const m = worldMods(pl); return ['e', 'fe', 'si', 'gl', 't', 'w', 'p', 'v', 'da', 'jet', 'vit', 'ecr'].filter(k => m[k] && Math.abs(m[k] - 1) >= .02).map(k => [NM[k][0].toUpperCase() + NM[k].slice(1), pct(m[k]), m[k] >= 1]); }
export const sunScale = pl => pl ? 1.42 - .09 * (pl.o - 1) : 1;
export const sol = pl => (pl && SOLS[pl.s]) || SOLS.equilibre;
export const lumiere = pl => { const u = pl ? (pl.o - 5) / 4 : 0; return u < 0 ? [1 - .03 * u, 1, 1 + .07 * u] : [1 - .06 * u, 1 - .01 * u, 1 + .06 * u]; }; // plus chaude pres du soleil, plus froide au loin
// couleurs du sol : multiplicateur, puis part ramenee vers une teinte
export const palette = pl => { const q = sol(pl); return { c: q.c, t: q.t }; }, SANS = { c: [1, 1, 1], t: [1, 1, 1, 0] };
export const teindre = (p, r, g, b, o, i) => { const l = r * .3 + g * .6 + b * .1, k = p.t[3]; o[i] = r * p.c[0] * (1 - k) + l * p.t[0] * k; o[i + 1] = g * p.c[1] * (1 - k) + l * p.t[1] * k; o[i + 2] = b * p.c[2] * (1 - k) + l * p.t[2] * k; };

// lunes : taille et distance tirees au sort, leur taille dans le ciel s'en deduit
const LN = ['Ysa', 'Tor', 'Mira', 'Solen', 'Vey', 'Kael', 'Orne', 'Lirn', 'Brume', 'Cendre', 'Aster', 'Nox'];
export const NAT = [['roche', 'Lune de roche'], ['glace', 'Lune de glace'], ['soufre', 'Lune de soufre'], ['ocean', 'Lune océan'], ['brume', 'Lune de brume'], ['braise', 'Lune de braise'], ['brisee', 'Lune brisée'], ['anneau', 'Lune à anneau']], TEINTE = { 0: null, 1: [.78, .82, .85], 2: [.75, .60, .25], 3: [.10, .25, .40], 4: [.80, .52, .22], 5: [.20, .12, .09], 6: null, 7: null };
const PROCHE = [5, 0, 2, 5, 6, 2, 0, 7], MILIEU = [0, 3, 6, 7, 2, 1, 3, 0], LOIN = [1, 4, 7, 1, 3, 6, 4, 0]; // selon la distance au soleil
export function lunes(pl) { const r = rng(((pl && pl.seed) || 4242) ^ 0x5bd1e9), n = pl && pl.x === 'lune' ? 2 : 1 + Math.floor(r() * 2.6), L = []; r(); for (let i = 0; i < n; i++) { const pr = pl && pl.x === 'lune' && !i, D = pr ? 9500 + r() * 3500 : 27000 * Math.pow(9, (i + r()) / n), R = pr ? 1550 + r() * 350 : 700 + r() * 1100, g = .30 + r() * .30, t = r(); L.push({ n: LN[Math.floor(r() * LN.length)], D: Math.round(D / 100) * 100, R: Math.round(R), a: Math.atan(R / D), p: 1 - Math.min(.55, .9 * Math.pow(9000 / D, .8)), dec: (r() - .5) * .7, ph: r() * 6.28, c: t < .4 ? [g * 1.12, g, g * .86] : t < .7 ? [g * .86, g * .96, g * 1.14] : [g, g, g], s: r() * 9 }); } { const q = rng((((pl && pl.seed) || 4242) * 31 + 7) | 0), o = pl ? pl.o : 4, T = o < 4 ? PROCHE : o < 7 ? MILIEU : LOIN, pris = []; q(); for (const l of L) { let k, g = 0; do k = T[Math.floor(q() * T.length)]; while (pris.includes(k) && g++ < 9); pris.push(k); l.k = k; if (TEINTE[k]) l.c = TEINTE[k]; } } const vu = new Set(); for (const l of L) { while (vu.has(l.n)) l.n = LN[(LN.indexOf(l.n) + 1) % LN.length]; vu.add(l.n); } return L.sort((a, b) => b.D - a.D); }

// les trois planetes habitees du systeme, une par peuple. f0 : leur place preferee sur l'orbite
export const VOIS = [
  { id: 'neree', n: 'Nérée', esp: 'naut', pl: { o: 9, s: 'cristallin', x: 'geyser', seed: 2903 }, g: { p: .86, t: .60, w: .97, o: .78, v: .34 }, f0: -.23, d: "Un océan d'un pôle à l'autre, sous des plaques de glace. Les Nauts vivent dessous." },
  { id: 'korr', n: 'Korr', esp: 'grav', pl: { o: 1, s: 'volcanique', x: 'lourd', seed: 611 }, g: { p: .62, t: .92, w: .05, o: .22, v: .10 }, f0: -.35, d: 'Des volcans, des forges naturelles, presque pas une goutte d\'eau. Les Gravs y sont chez eux.' },
  { id: 'ilune', n: 'Ilune', esp: 'echa', pl: { o: 4, s: 'fossile', x: 'vents', seed: 1187 }, g: { p: .88, t: .74, w: .40, o: .86, v: .84 }, f0: -.12, d: 'De grandes plaines, un vent qui ne tombe jamais, et des tours de verre pour regarder les étoiles.' }];
export const VOI = Object.fromEntries(VOIS.map(v => [v.id, v]));
// la place libre la plus proche sur une orbite ; P : [[orbite, place], ...] deja prises
export const libreOrbite = (o, f0, P) => { let best = f0, bs = -1e9; for (let i = -7; i <= 7; i++) { const f = i * .115; let d = 1; for (const q of P) d = Math.min(d, Math.hypot((q[0] - o) * 82, (q[1] - f) * 148) / 92); const s = d * 6 - Math.abs(f - f0); if (s > bs) { bs = s; best = f; } } return best; };
export const placesVois = (o, P0) => { const P = [[o, 0], ...P0], L = {}; for (const v of VOIS) { L[v.id] = libreOrbite(v.pl.o, v.f0, P); P.push([v.pl.o, L[v.id]]); } return L; }; // toujours les memes pour une orbite donnee
