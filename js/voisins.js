// Les trois planetes voisines : relation, prix, demandes, visites, alliances. Etat garde dans la partie : S.vo (petit) et S.msg (fils courts).
// Les marchandises passent toutes par la station. Rien ne se perd et rien ne punit : on peut dire non, laisser passer, ou s'absenter.
import { S, ev, hooks, VITE, totals, best } from './game.js?v=dd86f1b9';
import { VOIS, VOI, placesVois } from './monde.js?v=dd86f1b9';
import { VOIX, DIT } from './voix.js?v=dd86f1b9';
import { clamp } from './math.js?v=dd86f1b9';
import { U } from './combat.js?v=dd86f1b9';
import * as Wr from './guerre.js?v=dd86f1b9';
import * as Pe from './peuple.js?v=dd86f1b9';
import * as Sta from './station.js?v=dd86f1b9';
import * as Lg from './ligne.js?v=dd86f1b9';
import { nf } from './ui.js?v=dd86f1b9';
import { PANNEAUX, sous, pas as pasD, zero as zeroD, recu } from './diplo.js?v=dd86f1b9';
import { zero as zeroE, tic as ticE, exemple as exempleE } from './campagnes.js?v=dd86f1b9';
import { ECR } from './salle-mairie.js?v=dd86f1b9';
export { VOIS, VOI };
let J = null; const nb = v => Math.round(v).toLocaleString('fr-FR'), hasard = L => L[Math.floor(Math.random() * L.length)];
// ------------------------------------------------------------------ etat : c premier contact, p par planete, v vaisseaux en route, o demande en cours, q heure de jeu de la prochaine
const VIDE = () => ({ c: 0, p: {}, v: [], o: null, q: 0, n: 0, d: '' });
export const vo = () => S.vo && S.vo.v ? S.vo : (S.vo = Object.assign(VIDE(), S.vo || {}));
export const pays = id => { const p = vo().p; return p[id] || (p[id] = { r: 0, k: 0, m: {}, mt: S.t, al: 0, nb: 0, nv: 0, f: 0, ft: 0, i: {} }); }; // r relation, k contact, m marche, al alliance, nb echanges, nv non lus, f fatigue
export const connu = id => !!(S.vo && S.vo.p[id] && S.vo.p[id].k), contacts = () => VOIS.filter(v => connu(v.id)), joint = () => !!(S.vo && S.vo.c), nonLus = () => VOIS.reduce((a, v) => a + (connu(v.id) ? pays(v.id).nv : 0), 0);
// ------------------------------------------------------------------ messages : dix par voisin au plus
export const fil = id => (S.msg && S.msg[id]) || [];
const remplir = (t, x) => t.replace(/\{(\w)\}/g, (m, k) => k === 'p' ? S.name : x && x[k] !== undefined ? x[k] : m);
export function ecrit(id, m, t, x, quiet) { const M = S.msg || (S.msg = {}), L = M[id] || (M[id] = []); L.push([Math.round(S.t / 1000), m, remplir(t, x)]); if (L.length > 10) L.splice(0, L.length - 10); if (!m) { pays(id).nv++; if (!quiet) ev.emit('voisin', 'message', id); } } // m : 0 eux, 1 nous
export const lu = id => { if (connu(id)) pays(id).nv = 0; };
// ------------------------------------------------------------------ relation : 0 a 100, cinq paliers. Elle ne baisse jamais toute seule
export const PALIERS = ['Inconnus', 'Connaissances', 'Partenaires', 'Amis', 'Alliés'], SEUILS = [0, 8, 28, 55];
export const relation = id => S.vo && S.vo.p[id] ? S.vo.p[id].r : 0, allie = id => !!(S.vo && S.vo.p[id] && S.vo.p[id].al);
export const palier = id => { if (allie(id)) return 4; const r = relation(id); let i = 0; for (let k = 1; k < 4; k++) if (r >= SEUILS[k]) i = k; return i; };
export function rapproche(id, d) { const p = pays(id), a = palier(id); p.r = clamp(p.r + d, 0, 100); const b = palier(id); if (b > a) { ecrit(id, 0, VOIX[id].palier[b], null, true); ev.emit('voisin', 'palier', id, b); } }
// ------------------------------------------------------------------ marchandises et prix (en equivalent fer). 'ha' : une famille
export const BIENS = ['fe', 'si', 'gl', 'da', 'vi', 'ha'], FAMILLE = 4; const VAL = { fe: 1, si: 1.3, gl: 1.7, da: 60, vi: 4, ha: 320 };
const COURS = { neree: { fe: 1.22, si: 1.12, gl: .78, da: 1.05, vi: .82, ha: 1 }, korr: { fe: .77, si: .92, gl: 1.23, da: 1.07, vi: 1.18, ha: 1.05 }, ilune: { fe: 1.17, si: .79, gl: 1.13, da: .84, vi: 1.06, ha: 1 } }, REPRIS = { da: .55 }; // des donnees se copient : on les achete plus cher qu'on ne les vend
export const MANQUE = { neree: ['fe'], korr: ['gl', 'vi'], ilune: ['fe'] }, PRODUIT = { neree: ['gl', 'vi'], korr: ['fe', 'si'], ilune: ['si', 'da'] }; // ce qu'ils ne vendent pas, ce qu'ils ont en trop
const NOM = { fe: 'fer', si: 'silice', gl: 'glace', da: 'données', vi: 'vivres', ha: 'famille' }, DE = { fe: 'de fer', si: 'de silice', gl: 'de glace' };
export const de = n => /^[aeiouyéèêîâ]/i.test(n) ? `d'${n}` : `de ${n}`, nomB = r => NOM[r], dit1 = (r, n) => r === 'ha' ? `une famille de ${n}` : r === 'da' ? `${nb(n)} donnée${n > 1 ? 's' : ''}` : r === 'vi' ? `${nb(n)} vivres` : `${nb(n)} ${DE[r]}`, dit = c => Object.keys(c || {}).filter(r => c[r] > 0).map(r => dit1(r, c[r])).join(' et ');
const graine = (id, r) => id.charCodeAt(0) * 1.7 + r.charCodeAt(0) * 2.3 + r.charCodeAt(1);
const oublie = p => { const k = Math.pow(.5, Math.max(0, S.t - p.mt) / 7200e3); p.mt = S.t; for (const r in p.m) { p.m[r] *= k; if (Math.abs(p.m[r]) < .004) delete p.m[r]; } return p; }; // le marche se calme de moitie en deux heures
export const vague = (id, r, t = S.t) => { const h = t / 3600e3, q = graine(id, r); return .09 * Math.sin(h / 2.6 + q) + .05 * Math.sin(h / 7.3 + q * 2.7); }; // les prix bougent lentement tout seuls
export const prix = (id, r) => VAL[r] * COURS[id][r] * (1 + vague(id, r)) * Math.exp(-(oublie(pays(id)).m[r] || 0));
export const cours = (id, r) => prix(id, r) / VAL[r] - 1; // -.3 : trente pour cent moins cher qu'ailleurs
const MARGE = [1.22, 1.15, 1.10, 1.05, .98]; export const valeur = (id, c) => { let v = 0; for (const r in c) v += c[r] * prix(id, r); return v; }, donne = (id, c) => { let v = 0; for (const r in c) v += c[r] * prix(id, r) * (REPRIS[r] || 1); return v; };
const rondeur = v => v < 100 ? Math.floor(v + 1e-6) : v < 1000 ? Math.floor(v / 5) * 5 : v < 10000 ? Math.floor(v / 25) * 25 : Math.floor(v / 250) * 250, net = c => { const o = {}; for (const r of BIENS) if (c && c[r] >= 1) o[r] = Math.round(c[r]); return o; };
export const juste = (id, a, n, b) => rondeur(n * prix(id, a) * (REPRIS[a] || 1) / (prix(id, b) * MARGE[palier(id)])); // ce qu'ils donnent de b contre n de a
export const ilFaut = (id, a, b, n) => Math.ceil(n * prix(id, b) * MARGE[palier(id)] / prix(id, a) / (REPRIS[a] || 1)); // ce qu'il faut donner de a pour n de b
export function avis(id, don, veut) { const d = donne(id, don), v = valeur(id, veut) * MARGE[palier(id)]; if (!d && !v) return { q: 0, k: '' }; const q = v ? d / v : 9; return { q, k: q >= 1.22 ? 'mieux' : q >= .995 ? 'oui' : q >= .9 ? 'presque' : 'non' }; }
export const bon = k => k === 'mieux' || k === 'oui';
export const dispo = r => VITE.on ? 1e6 : r === 'vi' ? Math.floor(Pe.rations()) : r === 'ha' ? (S.co && Pe.pop() >= 10 && Pe.libres() > FAMILLE ? FAMILLE : 0) : Math.floor(S.res[r] || 0);
export const plafond = r => { const s = Sta.quais().soute; return r === 'ha' ? FAMILLE : r === 'da' ? Math.floor(s / 5) : s; };
export const maxDon = r => Math.min(dispo(r), plafond(r)), maxVeut = r => r === 'ha' ? (VITE.on || Pe.place() >= FAMILLE ? FAMILLE : 0) : plafond(r);
export const manque = c => { for (const r in c) { const a = dispo(r); if (a < c[r] - .5) return r === 'ha' ? "Pas assez d'habitants libres" : `Il te manque ${dit1(r, c[r] - a)}`; } return ''; };
export function prendre(c) { if (VITE.on) return; for (const r in c) if (r === 'vi') S.vi = Math.max(0, S.vi - c.vi); else if (r === 'ha') { S.co.n = Math.max(1, S.co.n - c.ha); Pe.repartir(); } else S.res[r] = Math.max(0, S.res[r] - c[r]); } // mis de cote tout de suite
export function rendre(c) { if (VITE.on) return; for (const r in c || {}) if (r === 'vi') S.vi = (S.vi || 0) + c.vi; else if (r === 'ha') { if (S.co) { S.co.n += c.ha; Pe.repartir(); } } else S.res[r] = (S.res[r] || 0) + c[r]; } // rendu en entier, meme au-dela des reserves
// ------------------------------------------------------------------ echanger, offrir
export const trajet = id => (VITE.on ? 5 : 24 + 11 * Math.abs((S.pl || { o: 4 }).o - VOI[id].pl.o)) * 1000; // millisecondes
const fatigue = p => p.f * Math.pow(.5, Math.max(0, S.t - p.ft) / 1500e3), effort = (id, g) => { const p = pays(id), f = fatigue(p); p.f = f + 1; p.ft = S.t; rapproche(id, g / (1 + .1 * f + .04 * f * f)); }; // dix echanges de suite ne valent pas dix echanges
const marche = (id, D, V) => { const p = oublie(pays(id)), ref = 12 * Math.max(2000, Sta.quais().soute), a = {}; for (const r in D) a[r] = D[r] * prix(id, r) / ref; for (const r in V) a[r] = -V[r] * prix(id, r) / ref; for (const r in a) p.m[r] = clamp((p.m[r] || 0) + a[r], -.6, .6); }; // ce qu'on leur vend baisse, ce qu'on leur prend monte
const numero = k => k + (++vo().n).toString(36) + Math.floor(S.t / 1000).toString(36);
export const enRoute = id => S.vo ? S.vo.v.filter(v => !id || v.de === id) : [];
export const porte = () => !Sta.batiment() ? 'aucune' : !Sta.niveau() ? 'chantier' : !Sta.ouverte() ? 'abimee' : ''; // vide : la station marche
const PORTE = { aucune: "Il faut d'abord une station d'atterrissage", chantier: 'La station est encore en chantier', abimee: 'La station est abîmée : répare-la' };
export function echanger(id, don, veut, force) { // vide si c'est conclu, sinon la raison en clair
  const s = vo(), D = net(don), V = net(veut), w = porte(); if (w) return PORTE[w]; if (!Object.keys(D).length) return Object.keys(V).length ? 'Choisis ce que tu donnes' : 'Choisis quoi échanger'; if (!Object.keys(V).length) return offrir(id, D);
  const a = avis(id, D, V); if (!force && !bon(a.k)) return VOIX[id].avis[a.k]; if (enRoute(id).length > 1) return 'Deux de leurs vaisseaux sont déjà en route : attends un peu'; const m = manque(D); if (m) return m;
  const v = donne(id, D); prendre(D); s.v.push({ t: S.t + trajet(id), id: numero('t'), de: id, c: V, e: D, mot: `Comme convenu : ${dit(V)}. Il repart avec ${dit(D)}.` }); marche(id, D, V); pays(id).nb++; effort(id, clamp(1.6 + 4.4 * v / Sta.quais().soute, 1.6, 5) + (a.k === 'mieux' && !force ? clamp((a.q - 1) * 5, 0, 4) : 0)); return '';
}
export function offrir(id, don) { const D = net(don), w = porte(); if (w) return PORTE[w]; const v = donne(id, D), r = Sta.envoie({ vers: id, n: VOI[id].n, cargo: D, id: numero('d') }); if (typeof r === 'string') return r; r.cpt = 1; pays(id).nb++; effort(id, clamp(1.6 + 8 * v / Sta.quais().soute, 1.6, 8)); return ''; }
hooks.push({ // leurs vaisseaux arrivent a l'heure dite, meme jeu ferme ; sans station, ils attendent
  next: () => { const s = S.vo; if (!s || !s.v || !s.v.length) return 0; let t = 0; for (const x of s.v) if (!t || x.t < t) t = x.t; return t; },
  run: () => { const s = vo(), i = s.v.findIndex(x => x.t <= S.t + 1); if (i < 0) return; const x = s.v[i], q = VOI[x.de] || { n: x.n || 'Un ami', esp: x.esp || '' }, v = Sta.arrive({ id: x.id, de: q.n, esp: q.esp, cargo: x.c, mot: x.mot, vers: x.de }); if (!v) { x.t = S.t + 60e3; return; } s.v.splice(i, 1); v.auto = 1; if (x.e) { v.e = x.e; v.troc = 1; } } });
const plein = c => { for (const r in c || {}) if (c[r] >= .5) return true; return false; }, tient = c => { for (const r in c) if (r === 'da' || VITE.on || (r === 'ha' ? Pe.place() > 0 : r === 'vi' ? Pe.viMax() - S.vi > c.vi * .5 : totals().cap - S.res[r] > c[r] * .5)) return true; return false; };
const mot = (t, son) => { if (J && J.ui && J.chezMoi) { if (son) J.bruit(son); J.ui.toast(t, false, 4400); J.sauve(); } };
ev.sub('station', (t, v, quiet, eu) => { // ce qui est convenu se decharge et repart tout seul
  if (v.auto && t === 'pose') { if (!quiet) mot(plein(v.c) ? `Vaisseau ${de(v.de)} : ${dit(v.c)}` : `Un vaisseau ${de(v.de)} vient chercher ton chargement`); if (plein(v.c)) Sta.decharger(v); else if (v.e) v.s = 'part'; return; } if (v.auto && t === 'decharge' && !v.plein && !quiet) mot(`Reçu : ${dit(eu)}`, 'get'); if (t !== 'decolle' || !VOI[v.vers] || !connu(v.vers) || !plein(v.e) || v.troc) return;
  if (!v.cpt) { pays(v.vers).nb++; effort(v.vers, clamp(1.6 + 8 * donne(v.vers, v.e) / Math.max(1, Sta.quais().soute), 1.6, 8)); } ecrit(v.vers, 0, hasard(VOIX[v.vers].merci), null, quiet);
});
function navettes(j) { // un vaisseau voisin vide repart ; un vaisseau dont le reste tient de nouveau se vide
  if (!S.sta || !S.sta.v || j.pause) return; for (const v of S.sta.v) { if (v.s !== 'quai' || v.d) continue; if (v.auto && plein(v.c)) { if (tient(v.c)) Sta.decharger(v); } else if ((VOI[v.vers] || v.auto) && !v.p && !v.e && !plein(v.c) && S.t - (v.f || v.t || S.t) > 150e3) { v.s = 'part'; v.e = {}; } }
}
// ------------------------------------------------------------------ demandes : une a la fois, jamais plus d'une toutes les huit minutes de jeu
const RYTHME = () => 480 + Math.random() * 240, u2 = v => v < 100 ? Math.max(5, Math.round(v / 5) * 5) : v < 1000 ? Math.round(v / 10) * 10 : v < 10000 ? Math.round(v / 100) * 100 : Math.round(v / 1000) * 1000;
export function demande(force, qui) { // force : besoin, offre, famille, cadeau ou nouvelle
  const s = vo(), C = contacts(); if (!C.length) return null; const L = C.length > 1 ? C.filter(v => v.id !== s.d) : C, id = qui || hasard(L).id, X = VOIX[id], w = !porte(), so = Sta.quais().soute, T = totals(), o = { id: numero('o'), de: id, k: '', c: {}, x: null, f: S.t + 720e3, vu: 0 }; s.d = id;
  const veulent = Object.keys(X.besoin).filter(r => dispo(r) >= { da: 8, vi: 30 }[r] || dispo(r) >= 150), K = [['besoin', w && veulent.length ? 1.3 : 0], ['offre', w && veulent.length ? 1 : 0], ['famille', w && S.co && Pe.place() > 2 ? .9 : 0], ['cadeau', w && palier(id) > 1 ? .45 : 0], ['nouvelle', .5]].filter(q => q[1] && q[0] !== pays(id).dk);
  let k = force; if (!k) { let r = Math.random() * K.reduce((a, q) => a + q[1], 0); k = 'nouvelle'; for (const q of K) if ((r -= q[1]) <= 0) { k = q[0]; break; } } o.k = k; pays(id).dk = k; if (k === 'nouvelle') { nouvelle(id); return null; }
  const P = hasard(PRODUIT[id]), cap = r => Math.min(plafond(r), r === 'da' ? 1e6 : r === 'vi' ? Math.max(40, Pe.viMax() * .6) : T.cap * .5);
  if (k === 'besoin' || k === 'offre') { const r = hasard(veulent.length ? veulent : Object.keys(X.besoin)), n = Math.max(1, u2(clamp(dispo(r) * (.16 + .12 * Math.random()), r === 'da' ? 5 : 20, plafond(r) * .5))), m = Math.max(1, u2(Math.min(cap(P), n * prix(id, r) * (REPRIS[r] || 1) / prix(id, P) * (k === 'besoin' ? 1.5 : 1.15)))); if (k === 'besoin') { o.c[r] = n; o.x = { [P]: m }; } else { o.c[P] = m; o.x = { [r]: n }; } }
  else if (k === 'famille') { o.n = Math.max(2, Math.min(4 + 2 * Sta.niveau(), VITE.on ? 4 : Pe.place(), 3 + Math.floor(Math.random() * 3))); o.c.ha = o.n; o.c.vi = o.n * 6; } else o.c[P] = Math.max(1, u2(Math.min(cap(P), so * .22 / VAL[P])));
  s.o = o; ecrit(id, 0, k === 'besoin' ? X.besoin[Object.keys(o.c)[0]] : X[k], { q: dit(k === 'famille' ? { ha: o.n } : o.c), x: o.x ? dit(o.x) : '', n: o.n }, true); ev.emit('voisin', 'demande', id, o); return o;
}
const bref = c => Object.keys(c).map(r => `${nf(c[r])} ${NOM[r]}`).join(' et '); // 45 k glace
export const court = (o, petit) => { const n = VOI[o.de].n, d = petit ? bref : dit; return o.k === 'besoin' ? [`${n} a besoin de toi`, `${d(o.c)} contre ${d(o.x)}`] : o.k === 'offre' ? [`${n} propose un échange`, `${d(o.c)} contre ${d(o.x)}`] : o.k === 'famille' ? [`Une famille ${de(n)}`, `Ils sont ${o.n} et cherchent une place`] : [`Un cadeau ${de(n)}`, dit(o.c)]; };
export function accepter() { // vide si c'est parti, sinon la raison
  const s = vo(), o = s.o; if (!o) return 'Trop tard'; const w = porte(); if (w) return PORTE[w];
  if (o.k === 'besoin') { const r = Sta.envoie({ vers: o.de, n: VOI[o.de].n, cargo: o.c, id: o.id }); if (typeof r === 'string') return r; r.cpt = 1; pays(o.de).nb++; s.v.push({ t: S.t + trajet(o.de) * 2 + (VITE.on ? 6e3 : 90e3), id: o.id + 'r', de: o.de, c: o.x, mot: `Merci pour ton aide : ${dit(o.x)}.` }); }
  else if (o.k === 'offre') { const r = echanger(o.de, o.x, o.c, 1); if (r) return r; } else s.v.push({ t: S.t + trajet(o.de), id: o.id, de: o.de, c: o.c, mot: o.k === 'famille' ? `Une famille ${de(VOI[o.de].n)} vient s'installer.` : 'Un cadeau, sans rien demander.' });
  s.o = null; ecrit(o.de, 1, o.k === 'besoin' ? 'Ça part tout de suite.' : o.k === 'famille' ? "Qu'ils viennent, on les attend." : o.k === 'offre' ? "D'accord, marché conclu." : 'Merci !'); rapproche(o.de, { besoin: 7, offre: 2, famille: 6, cadeau: 1 }[o.k]); return '';
}
export function refuser() { const s = vo(), o = s.o; if (!o) return; s.o = null; ecrit(o.de, 1, 'Pas cette fois.'); }
const force_ = p => { const g = Wr.garnison(p.id, Wr.etat(p.id).l), L = Object.keys(g.u).filter(k => g.u[k]).sort((a, b) => Wr.prixU(b) * g.u[b] - Wr.prixU(a) * g.u[a]).slice(0, 2).map(k => `${g.u[k]} ${U[k][g.u[k] > 1 ? 'nn' : 'n'].toLowerCase()}`); if (g.tours.length) L.unshift(`${g.tours.length} tourelle${g.tours.length > 1 ? 's' : ''}`); return L.length > 1 ? L.slice(0, -1).join(', ') + ' et ' + L[L.length - 1] : L[0]; };
function nouvelle(id, quiet) { // une anecdote, ou un vrai renseignement sur un avant-poste
  const p = pays(id), L = Wr.POSTES.filter(q => { const e = Wr.etat(q.id); return !e.t && !(e.spy && e.spy.l === e.l); }); if (L.length && palier(id) > 0 && best('spatioport') && Math.random() < .5) { const q = L[0], e = Wr.etat(q.id); e.spy = { t: S.t, l: e.l }; ecrit(id, 0, VOIX[id].vol, { o: q.n, d: force_(q) }, quiet); return; }
  const N = VOIX[id].rep.nouv; ecrit(id, 0, N[(p.i.nouv = (p.i.nouv || 0) + 1) % N.length], null, quiet);
}
// ------------------------------------------------------------------ conversation : deux ou trois reponses toutes pretes
export function repliques(id) { const p = pays(id), o = S.vo && S.vo.o; if (o && o.de === id) return []; if (!p.i.salut || !p.i.qui) return [...(p.i.salut ? ['nouv'] : ['salut']), ...(p.i.qui ? [] : ['qui']), 'troc'].slice(0, 3); const L = [['nouv', 'troc', 'conseil'], ['vie', 'troc', 'nouv'], ['conseil', 'troc', 'vie']][(p.i.n || 0) % 3]; return palier(id) === 3 ? ['ally', L[0], L[1]] : L; }
const signe = v => (v > 0 ? '+' : '−') + Math.round(Math.abs(v) * 100) + '\u00a0%';
function conseils() { const T = totals(), L = []; if (T.e < 1) L.push("tes machines manquent d'énergie. Ajoute une centrale."); if (porte() === 'aucune') L.push("sans station d'atterrissage, aucun vaisseau ne peut se poser chez toi."); if (['fe', 'si', 'gl'].some(r => S.res[r] >= T.cap * .97)) L.push('une de tes réserves déborde. Échange le trop-plein avant de le perdre.'); if (S.co && Pe.place() < 1) L.push('tes quartiers sont pleins. Agrandis-les, et des familles viendront.'); if (S.co && Pe.viNet() < 0) L.push('tes habitants mangent plus que tes serres ne donnent.'); if (best('arsenal') && !S.b.some(b => b.k === 'tourelle' && b.lv)) L.push("ta base n'a aucune tourelle. Les Orphelins aiment ça."); if (!VOIS.some(v => allie(v.id))) L.push("une alliance t'apporterait des vaisseaux le jour où on t'attaque."); L.push('regarde les prix avant de vendre. Ils bougent toutes les heures.'); return L; }
export function repondre(id, k) { // rend vrai si la relation a bouge
  const p = pays(id), X = VOIX[id]; ecrit(id, 1, DIT[k]); p.i.n = (p.i.n || 0) + 1; if (k === 'nouv') nouvelle(id, true); else if (k === 'vie') ecrit(id, 0, X.rep.vie[(p.i.vie = (p.i.vie || 0) + 1) % X.rep.vie.length], null, true); else if (k === 'conseil') { const L = conseils(); const t = L[(p.i.co = (p.i.co || 0) + 1) % L.length]; ecrit(id, 0, X.dit + (/\. $/.test(X.dit) ? t[0].toUpperCase() + t.slice(1) : t), null, true); }
  else if (k === 'troc') { const a = [...PRODUIT[id]].sort((x, y) => cours(id, x) - cours(id, y))[0], b = Object.keys(X.besoin).sort((x, y) => cours(id, y) - cours(id, x))[0], n = { fe: 'du fer', si: 'de la silice', gl: 'de la glace', da: 'des données', vi: 'des vivres' }; ecrit(id, 0, id === 'korr' ? `Nous avons ${n[a]} (${signe(cours(id, a))}). Il nous manque ${n[b]} (${signe(cours(id, b))}).` : id === 'neree' ? `Nous avons ${n[a]} à ne plus savoir qu'en faire (${signe(cours(id, a))}). Et nous payons cher ${n[b].replace(/^(du|de la|des) /, m => ({ 'du ': 'le ', 'de la ': 'la ', 'des ': 'les ' })[m])} (${signe(cours(id, b))}).` : `Relevé du jour : ${n[a]} à ${signe(cours(id, a))}, et ${n[b].replace(/^(du|de la|des) /, m => ({ 'du ': 'le ', 'de la ': 'la ', 'des ': 'les ' })[m])} que nous achetons à ${signe(cours(id, b))}.`, null, true); } else if (k === 'ally') ecrit(id, 0, X.palier[3], null, true); else { p.i[k] = 1; ecrit(id, 0, X.rep[k], null, true); }
  const q = S.n.play || 0; if (p.lr === undefined || q - p.lr > 240 || q < p.lr) { p.lr = q; rapproche(id, 1.2); return 1; } return 0;
}
// ------------------------------------------------------------------ alliances : plus d'attaque possible, renforts, meilleurs prix, alerte plus tot
export const peutAllier = id => palier(id) === 3;
export function allier(id) { if (!peutAllier(id)) return 0; pays(id).al = S.t; ecrit(id, 1, `${S.name} et ${VOI[id].n}, alliées. C'est dit.`); ecrit(id, 0, VOIX[id].palier[4], null, true); ev.emit('voisin', 'alliance', id); return 1; }
export function rompre(id) { const p = pays(id); if (!p.al) return; p.al = 0; p.r = Math.max(SEUILS[2], p.r - 6); ecrit(id, 1, 'Notre alliance prend fin.'); ecrit(id, 0, VOIX[id].rompre, null, true); }
const force = () => clamp(Math.max((S.rd && S.rd.l) || 1, Math.floor(best('spatioport') * .8)), 1, 12);
export const aide = (id, l = force()) => id === 'neree' ? { chasseur: 2 + Math.floor(l * .5), ...(l > 5 ? { spectre: 1 } : {}) } : id === 'korr' ? (l < 3 ? { chasseur: 2 } : { croiseur: l > 7 ? 2 : 1, ...(l > 9 ? { cuirasse: 1 } : {}) }) : { chasseur: 2 + Math.floor(l * .4), ...(l > 3 ? { croiseur: 1 } : {}) }; // ce que chacun envoie, selon la taille des attaques
export const RENFORTS = []; // autres allies (les vrais amis) : fonctions qui rendent [[nom, { chasseur: 2 }], ...]
Wr.ALLIES.renforts = () => { const u = {}, de = []; let n = 0; const met = (nom, a) => { if (n++ > 3) return; de.push(nom); for (const k in a) u[k] = (u[k] || 0) + a[k]; }; for (const v of VOIS) if (allie(v.id)) met(v.n, aide(v.id)); for (const f of RENFORTS) for (const [nom, a] of f()) met(nom, a); return de.length ? { u, de } : null; };
Wr.ALLIES.delai = () => Wr.ALLIES.renforts() ? 240000 : 150000; // un allie surveille aussi ton ciel
// ------------------------------------------------------------------ dans le jeu
export function contact(id, quiet) { const s = vo(), p = pays(id); if (p.k) return; p.k = S.t; p.r = Math.max(p.r, 3); if (!s.c) s.c = S.t; ecrit(id, 0, VOIX[id].bonjour, null, true); if (!quiet) ev.emit('voisin', 'contact', id); }
function tic(j) {
  J = j; ticE(j); ECR.voisins = ECR.voisins || VOIS.map(v => v.n); ECR.neuf = nonLus() + (Lg.actif() ? Lg.amis().reduce((a, x) => a + Lg.attend(x.id), 0) : 0); const s = S.vo, q = S.n.play || 0; if (!s || !s.c) { if ((Sta.niveau() || best('mairie')) && !(j.attaque || j.raid || j.pause)) { const e = Pe.espece(); contact((VOIS.find(v => v.esp === e) || VOIS[0]).id); vo().q = q + RYTHME(); } return; }
  if (S.sta) S.sta.q = q + 800; // les vaisseaux de passage laissent la place aux voisins
  if (s.o && S.t > s.o.f) { const o = s.o; s.o = null; ecrit(o.de, 0, VOIX[o.de].tard, null, true); pays(o.de).nv = Math.max(0, pays(o.de).nv - 1); } if (s.o && !j.pause) s.o.vu += .5; navettes(j);
  if (j.attaque || j.raid || j.pause || j.enVue || s.o || (S.sta && S.sta.o)) return; if (!s.q || s.q > q + 1500) s.q = q + 200; if (q < s.q) return; s.q = q + RYTHME(); const n = VOIS.find(v => !connu(v.id)); if (n) contact(n.id); else demande();
}
// le monde d'essai : des voisins deja amis, une conversation en cours, un vaisseau en route
function exemple() {
  const t = S.t, h = 3600e3; S.vo = Object.assign(VIDE(), { c: t - 200 * h, q: (S.n.play || 0) + 70 }); S.msg = {}; for (const [id, r, al, n] of [['neree', 86, t - 60 * h, 14], ['korr', 63, 0, 9], ['ilune', 34, 0, 4]]) Object.assign(pays(id), { r, k: t - 200 * h, al, nb: n, i: { salut: 1, qui: 1 }, mt: t });
  const L = (id, M) => { S.msg[id] = M.map(([d, m, x]) => [Math.round((t - d * 60e3) / 1000), m, remplir(x)]); }; L('neree', [[2900, 0, VOIX.neree.palier[4]], [190, 1, DIT.nouv], [189, 0, VOIX.neree.rep.nouv[0]], [2, 0, `Un cargo est parti de la ville haute : ${dit({ gl: 3200, vi: 400 })}. Laisse-lui une place.`]]); L('korr', [[1500, 1, DIT.qui], [1499, 0, VOIX.korr.rep.qui], [40, 0, VOIX.korr.palier[3]]]); L('ilune', [[700, 0, VOIX.ilune.rep.nouv[0]], [35, 1, DIT.vie], [34, 0, VOIX.ilune.rep.vie[2]]]);
  pays('neree').nv = 1; pays('korr').nv = 1; S.vo.v.push({ t: t + 14e3, id: 'essai1', de: 'neree', c: { gl: 3200, vi: 400 }, e: { fe: 2500 }, mot: `La marée a été bonne : ${dit({ gl: 3200, vi: 400 })}. Il repart avec ${dit({ fe: 2500 })}.` }); exempleE();
}
// entre vrais amis (ligne.js) : les marchandises passent par les memes mains et la meme station
const relier = () => Object.assign(Lg.H, { manque, prendre, rendre, dire: dit, sauve: () => { if (J) J.sauve(); }, courrier: (t, id) => { if (J && J.ui && J.chezMoi) recu(J, t, id); },
  livre: x => { if (!Sta.niveau()) return 0; vo().v.push({ t: S.t + 15e3 + Math.random() * 25e3, id: x.id, de: x.de, n: x.n, esp: (Lg.R.a[x.de] || {}).e || '', c: x.c || {}, e: x.e, mot: x.mot }); return 1; } });
RENFORTS.push(() => Lg.allies().map(a => [a.j, Lg.renfort(a.id)]));
const PL = { o: 0, L: [] };
export const VOISINS = {
  k: 'voisins', panneaux: PANNEAUX,
  charge(j) { J = j; relier(); }, zero(j) { J = j; relier(); zeroD(j); zeroE(j); if (j && j.essai && !S.vo) exemple(); }, tic, pas(dt, j) { J = j; pasD(dt, j); },
  alerte(j) { const s = S.vo; if (s) s.o = null; const R = Wr.ALLIES.renforts(); if (R && j.ui) setTimeout(() => j.ui.toast(`${R.de.join(' et ')} ${R.de.length > 1 ? 'envoient' : 'envoie'} des renforts`, true, 5200), 1500); },
  mondes(L) { // dans le ciel et dans la carte du systeme, comme les autres
    const o = S.pl ? S.pl.o : 4; if (PL.o !== o) { PL.o = o; const P = placesVois(o, L.filter(b => b.k === 'poste').map(b => [b.o, b.f])); PL.L = VOIS.map(v => ({ id: v.id, k: 'voisin', n: v.n, o: v.pl.o, pl: v.pl, g: v.g, f: P[v.id], s: '', r: 20, c: VOIX[v.id].c })); } for (const b of PL.L) b.s = connu(b.id) ? PALIERS[palier(b.id)] : 'Habitée'; return PL.L; },
  cases: () => sous(),
  sons: { voimsg(s, x = 1) { s.tone(660, 0, .14, .06 * x, 'sine', 0, 1); s.tone(990, .13, .30, .06 * x, 'sine', 0, 1); }, voiami(s, x = 1) { [523, 659, 784, 1046].forEach((f, i) => s.tone(f, i * .11, .5, .055 * x, 'sine', 0, 1)); } }
};
ev.sub('voisin', (t, id, x) => { if (!J || !J.ui || !J.chezMoi) return; recu(J, t, id, x); });
