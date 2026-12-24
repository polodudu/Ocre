// Monde d'essai : une partie a part, ou tout est construit, gratuit et rapide. Rien n'y est enregistre.
import { START, DEP, POI, B, BR, NIV, OB, OB2, OB3 } from './content.js?v=2fa714e5';
import { fresh } from './game.js?v=2fa714e5';
import { SITES } from './vie.js?v=2fa714e5';
import { lunes, ORB } from './monde.js?v=2fa714e5';
import { clamp, lerp } from './math.js?v=2fa714e5';
const PLAN = 'mairie,-125,376 station,-2,474 foreuse,-34,462,d0 foreuse,-300,250,d1 silice,-224,478,d7 silice,70,262,d8 glace,-214,318,d14 serre,-150,500 serre,-52,520 atelier,-165,455 labo,-165,410 arsenal,-205,440 spatioport,-150,560 quartiers,-250,470 quartiers,-262,500 ecran,-128,455 hangar,-60,415 hangar,-54,440 relais,-100,480 chauffe,-75,365 chauffe,-52,350 atmos,-190,365 atmos,-225,370 lanceur,-130,330 algues,-40,385 algues,-18,400 bouclier,-20,340 fusion,-245,410 fusion,-275,430 solaire,-85,455 solaire,-70,480 solaire,-86,500 solaire,-60,496 solaire,-98,512 solaire,-74,520 solaire,-110,530 solaire,-88,540 tourelle,-20,440 tourelle,-87,470 tourelle,-140,520 tourelle,-205,476 tourelle,-220,400 tourelle,-176,335 tourelle,-100,320 tourelle,-35,364'.split(' ').map(s => { const [k, x, z, on] = s.split(','); return { k, x: +x, z: +z, on }; });
export const niveau = (k, n) => Math.min(n, B[k].max || 20, k === 'tourelle' || k === 'ecran' ? Math.ceil(n * .62) : 20);
export const NIVEAUX = [1, 4, 8, 12];
// flottes toutes pretes : [code, nom, image, composition]
export const FLOTTES = [
  ['patrouille', 'Patrouille', 'traqueur', { traqueur: 18, colosse: 1, barge: 2 }],
  ['escadrille', 'Escadrille', 'chasseur', { chasseur: 12, bombardier: 4, barge: 3, traqueur: 24, colosse: 2 }],
  ['croiseurs', 'Croiseurs', 'croiseur', { croiseur: 3, spectre: 1, chasseur: 10, bombardier: 3, barge: 4, traqueur: 30, colosse: 3 }],
  ['cuirasses', 'Cuirassés', 'cuirasse', { cuirasse: 3, croiseur: 2, chasseur: 12, bombardier: 4, barge: 5, traqueur: 36, colosse: 4 }],
  ['arche', 'Arche', 'arche', { arche: 1, cuirasse: 1, croiseur: 2, chasseur: 16, bombardier: 4, barge: 2, traqueur: 50, commando: 10, colosse: 6 }],
  ['titan', 'Titan', 'titan', { titan: 1, cuirasse: 2, croiseur: 2, spectre: 1, chasseur: 14, bombardier: 4, barge: 6, traqueur: 42, colosse: 5 }],
  ['leviathan', 'Léviathan', 'leviathan', { leviathan: 1, cuirasse: 2, croiseur: 3, chasseur: 16, bombardier: 6, barge: 7, traqueur: 50, colosse: 5 }],
  ['armada', 'Armada', 'armada', { titan: 1, arche: 1, leviathan: 1, cuirasse: 3, croiseur: 4, spectre: 2, cargo: 2, recup: 1, chasseur: 24, bombardier: 8, barge: 6, traqueur: 60, commando: 24, colosse: 8 }]];
export const flotte = (id, moi) => { const u = { ...FLOTTES.find(f => f[0] === id)[3] }; if (moi) delete u.leviathan; return u; };
export const ARMEES = [['tours', 'Tourelles', {}], ['garde', 'Garde', { traqueur: 14, commando: 8, colosse: 2, chasseur: 4, barge: 2, sonde: 2 }],
  ['escadre', 'Escadre', { traqueur: 22, commando: 16, colosse: 4, sonde: 3, barge: 5, chasseur: 10, bombardier: 2, croiseur: 2, spectre: 1, cuirasse: 1, cargo: 1 }],
  ['tout', 'Toute l’armée', { traqueur: 36, commando: 24, colosse: 6, sonde: 4, barge: 8, chasseur: 16, bombardier: 6, cargo: 3, croiseur: 4, recup: 1, spectre: 2, cuirasse: 3, arche: 1, titan: 1 }]];
export const armee = id => ({ ...ARMEES.find(a => a[0] === id)[2] });
export const MAXI = { traqueur: 80, commando: 40, colosse: 12, barge: 8, chasseur: 36, bombardier: 14, cargo: 4, croiseur: 5, recup: 2, spectre: 3, cuirasse: 4, arche: 2, titan: 1, leviathan: 1 };
export const VUES = ['titan', 'leviathan', 'arche', 'cuirasse', 'croiseur', 'recup', 'cargo', 'spectre', 'bombardier', 'barge', 'chasseur', 'sonde', 'colosse', 'traqueur', 'commando'];
// le chemin que suit une planete : habitabilite, puis pression, chaleur, eau, oxygene, vie
const PAS = [[0, 0, 0, 0, 0, 0], [.06, .16, .14, 0, 0, 0], [.20, .42, .42, .16, 0, 0], [.38, .62, .60, .52, .10, .06], [.58, .78, .74, .74, .32, .32], [.80, .92, .88, .90, .62, .68], [.96, 1, .97, .98, .92, .93], [1, 1, 1, 1, 1, 1]];
export function chemin(u) { u = clamp(u); let i = 1; while (i < PAS.length - 1 && u > PAS[i][0]) i++; const a = PAS[i - 1], b = PAS[i], k = (u - a[0]) / (b[0] - a[0]), v = j => lerp(a[j], b[j], k); return { p: v(1), t: v(2), w: v(3), o: v(4), v: v(5) }; }
export const PLEIN = { fe: 5e6, si: 5e6, gl: 5e6, da: 9999 };
export function monde(opt) { // la partie toute faite
  const t = Date.now(), o = fresh(); return Object.assign(o, { essai: 1, name: 'Essai', born: t, t, res: { ...PLEIN }, pl: { o: 4, s: 'equilibre', x: 'lune', seed: 77 }, g: chemin(.62), h: 10, day: 12, ob: OB.length, o2: OB2.length, o3: OB3.length, map: 'o'.repeat(683), pos: [-133, 412, .12], rov: [-104, 398, 2.4], u: armee('tout'), co: { n: 150, m: .95, j: { mi: 50, en: 30, la: 30, ch: 30 }, a: 1, lv: 4, t0: t, so: 0 },
    b: PLAN.map((q, i) => ({ id: 'e' + i, k: q.k, x: q.x, z: q.z, ry: +Math.atan2(START[0] - q.x, START[1] - q.z).toFixed(3), lv: niveau(q.k, 8), end: 0, dur: 1, ...(q.on ? { on: q.on } : {}) })),
    br: Object.fromEntries(Object.keys(BR).map(k => [k, NIV])), sp: Object.fromEntries(SITES.map(s => [s.id, 2])), f: { c3: 1, c6: 1 }, seen: Object.fromEntries([...DEP, ...POI].map(p => [p.id, 1])),
    n: { ...o.n, scan: 1, mir: 6, tuto: 3, ailes: 1, pluie: 1, vic: 1, def: 1, exp: 1, nmax: 12 }, opt: { ...o.opt, ...(opt || {}), raid: 0 } });
}
export const depart = () => ({ v: 'def', en: flotte('armada'), enP: 'armada', deP: 'tout', at: flotte('armada', 1), atP: 'armada', to: 'p5', l: 10, u: .62, play: 0, jour: 0, niv: 8, det: 0, sale: 0 });
// une planete dont la lune la plus proche est du type voulu, et haute dans le ciel (vue rend la hauteur)
export function chercheLune(pl, k, vue) { let b = null, bs = -9; for (const o of [pl.o, ...[...Array(ORB).keys()].map(i => i + 1).filter(i => i !== pl.o)]) { for (let i = 0; i < 260; i++) { const q = { ...pl, o, x: 'lune', seed: 101 + i * 37 }, L = lunes(q), l = L[L.length - 1]; if (l.k !== k) continue; const h = vue(l); if (h > .25 && h < .95) return q; if (h > bs) { bs = h; b = q; } } if (b && bs > .1) return b; } return b; }
