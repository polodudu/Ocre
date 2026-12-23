// Recherche sur la vie : prelevements sur le terrain, analyses au laboratoire, connaissances par famille
export const FAM = {
  roche: { n: 'Roches', c: '#e0a070', pal: [[3, 'Forage guidé', 'Mines +10 %', { fe: 1.1, si: 1.1, gl: 1.1 }], [6, 'Sols cultivables', 'Vie +25 %', { v: 1.25 }], [10, 'Blindage composite', 'Robots +25 % de solidité', { rob: 1.25 }]] },
  eau: { n: 'Eaux et glaces', c: '#6cc6e6', pal: [[2, 'Micro-algues robustes', 'Oxygène +25 %', { o: 1.25 }], [4, "Cycle de l'eau", 'Eau +20 %', { w: 1.2 }], [7, 'Refroidissement actif', 'Énergie +12 %', { e: 1.12 }]] },
  flore: { n: 'Flore', c: '#8ccf5a', pal: [[2, 'Croissance rapide', 'Vie +25 %', { v: 1.25 }], [5, 'Récoltes', 'Population +40 %', { pop: 1.4 }], [9, 'Biocarburant', 'Vaisseaux +25 % de vitesse', { vit: 1.25 }]] },
  faune: { n: 'Faune', c: '#ffc24d', pal: [[1, 'Observation', 'Données +30 %', { da: 1.3 }], [2, 'Médecine de terrain', 'Soldats +25 % de solidité', { hum: 1.25 }], [4, 'Équilibre vivant', 'Terraformation +10 %', { tf: 1.1 }]] } };
// f famille, x z lieu, n nom, c conditions, t duree d'analyse (s), d donnees, r resultat
export const SITES = [
  { id: 'r1', f: 'roche', x: -92, z: 528, n: 'Régolithe des plaines', t: 45, d: 8, r: "De la poussière de roche, tranchante comme du verre. Sans vent ni eau, rien n'a jamais arrondi les grains." },
  { id: 'r7', f: 'roche', x: 74, z: 614, n: 'Éclat de météorite', t: 90, d: 14, r: "Du fer et du nickel, plus vieux que la planète. C'est lui qui a creusé ce petit cratère." },
  { id: 'r2', f: 'roche', x: -392, z: 1544, n: 'Sable des dunes', t: 90, d: 12, r: "Des grains presque ronds : ceux-là ont roulé pendant des millions d'années." },
  { id: 'r4', f: 'roche', x: 882, z: -12, n: 'Argile du canyon', t: 150, d: 18, r: "Des feuillets d'argile. Il a fallu de l'eau, et longtemps, pour les former." },
  { id: 'r5', f: 'roche', x: 420, z: -770, n: 'Sel du grand cratère', t: 150, d: 18, r: "Du sel resté après l'évaporation d'un lac. Il y en a eu un ici. Il y en aura un autre." },
  { id: 'r6', f: 'roche', x: 760, z: -90, n: 'Grès du plateau', t: 150, d: 18, r: "Du sable de rivière, tassé puis cimenté. On y lit encore le sens du courant." },
  { id: 'r8', f: 'roche', x: 650, z: 982, n: 'Empreinte des Sentinelles', t: 300, d: 40, r: "Des dômes minuscules, en couches fines. Sur Terre, ce sont des microbes qui bâtissent ça." },
  { id: 'r3', f: 'roche', x: 1092, z: 1108, n: 'Basalte du volcan', t: 180, d: 20, r: "Une lave riche en fer et en magnésium. Réduite en poudre, elle nourrira les premières racines." },
  { id: 'r9', f: 'roche', x: -426, z: -1190, n: 'Moraine du glacier', t: 180, d: 20, r: "Des cailloux venus de partout, rayés, poussés par la glace comme par un râteau." },
  { id: 'r10', f: 'roche', x: 1424, z: 1422, n: 'Cendres de la caldeira', t: 240, d: 28, r: 'Des bulles de verre volcanique. Le sol le plus fertile de la planète dort au fond du volcan.' },
  { id: 'e2', f: 'eau', x: 438, z: -1384, n: 'Givre des hauteurs', t: 90, d: 12, r: "De l'eau presque pure, posée la nuit par un air qu'on croyait sec." },
  { id: 'e1', f: 'eau', x: -668, z: -1428, n: 'Carotte de glace ancienne', t: 240, d: 30, r: "Des bulles d'air vieilles de cent mille ans. Autrefois, cet air était dix fois plus dense." },
  { id: 'e7', f: 'eau', x: 994, z: 932, n: 'Source chaude', c: { w: .2, t: .35 }, t: 240, d: 30, r: "L'eau sort à 80 °C, chargée de soufre. Quelque chose y vit déjà." },
  { id: 'e3', f: 'eau', x: 346, z: -582, n: 'Eau de fonte', c: { w: .16 }, t: 150, d: 20, r: "La première eau libre depuis des millions d'années. Un peu salée, parfaitement transparente." },
  { id: 'e5', f: 'eau', x: -430, z: 240, n: 'Boue de rive', c: { w: .34 }, t: 180, d: 24, r: "Mille espèces de microbes dans une cuillère. C'est ici que le sol commence." },
  { id: 'e4', f: 'eau', x: -274, z: 736, n: 'Eau de pluie', c: { w: .42 }, t: 120, d: 20, r: "Douce, légèrement acide. Le cycle de l'eau tourne tout seul, sans machine." },
  { id: 'e6', f: 'eau', x: -794, z: 482, n: 'Eau de mer', c: { w: .60 }, t: 240, d: 34, r: 'Vingt grammes de sel par litre. Assez pour porter une baleine, un jour.' },
  { id: 'f1', f: 'flore', x: -264, z: 630, n: 'Lichen pionnier', c: { v: .05 }, t: 120, d: 20, r: "Une algue et un champignon qui s'entraident. Seuls, aucun des deux ne tiendrait ici." },
  { id: 'f2', f: 'flore', x: -562, z: 152, n: 'Coussin de mousse', c: { v: .12 }, t: 150, d: 22, r: "Il boit vingt fois son poids en eau, et la rend quand l'air est sec." },
  { id: 'f3', f: 'flore', x: -330, z: 524, n: 'Herbe pionnière', c: { v: .22 }, t: 150, d: 24, r: 'Trois mètres de racines pour vingt centimètres de tige. Elle tient la planète en place.' },
  { id: 'f4', f: 'flore', x: 614, z: 222, n: 'Fleur de roche', c: { v: .34 }, t: 180, d: 26, r: "Elle suit le soleil. Personne ne lui a appris qu'ici, il tourne en vingt-quatre minutes." },
  { id: 'f5', f: 'flore', x: -250, z: 982, n: "Jonc de l'étang", c: { v: .42 }, t: 180, d: 28, r: "Ses tiges creuses mènent l'air jusqu'aux racines, sous l'eau. Il nettoie l'étang en silence." },
  { id: 'f6', f: 'flore', x: -518, z: 446, n: 'Feuille de chêne', c: { v: .52 }, t: 210, d: 30, r: "Sous le microscope, des milliers de bouches qui s'ouvrent au matin et se ferment à midi." },
  { id: 'f7', f: 'flore', x: -52, z: -998, n: 'Aiguilles de pin', c: { v: .62 }, t: 210, d: 32, r: "Enroulées pour perdre moins d'eau. Le vent des crêtes les a déjà adoptées." },
  { id: 'f8', f: 'flore', x: 218, z: 768, n: 'Écorce de tremble', c: { v: .70 }, t: 240, d: 34, r: 'Verte sous le gris : elle fait de la photosynthèse même en hiver.' },
  { id: 'f9', f: 'flore', x: -686, z: 622, n: 'Champignon des sous-bois', c: { v: .80 }, t: 300, d: 40, r: "Sous tes pieds, ses filaments relient les arbres entre eux. La forêt se parle." },
  { id: 'a1', f: 'faune', x: -800, z: 660, n: 'Plancton', c: { w: .60, v: .45 }, t: 240, d: 40, r: "Des milliers d'animaux transparents dans un verre d'eau. La mer respire pour nous." },
  { id: 'a2', f: 'faune', x: -180, z: 700, n: 'Pollinisateurs', c: { v: .62 }, t: 240, d: 44, r: "Ils visitent cent fleurs par sortie. Sans eux, il faudrait polliniser la planète au pinceau." },
  { id: 'a3', f: 'faune', x: 404, z: 556, n: 'Plume tombée', c: { v: .74 }, t: 300, d: 50, r: "Légère, déjà adaptée : dans cette gravité, un oiseau d'ici ne saurait plus voler sur Terre." },
  { id: 'a4', f: 'faune', x: -582, z: 794, n: 'Nid', c: { v: .86 }, t: 360, d: 70, r: "Quatre œufs, tièdes. Eux ne viennent pas d'une soute. Ils sont nés ici." }];
export const SITE = Object.fromEntries(SITES.map(s => [s.id, s]));
export const ouvert = (s, g) => !s.c || Object.keys(s.c).every(k => g[k] >= s.c[k]);
export const faits = (sp, f) => SITES.filter(s => s.f === f && sp[s.id] === 2).length;
export function lifeMods(sp) { const m = {}; if (!sp) return m; for (const f in FAM) { const n = faits(sp, f); for (const [k, , , q] of FAM[f].pal) if (n >= k) for (const a in q) m[a] = (m[a] || 1) * q[a]; } return m; }
