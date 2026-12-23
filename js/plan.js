// Outils communs aux plans des salles. angles en degres : 0 a droite, 90 au fond ; x a droite, z vers l'entree, y vers le haut
export const RAD = Math.PI / 180, ecart = (a, b) => { let d = (a - b) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
export const pos = (a, r) => [Math.cos(a * RAD) * r, -Math.sin(a * RAD) * r], angle = (x, z) => Math.atan2(-z, x) / RAD;
// obstacles : y0 et y1, bas et haut
export const sect = (r0, r1, c, da, y0 = 0, y1 = 3) => ({ s: 1, r0, r1, c, da, y0, y1 }); // morceau de couronne autour du centre de la salle, centre c, demi angle da
export const rond = (a, r, R, y0 = 0, y1 = 3) => { const [x, z] = pos(a, r); return { x, z, R, y0, y1 }; }, cercle = (x, z, R, y0 = 0, y1 = 3) => ({ x, z, R, y0, y1 });
export const boite = (a, r, hx, hz, y0 = 0, y1 = 3) => { const [x, z] = pos(a, r); return { b: 1, x, z, hx, hz, ry: a * RAD - Math.PI / 2, y0, y1 }; }, caisse = (x, z, hx, hz, ry = 0, y0 = 0, y1 = 3) => ({ b: 1, x, z, hx, hz, ry, y0, y1 });
