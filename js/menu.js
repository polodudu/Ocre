// Menu : tout ce qui n'a pas besoin de rester a l'ecran pendant qu'on joue
import { casesPlus } from './greffes.js?v=2fa714e5';
import { S, best, busy, slots, hab, stage, objective, objective2, objective3, niv, can, bcost, lab, totals } from './game.js?v=2fa714e5';
import { ARMEE, BR, NIV, RES, STAGES } from './content.js?v=2fa714e5';
import { SITES } from './vie.js?v=2fa714e5';
import * as Lg from './ligne.js?v=2fa714e5';
import * as Wr from './guerre.js?v=2fa714e5';
import * as Col from './colonie.js?v=2fa714e5';
import * as Stock from './stock.js?v=2fa714e5';
import { $, icon, nf, tf, hm, listCost, momt, dial, turnDial } from './ui.js?v=2fa714e5';
const s_ = n => n > 1 ? 's' : '';
export class Menu {
  constructor(on, ui) { this.on = on; this.ui = ui; const E = $('accueil'); E.addEventListener('pointerdown', e => e.stopPropagation()); E.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; e.stopPropagation(); on.sound('tap'); this.va(b.dataset.m); }); }
  va(k) { if (k === 'x') return this.close(); if (k === 'map') { this.close(); return this.on.map(true); } if (k === 'sys') { this.close(); return this.on.sys(true); } $('accueil').hidden = true; this.on_ = false; this.ui.open(k, null, true); }
  open() { this.on_ = true; $('accueil').hidden = false; this.sig = ''; this.render(); this.on.pause(true); }
  close() { this.on_ = false; $('accueil').hidden = true; this.on.pause(false); }
  cases() {
    const es = this.on.essai(), rec = Object.keys(BR).some(b => niv(b) < NIV && best('labo') >= lab(b) && can(bcost(b))), cas = S.b.filter(b => b.dmg && !b.end).length, li = slots() - busy(), am = Lg.actif() ? Lg.amis() : [], fl = S.fl.length, neuf = S.rp.filter(r => !r.vu && !r.vide).length, an = SITES.filter(s => S.sp[s.id] === 2).length;
    return [...(es ? [['essais', 'Essais', 'play', 'Tout régler', 0]] : []), ['construire', 'Construire', 'build', li > 0 ? `${li} place${s_(li)} libre${s_(li)}` : 'Tout est occupé', 0], ['recherche', 'Recherche', 'arbre', !best('labo') ? 'Laboratoire requis' : S.rq ? tf((S.rq.end - S.t) / 1000) : rec ? 'Prête à lancer' : `${nf(S.res.da)} données`, !S.rq && rec], ['base', 'Ma base', 'liste', cas ? `${cas} à réparer` : `${S.b.length} bâtiment${s_(S.b.length)}`, cas], ['colonie', 'Colonie', 'peuple', Col.sous(), Col.alerte()], ['map', 'Carte', 'map', 'Relais, mines', 0], ...casesPlus(es),
      ...(ARMEE ? [['armee', 'Armée', 'epee', neuf ? `${neuf} rapport${s_(neuf)}` : `Puissance ${nf(Wr.puissance())}`, neuf], ['sys', 'Système', 'sys', fl ? `${fl} vol${s_(fl)} en cours` : 'Tes voisins', 0]] : []), ['vie', 'Analyses', 'vial', `${an} sur ${SITES.length}`, 0], ...(!es && (Lg.BASE() || Lg.AMISOK) ? [['amis', 'Amis', 'amis', am.length ? `${am.filter(a => Lg.enLigne(a.id)).length} en ligne` : 'Jouer à plusieurs', Lg.actif() && Lg.menaces().length]] : []), ['planete', 'Planète', 'monde', STAGES[stage()][1], 0], ['journal', 'Journal', 'read', 'Découvertes', 0], ['reglages', 'Réglages', 'gear', '', 0]];
  }
  render() {
    const h = this.ui.hour ?? 12, es = this.on.essai(), O = [objective(), objective3(), objective2()].filter(Boolean), J = this.ui.travaux(), T = totals(); const g = JSON.stringify([this.cases(), O.map(o => [o.i, o.p.toFixed(2)]), J.map(j => j[0]), stage(), Math.floor(hab() * 100)]); if (g !== this.sig) { this.sig = g; this.z = '';
      $('ac-e').innerHTML = `<div class="ac-n"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18.5"/><circle cx="22" cy="22" r="18.5" pathLength="100" stroke-dasharray="${(hab() * 100).toFixed(1)} 100"/></svg><b>${Math.floor(hab() * 100)}</b><div><strong></strong><small>${STAGES[stage()][1]}</small></div></div><div class="ac-t"><div id="ac-d">${dial(14)}</div><div><strong id="ac-hh"></strong><small id="ac-hj"></small></div></div><button class="ic" data-m="x" aria-label="Fermer le menu">${icon('x')}</button>`; $('ac-e').querySelector('strong').textContent = S.name;
      $('ac-m').innerHTML = (O.length ? `<div class="cat">Missions</div>${O.map((o, i) => `<div class="ms" style="--k:${['var(--acc)', '#6cc6e6', '#a6dc6a'][o.c || 0]}"><b>${o.t}</b><p>${o.d}${Object.keys(o.r).length ? ` <span>${listCost(o.r)}</span>` : ''}</p><u><u style="width:${(o.p * 100).toFixed(0)}%"></u></u></div>`).join('')}` : '') + (J.length ? `<div class="cat">En cours</div><div id="ac-j">${J.map(j => `<div><span>${j[0]}</span><b></b></div>`).join('')}</div>` : '') + `<div class="cat">Réserves</div>${Stock.lignes(es, Stock.manger())}<div id="ac-s"></div>`;
      $('ac-c').innerHTML = this.cases().map(([k, n, i, t, p]) => `<button data-m="${k}">${icon(i)}<b>${n}</b><small>${t}</small>${p ? '<i></i>' : ''}</button>`).join('');
    }
    const L = [...['da'].map(r => { const p = (T.out[r] - (T.use[r] || 0)) * 3600; return [r, RES[r].n, es ? 'illimité' : nf(S.res[r]) + (r !== 'da' && S.res[r] >= T.cap - .5 ? ', plein' : ''), `${p < 0 ? '−' : '+'}${nf(Math.abs(p))}/h`]; }), ['en', 'Énergie', `${nf(Math.round(T.eu))} MW`, `sur ${nf(Math.round(T.ep))}`]], z = JSON.stringify(L); Stock.vivant($('ac-m'), es); if (z !== this.z) { this.z = z; $('ac-s').innerHTML = L.map(([r, n, a, b]) => `<div>${icon(r, r === 'en' ? T.e < 1 ? '#ff6a55' : '#ffd166' : RES[r].c)}<span>${n}</span><b>${a}</b><small>${b}</small></div>`).join(''); }
    $('ac-hh').textContent = hm(h); $('ac-hj').textContent = `Jour ${S.day}, ${momt(h)}`; turnDial($('ac-d'), h); const e = $('ac-j'); if (e) J.forEach((j, i) => { if (e.children[i]) e.children[i].lastChild.textContent = tf(j[1]); });
  }
  live() { if (this.on_) this.render(); }
}
