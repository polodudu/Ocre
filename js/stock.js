// Les reserves : ce qu'on a, ce qu'on peut garder, quand ce sera plein. Menu, fiche du hangar, panneau flottant et barres de lumiere sur sa facade
import { S, jauge, stockHangar, best, totals } from './game.js?v=3d820b77';
import { RES } from './content.js?v=3d820b77';
import { icon, nf, tf } from './ui.js?v=3d820b77';
import * as Pe from './peuple.js?v=3d820b77';
const G3 = ['fe', 'si', 'gl'], VI = '#a6dc6a', nom = r => r === 'vi' ? 'Vivres' : RES[r].n, coul = r => r === 'vi' ? VI : RES[r].c;
const jau = r => { if (r !== 'vi') return jauge(r); const v = Pe.rations(), cap = Pe.viMax(), n = Pe.viNet(), plein = v >= cap - .5; return { v, cap, u: Math.min(1, v / cap), n, plein: plein && n >= 0, dans: n > .01 && !plein ? (cap - v) / n * Pe.JOUR : 0, vide: n < -.01 ? v / -n * Pe.JOUR : 0 }; };
export const manger = () => S.co || Pe.vivres() > 0 ? [...G3, 'vi'] : G3; // les vivres n'apparaissent que quand il y en a
export const nb = v => v < 99999.5 ? Math.floor(v + 1e-6).toLocaleString('fr-FR') : nf(v);
export const ton = j => j.plein ? 'plein' : j.u >= .9 ? 'haut' : '';
export const quand = j => j.plein ? 'plein' : j.dans ? `plein dans ${tf(j.dans)}` : j.vide ? `vide dans ${tf(j.vide)}` : '';
const flux = (j, r) => r === 'vi' ? `${j.n < 0 ? '−' : '+'}${nf(Math.abs(j.n))} par jour` : `${j.n < 0 ? '−' : '+'}${nf(Math.abs(j.n * 3600))}/h`;
// trois jauges, dans un panneau ; vivant() les tient a jour sans rien redessiner
export const lignes = (essai, L = G3) => `<div class="stk" data-st="1">${L.map(r => `<div data-r="${r}">${icon(r === 'vi' ? 'serre' : r, coul(r))}<span>${nom(r)}</span><b>${essai ? 'illimité' : ''}</b><u><u style="background:${coul(r)}"></u></u><small></small></div>`).join('')}</div>`;
export function vivant(P, essai) {
  for (const e of P.querySelectorAll('[data-st] [data-r]')) { const j = jau(e.dataset.r), a = essai ? 'illimité' : `${nb(j.v)} sur ${nb(j.cap)}`, q = quand(j), b = essai && e.dataset.r === 'vi' ? '' : [flux(j, e.dataset.r), q].filter(Boolean).join(', '), c = essai ? '' : ton(j), w = (essai ? 100 : j.u * 100).toFixed(1) + '%'; if (e.A !== a) { e.A = a; e.children[2].textContent = a; } if (e.B !== b) { e.B = b; e.lastChild.textContent = b; } if (e.C !== c) { e.C = c; e.className = c; } if (e.W !== w) { e.W = w; e.children[3].firstChild.style.width = w; } }
}
export function fiche(b, essai) { // sur la fiche du hangar : ce qu'il ajoute, et le total
  const T = totals(), n = S.b.filter(q => q.k === 'hangar' && q.lv && !q.dmg).length; return `<div class="log hg"><h3>Capacité totale : ${nb(T.cap)}<small>par ressource</small></h3><p>Ce hangar garde ${nb(stockHangar(b.lv))} unités de chaque ressource${n > 1 ? `, sur ${n} hangars` : ''}. Le module en garde ${nb(1200)}. Une fois pleine, une réserve n'augmente plus.</p>${lignes(essai)}</div>`;
}
// ------------------------------------------------------------------ dehors
let E = null, H = null, th = 0, avant = null; const BR = new Map(), COUL = { fe: [1, .30, .07], si: [.16, .80, 1], gl: [.55, .72, 1] }; // BR : barres de lumiere de chaque hangar
export function zero() { H = null; th = 0; avant = null; BR.clear(); if (E) E.hidden = true; }
export function refresh() { BR.clear(); }
function barres(b) { // au-dessus de la grande porte et a l'autre bout : trois traits qui avancent avec le stock
  let L = BR.get(b.id); if (L && L.y === b.y) return L; const c = Math.cos(b.ry), s = Math.sin(b.ry), P = (u, w, v) => [b.x + c * u + s * v, b.y + w, b.z - s * u + c * v]; L = { y: b.y, l: [] };
  for (const [u, d] of [[-7.86, 1], [7.60, -1]]) G3.forEach((r, i) => { const m = [2.95, 2.55, 2.0][i], w = [5.10, 5.52, 5.94][i], a = P(u, w, -m * d), e = P(u, w, m * d); L.l.push({ r, a0: a, a1: e, f: { a, b: e, r: .05, c: COUL[r], i: .1, once: 1 }, v: { a, b: [...a], r: .13, c: COUL[r], i: 1, once: 1 } }); }); BR.set(b.id, L); return L;
}
export function pas(dt, J) {
  const p = J.pl && J.pl.p, ok = J.chezMoi && J.mode === 'play' && !J.dedans && J.E && J.E.pos; if (!ok || !p) { if (E && !E.hidden) E.hidden = true; return; }
  th -= dt; if (th < 0) { th = .3; H = null; let m = 27; for (const b of S.b) if (b.k === 'hangar' && b.lv && !b.dmg && b.y !== undefined) { const d = Math.hypot(b.x - p[0], b.z - p[2]); if (d < m) { m = d; H = b; } } }
  const cam = J.E.pos, ie = 1 / Math.sqrt(J.E.expo || 1); for (const b of S.b) { if (b.k !== 'hangar' || !b.lv || b.dmg || b.y === undefined || Math.abs(b.x - cam[0]) > 150 || Math.abs(b.z - cam[2]) > 150) continue; const L = barres(b); for (const q of L.l) { const u = J.essai ? 1 : jauge(q.r).u, k = (u > .999 && !J.essai ? .75 + .25 * Math.sin(J.temps * 3) : 1) * ie; for (let i = 0; i < 3; i++) q.v.b[i] = q.a0[i] + (q.a1[i] - q.a0[i]) * u; q.f.i = .10 * ie; q.v.i = .46 * k; J.fx.beams.push(q.f); if (u > .01) J.fx.beams.push(q.v); } }
  const v = H && !J.enVue && !J.pause && !J.conduit && !(J.focus && J.focus.hold); if (!v) { if (E && !E.hidden) E.hidden = true; return; }
  if (!E) { E = document.createElement('div'); E.id = 'hgr'; E.className = 'glass'; E.hidden = true; document.getElementById('hud').append(E); }
  if (E.b !== H.id + H.lv) { E.b = H.id + H.lv; E.innerHTML = `<b>Hangar ${H.lv}</b>${lignes(J.essai)}`; vivant(E, J.essai); E.w = 0; } // une reglette au pied du hangar : elle ne cache ni la facade ni ses barres
  const dx = p[0] - H.x, dz = p[2] - H.z, d = Math.hypot(dx, dz) || 1, a = J.ecran(H.x + dx / d * 5, H.y + .4, H.z + dz / d * 5), W = innerWidth, Hh = innerHeight; if (!a || a[0] < -60 || a[0] > W + 60) { if (!E.hidden) E.hidden = true; return; }
  if (E.hidden || !E.w) { E.hidden = false; E.tv = 0; E.w = E.offsetWidth; E.h = E.offsetHeight; } const pays = W > Hh, w = E.w / 2, x = pays ? Math.min(W - 196 - w, Math.max(w + 12, a[0])) : W / 2, y = pays ? Math.min(Hh - 66, Math.max(Hh * .52 + E.h, a[1] + 8)) : Hh * .60; E.style.transform = `translate(${(x - w).toFixed(1)}px,${(y - E.h).toFixed(1)}px)`; E.style.opacity = Math.min(1, (27 - d) / 5).toFixed(2); E.tv = (E.tv || 0) - dt; if (E.tv < 0) { E.tv = .3; vivant(E, J.essai); }
}
export function tic(J) { // un mot quand une reserve vient d'etre pleine, une fois par heure au plus
  if (J.essai || !J.chezMoi) return; const n = {}; for (const r of G3) n[r] = jauge(r).plein ? 1 : 0; if (avant && !J.pause) for (const r of G3) if (n[r] && !avant[r] && S.t > (S.n.plein || 0)) { S.n.plein = S.t + 3600e3; J.ui.toast(`Réserve de ${RES[r].n.toLowerCase()} pleine : ${best('hangar') ? 'améliore un hangar' : 'construis un hangar'}`, false, 5200); break; } avant = n;
}
