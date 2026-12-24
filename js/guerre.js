// Armee : troupes, vaisseaux, flottes, avant-postes des Orphelins, raids, pillage et reparations
import { S, VITE, ev, hooks, totals, pay, can, best, has, mod, hab, dirty, cost, dur, busy, slots, manque, dit, PLUS, niv } from './game.js?v=3d820b77';
import { B, START, RES } from './content.js?v=3d820b77';
import { U, TROUPES, NAVIRES, resoudre, ecranHp, pwr } from './combat.js?v=3d820b77';
import { rng, clamp } from './math.js?v=3d820b77';
export const BASE_R = 62; // rayon de la base defendue, autour du module
const G3 = ['fe', 'si', 'gl']; PLUS.push(() => ({ pop: Math.pow(1.1, niv('pe')) }));
// ---------------------------------------------------------------- effectifs
export const ALLIES = { renforts: () => null, delai: () => 150000 }; // rempli par voisins.js : { u, de } ajoutes a la defense, et temps entre l'alerte et le raid
export const enVol = k => S.fl.reduce((a, f) => a + (f.u[k] || 0), 0) + (k === 'sonde' && S.ca ? S.ca.reduce((a, c) => a + (c.st ? 0 : c.nb), 0) : 0), enFile = k => [...S.tq, ...S.sq].reduce((a, q) => a + (q.k === k ? q.n : 0), 0);
export const total = k => (S.u[k] || 0) + enVol(k) + enFile(k);
export const capT = lv => lv > 0 ? Math.round(12 * Math.pow(lv, 1.35)) : 0, capQ = lv => lv > 0 ? Math.round(8 * Math.pow(lv, 1.35)) : 0;
export const popMax = () => Math.floor(S.b.reduce((a, b) => a + (b.k === 'quartiers' && b.lv && !b.dmg ? 9 * Math.pow(b.lv, 1.3) : 0), 0) * (.5 + 1.5 * hab()) * mod('pop'));
export const places = () => ({ t: [TROUPES.reduce((a, k) => a + total(k) * U[k].place, 0), VITE.on ? 400 : capT(best('arsenal'))], q: [NAVIRES.reduce((a, k) => a + total(k) * U[k].quai, 0), VITE.on ? 600 : capQ(best('spatioport'))], p: [total('commando'), VITE.on ? 200 : S.co ? Math.floor(S.co.n * .6) : popMax()] });
export const bat = k => TROUPES.includes(k) ? 'arsenal' : 'spatioport';
export const udur = k => VITE.on ? .8 : U[k].t / (1 + .30 * Math.max(0, best(bat(k)) - 1));
export function bloque(k) { const b = bat(k); if (U[k].nmax && total(k) >= U[k].nmax) return 'Tu as déjà le tien'; if (VITE.on) return ''; const m = manque(k); if (m.length) return 'Recherche : ' + dit(m); if (!has(b)) return `Il faut : ${B[b].n.toLowerCase()}`; if (k === 'commando' && !has('quartiers')) return 'Il faut des quartiers pour les loger'; if (k === 'commando' && !S.co && !total(k)) return 'Il faut des habitants : réveille ceux qui dorment dans la clairière'; return ''; }
export function maxi(k) { // combien on peut en lancer maintenant
  if (bloque(k)) return 0; const p = places(), c = U[k].c; let n = 999; for (const r in c) n = Math.min(n, Math.floor(S.res[r] / c[r] + 1e-6)); n = Math.min(n, TROUPES.includes(k) ? Math.floor((p.t[1] - p.t[0]) / U[k].place) : Math.floor((p.q[1] - p.q[0]) / U[k].quai)); if (k === 'commando') n = Math.min(n, p.p[1] - p.p[0]); if (U[k].nmax) n = Math.min(n, U[k].nmax - total(k)); return Math.max(0, n);
}
export function former(k, n) { n = Math.min(n, maxi(k)); if (n < 1) return 0; const c = {}; for (const r in U[k].c) c[r] = U[k].c[r] * n; pay(c); const q = TROUPES.includes(k) ? S.tq : S.sq, d = udur(k), l = q[q.length - 1]; if (l && l.k === k && Math.abs(l.d - d) < .01) l.n += n; else q.push({ k, n, d, end: q.length ? 0 : S.t + d * 1000 }); return n; }
export const fileTemps = q => q.reduce((a, x, i) => a + (i ? x.n * x.d : (x.end - S.t) / 1000 + (x.n - 1) * x.d), 0);
for (const f of ['tq', 'sq']) hooks.push({ next: () => S[f].length ? S[f][0].end || S.t : 0, run: quiet => { const F = S[f], q = F[0]; if (!q.end) { q.end = S.t + q.d * 1000; return; } S.u[q.k] = (S.u[q.k] || 0) + 1; if (--q.n > 0) q.end += q.d * 1000; else { F.shift(); if (F[0]) F[0].end = S.t + F[0].d * 1000; } ev.emit('unite', q.k, quiet, q.n); } });
export const bonus = (s = S, m = mod) => { const q = s.q || {}, bl = 1 + .10 * (q.blindage || 0); return { arme: +((1 + .10 * (q.armes || 0)) * m('arme')).toFixed(3), rob: +(bl * m('rob')).toFixed(3), hum: +(bl * m('hum')).toFixed(3), tour: +bl.toFixed(3), vais: +bl.toFixed(3) }; };
// ---------------------------------------------------------------- puissance et production, pour les classements
export const prixU = k => G3.reduce((a, r) => a + (U[k].c[r] || 0), 0), prixTour = lv => 1500 * (Math.pow(1.55, lv) - 1) / .55;
const cumul = (k, lv) => { const c = B[k].c, s = G3.reduce((a, r) => a + (c[r] || 0), 0); return s * (Math.pow(B[k].k, lv) - 1) / (B[k].k - 1); };
export const valeur = u => Object.keys(u).reduce((a, k) => a + (U[k] ? prixU(k) * u[k] : 0), 0);
export const puissance = (s = S) => Math.round((valeur(s.u || {}) + (s.fl || []).reduce((a, f) => a + valeur(f.u), 0) + s.b.reduce((a, b) => a + (b.lv && ['tourelle', 'ecran'].includes(b.k) ? cumul(b.k, b.lv) : 0), 0)) / 100);
export const production = () => { const o = totals().out; return Math.round((o.fe + o.si * 1.2 + o.gl * 1.4) * 3600); };
// ---------------------------------------------------------------- avant-postes : machines de guerre que personne n'a eteintes
export const POSTES = [
  { id: 'p0', n: 'Kestrel', o: 3, a: 1.1, l: 1, pl: { o: 3, s: 'ferreux', x: 'vents' }, g: { p: .10, t: .16, w: 0, o: 0, v: 0 }, x: 250, z: 1150, dir: [3.4, 4.6], h: 15.6, d: "Un remorqueur échoué. Ses drones le réparent en boucle depuis des siècles." },
  { id: 'p1', n: 'Saba', o: 5, a: 4.3, l: 2, pl: { o: 5, s: 'fossile', x: 'lourd' }, g: { p: .22, t: .24, w: .04, o: 0, v: 0 }, x: -988, z: -780, dir: [-1, .8], h: 9.2, d: "Une raffinerie automatique. Personne ne vient plus chercher le métal." },
  { id: 'p2', n: 'Iris 9', o: 7, a: 2.7, l: 3, pl: { o: 7, s: 'cristallin', x: 'magnet' }, g: { p: .34, t: .06, w: 0, o: 0, v: 0 }, x: -830, z: 1106, dir: [2.3, 4.4], h: 16.4, d: "Une station d'écoute. Elle transmet encore, à personne." },
  { id: 'p3', n: 'Mordant', o: 2, a: 5.4, l: 5, pl: { o: 2, s: 'volcanique', x: 'geyser' }, g: { p: .18, t: .5, w: 0, o: 0, v: 0 }, x: 1252, z: 374, dir: [2.7, 3.6], h: 7.6, d: "Un chantier naval creusé dans la lave froide." },
  { id: 'p4', arc: [1.62, 6.15], n: 'Colonne noire', o: 8, a: .4, l: 7, pl: { o: 8, s: 'vitreux', x: 'lune' }, g: { p: .42, t: .10, w: .04, o: 0, v: 0 }, x: 924, z: -276, dir: [2.6, 5], h: 14.4, d: "Une forteresse de verre et de glace. Quelque chose de lourd marche autour." },
  { id: 'p5', n: 'Dernier Ordre', o: 6, a: 3.6, l: 10, pl: { o: 6, s: 'equilibre', x: 'leger' }, g: { p: .5, t: .42, w: .62, o: .1, v: .3 }, x: 250, z: 1150, dir: [3.2, 4.8], h: 17.0, d: "Le vaisseau amiral d'une des deux flottes. Il attend toujours un ordre." }];
export const POSTE = Object.fromEntries(POSTES.map(p => [p.id, p]));
export const etat = id => { const e = S.op[id] || (S.op[id] = { l: POSTE[id].l, t: 0 }); if (e.t && e.t <= S.t) e.t = 0; return e; }; // t : ruine jusqu'a cette heure
const budget = l => 1800 * Math.pow(1.72, l - 1);
export function garnison(id, l) { // toujours la meme pour un niveau donne
  const p = POSTE[id], r = rng(id.charCodeAt(1) * 7919 + l * 104729), D = budget(l), u = {}, tours = []; r(); r(); const nt = l < 2 ? 0 : clamp(Math.round(.6 + l * .55), 1, 8), bt = D * .46; let tl = 1; while (nt && nt * prixTour(tl + 1) <= bt) tl++;
  for (let i = 0; i < nt; i++) { const A = p.arc || [0, 6.283], a = A[0] + (i + r() * .08 * nt) / nt * (A[1] - A[0]), d = 40 + r() * 14; tours.push({ id: 't' + i, x: +(p.x + Math.cos(a) * d).toFixed(1), z: +(p.z + Math.sin(a) * d).toFixed(1), lv: tl }); }
  let air = l < 5 ? 0 : D * .20; const ec = l < 7 ? 0 : Math.floor((l - 5) / 2); let tr = D * (l < 5 ? .5 : .30); for (const [k, m, f, x] of [['leviathan', 13, .62, 1], ['cuirasse', 10, .45, 3], ['croiseur', 7, .5, 4]]) if (l >= m) { const n = Math.min(x, Math.floor(air * f / prixU(k))); if (n > 0) { u[k] = n; air -= n * prixU(k); } } if (air) u.chasseur = clamp(Math.round(air / prixU('chasseur')), 1, 40); if (l > 4) u.colosse = Math.round(tr * .5 / prixU('colosse')); u.traqueur = Math.max(3, Math.min(60, Math.round((tr - (u.colosse || 0) * prixU('colosse')) / prixU('traqueur'))));
  const L = D * .5 * (.85 + .3 * r()), loot = { fe: Math.round(L * .45), si: Math.round(L * .33), gl: Math.round(L * .22) }; return { u, tours, ecran: ec ? ecranHp(ec) : 0, ec, loot, da: 2 + l * 2 };
}
export const decor = id => { // batiments abandonnes autour desquels les machines montent la garde
  const p = POSTE[id], r = rng(id.charCodeAt(1) * 331 + 5); r(); const K = [['epave2', 0, 0], ['hangar', 1, 26], ['relais', 2.2, 30], ['foreuse', 3.4, 27], ['solaire', 4.3, 24], ['solaire', 4.75, 30], ['arsenal', 5.5, 28]]; if (id === 'p5' || id === 'p4') K.push(['spatioport', 2.9, 52]); if (id === 'p1') K.push(['fusion', .3, 48]); return K.map(([k, a, d]) => { a += r() * .3; return { id: 'd' + k + d, k, x: +(p.x + Math.cos(a) * d).toFixed(1), z: +(p.z + Math.sin(a) * d).toFixed(1), ry: +(r() * 6.28).toFixed(2), lv: 3 }; });
};
const obstacles = (L, x, z) => L.filter(b => b.k !== 'tourelle' && b.k !== 'epave2' && Math.hypot(b.x - x, b.z - z) < 200).map(b => [Math.round(b.x), Math.round(b.z), Math.round(((B[b.k] || {}).r || 4) * 10) / 10]);
// ---------------------------------------------------------------- flottes
export const distance = (a, b) => Math.abs(a - b);
export const EXP = {}; // rempli par exped.js
export function trajet(u, o, D) { if (VITE.on) return Object.keys(u).some(k => u[k] > 0 && k !== 'sonde') ? 20 : 7; let f = .3; for (const k in u) if (u[k] > 0 && U[k].air) f = Math.max(f, { sonde: .3, chasseur: .8, bombardier: .9, cargo: 1.1, recup: 1.1, croiseur: 1.15, spectre: .85, cuirasse: 1.3, arche: 1.45, titan: 1.7 }[k] || 1); return (D ? 70 + 330 * Math.sqrt(D / 240000) : 150 + 75 * distance((S.pl || { o: 4 }).o, o)) * f / (mod('vit') * (1 + .15 * (S.q.moteurs || 0))); } // secondes, un sens
export const soute = (u, q = S.q.soute || 0) => Math.round(Object.keys(u).reduce((a, k) => a + u[k] * (U[k] ? U[k].soute || (U[k].place || 0) * 40 : 0), 0) * (1 + .2 * q));
export const charge = u => [TROUPES.reduce((a, k) => a + (u[k] || 0) * U[k].place, 0), (u.barge || 0) * U.barge.cap + (u.arche || 0) * U.arche.cap];
export function lancer(cible, u, m, x) { // cible { id, n, o }, m : att ou esp
  for (const k in u) if (!(u[k] > 0)) delete u[k]; if (!Object.keys(u).length) return null; for (const k in u) if ((S.u[k] || 0) < u[k]) return null; const [a, b] = charge(u); if (a > b) return null; for (const k in u) S.u[k] -= u[k]; const d = Math.round(trajet(u, cible.o, cible.D) * 1000), f = { id: 'f' + S.t.toString(36) + Math.floor(Math.random() * 99), to: cible.id, n: cible.n, u: { ...u }, m, t0: S.t, t1: S.t + d, d, st: 0, ...(x || {}) }; S.fl.push(f); return f;
}
export function rappeler(f) { if (f.st) return; f.st = 1; f.t2 = S.t + (S.t - f.t0); }
export const heure = f => f.st ? f.t2 : f.t1;
hooks.push({ next: () => S.fl.reduce((m, f) => { const t = heure(f); return t && !f.att && (!m || t < m) ? t : m; }, 0), run: quiet => { const f = S.fl.filter(f => !f.att).sort((a, b) => heure(a) - heure(b))[0]; if (!f) return; if (f.st === 1) retour(f, quiet); else if (f.m === 'exp') EXP.arrive(f, quiet); else arrivee(f, quiet); } });
function retour(f, quiet) { S.fl.splice(S.fl.indexOf(f), 1); for (const k in f.u) S.u[k] = (S.u[k] || 0) + f.u[k]; if (f.butin) for (const r in f.butin) S.res[r] += f.butin[r]; ev.emit('retour', f, quiet); }
export const rapport = r => { S.rp.unshift(r); if (S.rp.length > 14) S.rp.length = 14; S.rp.forEach((x, i) => { if (i > 7) delete x.cfg; }); return r; };
function arrivee(f, quiet) {
  if (!POSTE[f.to]) { f.att = 1; ev.emit('amis', f, quiet); return; } const e = etat(f.to), id = f.to; if (f.m === 'esp') { e.spy = { t: S.t, l: e.l }; f.st = 1; f.t2 = S.t + f.d; ev.emit('espion', f, quiet); return; }
  if (e.t) { f.st = 1; f.t2 = S.t + f.d; rapport({ id: f.id, t: S.t, k: 'att', to: id, n: f.n, l: e.l, vide: 1, vu: 1 }); ev.emit('bataille', S.rp[0], quiet); return; }
  const cfg = cfgPoste(id, e.l, f.u, Math.floor(Math.random() * 1e9)), r = resoudre(cfg), R = rapport({ id: f.id, t: S.t, k: 'att', to: id, n: f.n, l: e.l, cfg, r, vu: 0 }); const g = garnison(id, e.l); sauve(R, f.u); f.u = reste(f.u, r.pA); if (r.win) { R.butin = f.butin = partage(g.loot, soute(f.u)); R.da = g.da; S.res.da += g.da; e.t = S.t + (VITE.on ? 20e3 : 4 * 3600e3); e.l = Math.min(15, e.l + 1); delete e.spy; S.n.vic = (S.n.vic || 0) + 1; S.n.nmax = Math.max(S.n.nmax || 0, R.l); }
  epaves(R, f); if (Object.keys(f.u).length) { f.st = 1; f.t2 = S.t + f.d; } else S.fl.splice(S.fl.indexOf(f), 1); ev.emit('bataille', R, quiet);
}
// particularites apres la bataille : l'arche recueille des chasseurs, le recuperateur ramasse les epaves
export function sauve(R, u) { const p = R.r.pA, n = (u.arche || 0) - (p.arche || 0); if (n > 0 && p.chasseur) { R.sauves = Math.min(Math.ceil(p.chasseur / 2), 20 * n); p.chasseur -= R.sauves; if (!p.chasseur) delete p.chasseur; } }
export function epaves(R, f) { const n = f.u.recup || 0; if (!n) return; const v = Math.min(20000 * n, (valeur(R.r.pA) + valeur(R.r.pD) + R.r.tours.length * 1500) * .30); if (v < 1) return; R.epaves = { fe: Math.round(v * .6), si: Math.round(v * .4) }; f.butin = f.butin || {}; for (const q in R.epaves) f.butin[q] = (f.butin[q] || 0) + R.epaves[q]; }
export const reste = (u, p) => { const o = {}; for (const k in u) { const n = u[k] - (p[k] || 0); if (n > 0) o[k] = n; } return o; };
export const partage = (l, cap) => { const t = G3.reduce((a, r) => a + (l[r] || 0), 0), k = Math.min(1, cap / Math.max(1, t)), o = {}; for (const r of G3) if (l[r]) o[r] = Math.floor(l[r] * k); return o; };
export function cfgPoste(id, l, u, seed) { const p = POSTE[id], g = garnison(id, l), q = (seed % 1000) / 1000; return { seed, cx: p.x, cz: p.z, R: BASE_R, dir: +(p.dir[0] + (p.dir[1] - p.dir[0]) * q).toFixed(2), def: { u: g.u, m: {} }, tours: g.tours, ecran: g.ecran, obs: obstacles(decor(id), p.x, p.z), att: { u: { ...u }, m: bonus() } }; }
// ---------------------------------------------------------------- defense de la base
export const nbTour = () => S.b.filter(b => b.k === 'tourelle' && b.lv && !b.dmg && protege(b)).length;
export const protege = b => Math.hypot(b.x - START[0], b.z - START[1]) < 240;
const avec = (u, R) => { if (R) for (const k in R.u) u[k] = (u[k] || 0) + R.u[k]; return u; }; // l'armee de la base et ce que les allies envoient
export function cfgBase(att, seed, dir, s = S, m = mod) { const R = s === S ? ALLIES.renforts() : s.ren || null; return { ...(R ? { ren: R } : {}), seed, cx: START[0], cz: START[1], R: BASE_R, dir, def: { u: avec([...TROUPES, 'chasseur', 'bombardier', 'croiseur', 'spectre', 'cuirasse', 'arche', 'titan'].reduce((o, k) => { if (s.u[k]) o[k] = s.u[k]; return o; }, {}), R), m: bonus(s, m) }, tours: s.b.filter(b => b.k === 'tourelle' && b.lv && !b.dmg && protege(b)).map(b => ({ id: b.id, x: b.x, z: b.z, lv: b.lv })), ecran: Math.round(s.b.reduce((a, b) => a + (b.k === 'ecran' && b.lv && !b.dmg ? ecranHp(b.lv) : 0), 0) * m('ecr')), obs: obstacles(s.b, ...START), att }; }
export function raid(l) { const u = {}, n = Math.round(4 * Math.pow(1.42, l - 1)); if (l > 4) u.colosse = Math.round(n * .10); u.traqueur = Math.max(4, Math.min(84, n - (u.colosse || 0) * 5)); if (l > 2) u.chasseur = clamp(Math.round(1.3 * Math.pow(1.34, l - 3)), 1, 36); if (l > 5) u.bombardier = clamp(Math.round(Math.pow(1.3, l - 6)), 1, 14); if (l > 6) u.croiseur = clamp(Math.round(Math.pow(1.28, l - 7)), 1, 6); if (l > 9) u.cuirasse = clamp(Math.floor((l - 8) / 2), 1, 4); if (l > 12) u.leviathan = 1; u.barge = Math.ceil(((u.colosse || 0) * 6 + u.traqueur) / 12); return u; }
export const abri = () => 400 + .12 * totals().cap; // part du stock qu'un pillard ne trouve jamais
const CASSE = ['solaire', 'foreuse', 'silice', 'glace', 'chauffe', 'atmos', 'algues', 'serre', 'fusion'];
export function subir(cfg, r, o) { // consequences d'une attaque sur la base ; o : { n, k, l, soute }
  const al = cfg.ren ? cfg.ren.u : {}, moi = {}, eux = {}; for (const k in r.pD) { const a = Math.min(r.pD[k], al[k] || 0), n = r.pD[k] - a; if (a) eux[k] = a; if (n) moi[k] = n; if (n) S.u[k] = Math.max(0, (S.u[k] || 0) - n); } // les allies encaissent d'abord
  const R = { id: o.id || 'd' + S.t.toString(36), t: S.t, k: 'def', n: o.n, l: o.l, cfg, r: cfg.ren ? { ...r, pD: moi } : r, vu: 1 }; if (cfg.ren) R.ren = { de: cfg.ren.de, u: cfg.ren.u, p: eux }; for (const id of r.tours) { const b = S.b.find(b => b.id === id); if (b) b.dmg = 1; } if (r.ec) for (const b of S.b) if (b.k === 'ecran') b.dmg = 1;
  if (r.win) { const A = abri(), l = {}; for (const q of G3) l[q] = Math.max(0, S.res[q] - A) * .35; R.butin = o.butin ? Object.fromEntries(Object.keys(o.butin).map(q => [q, Math.min(o.butin[q], Math.floor(S.res[q]))])) : partage(l, o.soute); for (const q in R.butin) S.res[q] -= R.butin[q]; const rr = rng(cfg.seed + 11), L = S.b.filter(b => b.lv && !b.dmg && !b.end && CASSE.includes(b.k) && protege(b)); R.casse = []; for (let i = 0; i < Math.min(3, 1 + Math.floor(L.length / 5)) && L.length; i++) { const b = L.splice(Math.floor(rr() * L.length), 1)[0]; b.dmg = 1; R.casse.push(b.k); } }
  else { const v = valeur(r.pA) * (.25 + Math.min(.35, .18 * (S.u.recup || 0))); R.debris = { fe: Math.round(v * .6), si: Math.round(v * .4) }; for (const q in R.debris) S.res[q] += R.debris[q]; S.n.def = (S.n.def || 0) + 1; }
  dirty(); return rapport(R);
}
export const complet = R => R.ren ? { ...R.r, pD: avec({ ...R.r.pD }, { u: R.ren.p }) } : R.r; // le resultat avec les pertes des allies, pour l'autre joueur
export const prixRep = b => { const c = cost(B[b.k], b.lv - 1); for (const r in c) c[r] = Math.max(1, Math.round(c[r] * .3)); return c; }, durRep = b => VITE.on ? 4 : Math.max(5, dur(b.k, b.lv - 1) * .25);
export function reparer(b) { if (!b.dmg || b.end) return 0; const c = prixRep(b); if (!can(c) || busy() >= slots()) return 0; pay(c); b.fix = 1; b.dur = durRep(b); b.end = S.t + b.dur * 1000; return 1; }
// ---------------------------------------------------------------- raids des Orphelins, seulement pendant qu'on joue
export function guet(now, libre) { // appele chaque demi-seconde ; renvoie 'alerte' ou 'arrive'
  const R = S.rd; if (!S.opt.raid || !has('arsenal')) return null; if (R.in) { if (now >= R.in.t) { if (now - R.in.t > 60000) { R.in = null; R.p = S.n.play + 600; return null; } return libre ? 'arrive' : null; } return null; }
  if (!R.p) R.p = S.n.play + 600; if (S.n.play < R.p || S.t < (S.pr || 0) || !libre) return null; const l = R.l || 1, r = rng(now % 1e9 | 0); R.in = { t: now + ALLIES.delai(), l, seed: Math.floor(r() * 1e9), dir: +(r() * 6.28).toFixed(2) }; return 'alerte';
}
export function finRaid(win) { const R = S.rd; R.l = clamp((R.l || 1) + (win ? -1 : 1), 1, 15); R.in = null; R.p = S.n.play + 2300 + Math.random() * 1300; } // win : les attaquants ont gagne
