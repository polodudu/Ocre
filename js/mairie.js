// Hotel de ville : regles et branchements. La salle est dans salle-mairie.js, les vues dans aerien.js, drone.js et cameras.js
import { S, PLUS, best } from './game.js?v=dd86f1b9';
import { U } from './combat.js?v=dd86f1b9';
import { panneau } from './greffes.js?v=dd86f1b9';
import { nf, tf } from './ui.js?v=dd86f1b9';
import { HOTEL, LIEUX, ECR, batiments, recaler, auDehors } from './salle-mairie.js?v=dd86f1b9';
import { survoler, pas as pasA, pieces } from './aerien.js?v=dd86f1b9';
import { piloter } from './drone.js?v=dd86f1b9';
import { regarder, mur, eteindre, lunette, perime } from './cameras.js?v=dd86f1b9';
PLUS.push(() => { const l = Math.min(5, best('mairie')); if (!l) return {}; const k = 1 + .03 * l; return { fe: k, si: k, gl: k, da: k, e: k }; }); // chaque niveau : toute la production + 3 %
let J = null; const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// ------------------------------------------------------------------ ce qu'on fait dans la grande salle
const L = LIEUX, volD = () => piloter(J), GESTES = {
  table: { t: 'Vue aérienne', i: 'map', f: () => survoler(J, b => { if (b.k === 'mairie') recaler(J); }) }, cams: { t: 'Caméras', i: 'vue', f: () => regarder(J) }, drone: { t: 'Piloter un drone', i: 'fusee', f: volD }, tac: { t: 'Espionnage et attaques', i: 'epee', f: () => J.ui.open('tactique') },
  com: { t: 'Planètes voisines', i: 'amis', f: () => J.ui.open(panneau('voisins') ? 'voisins' : 'amis') }, lit: { t: "Dormir jusqu'au matin", i: 'moon', f: () => J.dormir() }, sieste: { t: 'Dormir', i: 'moon', f: () => { J.bruit('no'); J.ui.toast('Il fait jour. Reviens à la tombée de la nuit.'); } }, etagere: { t: 'Tes trouvailles', i: 'read', f: () => J.ui.open('journal') }, lunette: { t: 'Regarder au loin', i: 'scan', f: () => lunette(J, auDehors(32.6, 24.4, 1.7)) } };
HOTEL.mairie.actions = function (I, bon, set, j) {
  J = j; if (bon(0, 0, 4.9, -1.6)) set(GESTES.table); if (bon(L.PIED[0], L.PIED[1], 2.6, -1) || bon(L.DR[0], L.DR[1], 3.6, 0)) set(GESTES.drone); if (bon(L.TAC[0], L.TAC[1], 4.1, -2.4)) set(GESTES.tac); if (bon(L.COM[0], L.COM[1], 3.1, -1.4) || bon(L.OA[0], L.OA[1], 3.6, -.9)) set(GESTES.com); if (bon(L.CAMS[0], L.CAMS[1], 4.4, -1.4) || bon(L.PUP[0][0], L.PUP[0][1], 3.8, -1.2) || bon(L.PUP[1][0], L.PUP[1][1], 3.8, -1.2)) set(GESTES.cams);
  if (bon(L.LIT[0], L.LIT[1], 2.9, 0)) set(j.nuit > .4 || j.E.hour > 18 || j.E.hour < 6.6 ? GESTES.lit : GESTES.sieste); if (bon(L.ETA[0], L.ETA[1], 2.8, .2)) set(GESTES.etagere); if (bon(L.VUE[0], L.VUE[1], 1.9, -1.2)) set(GESTES.lunette);
};
// ------------------------------------------------------------------ la table tactique : cibles, flottes, batailles
const raid = () => S.rd && S.rd.in && S.rd.in.t > S.t ? S.rd.in : null, force = p => { const W = J.Wr, l = W.etat(p.id).l, g = W.garnison(p.id, l); return (W.valeur(g.u) + g.tours.reduce((a, t) => a + W.prixTour(t.lv), 0)) / 100; };
const quoi = f => f.st === 2 ? 'Équipe sur' : f.st ? 'Retour de' : f.m === 'exp' ? 'Expédition vers' : f.m === 'don' ? 'Cadeau pour' : f.m === 'esp' ? 'Sonde vers' : 'Assaut sur';
const tactique = {
  t: 'Espionnage et attaques',
  html(ui) {
    const W = J.Wr, port = best('spatioport'), so = S.u.sonde > 0, R = raid(), arme = Object.keys(S.u).some(k => k !== 'sonde' && S.u[k] > 0 && U[k] && U[k].quai), T = W.POSTES.map(p => {
      const e = W.etat(p.id), vu = e.spy && e.spy.l === e.l, v = S.fl.find(f => f.to === p.id && !f.st), d = vu ? force(p) : 0, s = e.t ? `En ruine encore ${tf((e.t - S.t) / 1000)}` : `Niveau ${e.l}${vu ? `, défense ${nf(d)}` : ''}`;
      return `<div class="tc${e.t ? ' off' : ''}"><i style="--k:${e.t ? '#6b5a50' : vu ? '#6cc6e6' : '#e0714a'}"></i><div><b>${p.n}</b><span>${s}</span></div>${v ? `<em data-vol="${v.id}"></em>` : e.t ? '' : `${vu ? '' : `<button class="btn alt" data-a="t-esp" data-v="${p.id}" ${so ? '' : 'disabled'}>Espionner</button>`}<button class="btn${vu ? '' : ' alt'}" data-a="sys" data-v="${p.id}" ${arme ? '' : 'disabled'}>Attaquer</button>`}</div>`; }).join('');
    const V = S.fl.map(f => `<div class="log"><h3>${quoi(f)} ${esc(f.n)}<em data-vol="${f.id}"></em></h3><p>${ui.liste(f.u)}.</p>${!f.st && !f.att ? `<button class="btn alt" data-a="rappel" data-v="${f.id}">Rappeler</button>` : ''}</div>`).join('');
    const H = S.rp.slice(0, 6).map(q => `<div class="bat"><b>${esc(ui.titre(q))}</b><span>Il y a ${tf((S.t - q.t) / 1000)}</span>${q.vide ? '' : `<div class="two">${q.cfg || q.ami && q.k !== 'def' ? `<button class="btn" data-a="voir" data-v="${q.id}">Revoir</button>` : ''}<button class="btn alt" data-a="bilan" data-v="${q.id}">Détails</button></div>`}</div>`).join('');
    return `<div class="tac"><section><div class="cat">Cibles</div>${T}${port ? so ? '' : '<p class="note">Fabrique une sonde au spatioport pour espionner.</p>' : '<p class="note">Il te faut un spatioport pour envoyer une sonde ou une flotte.</p>'}<button class="btn alt" data-a="t-camp">Campagnes d'espionnage</button><button class="btn alt" data-a="sys">Voir tout le système</button></section><section><div class="cat">En route<b>Ton armée : ${nf(W.valeur(S.u) / 100)}</b></div>${R ? `<div class="log raid"><h3>Raid en approche<em data-raid></em></h3><p>Il vise ta base. Tes tourelles et ton laser comptent.</p></div>` : ''}${V || (R ? '' : '<div class="log"><p>Aucune flotte dans le ciel.</p></div>')}<div class="cat">Batailles</div>${H || '<div class="log"><p>Tes combats seront gardés ici, à revoir quand tu veux.</p></div>'}</section></div>`;
  },
  sig: () => S.fl.map(f => f.id + (f.st || 0) + (f.att || '')).join() + '|' + S.rp.map(r => r.id).join() + '|' + J.Wr.POSTES.map(p => { const e = J.Wr.etat(p.id); return e.l + (e.t ? 'r' : '') + (e.spy ? e.spy.l : ''); }).join() + '|' + (S.u.sonde || 0) + (raid() ? 'R' : ''),
  action(ui, a, v) { if (a === 't-camp') { ui.open('espions'); return 1; } if (a !== 't-esp') return 0; const p = J.Wr.POSTES.find(q => q.id === v); if (ui.on.lancer({ id: p.id, n: p.n, o: p.o }, { sonde: 1 }, 'esp')) ui.render(); return 1; },
  vivant() { const e = document.querySelector('#p-body [data-raid]'), R = raid(); if (e && R) { const t = tf((R.t - S.t) / 1000); if (e.textContent !== t) e.textContent = t; } } };
// ------------------------------------------------------------------ branchements
export const MAIRIE = {
  k: 'mairie', panneaux: { tactique }, pieces,
  charge(j) { J = j; }, zero(j) { J = j; eteindre(); ECR.cam = ''; ECR.neuf = 0; },
  refresh(j) { J = j; perime(); batiments(j); },
  pas(dt, j) { J = j; if (!dt) return; pasA(dt); if (j.dedans && j.salle.R === HOTEL.mairie && j.chezMoi) mur(j, j.salle, dt, L.CAMS, L.DR); }
};
