// Greffes : les modules ajoutes au jeu. main.js appelle leurs fonctions quand elles existent ; J est toujours le meme objet.
// Rien de ce qui vient de ui.js ou main.js ne doit servir au premier niveau de ces fichiers (ils se chargent en cercle).
import { STATION } from './station.js?v=2d6470d1';
import { PORTEURS } from './porteurs.js?v=2d6470d1';
import { MAIRIE } from './mairie.js?v=2d6470d1';
import { VOISINS } from './voisins.js?v=2d6470d1';
let L = null, F = {}, P = null, B = null; const rate = new Map();
export const greffes = () => L || (L = [STATION, PORTEURS, MAIRIE, VOISINS].filter(Boolean));
export const ont = f => F[f] || (F[f] = greffes().filter(g => typeof g[f] === 'function')); // ceux qui savent faire f
export function tous(f, a, b, c) { // une greffe qui se trompe est mise de cote, le jeu continue
  const q = ont(f); for (let i = 0; i < q.length; i++) try { q[i][f](a, b, c); } catch (e) { const n = (rate.get(q[i]) || 0) + 1; rate.set(q[i], n); console.warn('greffe', f, e); if (n > 20) { F[f] = q.filter(g => g !== q[i]); return; } }
}
export const panneau = k => (P || (P = Object.assign({}, ...greffes().map(g => g.panneaux || {}))))[k]; // panneaux ouverts par ui.open('cle')
export const son = k => (B || (B = Object.assign({}, ...greffes().map(g => g.sons || {}))))[k];
export const casesPlus = es => ont('cases').flatMap(g => g.cases(es) || []);
