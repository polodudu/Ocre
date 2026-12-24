// Contenu du jeu : gisements, decouvertes, textes, batiments, recherches, directives
export const START = [-120, 420];
export const DEP = [ // [ressource, x, z, richesse]
  ['fe', -34, 462, 1], ['fe', -300, 250, 1.2], ['fe', 300, 440, 1.35], ['fe', -560, -170, 1.5], ['fe', 736, 322, 1.75], ['fe', 1166, -582, 2], ['fe', -638, 1026, 1.6],
  ['si', -224, 478, 1], ['si', 70, 262, 1.2], ['si', -608, 572, 1.35], ['si', 608, -330, 1.6], ['si', 502, 968, 1.8], ['si', 972, 1140, 2.1], ['si', -760, -640, 1.7],
  ['gl', -214, 318, .9], ['gl', 370, 696, 1.2], ['gl', -500, -656, 1.4], ['gl', 118, -1212, 1.7], ['gl', 880, -900, 1.8], ['gl', -560, -1130, 2]].map((d, i) => ({ id: 'd' + i, r: d[0], x: d[1], z: d[2], q: d[3] }));
export const RES = { fe: { n: 'Fer', c: '#e0714a' }, si: { n: 'Silice', c: '#7fd4ea' }, gl: { n: 'Glace', c: '#b9d3f2' }, da: { n: 'Données', c: '#d9c27a' } };
export const ARMEE = 1; // ouvre l'arsenal, le spatioport et tout ce qui suit
// k modele, t type
export const POI = [
  { id: 'aurore', t: 'epave', k: 'epave', x: -450, z: 744, ry: 5.0, tilt: .10, roll: .22, sink: 3.1, n: "L'Aurore", r: 46 }, { id: 'moteur', t: 'epave', k: 'epave2', x: 548, z: 574, ry: .7, tilt: 1.15, sink: -1.2, n: 'Moteur trois', r: 24 },
  { id: 'voile', t: 'epave', k: 'epave3', x: -740, z: -60, ry: 1.1, tilt: .32, sink: 2.2, n: 'Voile solaire', r: 20 }, { id: 'arche', t: 'arche', k: 'arche', x: 214, z: 256, ry: .5, sink: .8, n: "L'Arche", r: 26 },
  ...[['s1', 330, -860, "Pic du cratère"], ['s2', 1408, 1322, 'Lèvre du volcan'], ['s3', 520, 186, 'Bord du plateau'], ['s4', -638, -1500, 'Dos du glacier'], ['s5', -1528, 324, "L'île future"]].map(([id, x, z, n]) => ({ id, t: 'stele', k: 'stele', x, z, ry: 0, n: 'Stèle : ' + n, r: 3 })),
  ...[['c1', -430, 690], ['c2', 874, -4], ['c3', 250, -760], ['c4', -260, 1494], ['c5', 780, 1212], ['c6', -380, -1230], ['c7', 780, -1230], ['c8', 1290, 256]].map(([id, x, z]) => ({ id, t: 'capsule', k: 'capsule', x, z, ry: x % 6, n: 'Capsule de graines', r: 2 })),
  ...[['b1', -12, 336], ['b2', -452, 752], ['b3', 574, 544], ['b4', -726, -46], ['b5', -558, 1704], ['b6', 1520, -234], ['b7', 1416, 1426], ['b8', 800, -820], ['b9', -1330, -560], ['b10', -740, -1720]].map(([id, x, z]) => ({ id, t: 'boite', k: 'boite', x, z, ry: z % 6, n: 'Boîte noire', r: 1.4 })),
  ...[[-148, 442], [-96, 452], [-110, 384], [-162, 500], [-6, 296], [-358, 518], [190, 666], [-94, 902], [130, 996], [234, -420], [-218, 350], [-290, 586], [216, 456], [-528, 740], [-654, -60], [-310, 470], [24, 260], [326, 388], [-640, 940], [-136, -440], [-430, 770], [560, 590], [900, 420], [1180, -200], [-1180, 340], [60, 1500]].map(([x, z], i) => ({ id: 'k' + i, t: 'caisse', k: 'caisse', x, z, ry: i * 1.7, n: 'Caisse de survie', r: 1.6, near: i < 3 }))];
export const LOGS = {
  b1: ['Journal 1. Le départ', "Nous étions 212 à bord de l'Aurore. La mission tenait en une phrase : rendre ce monde respirable avant que nos petits-enfants soient vieux. Nous emportions des foreuses, des graines, et beaucoup trop d'optimisme."],
  b2: ['Journal 2. La sommation', "Deux flottes se disputaient déjà la lune de glace. Elles nous ont ordonné de faire demi-tour, chacune de son côté, à la même seconde. Le commandant Ilyane a coupé la radio et gardé le cap."],
  b3: ['Journal 3. Moteur trois', "Un tir perdu. Le moteur trois s'est décroché à onze mille mètres. De la passerelle, on aurait dit une étoile filante. Quelqu'un a fait un vœu. Personne n'a demandé lequel."],
  b4: ['Journal 4. La voile', "La voile solaire a tenu quatre minutes de plus que prévu. Quatre minutes, c'est ce qu'il a fallu pour larguer les capsules de graines. Huit capsules, huit endroits, pour ne pas tout perdre d'un coup."],
  b5: ['Journal 5. Les dunes', "Jour 9 au sol. La nuit, le ciel n'arrête pas de clignoter. Hier, la lune de glace s'est ouverte en deux, sans un bruit. Ce matin, il pleuvait des étincelles sur les dunes."],
  b6: ['Journal 6. Le canyon', "Jour 31. Les parois racontent tout : ici coulait un fleuve large comme une ville. Ce monde sait comment faire. Il a juste oublié."],
  b7: ['Journal 7. La caldeira', "Jour 77. Nous avons allumé un feu au fond du volcan, pour le plaisir de voir une flamme. Elle est restée bleue et minuscule. Tomas a dit : laissez-lui de l'air."],
  b8: ['Journal 8. Les deux flottes', "Jour 140. Plus aucune émission. Les flottes se sont détruites jusqu'au dernier vaisseau. L'anneau, là-haut, c'est tout ce qu'il en reste. C'est beau. On n'ose pas se le dire."],
  b9: ['Journal 9. La butte', "Jour 212. Je suis montée ici parce qu'un jour ce sera une île. Tu lis peut-être ces mots les pieds dans le sable. Si oui, enlève tes bottes pour moi."],
  b10: ['Journal 10. Le glacier', "Dernier jour de réserve. Nous avons gravé cinq stèles aux plus beaux endroits. Celui qui les trouvera saura quoi faire. Nous n'avons pas échoué. Nous avons commencé."],
  s1: ['Stèle du cratère', "« Ce trou deviendra un lac. Une île poussera là où tu te tiens. »"], s2: ['Stèle du volcan', "« Le feu dort. Il garde la chaleur pour toi. »"], s3: ['Stèle du plateau', "« D'ici, tu verras la mer arriver. Prends le temps de la regarder. »"], s4: ['Stèle du glacier', "« Toute la pluie du monde est couchée sous tes pieds. »"], s5: ['Stèle de l\'île', "« Quand l'eau t'entourera, respire. Respire pour nous 212. »"],
  aurore: ["L'épave de l'Aurore", "Quarante-deux mètres de coque ouverte sur le sable. Les couchettes sont vides, les portes sont verrouillées en position ouverte : ils sont sortis par eux-mêmes."], moteur: ['Le moteur trois', "Tombé à la verticale, le nez dans la roche. Le métal a gardé la forme de sa chute."], voile: ['La voile solaire', "Un seul mât debout sur six. Les cellules captent encore un peu de lumière, pour personne."], arche: ["L'Arche", "Le vent a mis un million d'années à percer cette roche. Elle encadre pile l'endroit où tu t'es posé."] };
export const SEEDS = { c1: ['Lichen pionnier', 'Il s\'accroche à tout, même au vent.'], c2: ['Mousse des parois', 'Une éponge verte qui retient l\'eau de pluie.'], c3: ['Trembles dorés', 'Des bosquets d\'or vont apparaître dans les plaines.'], c4: ['Herbe des dunes', 'Ses racines empêchent le sable de partir.'], c5: ['Fleurs de roche', 'Blanches, orange, violettes. Purement inutile. Indispensable.'], c6: ['Pins des crêtes', 'Des forêts sombres vont monter vers les montagnes.'], c7: ['Trèfle géant', 'Il fabrique du sol là où il n\'y en a pas.'], c8: ['Levures de sol', 'Invisibles, et sans elles rien ne pousse.'] };
export const G = { // jauges
  p: { n: 'Pression', u: 'hPa', f: v => 6 + 844 * Math.pow(v, 1.5), d: 0, c: '#8fb8e8' }, t: { n: 'Température', u: '°C', f: v => v < .30 ? -63 + 63 * Math.pow(v / .30, .8) : 16 * (v - .30) / .70, d: 1, c: '#ff8a4c' }, w: { n: 'Eau', u: '%', f: v => 100 * v, d: 0, c: '#45b6d6' },
  o: { n: 'Oxygène', u: '%', f: v => .1 + 20.8 * v, d: 1, c: '#cfe6ee' }, v: { n: 'Vie', u: '%', f: v => 100 * v, d: 0, c: '#8ccf5a' } };
export const STAGES = [[0, 'Désert mort'], [.06, 'Premier souffle'], [.20, 'Dégel'], [.38, 'Les eaux'], [.58, 'Le vert'], [.80, 'Presque respirable'], [.96, 'Monde vivant']];
// batiments : cout de base, facteur, energie (+ produit / - consomme), duree de base en secondes
export const B = {
  solaire: { n: 'Centrale solaire', cat: 'Énergie', d: 'Suit le soleil et alimente toute la base.', c: { fe: 40, si: 15 }, k: 1.5, e: 24, t: 8, r: 5.6 },
  fusion: { n: 'Réacteur à fusion', cat: 'Énergie', d: 'Une petite étoile en bouteille. Consomme de la glace.', c: { fe: 4200, si: 2600, gl: 1500 }, k: 1.62, e: 420, t: 420, r: 9.5, use: { gl: .55 } },
  foreuse: { n: 'Foreuse à fer', cat: 'Extraction', d: 'Se pose sur un gisement de fer.', c: { fe: 60, si: 15 }, k: 1.5, e: -10, t: 12, r: 7, on: 'fe', out: { fe: .62 } },
  silice: { n: 'Extracteur de silice', cat: 'Extraction', d: 'Fait pousser et récolte les cristaux.', c: { fe: 70, si: 25 }, k: 1.52, e: -12, t: 16, r: 6.5, on: 'si', out: { si: .42 } },
  glace: { n: 'Puits de glace', cat: 'Extraction', d: 'Fond la glace profonde et la stocke.', c: { fe: 130, si: 60 }, k: 1.52, e: -18, t: 24, r: 8, on: 'gl', out: { gl: .30 } },
  hangar: { n: 'Hangar', cat: 'Soutien', d: 'Augmente le stockage. Vital pour produire pendant ton absence.', c: { fe: 220, si: 60 }, k: 1.75, e: 0, t: 30, r: 10 },
  atelier: { n: 'Usine de drones', cat: 'Soutien', d: 'Chantiers plus rapides, et plus de chantiers en même temps.', c: { fe: 500, si: 260, gl: 80 }, k: 1.85, e: -24, t: 75, r: 9 },
  labo: { n: 'Laboratoire', cat: 'Soutien', d: 'Ouvre les recherches et produit des données.', c: { fe: 320, si: 240 }, k: 1.8, e: -20, t: 60, r: 9.5, out: { da: .012 } },
  relais: { n: 'Relais', cat: 'Soutien', d: 'Voyage instantané entre relais et balise les environs.', c: { fe: 160, si: 90 }, k: 1.6, e: -4, t: 20, r: 6, max: 1 },
  chauffe: { n: 'Souffleur thermique', cat: 'Terraformation', d: 'Réchauffe la planète avec des gaz à effet de serre.', c: { fe: 260, si: 90 }, k: 1.56, e: -32, t: 40, r: 9, g: 't', q: 1 },
  atmos: { n: 'Processeur atmosphérique', cat: 'Terraformation', d: "Arrache l'air aux roches et épaissit le ciel.", c: { fe: 420, si: 190, gl: 60 }, k: 1.56, e: -46, t: 75, r: 13, g: 'p', q: 1 },
  lanceur: { n: 'Pas de tir orbital', cat: 'Terraformation', d: 'Chaque niveau met un miroir en orbite. Il fond les pôles et fait naître la pluie.', c: { fe: 2200, si: 1700, gl: 900 }, k: 1.6, e: -70, t: 300, r: 10, g: 'w', q: 7, uniq: 1, need: { i: .10 } },
  algues: { n: 'Bioréacteur à algues', cat: 'Terraformation', d: "Des algues qui transforment l'air en oxygène. A besoin d'eau.", c: { fe: 1500, si: 1300, gl: 700 }, k: 1.57, e: -80, t: 240, r: 8.5, g: 'o', q: 7, need: { w: .06 } },
  serre: { n: 'Dôme botanique', cat: 'Terraformation', d: 'Sème la vie autour de lui, puis partout. On peut entrer.', c: { fe: 2100, si: 1900, gl: 1200 }, k: 1.58, e: -90, t: 300, r: 10.5, g: 'v', q: 7, need: { w: .10 } },
  bouclier: { n: 'Bouclier magnétique', cat: 'Terraformation', d: "Protège l'air du vent solaire. +25 % sur toute la terraformation, et des aurores.", c: { fe: 26000, si: 21000, gl: 12000 }, k: 2, e: -300, t: 2400, r: 10, uniq: 1, max: 1 },
  mairie: { n: 'Hôtel de ville', cat: 'Cité', d: 'Ta résidence et ton poste de commandement. On peut entrer. Chaque niveau : +3 % de production.', c: { fe: 900, si: 650, gl: 120 }, k: 2.1, e: -18, t: 90, r: 15, uniq: 1, max: 5 },
  station: { n: "Station d'atterrissage", cat: 'Cité', d: 'Le sol s\'ouvre, les vaisseaux montent et descendent avec leur cargaison. Chaque niveau : plus de quais et de soute.', c: { fe: 1200, si: 700, gl: 180 }, k: 1.9, e: -24, t: 110, r: 17, uniq: 1, max: 6 },
  arsenal: { n: 'Arsenal', cat: 'Armée', d: 'Fabrique les robots, équipe les soldats. Chaque niveau donne plus de places.', c: { fe: 700, si: 350 }, k: 1.7, e: -26, t: 75, r: 10.5, uniq: 1 },
  tourelle: { n: 'Tourelle', cat: 'Armée', d: 'Deux canons contre le ciel et le sol. À placer à moins de 240 m du module.', c: { fe: 900, si: 500, gl: 100 }, k: 1.55, e: -14, t: 60, r: 3.6, nmax: 8, need: { b: 'arsenal' } },
  quartiers: { n: 'Quartiers', cat: 'Armée', d: 'Loge des habitants. Plus la planète est vivable, plus ils viennent, et plus tu peux former de soldats.', c: { fe: 600, si: 500, gl: 200 }, k: 1.6, e: -18, t: 90, r: 8.6, need: { i: .12 } },
  spatioport: { n: 'Spatioport', cat: 'Armée', d: 'Construit et abrite les vaisseaux. Il en faut un pour attaquer.', c: { fe: 1500, si: 900, gl: 300 }, k: 1.7, e: -40, t: 160, r: 14.5, uniq: 1 },
  ecran: { n: 'Écran de force', cat: 'Armée', d: 'Absorbe les tirs venus du ciel sur toute la base.', c: { fe: 5000, si: 3200, gl: 800 }, k: 1.6, e: -90, t: 400, r: 6.2, uniq: 1 } };
// recherche : neuf domaines a dix niveaux. c : cout du premier niveau, t : duree, q : ce que le domaine change dans les calculs, g : ce que dit la fiche
export const NIV = 10, LAB = [1, 1, 2, 2, 3, 3, 5, 5, 7, 7]; // laboratoire demande pour chaque niveau
export const BR = {
  en: { n: 'Énergie', i: 'en', co: '#ffd166', d: 'Des centrales solaires plus puissantes.', c: { fe: 130, si: 170, da: 4 }, k: 1.7, t: 45, q: { photo: .65 }, g: ['production solaire', 1.18, .65] },
  ex: { n: 'Extraction', i: 'fe', co: '#ff9a62', d: 'Des mines qui produisent plus.', c: { fe: 170, si: 120, da: 4 }, k: 1.7, t: 45, q: { forage: .65 }, g: ['production des mines', 1.2, .65] },
  ro: { n: 'Robotique', i: 'robot', co: '#d8c3a5', d: 'Des chantiers plus rapides.', c: { fe: 190, si: 140, da: 4 }, k: 1.7, t: 50, q: { drones: .5 }, g: ['vitesse des chantiers', 1.163, .5] },
  cl: { n: 'Climat', i: 'climat', co: '#6cc6e6', d: 'Une planète qui change plus vite.', c: { fe: 260, si: 230, da: 5 }, k: 1.72, t: 60, q: { atmo: .65 }, g: ['vitesse de terraformation', 1.15, .65] },
  xp: { n: 'Exploration', i: 'scan', co: '#8fe3c8', d: 'Un scanner et un jetpack qui portent plus loin.', c: { fe: 110, si: 140, da: 4 }, k: 1.62, t: 40, q: { scan: .4, jet: .3 }, g: 'xp' },
  pr: { n: 'Propulsion', i: 'fusee', co: '#9db4ff', d: 'Des vaisseaux plus rapides, avec plus de soute.', c: { fe: 280, si: 230, gl: 90, da: 5 }, k: 1.72, t: 60, q: { moteurs: .5, soute: .5 }, g: ['vitesse et soutes des vaisseaux', 1.075, 1] },
  ar: { n: 'Armement', i: 'epee', co: '#ff7a66', d: 'Plus de dégâts pour toute ton armée et ton laser.', c: { fe: 270, si: 190, da: 5 }, k: 1.72, t: 55, q: { armes: .8 }, g: ['dégâts', 1.08, 1] },
  de: { n: 'Défense', i: 'garde', co: '#c4a8ff', d: 'Une armée et des tourelles plus solides.', c: { fe: 320, si: 160, da: 5 }, k: 1.72, t: 55, q: { blindage: .8 }, g: ['solidité', 1.08, 1] },
  pe: { n: 'Peuple', i: 'peuple', co: '#a6dc6a', d: 'Plus de place pour tes habitants.', c: { fe: 160, si: 170, gl: 80, da: 4 }, k: 1.68, t: 50, q: {}, g: ['population', 1.1, 1] } };
// ce que chaque niveau debloque : domaine principal en premier. x : ni batiment ni troupe
export const OUVRE = {
  fusion: { en: 4 }, bouclier: { en: 6, cl: 6 }, laser: { ex: 2 }, cargo: { ex: 3, pr: 2 }, recup: { ex: 5, pr: 4 },
  atelier: { ro: 1 }, rover: { ro: 2 }, colosse: { ro: 3, ar: 3 }, lanceur: { cl: 1 }, algues: { cl: 2 }, serre: { cl: 3 },
  relais: { xp: 1 }, sonde: { xp: 2 }, exped: { xp: 3, pr: 2 }, spatioport: { pr: 1 }, barge: { pr: 2 }, chasseur: { pr: 3, ar: 2 }, croiseur: { pr: 5, ar: 4 }, cuirasse: { pr: 7, ar: 6 }, arche: { pr: 8, de: 6 },
  arsenal: { ar: 1 }, tourelle: { ar: 2 }, bombardier: { ar: 4, pr: 3 }, titan: { ar: 9, pr: 9, en: 9 }, ecran: { de: 3, en: 3 }, spectre: { de: 5, pr: 5 }, quartiers: { pe: 1 }, commando: { pe: 2, ar: 2 }, berceaux: { pe: 3 }, ecole: { pe: 5, en: 3 }, symbiose: { pe: 8, cl: 6 } };
export const DIVERS = { laser: { n: 'Laser de minage', d: 'Ton laser extrait deux fois plus vite.', i: 'laser' }, rover: { n: "Rover d'exploration", d: 'Six roues, une cabine, et la planète devient petite.', i: 'drive' }, exped: { n: 'Expéditions lunaires', d: 'Envoie des équipes explorer tes lunes.', i: 'moon' },
  berceaux: { n: 'Berceaux chauffés', d: 'Les naissances vont 60 % plus vite.', i: 'coeur' }, ecole: { n: 'Écoles', d: 'Chaque habitant au travail compte 30 % de plus.', i: 'read' }, symbiose: { n: 'Symbiose', d: 'Tes habitants terraforment avec toi : 1 % plus vite tous les quatre habitants, jusqu\'à 60 %.', i: 'climat' } };
// directives : [texte, detail, test(S,api), recompense]
export const OB = [
  ['Ramasse les 3 caisses de survie', 'Elles sont tombées autour du module. Suis les repères orange.', (s, a) => a.found('k') / 3, { fe: 60, si: 40 }],
  ['Installe une centrale solaire', 'Ouvre Construire et pose-la près du module.', (s, a) => a.has('solaire'), { fe: 40 }],
  ['Scanne les environs', 'Le scanner révèle les gisements.', s => +(s.n.scan > 0), { si: 20 }],
  ['Extrais 40 unités au laser', 'Vise un filon de fer ou un cristal, puis maintiens Extraire.', s => s.n.hand / 40, { fe: 30, si: 10 }],
  ['Pose une foreuse sur un gisement de fer', 'Place-la au centre du gisement.', (s, a) => a.has('foreuse'), { fe: 60 }],
  ['Installe un extracteur de silice', 'Le gisement le plus proche est à une centaine de mètres.', (s, a) => a.has('silice'), { fe: 60, si: 40 }],
  ['Construis un souffleur thermique', 'Premier geste sur le climat. Il faut de l\'énergie : ajoute du solaire.', (s, a) => a.has('chauffe'), { fe: 150, si: 60 }],
  ['Ouvre un puits de glace', 'La glace servira à presque tout.', (s, a) => a.has('glace'), { gl: 60 }],
  ['Construis un processeur atmosphérique', 'Le ciel va commencer à changer.', (s, a) => a.has('atmos'), { fe: 200, si: 120 }],
  ['Construis un hangar', 'Plus de stockage, donc plus de production quand tu n\'es pas là.', (s, a) => a.has('hangar'), { si: 150 }],
  ['Construis un laboratoire', "Il ouvre l'arbre de recherche. Commence par Robotique ou Climat.", (s, a) => a.has('labo'), { da: 10 }],
  ["Retrouve l'épave de l'Aurore", 'Au sud-ouest, à 450 mètres du module.', (s, a) => a.found('aurore'), { da: 20, fe: 300 }],
  ['Atteins 100 hPa de pression', 'Améliore tes processeurs. Sous 60 hPa, ton sang bouillirait.', s => (6 + 844 * Math.pow(s.g.p, 1.5)) / 100, { da: 10, fe: 400 }],
  ['Fabrique le rover', 'Recherche : Robotique, niveau 2.', s => s.q.rover || 0, { gl: 200, fe: 300 }],
  ['Construis une usine de drones', 'Pour enchaîner les gros chantiers. Elle demande Robotique, niveau 1.', (s, a) => a.has('atelier'), { si: 400 }],
  ['Lance un miroir orbital', 'Recherche Climat niveau 1, construis le pas de tir et regarde-le partir.', s => s.n.mir ? 1 : 0, { da: 20, gl: 400 }],
  ['Passe au-dessus de 0 °C', 'Améliore les souffleurs thermiques. La glace des pôles va commencer à fondre.', s => s.g.t / .30, { fe: 900, gl: 300 }],
  ['Fais naître un premier lac', "Il montera au fond du grand cratère, au nord. Il lui faut des miroirs, de la chaleur et un peu d'air.", s => s.g.w / .16, { da: 20, fe: 1200, si: 800 }],
  ['Trouve 3 capsules de graines', 'Larguées par l\'Aurore. Le scanner les détecte.', (s, a) => a.found('c') / 3, { da: 25, si: 1000 }],
  ['Démarre un bioréacteur', 'Première gorgée d\'oxygène. Recherche : Climat, niveau 2.', (s, a) => a.has('algues'), { fe: 1500, gl: 600 }],
  ['Ouvre un dôme botanique', 'Recherche : Climat, niveau 3. Entre dedans une fois terminé.', (s, a) => a.has('serre'), { da: 25, si: 1500 }],
  ['Allume un réacteur à fusion', 'Recherche : Énergie, niveau 4.', (s, a) => a.has('fusion'), { si: 3000, da: 30 }],
  ['Atteins 60 % d\'habitabilité', 'Les cinq jauges comptent autant.', (s, a) => a.hab() / .6, { da: 40, gl: 3000 }],
  ['Érige le bouclier magnétique', 'Recherche : Énergie et Climat, niveau 6. Regarde le ciel la nuit suivante.', (s, a) => a.has('bouclier'), { da: 60 }],
  ['Rends la planète respirable', 'Pression, température et oxygène au-dessus de 90 %.', s => Math.min(s.g.p, s.g.t, s.g.o) / .9, {}],
  ['Retire ton casque', '', s => +(!!s.free), {}]];
// troisieme piste : la colonie. le dernier champ : 1 montre le nid
export const OB3 = [
  ['Trouve ce qui dort', "Ton scanner capte un battement très lent, dans une clairière au nord de la base.", s => +!!s.f.nid, { da: 10 }, 1],
  ['Prépare leur réveil', "Il leur faut 15 % d'eau, un sol dégelé et des quartiers pour les loger. Recherche : Peuple, niveau 1.", (s, a) => (Math.min(1, s.g.w / .15) + Math.min(1, s.g.t / .33) + a.has('quartiers')) / 3, { da: 15, fe: 800 }],
  ['Réveille-les', 'Retourne à la clairière et touche Réveiller.', s => +!!s.co, { gl: 500 }, 1],
  ['Salue un habitant', "Approche-toi de l'un d'eux et touche Saluer.", s => +((s.n.sal || 0) > 0), { da: 10 }],
  ['Atteins 15 habitants', "Menu, Colonie. Ils se multiplient s'ils ont un toit, à manger et de l'énergie.", s => (s.co ? s.co.n : 0) / 15, { fe: 1500, si: 1000 }],
  ['Fais tourner la base avec eux', 'Menu, Colonie : mets 12 habitants au travail.', s => (s.co ? Object.values(s.co.j).reduce((x, y) => x + y, 0) : 0) / 12, { da: 25 }],
  ['Deviens un village', '40 habitants. Améliore les quartiers et les serres.', s => (s.co ? s.co.n : 0) / 40, { fe: 4000, si: 3000, gl: 1000 }],
  ['Équipe 10 commandos', "Dans Armée. Chacun est un habitant de moins au travail, mais il se bat mieux qu'un robot.", s => tot(s, 'commando') / 10, { da: 40 }],
  ['Deviens une cité', '150 habitants, tous logés et nourris.', s => (s.co ? s.co.n : 0) / 150, { da: 120, fe: 30000, si: 20000 }]];
// seconde piste : [texte, detail, test, recompense, famille ou lieu a montrer]
const an = (s, f) => Object.keys(s.sp).filter(k => s.sp[k] === 2 && (!f || k[0] === f)).length;
const tot = (s, k) => (s.u[k] || 0) + s.fl.reduce((a, f) => a + (f.u[k] || 0), 0);
export const OB2 = [
  ['Prélève un échantillon', 'Ton module a largué des balises de prélèvement. Approche, puis maintiens Prélever.', s => +(Object.keys(s.sp).length > 0), { da: 6 }, 'r'],
  ['Analyse-le au laboratoire', "L'analyse démarre toute seule dès que le laboratoire est libre.", s => an(s), { da: 6, si: 200 }],
  ['Comprends les roches', 'Analyse 3 roches : tes mines produiront 10 % de plus. La liste est dans Menu, Analyses.', s => an(s, 'r') / 3, { da: 15, fe: 600 }, 'r'],
  ['Construis un arsenal', "Des machines de guerre rôdent encore dans ce système. Mieux vaut avoir les tiennes. Recherche : Armement, niveau 1.", (s, a) => a.has('arsenal'), { fe: 600, si: 300 }],
  ['Fabrique 4 traqueurs', "Dans Armée. Ils attendent dans l'arsenal et sortent seuls quand on attaque ta base.", s => tot(s, 'traqueur') / 4, { fe: 500, si: 300 }],
  ['Installe une tourelle', 'Recherche : Armement, niveau 2. À moins de 240 m du module, pour protéger le cœur de la base.', (s, a) => a.has('tourelle'), { fe: 700, gl: 150 }],
  ['Construis un spatioport', 'Sans vaisseaux, pas de pillage. Recherche : Propulsion, niveau 1.', (s, a) => a.has('spatioport'), { fe: 900, si: 500, gl: 200 }],
  ['Fabrique une sonde et une barge', 'La sonde (Exploration 2) espionne, la barge (Propulsion 2) débarque les troupes et rapporte le butin.', s => (Math.min(1, tot(s, 'sonde') + (s.n.vic ? 1 : 0)) + Math.min(1, tot(s, 'barge') + (s.n.vic ? 1 : 0))) / 2, { fe: 600, si: 400 }],
  ['Pille un avant-poste', "Ouvre Système, choisis Kestrel, espionne-le puis attaque avec 6 traqueurs ou plus.", s => +((s.n.vic || 0) > 0), { fe: 1500, si: 1000, da: 15 }],
  ['Envoie une équipe sur une lune', 'Recherche : Exploration, niveau 3. Puis dans Armée, section Lunes : une barge et quelques traqueurs suffisent.', s => +((s.n.exp || 0) > 0 || s.fl.some(f => f.m === 'exp')), { da: 20, gl: 800 }],
  ['Repousse un raid', "Les Orphelins viendront. Ton laser aide la défense si tu es sur place.", s => +((s.n.def || 0) > 0), { fe: 1500, si: 1000, da: 15 }],
  ['Construis des quartiers', 'De la place pour des équipages, et pour un peuple. Il faut Peuple niveau 1 et 12 % d\'habitabilité.', (s, a) => a.has('quartiers'), { fe: 1200, gl: 600 }],
  ['Équipe 6 commandos', 'Des habitants volontaires : ils tirent plus loin que les traqueurs, et aussi sur les barges. Recherche : Peuple et Armement, niveau 2.', s => tot(s, 'commando') / 6, { fe: 1200, si: 900 }],
  ['Fabrique 2 chasseurs', 'Ils ouvrent le ciel aux barges. Recherche : Propulsion 3, Armement 2.', s => tot(s, 'chasseur') / 2, { fe: 2000, si: 1400, gl: 500 }],
  ['Analyse une plante', "Les premiers lichens apparaissent quand la vie atteint 5 %.", s => an(s, 'f'), { da: 25 }, 'f'],
  ['Fabrique un colosse', 'Recherche : Robotique et Armement, niveau 3.', s => tot(s, 'colosse'), { fe: 3000, si: 2200 }],
  ["Lève l'écran de force", 'Recherche : Défense et Énergie, niveau 3.', (s, a) => a.has('ecran'), { fe: 5000, si: 4000 }],
  ['Pille un avant-poste de niveau 6', 'Espionne avant. Chasseurs et colosses conseillés.', s => +((s.n.nmax || 0) >= 6), { da: 40, gl: 5000 }],
  ['Lance un croiseur', 'Recherche : Propulsion 5, Armement 4. Il restera au-dessus de ta base.', s => tot(s, 'croiseur'), { fe: 12000, si: 9000, da: 40 }],
  ['Pille un avant-poste de niveau 10', 'Le Dernier Ordre a trouvé quelqu\'un à qui parler.', s => +((s.n.nmax || 0) >= 10), { da: 120, fe: 60000, si: 45000, gl: 30000 }],
  ['Lance un cuirassé', 'Recherche : Propulsion 7, Armement 6. Sept cents mètres de blindage.', s => tot(s, 'cuirasse'), { fe: 20000, si: 15000, da: 60 }],
  ['Construis une Arche', 'Recherche : Propulsion 8, Défense 6. Une armée entière dans son ventre.', s => tot(s, 'arche'), { da: 120, gl: 40000 }],
  ['Réveille un Titan', 'Recherche : Armement, Propulsion et Énergie, niveau 9.', s => tot(s, 'titan'), { da: 200 }]];
