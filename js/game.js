// Regles : production, chantiers, recherche, terraformation, progression hors ligne
import { ARMEE, B, BR, NIV, LAB, OUVRE, OB, OB2, OB3, DEP, POI, START, STAGES } from './content.js?v=dd86f1b9';
import { U, TROUPES } from './combat.js?v=dd86f1b9';
import { clamp } from './math.js?v=dd86f1b9';
import { worldMods } from './monde.js?v=dd86f1b9';
import { lifeMods, SITE } from './vie.js?v=dd86f1b9';
export const PLUS = []; // autres sources de bonus (reliques)
export const PAS = []; // ce qui avance avec le temps en plus de la production (colonie)
export const VITE = { on: 0 }; // monde d'essai : tout va vite, rien n'est verrouille
export const S = {};
export const fresh = () => ({ v: 1, name: 'Ocre', born: Date.now(), t: Date.now(), res: { fe: 0, si: 0, gl: 0, da: 0 }, vi: 0, sta: null, b: [], q: {}, br: {}, rq: null, pl: null, sp: {}, aq: [], an: null, o2: 0, u: {}, tq: [], sq: [], fl: [], rp: [], op: {}, rd: {}, pr: 0, g: { p: 0, t: 0, w: 0, o: 0, v: 0 }, f: {}, seen: {}, ob: 0, n: { scan: 0, hand: 0, mir: 0, dist: 0, play: 0, tuto: 0 }, h: 8.1, day: 1, tz: null, d0: 0, pos: [START[0] - 20, START[1] - 36, 2.9], rov: null, free: 0, opt: { snd: 1, mus: 1, sens: 1, inv: 0, q: 'auto', bat: 1, lamp: 1, raid: 1 } });
export const ev = { on: {}, emit(k, ...a) { (this.on[k] || []).forEach(f => f(...a)); }, sub(k, f) { (this.on[k] || (this.on[k] = [])).push(f); } };
export function load(o) { const f = fresh(); for (const k of Object.keys(S)) delete S[k]; Object.assign(S, f, o || {}); for (const k of ['res', 'g', 'n', 'opt']) S[k] = { ...f[k], ...(o && o[k]) }; const av = S.t - Date.now(); if (av > 60000) { S.t -= av; for (const b of S.b) if (b.end) b.end -= av; if (S.rq) S.rq.end -= av; if (S.an) S.an.end -= av; for (const q of [...S.tq, ...S.sq]) if (q.end) q.end -= av; for (const f of S.fl) { f.t0 -= av; f.t1 -= av; if (f.t2) f.t2 -= av; } } if (o && !o.br) migre(o); appliquer(); dirty(); return S; } // horloge reculee : on recale
// horloge : la planete tourne pour de vrai, meme jeu ferme ; un tour dure 24 minutes. tz et d0 calent l'heure et le numero du jour
export const TURN = 1440000, turns = (now = Date.now()) => now / TURN + S.tz;
export const hourAt = now => { const t = turns(now); return (t - Math.floor(t)) * 24; }, dayAt = now => Math.max(1, Math.floor(turns(now)) - S.d0);
export function setClock(h, day, now = Date.now()) { const b = now / TURN, f = Math.floor(b); S.tz = h / 24 - (b - f); S.d0 = f - day; }
export function sleepTo(h, now = Date.now()) { const t = turns(now); let d = h / 24 - (t - Math.floor(t)); if (d <= 0) d += 1; S.tz += d; }
let memo = null, mm = null; export const dirty = () => { memo = mm = null; };
// ce que la planete et la recherche sur la vie changent aux chiffres
export const mods = () => { if (mm) return mm; const m = worldMods(S.pl), l = lifeMods(S.sp); for (const k in l) m[k] = (m[k] || 1) * l[k]; for (const f of PLUS) { const p = f(); for (const k in p) m[k] = (m[k] || 1) * p[k]; } return (mm = m); }, mod = k => mods()[k] || 1;
export const pw = (k, lv) => lv > 0 ? lv * Math.pow(1.11, lv) : 0;
export const lvOf = b => b.lv; // niveau actif
export const found = p => Object.keys(S.f).filter(k => p.length > 2 ? k === p : k[0] === p && /^\D\d+$/.test(k)).length;
export const has = k => +S.b.some(b => b.k === k && b.lv > 0);
export const best = k => S.b.reduce((m, b) => b.k === k ? Math.max(m, b.lv) : m, 0);
export const hab = () => (S.g.p + S.g.t + S.g.w + S.g.o + S.g.v) / 5;
export const stage = () => { if (S.free) return STAGES.length - 1; const h = hab(); let i = 0; STAGES.forEach((s, k) => { if (h >= s[0]) i = k; }); return i; };
export const cost = (d, lv) => { const o = {}; for (const r in d.c) { const v = d.c[r] * Math.pow(d.k, lv); o[r] = v < 100 ? Math.round(v) : v < 1000 ? Math.round(v / 5) * 5 : Math.round(v / 50) * 50; } return o; };
export const can = c => Object.keys(c).every(r => S.res[r] >= c[r] - 1e-6);
export const pay = c => { for (const r in c) S.res[r] -= c[r]; };
export const give = c => { const m = totals(); for (const r in c) S.res[r] = r === 'da' ? S.res[r] + c[r] : Math.max(S.res[r], Math.min(Math.max(m.cap, S.res[r]), S.res[r] + c[r])); };
export const speed = () => (1 + .30 * best('atelier')) * mod('ch') / Math.pow(.86, S.q.drones || 0);
export const dur = (k, lv) => VITE.on ? 7 : Math.max(4, B[k].t * Math.pow(k === 'relais' ? 1 : 1.52, lv) / speed());
// ---- recherche : un niveau par domaine ; tout le reste en decoule
export const niv = b => S.br[b] || 0, bcost = (b, l = niv(b)) => cost(BR[b], l), qdur = (b, l = niv(b)) => VITE.on ? 4 : BR[b].t * Math.pow(1.72, l) / (1 + .18 * Math.max(0, best('labo') - 1)) / mod('re'), lab = (b, l = niv(b)) => LAB[l] || 99;
export function appliquer() { const q = {}; for (const b in BR) for (const k in BR[b].q) q[k] = +(niv(b) * BR[b].q[k]).toFixed(3); for (const k of ['rover', 'laser']) q[k] = manque(k).length ? 0 : 1; S.q = q; dirty(); }
export const manque = k => { const r = OUVRE[k], L = []; if (r) for (const b in r) if (niv(b) < r[b]) L.push([b, r[b]]); return L; }; // [domaine, niveau voulu]
export const dit = L => L.map(([b, l]) => `${BR[b].n} ${l}`).join(', ');
function migre(o) { // partie d'avant les domaines : chaque recherche devient un niveau, et tout ce qui etait possible le reste
  const q = o.q || {}, br = {}, up = (b, l) => { br[b] = Math.min(NIV, Math.max(br[b] || 0, Math.ceil(l - 1e-6))); }, ouvert = k => { for (const b in OUVRE[k]) up(b, OUVRE[k][b]); }, lv = k => (o.b || []).reduce((m, b) => b.k === k ? Math.max(m, b.lv) : m, 0);
  up('en', (q.photo || 0) / .65); up('ex', (q.forage || 0) / .65); up('ro', (q.drones || 0) / .5); up('cl', (q.atmo || 0) / .65); up('xp', Math.max((q.scan || 0) / .4, (q.jet || 0) / .3)); up('pr', Math.max(q.moteurs || 0, q.soute || 0) / .5); up('ar', (q.armes || 0) / .8); up('de', (q.blindage || 0) / .8);
  for (const [k, u] of [['rover', 'rover'], ['fusion', 'fusion'], ['bouclier', 'bouclier'], ['champ', 'ecran'], ['titan', 'titan']]) if (q[k]) ouvert(u); for (const b of o.b || []) ouvert(b.k); if (lv('labo')) for (const k of ['relais', 'atelier', 'arsenal']) ouvert(k); const H = o.g ? (o.g.p + o.g.t + o.g.w + o.g.o + o.g.v) / 5 : 0; if (H >= .10) ouvert('lanceur'); if (H >= .12) ouvert('quartiers'); if (o.g && o.g.w >= .06) ouvert('algues'); if (o.g && o.g.w >= .10) ouvert('serre');
  if (lv('arsenal')) { ouvert('tourelle'); ouvert('spatioport'); } if (lv('spatioport')) ouvert('exped'); for (const k in U) { if (!OUVRE[k] || k === 'titan') continue; const b = lv(TROUPES.includes(k) ? 'arsenal' : 'spatioport'); if ((b && b >= (U[k].lv || 1) && (k !== 'commando' || lv('quartiers'))) || (o.u && o.u[k])) ouvert(k); }
  if (o.rq && !BR[o.rq.k]) { const b = { photo: 'en', forage: 'ex', drones: 'ro', atmo: 'cl', scan: 'xp', jet: 'xp', moteurs: 'pr', soute: 'pr', armes: 'ar', blindage: 'de' }[o.rq.k]; if (b) up(b, (br[b] || 0) + 1); else ouvert({ champ: 'ecran' }[o.rq.k] || o.rq.k); S.rq = null; } S.br = br;
}
export const slots = () => VITE.on ? 12 : 2 + (best('atelier') >= 1 ? 1 : 0) + (best('atelier') >= 5 ? 1 : 0);
export const busy = () => S.b.filter(b => b.end).length;
export const depOf = b => DEP.find(d => d.id === b.on);
// facteur d'efficacite de chaque machine de terraformation selon le monde
export const gate = { p: () => 1, t: () => 1, w: () => clamp((S.g.t - .18) / .12) * clamp((S.g.p - .10) / .15), o: () => clamp(S.g.w / .10), v: () => clamp((S.g.w - .06) / .12) * clamp((S.g.t - .28) / .2) };
export const why = { w: () => S.g.t < .30 ? 'Trop froid pour que l\'eau reste liquide' : 'Air trop fin pour retenir l\'eau', o: () => 'Les algues manquent d\'eau', v: () => S.g.t < .48 ? 'Encore trop froid pour les plantes' : 'Il faut plus d\'eau' };
export const TF = .000058, KP = 10.5; // vitesse de base par seconde ; chaque pas demande plus de puissance que le precedent
export function totals() {
  if (memo) return memo; const o = { ep: 6, eu: 0, cap: 1200, out: { fe: 0, si: 0, gl: 0, da: 0 }, g: { p: 0, t: 0, w: 0, o: 0, v: 0 }, use: { gl: 0 } };
  const mine = Math.pow(1.2, S.q.forage || 0), sun = Math.pow(1.18, S.q.photo || 0), tf = Math.pow(1.15, S.q.atmo || 0) * (has('bouclier') ? 1.25 : 1) * (1 + .06 * found('s')) * mod('tf');
  for (const b of S.b) { if (b.lv < 1 || b.dmg) continue; const d = B[b.k], w = pw(b.k, b.lv); if (d.e > 0) o.ep += d.e * w * (b.k === 'solaire' ? sun : 1) * mod('e'); else o.eu -= d.e * w; if (b.k === 'hangar') o.cap += stockHangar(b.lv); if (d.use) for (const r in d.use) o.use[r] += d.use[r] * w; }
  o.e = o.eu ? Math.min(1, o.ep / o.eu) : 1;
  for (const b of S.b) { if (b.lv < 1 || b.dmg) continue; const d = B[b.k], w = pw(b.k, b.lv); if (d.out) for (const r in d.out) o.out[r] += d.out[r] * w * (r === 'da' ? 1 : mine) * mod(r) * (d.on ? (depOf(b) || { q: 1 }).q : 1) * o.e; if (d.g) o.g[d.g] += d.q * w * tf * o.e * TF * (d.g === 'v' ? 1 + .14 * found('c') : 1) * mod(d.g); }
  return (memo = o);
}
export const stockHangar = lv => lv > 0 ? 2600 * (Math.pow(1.95, lv) - 1) / .95 : 0;
// une reserve : quantite, maximum, part remplie, production nette par seconde, secondes avant d'etre pleine ou vide
export function jauge(r) { const T = totals(), n = T.out[r] - (T.use[r] || 0), v = S.res[r], cap = T.cap, plein = v >= cap - .5; return { v, cap, u: clamp(v / cap), n, plein, dans: n > 1e-9 && !plein ? (cap - v) / n : 0, vide: n < -1e-9 ? v / -n : 0 }; }
export const rate = k => totals().g[k] * gate[k]() * Math.exp(-KP * S.g[k]);
function advance(dt) { // dt en secondes, production continue
  for (const f of PAS) f(dt);
  const T = totals(); for (const r of ['fe', 'si', 'gl']) { const net = T.out[r] - (T.use[r] || 0); if (net > 0) { if (S.res[r] < T.cap) S.res[r] = Math.min(T.cap, S.res[r] + net * dt); } else S.res[r] = Math.max(0, S.res[r] + net * dt); } S.res.da += T.out.da * dt;
  for (const k in S.g) { const r = T.g[k] * gate[k](); if (r > 0) S.g[k] = Math.min(1, Math.log(Math.exp(KP * S.g[k]) + KP * r * dt) / KP); }
}
export function tick(now, quiet) { // avance jusqu'a maintenant, evenements dans l'ordre
  let g = 0; while (S.t < now && g++ < 70000) {
    let next = Math.min(now, S.t + ((now - S.t) > 600000 ? 45000 : 2000)), e = null; for (const b of S.b) if (b.end && b.end <= next && (!e || b.end < next)) { next = Math.max(b.end, S.t); e = b; } for (const h of hooks) { const t = h.next(); if (t && t <= next && (!e || t < next)) { next = Math.max(t, S.t); e = h; } }
    advance((next - S.t) / 1000); S.t = next; if (!e) continue; if (e.run) e.run(quiet); else if (e.fix) { e.end = e.fix = e.dmg = 0; dirty(); ev.emit('repare', e, quiet); } else { e.end = 0; e.lv++; dirty(); if (e.k === 'lanceur') S.n.mir = e.lv; if (e.k === 'labo') nextAn(); ev.emit('built', e, quiet); }
  }
}
// autres evenements dates : recherche, analyses, puis armee et flottes (guerre.js)
export const hooks = [{ next: () => S.rq && S.rq.end, run: quiet => { const k = S.rq.k, av = Object.keys(OUVRE).filter(u => manque(u).length); S.br[k] = Math.min(NIV, niv(k) + 1); S.rq = null; appliquer(); ev.emit('research', k, quiet, av.filter(u => !manque(u).length)); } }, { next: () => S.an && S.an.end, run: quiet => { const id = S.an.id, s = SITE[id]; S.an = null; S.sp[id] = 2; S.res.da += s.d; dirty(); nextAn(); ev.emit('analyse', s, quiet); } }];
export const adur = s => VITE.on ? 4 : s.t / (1 + .18 * Math.max(0, best('labo') - 1)) / mod('re');
export function nextAn() { if (S.an || !S.aq.length || !best('labo')) return; const id = S.aq.shift(), d = adur(SITE[id]); S.an = { id, end: S.t + d * 1000, dur: d }; }
export function prelever(id) { if (S.sp[id]) return 0; S.sp[id] = 1; S.aq.push(id); nextAn(); return 1; }
export function start(k, x, z, ry, on) { const c = cost(B[k], 0); if (!can(c) || busy() >= slots()) return null; pay(c); const d = dur(k, 0), b = { id: 'x' + Date.now().toString(36) + Math.floor(Math.random() * 99), k, x: +x.toFixed(2), z: +z.toFixed(2), ry: +ry.toFixed(3), lv: 0, end: S.t + d * 1000, dur: d }; if (on) b.on = on; S.b.push(b); dirty(); return b; }
export const maxLv = k => B[k].max || 20;
export function upgrade(b) { if (b.end || b.dmg || b.lv >= maxLv(b.k)) return 0; const c = cost(B[b.k], b.lv); if (!can(c) || busy() >= slots()) return 0; pay(c); b.dur = dur(b.k, b.lv); b.end = S.t + b.dur * 1000; dirty(); return 1; }
export function research(k) { const l = niv(k); if (S.rq || l >= NIV || (!VITE.on && best('labo') < lab(k))) return 0; const c = bcost(k); if (!can(c)) return 0; pay(c); S.rq = { k, end: S.t + qdur(k) * 1000, dur: qdur(k) }; return 1; }
export function locked(k) { const n = B[k].need; if (B[k].uniq && S.b.some(b => b.k === k)) return 'Déjà construit'; if (B[k].nmax && S.b.filter(b => b.k === k).length >= B[k].nmax) return `Maximum : ${B[k].nmax}`; if (VITE.on) return ''; const m = manque(k); if (m.length) return 'Recherche : ' + dit(m); if (!n) return ''; if (n.b && !has(n.b)) return 'Il faut : ' + B[n.b].n.toLowerCase(); if (n.i && hab() < n.i) return `Habitabilité ${Math.round(n.i * 100)} %`; if (n.w && S.g.w < n.w) return "Il faut d'abord de l'eau"; return ''; }
const api = { found, has, hab };
export function objective() { const o = OB[S.ob]; if (!o) return null; return { i: S.ob, t: o[0], d: o[1], p: clamp(o[2](S, api) || 0), r: o[3] }; }
export function objective2() { const o = OB2[S.o2 || 0]; if (!o || S.ob < 11 || (!ARMEE && S.o2 > 2)) return null; return { i: S.o2 || 0, c: 1, t: o[0], d: o[1], p: clamp(o[2](S, api) || 0), r: o[3], at: o[4] }; } // seconde piste : vie et armee
export function objective3() { const o = OB3[S.o3 || 0]; if (!o || S.ob < 11) return null; return { i: S.o3 || 0, c: 2, t: o[0], d: o[1], p: clamp(o[2](S, api) || 0), r: o[3], nid: o[4] }; } // troisieme piste : la colonie
export function checkObjective() { const z = objective3(); if (z && z.p >= .9999) { S.o3 = z.i + 1; give(z.r); ev.emit('objective2', z); } const q = objective2(); if (q && q.p >= .9999) { S.o2 = q.i + 1; give(q.r); ev.emit('objective2', q); } const o = objective(); if (o && o.p >= .9999) { S.ob++; give(o.r); ev.emit('objective', o); return true; } return false; }
