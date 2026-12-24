// Campagnes d'espionnage : des sondes restent autour d'une planete et envoient des rapports, meme jeu ferme. Etat garde : S.ca
import { S, ev, hooks, VITE, best, has } from './game.js?v=2d6470d1';
import { VOIS } from './monde.js?v=2d6470d1';
import { U } from './combat.js?v=2d6470d1';
import { VOIX } from './voix.js?v=2d6470d1';
import { clamp } from './math.js?v=2d6470d1';
import * as Wr from './guerre.js?v=2d6470d1';
import * as Lg from './ligne.js?v=2d6470d1';
import * as Voi from './voisins.js?v=2d6470d1';
import { tf } from './ui.js?v=2d6470d1';
export const DUREES = [1, 3, 8], NOMBRE = { 1: 6, 3: 9, 8: 12 }; const HEURE = () => VITE.on ? 12e3 : 3600e3;
const liste = () => S.ca || (S.ca = []), actives = () => (S.ca || []).filter(c => !c.st);
// ------------------------------------------------------------------ cibles et risque
export function cibles() { // avant-postes, planetes voisines deja rencontrees, vrais amis
  return [...VOIS.filter(v => Voi.connu(v.id)).map(v => ({ id: v.id, k: 'voisin', n: v.n, s: Voi.PALIERS[Voi.palier(v.id)] })), ...(Lg.actif() ? Lg.amis().map(a => ({ id: a.id, k: 'ami', n: a.n, s: a.j })) : []), ...Wr.POSTES.map(p => { const e = Wr.etat(p.id); return { id: p.id, k: 'poste', n: p.n, s: e.t ? 'En ruine' : 'Niveau ' + e.l }; })];
}
const trouve = c => typeof c === 'object' && c ? c : cibles().find(q => q.id === c);
export function risque(cible, duree, sondes) { const c = trouve(cible); if (!c) return 0; const b = c.k === 'poste' ? .05 + .012 * Wr.etat(c.id).l : c.k === 'ami' ? .07 : .05; return clamp(b * Math.pow(duree, .75) * (1 + .22 * (sondes - 1)) * Math.pow(.95, (S.br && S.br.xp) || 0), .02, .6); } // plus on reste, plus on est nombreux, plus on se voit
export const consequence = k => k === 'poste' ? 'le prochain raid viendra plus tôt' : k === 'ami' ? 'ton ami sera prévenu' : 'votre relation baissera un peu';
// ------------------------------------------------------------------ lancer, rappeler
export function lancerCampagne(cible, duree, sondes) { // vide si c'est parti, sinon la raison en clair
  const c = trouve(cible); sondes = Math.floor(sondes); if (!c) return 'Choisis une cible'; if (!DUREES.includes(duree)) return 'Choisis une durée'; if (!best('spatioport')) return 'Il te faut un spatioport'; if (!(sondes >= 1) || (S.u.sonde || 0) < sondes) return S.u.sonde ? `Tu n'as que ${S.u.sonde} sonde${S.u.sonde > 1 ? 's' : ''}` : 'Fabrique une sonde au spatioport'; if (actives().some(q => q.to === c.id)) return 'Des sondes surveillent déjà cette planète'; if (actives().length > 2) return 'Trois campagnes à la fois, pas plus';
  S.u.sonde -= sondes; const N = NOMBRE[duree], D = duree * HEURE(), L = liste(); L.unshift({ id: 'c' + S.t.toString(36), to: c.id, k: c.k, n: c.n, d: duree, nb: sondes, t0: S.t, t1: S.t + D, pas: D / N, nx: S.t + D / N, i: 0, p: 1 - Math.pow(1 - risque(c, duree, sondes), 1 / N), rp: [], nv: 0, st: 0 }); while (L.length > 5) { const i = L.findLastIndex ? L.findLastIndex(q => q.st) : L.length - 1; if (i < 0) break; L.splice(i, 1); } return '';
}
const rentre = (c, st, perdues = 0) => { c.st = st; c.t1 = S.t; c.perdu = perdues; S.u.sonde = (S.u.sonde || 0) + c.nb - perdues; };
export function rappelerCampagne(id) { const c = liste().find(q => q.id === id); if (!c || c.st) return 0; rentre(c, 1); return 1; }
export const oublier = id => { S.ca = liste().filter(q => q.id !== id || !q.st); };
export const lues = () => { for (const c of S.ca || []) c.nv = 0; }, neuves = () => (S.ca || []).reduce((a, c) => a + (c.nv || 0), 0);
export const campagnes = () => (S.ca || []).map(c => ({ ...c, reste: c.st ? 0 : Math.max(0, (c.t1 - S.t) / 1000), u: c.st ? 1 : clamp((S.t - c.t0) / (c.t1 - c.t0)), dernier: c.rp[c.rp.length - 1] || null })); // st : 0 en cours, 1 finie, 2 reperee
// ------------------------------------------------------------------ rapports
const G3 = ['fe', 'si', 'gl'], de = { fe: 'fer', si: 'silice', gl: 'glace', da: 'données', vi: 'vivres' }, le = { fe: 'Le fer', si: 'La silice', gl: 'La glace', da: 'Les données', vi: 'Les vivres' }, et = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' et ' + L[L.length - 1] : L[0] || '';
const troupes = u => et(Object.keys(u || {}).filter(k => u[k] > 0 && U[k]).sort((a, b) => Wr.prixU(b) * u[b] - Wr.prixU(a) * u[a]).slice(0, 4).map(k => `${u[k]} ${U[k][u[k] > 1 ? 'nn' : 'n'].toLowerCase()}`)), tours = (n, l, e) => et([n ? `${n} tourelle${n > 1 ? 's' : ''}${l ? ' niveau ' + l : ''}` : '', e ? 'un écran de force' : ''].filter(Boolean)) || 'aucune défense fixe', pc = v => (v > 0 ? '+' : '−') + Math.round(Math.abs(v) * 100) + '\u00a0%';
const pente = (id, r) => { const v0 = Voi.vague(id, r), d = Voi.vague(id, r, S.t + 6e5) > v0 ? 1 : -1; let t = S.t; for (let i = 0; i < 60; i++) { if ((Voi.vague(id, r, t + 6e5) - Voi.vague(id, r, t)) * d < 0) break; t += 6e5; } return [d, Math.max(600, (t - S.t) / 1000)]; }; // dans quel sens va le prix, et pour combien de temps
function sujets(c) { // quatre phrases : reserves, defense, armee, departs
  if (c.k === 'poste') { const e = Wr.etat(c.to), g = Wr.garnison(c.to, e.l), R = S.rd || {}, m = R.p ? (R.p - (S.n.play || 0)) / 60 : 0; if (e.t) return [`Plus rien ne tire. Les drones reconstruisent encore ${tf((e.t - S.t) / 1000)}.`]; e.spy = { t: S.t, l: e.l };
    return [`Réserves : ${et(G3.map(r => Voi.dit1(r, g.loot[r])))} à prendre.`, `Défense : ${tours(g.tours.length, g.tours.length ? g.tours[0].lv : 0, g.ec)}.`, `Armée : ${troupes(g.u)}.`, !S.opt.raid || !has('arsenal') ? 'Départs : aucune barge ne bouge.' : R.in ? 'Départs : une flotte est en route vers toi.' : m > 0 ? `Départs : les barges se chargent. Prochain raid dans ${m < 2 ? 'une minute' : Math.round(m) + ' minutes'} de jeu environ, niveau ${R.l || 1}.` : 'Départs : les barges sont prêtes à partir.']; }
  if (c.k === 'voisin') { const X = Voi.PRODUIT[c.to], a = [...X].sort((p, q) => Voi.cours(c.to, p) - Voi.cours(c.to, q))[0], M = Object.keys(VOIX[c.to].besoin).sort((p, q) => Voi.cours(c.to, q) - Voi.cours(c.to, p))[0], [da, ta] = pente(c.to, a), [dm, tm] = pente(c.to, M), v = Voi.enRoute(c.to)[0];
    return [`Réserves : ils débordent de ${de[a]}, à ${pc(Voi.cours(c.to, a))} en ce moment. ${le[a]} ${a === 'vi' || a === 'da' ? 'vont' : 'va'} ${da < 0 ? 'encore baisser' : 'remonter'} pendant ${tf(ta)}.`, `Défense : ${tours(6, 5, 1)}. Personne ne vise ta planète.`, `Marché : ils paient ${le[M][0].toLowerCase() + le[M].slice(1)} ${pc(Voi.cours(c.to, M))}, et ça ${dm > 0 ? 'monte' : 'baisse'} encore pendant ${tf(tm)}.`, v ? `Départs : un cargo est en route vers toi, chargé de ${Object.keys(v.c).map(r => de[r] || 'passagers').join(' et ') || 'rien'}.` : S.vo && S.vo.q - (S.n.play || 0) < 300 ? 'Départs : ils préparent quelque chose pour toi.' : 'Départs : leurs cargos sont à quai.']; }
  const e = S.es && S.es[c.to], p = e && e.p; if (!p) return ['Trop de nuages pour voir quoi que ce soit.']; const T = p.b.filter(b => b[0] === 'tourelle' && !b[5]), F = Object.values(Lg.R.b).filter(b => b && b.a === c.to && !b.r && b.t1 > Lg.now() && b.d);
  return [`Réserves : ${et(G3.map((r, i) => Voi.dit1(r, p.r[i])))}.`, `Défense : ${tours(T.length, T.length ? Math.max(...T.map(b => b[4])) : 0, p.b.some(b => b[0] === 'ecran' && !b[5]))}.`, `Armée : ${troupes(p.u) || 'personne'}.`, F.length ? `Départs : une flotte arrive chez ${F[0].d === Lg.moi() ? 'toi' : F[0].dn} dans ${tf((F[0].t1 - Lg.now()) / 1000)}.` : 'Départs : aucune flotte en vol.'];
}
function rapporte(c, quiet) { // un rapport : autant de sujets que de sondes
  const Q = sujets(c), n = Math.min(Q.length, c.nb), L = []; for (let i = 0; i < n; i++) L.push(Q[(c.i * n + i) % Q.length]); c.i++; c.rp.push([Math.round(S.t / 1000), L.join(' ')]); if (c.rp.length > 5) c.rp.shift(); c.nv++; if (!quiet) ev.emit('voisin', 'rapport', c.to, c);
}
function repere(c, quiet) { // vues : la moitie des sondes est perdue
  const x = Math.ceil(c.nb / 2); rentre(c, 2, x); c.nv++; c.rp.push([Math.round(S.t / 1000), `Tes sondes ont été vues. ${x > 1 ? `${x} sont perdues` : 'Une est perdue'}, la campagne s'arrête.`]);
  if (c.k === 'poste') { const R = S.rd; if (R && R.p && !R.in) R.p = Math.min(R.p, (S.n.play || 0) + 300); } else if (c.k === 'voisin') { Voi.rapproche(c.to, -4); Voi.ecrit(c.to, 0, VOIX[c.to].vu, null, true); } else if (Lg.message) Lg.message(c.to, 'Tes radars ont vu passer mes sondes. Je les rappelle.'); if (!quiet) ev.emit('voisin', 'repere', c.to, c);
}
hooks.push({ next: () => { if (!S.ca) return 0; let t = 0; for (const c of S.ca) if (!c.st && !c.att && (!t || c.nx < t)) t = c.nx; return t; },
  run: quiet => { const c = S.ca.filter(q => !q.st && !q.att).sort((a, b) => a.nx - b.nx)[0]; if (!c || c.nx > S.t + 1) return; if (Math.random() < c.p) { repere(c, quiet); return; } if (c.k === 'ami') c.att = 1; else rapporte(c, quiet); c.nx += c.pas; if (c.nx > c.t1 + 1 && !c.att) { rentre(c, 1); if (!quiet) ev.emit('voisin', 'finie', c.to, c); } } });
let lit = 0; export function tic() { // chez un ami, le rapport attend que sa planete reponde
  if (lit || !S.ca) return; const c = S.ca.find(q => q.att && !q.st); if (!c) return; const fini = () => { delete c.att; while (c.nx <= S.t && c.nx <= c.t1 + 1) c.nx += c.pas; if (c.nx > c.t1 + 1) { rentre(c, 1); ev.emit('voisin', 'finie', c.to, c); } };
  if (!Lg.actif() || !Lg.amis().some(a => a.id === c.to)) { if (S.t > c.nx + 120e3) { rapporte(c, true); fini(); } return; } if (!Lg.R.ok) return; lit = 1; Lg.releve(c.to).catch(e => console.warn(e.message)).then(() => { rapporte(c); fini(); lit = 0; });
}
export function zero() { lit = 0; }
export function exemple() { const t = S.t; S.ca = [{ id: 'ce', to: 'p5', k: 'poste', n: 'Dernier Ordre', d: 8, nb: 2, t0: t - 40e3, t1: t + 56e3, pas: 8e3, nx: t + 8e3, i: 1, p: 0, rp: [], nv: 0, st: 0 }]; S.u.sonde = Math.max(0, (S.u.sonde || 0) - 2); rapporte(S.ca[0], true); S.ca[0].nv = 0; }
