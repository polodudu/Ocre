// La colonie : un peuple endormi qu'on reveille, qu'on loge, qu'on nourrit, et qui travaille avec nous
import { S, VITE, ev, PLUS, PAS, best, has, dirty, totals, manque } from './game.js?v=dc34a0a7';
import { popMax, total } from './guerre.js?v=dc34a0a7';
import { FORET } from './scatter.js?v=dc34a0a7';
import { clamp } from './math.js?v=dc34a0a7';
export const PEUPLES = {
  echa: { n: 'Échas', u: 'Écha', d: 'Trois longues pattes et deux mains fines. Ils voient loin et parlent en sifflant.', c: '#4fe0cf' },
  naut: { n: 'Nauts', u: 'Naut', d: 'Six tentacules pour marcher, deux pour travailler. Leur peau brille quand ils sont contents.', c: '#58c8d8' },
  grav: { n: 'Gravs', u: 'Grav', d: 'De la roche vivante, un jardin sur le dos. Lents, solides, jamais pressés.', c: '#ffa64d' } };
// le peuple depend de la planete : glace et geysers, roche, ou plaine
export const espece = (p = S.pl, co = S.co) => (co && co.esp) || (!p ? 'echa' : p.o >= 7 || p.x === 'geyser' ? 'naut' : ['ferreux', 'volcanique', 'cristallin'].includes(p.s) ? 'grav' : 'echa');
export const NID = { x: FORET.cx, z: FORET.cz, r: 2.2 }, DEPART = 6;
export const METIERS = { mi: { n: 'Mines', i: 'fe', d: 'fer, silice et glace', p: .40 }, en: { n: 'Énergie', i: 'en', d: 'électricité', p: .20 }, la: { n: 'Laboratoire', i: 'vial', d: 'données, recherches et analyses', p: .20 }, ch: { n: 'Chantiers', i: 'build', d: 'vitesse des chantiers', p: .20 } };
export const PALIERS = [[0, 'Campement'], [15, 'Hameau'], [40, 'Village'], [80, 'Bourg'], [150, 'Cité'], [300, 'Métropole']];
// ---------------------------------------------------------------- le reveil
export const conditions = () => [['Eau', S.g.w, .15, v => Math.round(v * 100) + ' %'], ['Chaleur', S.g.t, .33, v => Math.round(v < .30 ? -63 + 63 * Math.pow(v / .30, .8) : 16 * (v - .30) / .70) + ' °C'], ['Quartiers', has('quartiers'), 1, v => v ? 'construits' : 'à construire']];
export const pret = () => conditions().every(([, v, m]) => v >= m - 1e-6);
export function eveil() { if (S.co || !pret()) return 0; S.co = { n: DEPART, m: .85, j: { mi: 0, en: 0, la: 0, ch: 0 }, a: 1, lv: 0, t0: S.t, so: total('commando') }; S.co.n += S.co.so; dirty(); repartir(); ev.emit('colonie', 'eveil'); return 1; }
// ---------------------------------------------------------------- besoins
export const soldats = () => VITE.on ? 0 : total('commando');
export const toits = () => Math.max(has('quartiers') ? 8 : 0, popMax());
export const vivres = () => { const T = totals(); let f = 70 * S.g.v; for (const b of S.b) if (b.lv && !b.dmg) f += b.k === 'serre' ? 16 * Math.pow(b.lv, 1.25) : b.k === 'algues' ? 7 * Math.pow(b.lv, 1.15) : 0; return Math.floor(f * (.5 + .5 * T.e)); };
export const pop = () => S.co ? Math.floor(S.co.n + 1e-6) : 0, libres = () => Math.max(0, pop() - soldats()), aupres = () => Object.values(S.co.j).reduce((a, b) => a + b, 0), repos = () => Math.max(0, libres() - aupres());
export const palier = (n = pop()) => { let i = 0; PALIERS.forEach((p, k) => { if (n >= p[0]) i = k; }); return i; };
export function besoins() { // [nom, ok 0..1, ce qu'on a, ce qu'il faut, conseil]
  const n = S.co.n, T = totals(), t = toits(), v = vivres(); return [
    { k: 'toit', n: 'Logement', i: 'liste', u: clamp((t - n) / Math.max(2, t * .12) + .15), a: Math.floor(n), b: t, c: has('quartiers') ? 'Améliore les quartiers' : 'Construis des quartiers', v: 'quartiers' },
    { k: 'faim', n: 'Nourriture', i: 'serre', u: clamp((v / Math.max(1, n) - .55) / .5), a: Math.floor(n), b: v, c: has('serre') ? 'Améliore une serre' : 'Construis une serre', v: 'serre' },
    { k: 'jus', n: 'Énergie', i: 'en', u: clamp((T.e - .4) / .55), a: Math.round(T.eu), b: Math.round(T.ep), c: 'Ajoute des centrales', v: 'solaire', un: ' MW' }];
}
const cible = () => { const [t, f, e] = besoins(); let m = 1 - .16 * (1 - t.u) - .45 * (1 - f.u) - .25 * (1 - e.u); if (S.co.peur > S.t) m -= .18; if (soldats() > pop() * .5) m -= .12; return clamp(m, .12, 1); };
export const travail = () => .35 + .65 * S.co.m; // part du travail vraiment faite
export const gain = (n, w = travail()) => 1 + .9 * Math.pow(Math.max(0, n) * w * (manque('ecole').length ? 1 : 1.3) / 50, .75);
export const croissance = () => { // naissances par seconde
  const c = S.co, L = Math.min(toits(), vivres()), place = clamp((L - c.n) / Math.max(2, L * .15)), h = clamp((c.m - .45) / .35); return c.n * Math.LN2 / 900 * place * h * (manque('berceaux').length ? 1 : 1.6); };
// ---------------------------------------------------------------- metiers
export function repartir() { // chacun trouve sa place ; en main libre, on ne fait que retirer ce qui manque
  const c = S.co, L = libres(), K = Object.keys(METIERS); if (c.a) { let r = L; for (const k of K) { c.j[k] = Math.floor(L * METIERS[k].p); r -= c.j[k]; } for (const k of K) if (r > 0) { c.j[k]++; r--; } } else for (let t = aupres() - L; t > 0; t--) { let m = K[0]; for (const k of K) if (c.j[k] > c.j[m]) m = k; c.j[m]--; } dirty(); }
export function affecter(k, d) { const c = S.co; c.a = 0; const v = clamp(c.j[k] + d, 0, c.j[k] + repos()); if (v === c.j[k]) return 0; c.j[k] = v; dirty(); return 1; }
export function saluer() { const c = S.co; c.m = Math.min(1, c.m + .015); }
export const effroi = () => { if (S.co) S.co.peur = S.t + 3600e3; };
PLUS.push(() => { const c = S.co; if (!c) return {}; const k = 1 + .05 * (c.lv || 0), mi = gain(c.j.mi) * k, la = gain(c.j.la); return { fe: mi, si: mi, gl: mi, e: gain(c.j.en) * k, da: la * k, re: la, ch: gain(c.j.ch), tf: manque('symbiose').length ? 1 : 1 + Math.min(.6, c.n / 400) }; });
let tm = 0, dit = 0; PAS.push(dt => { // la vie de la colonie, meme jeu ferme
  const c = S.co; if (!c || VITE.on) return; const s = soldats(); if (s < (c.so || 0)) c.n = Math.max(DEPART + s, c.n - (c.so - s)); c.so = s; const m0 = c.m, n0 = Math.floor(c.n); c.m += (cible() - c.m) * (1 - Math.exp(-dt / 420)); const g = croissance(), L = Math.min(toits(), vivres()); c.n = Math.max(c.n, Math.min(L, c.n + g * dt)); const n = Math.floor(c.n); tm += Math.abs(c.m - m0); if (n !== n0 || libres() < aupres()) { repartir(); tm = 0; } else if (tm > .02) { tm = 0; dirty(); }
  const p = palier(n); if (p > (c.lv || 0)) { c.lv = p; dirty(); ev.emit('colonie', 'palier', p, dt > 60); } if (c.m < .5 && S.t > dit && dt < 60) { dit = S.t + 900e3; const b = besoins().sort((x, y) => x.u - y.u)[0]; ev.emit('colonie', 'mal', b); }
});
