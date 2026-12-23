// Le grand ecran du laboratoire et les bandeaux des vitrines : la recherche en cours et l'etat de la planete, pour de vrai
import { S, niv, hab } from './game.js?v=620d4bff';
import { BR, G, STAGES } from './content.js?v=620d4bff';
import { FAM, faits, SITES } from './vie.js?v=620d4bff';
import { clamp } from './math.js?v=620d4bff';
const F = '-apple-system,"SF Pro Display",Inter,system-ui,sans-serif', BLEU = '#8fd4ee', GRIS = '#b4d3e0', VIDE = 'rgba(130,200,230,.17)', DOM = Object.keys(BR);
const duree = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}` : s >= 60 ? `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')}` : `${Math.max(0, Math.ceil(s))} s`;
const TOTAL = Object.fromEntries(Object.keys(FAM).map(f => [f, SITES.filter(s => s.f === f).length]));
// ce que chaque bandeau annonce, de gauche a droite, dans l'ordre des vitrines rangees dessous
const BANDES = [[288, [['eau', 5 / 15], ['roche', 10 / 15]]], [400, [['faune', 4 / 15], ['flore', 9 / 15], ['eau', 2 / 15]]]];
export const sigLabo = () => { const q = S.rq; return [q ? q.k + Math.ceil((q.end - S.t) / 1000) : '', DOM.map(niv).join(''), Math.round(hab() * 1000), S.name, Object.keys(FAM).map(f => faits(S.sp, f)).join()].join('|'); };
export function peintLabo(g, w, h) {
  const T = (s, x, y, z, c, a = 'left', p = 600, max) => { g.font = `${p} ${z}px ${F}`; g.fillStyle = c; g.textAlign = a; if (max) g.fillText(s, x, y, max); else g.fillText(s, x, y); }, barre = (x, y, l, e, u, c) => { g.fillStyle = VIDE; g.fillRect(x, y, l, e); g.fillStyle = c; g.fillRect(x, y, l * clamp(u), e); };
  const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#06141f'); d.addColorStop(1, '#030a12'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,190,230,.09)'; for (let x = 32; x < w; x += 32) g.fillRect(x, 0, 1, h); for (let y = 32; y < h; y += 32) g.fillRect(0, y, w, 1);
  // la recherche
  T('Recherche', 30, 46, 25, BLEU); const q = S.rq, k = q && q.k;
  if (q) { const B = BR[k], r = (q.end - S.t) / 1000, u = 1 - r / Math.max(1, q.dur || r); T(B.n, 30, 112, 56, '#ffffff', 'left', 700, 350); T(`Niveau ${niv(k) + 1}`, 30, 154, 30, B.co); barre(30, 180, 340, 18, u, B.co); T(duree(r), 30, 240, 34, '#ffffff', 'left', 700); } else { T('Rien en cours', 30, 112, 48, '#ffffff', 'left', 700, 350); T('Choisis un domaine', 30, 158, 29, BLEU); T('au pupitre.', 30, 194, 29, BLEU); }
  // les neuf domaines
  DOM.forEach((b, i) => { const x = 420, y = 21 + i * 28.6, n = niv(b); T(BR[b].n, x, y + 17, 20, b === k ? '#ffffff' : GRIS, 'left', b === k ? 700 : 600); for (let j = 0; j < 10; j++) { g.fillStyle = j < n ? BR[b].co : b === k && j === n ? '#ffffff' : VIDE; g.fillRect(x + 132 + j * 17.5, y + 3, 14, 15); } });
  // la planete
  const H = hab(); T(S.name, 772, 46, 25, BLEU, 'left', 600, 140); T(`${Math.round(H * 100)} %`, 996, 48, 30, '#ffffff', 'right', 700); let st = 0; STAGES.forEach((s, i) => { if (H >= s[0]) st = i; }); T(STAGES[st][1], 772, 84, 26, '#ffffff', 'left', 600, 224); Object.keys(G).forEach((a, i) => { const y = 112 + i * 33; T(G[a].n, 772, y + 16, 20, GRIS, 'left', 600, 118); barre(896, y + 1, 100, 16, S.g[a], G[a].c); });
  // les bandeaux
  for (const [y, L] of BANDES) { g.fillStyle = '#04101a'; g.fillRect(0, y, w, 112); let x = 0; for (const [f, l] of L) { const X = w * l, n = faits(S.sp, f), N = TOTAL[f], p = FAM[f].pal.find(z => z[0] > n), c = FAM[f].c, W = X - 40; if (l > .2) { const large = l > .5; T(FAM[f].n, x + 20, y + 42, 32, '#ffffff', 'left', 700, large ? W * .6 : W); T(`${n} sur ${N}`, x + 20, y + 78, 25, c, 'left', 700); g.font = `700 25px ${F}`; const s = g.measureText(`${n} sur ${N}`).width + 18; T(p ? `À ${p[0]} : ${p[1]}` : large ? 'Tout est compris' : 'Complet', x + 20 + s, y + 78, 21, BLEU, 'left', 600, W - s); for (let i = 0; i < N; i++) { g.fillStyle = i < n ? c : VIDE; g.fillRect(x + 20 + i * W / N, y + 92, W / N - 5, 8); } } else { T('Eaux', x + 20, y + 42, 27, '#ffffff', 'left', 700, W); T('suite', x + 20, y + 78, 21, BLEU); } x += X; g.fillStyle = 'rgba(90,190,230,.35)'; if (x < w - 2) g.fillRect(x - 1, y + 12, 2, 88); } }
}
