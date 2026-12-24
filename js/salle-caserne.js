// Caserne souterraine, sous l'arsenal : le hangar ou attendent les vraies troupes du joueur
import { gl, Prog, vao, buffer } from './gl.js?v=2fa714e5';
import { COMMON } from './glsl.js?v=2fa714e5';
import { clamp, damp, smooth, TAU } from './math.js?v=2fa714e5';
import { cercle, caisse } from './plan.js?v=2fa714e5';
// ------------------------------------------------------------------ les places, dans l'ordre ou elles se remplissent : devant d'abord, un cote puis l'autre
const RANGS = { traqueur: [], commando: [], colosse: [] }, DOCKS = [4, -4, -12, -20]; const NOMS = [['traqueur', 'Traqueurs'], ['commando', 'Commandos'], ['colosse', 'Colosses']];
for (const z0 of [5.4, -10.7]) for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) for (const s of [-1, 1]) RANGS.traqueur.push([s * (4.78 + 1.65 * c), z0 - 2.68 * r, 0]);
for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) for (const s of [-1, 1]) RANGS.commando.push([s * (4.55 + 1.08 * c), 13.1 - 1.4 * r, 0]);
for (const z of DOCKS) for (const s of [-1, 1]) RANGS.colosse.push([s * 15.4, z, -s * Math.PI / 2]);
const PLACES = Object.fromEntries(Object.entries(RANGS).map(([k, L]) => [k, L.length])), REGARD = {}; for (const k in RANGS) REGARD[k] = new Float32Array(RANGS[k].length);
const la = (j, k) => Math.min(PLACES[k], (j.S.u && j.S.u[k]) || 0), PONT = -2.2; // presents dans la base ; ceux qui sont partis ne comptent plus dans S.u
// ------------------------------------------------------------------ murs et meubles
const FIXES = []; for (const s of [-1, 1]) {
  for (const z of [24, 16, 8, 0, -8, -16, -24]) FIXES.push(caisse(s * 12.95, z, .74, .72, 0, 0, 7.6), caisse(s * 15.5, z, 2.0, .14, 0, 0, 7.6)); for (const z of DOCKS) FIXES.push(caisse(s * 16.7, z - 3.2, .34, .71, 0, 0, 7), caisse(s * 16.7, z + 3.2, .34, .71, 0, 0, 7)); // montant et cloison d'un seul bloc : pas de fente ou se coincer
  FIXES.push({ ...caisse(s * 12.46, 0, .07, 32, 0, 7.6, 9.0), haut: 1 }, { ...caisse(s * 14.3, 0, 1.88, 32, 0, 7.36, 7.84), haut: 1 });
}
for (const z of [9.8, 12, 14.2]) FIXES.push(caisse(17.15, z, .62, 1.1, 0, 0, 3.1), caisse(-17.2, z, .5, 1.1, 0, 0, 3.1)); FIXES.push(caisse(-15.6, 10, .5, .8, 0, 0, 1.4), caisse(-15.6, 14, .5, .8, 0, 0, 1.4), cercle(14.5, 14.2, .42, 0, 2.2)); // armurerie, atelier
for (const [z, h] of [[17.6, 1.5], [19.8, 2.4], [22.1, 3]]) FIXES.push(caisse(-16.6, z, .85, 1.12, 0, 0, h)); FIXES.push(caisse(-14.6, 21.4, .55, .8, 0, 0, .85), caisse(-14.4, 18.1, .5, .66, 0, 0, .8), cercle(-15.4, 17.0, .55, 0, .9)); // reserve
for (const s of [-1, 1]) FIXES.push(caisse(s * 10.5, -29.9, .85, .8, 0, 0, 1)); // futs
FIXES.push(caisse(13.1, 20, .46, 1.95, 0, 0, 1.2), caisse(14.5, 17.25, .82, .4, 0, 0, 1.4), caisse(14.5, 22.75, .82, .4, 0, 0, 1.4)); // poste de commandement
for (const s of [-1, 1]) FIXES.push(caisse(s * 15.4, -27.9, 1.95, 2.85, 0, 0, 2.6)); FIXES.push(caisse(15.7, 28, 2.3, 2.85, 0, 0, 3.3), caisse(-17.2, 26.6, .5, 1.5, 0, 0, 2.5), caisse(-17.2, 29.4, .5, 1.5, 0, 0, 2.5), caisse(-14.9, 28, .32, 2.15, 0, 0, .55)); // ogives, generateur, vestiaire
const COLOSSES = RANGS.colosse.map(([x, z]) => cercle(x, z, 1.8, 0, 5.6)), SOUS_PONT = cercle(0, PONT, 3.6, 5.1, 9.4);
// ------------------------------------------------------------------ chemins des habitants : par les allees, jamais a travers les rangs
const COUL = 11.55, PASSES = [16.2, 8.15, -7.9, -25.2];
function chemin(a, b) { // de la place de a jusqu'a b, en passant par le couloir de service et les croisements
  const L = [], sa = Math.sign(a.x) || 1, sb = Math.sign(b.x) || 1, pt = (x, z) => L.push({ x, z, k: 'flane', vite: .85 }); if (Math.abs(a.x) > 12.6 && Math.abs(a.z - b.z) > 2.2) pt(sa * COUL, a.z); if (sa !== sb) { let c = PASSES[0], m = 1e9; for (const q of PASSES) { const d = Math.abs(a.z - q) + Math.abs(b.z - q); if (d < m) { m = d; c = q; } } pt(sa * COUL, c); pt(sb * COUL, c); } if (Math.abs(b.x) > 12.6 && (L.length || Math.abs(a.z - b.z) > 2.2)) pt(sb * COUL, b.z); return L;
}
function guider(viv) { for (const a of viv.A) { const b = a.but; if (!b) { if (a.file && a.file.length) a.but = a.file.shift(); continue; } if (b.vu) continue; b.vu = 1; const L = chemin(a, b); if (L.length) { for (const q of L) q.vu = 1; L.push(b); a.but = L.shift(); a.file = L; a.dm = 1e9; a.blo = 0; } } }
// ------------------------------------------------------------------ faisceaux : nappes sous les rampes, gyrophares des portes
const VF = COMMON + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aT;uniform vec4 uK;uniform vec4 uG;out vec3 vP,vN;out vec2 vT;void main(){vec3 p=aP,n=aN;if(uG.w>0.){float c=cos(uG.w),s=sin(uG.w);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+uG.xyz;n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);}vP=p;vN=n;vT=aT;gl_Position=uVP*vec4(p,1.);}`;
const FF = COMMON + `in vec3 vP,vN;in vec2 vT;layout(location=0) out vec4 oC;uniform vec4 uK;void main(){vec3 V=normalize(uCam.xyz-vP);float f=abs(dot(normalize(vN),V)),h=vT.y,n=texture(tNoise,vec2(vP.x*.05+vP.z*.04,vP.y*.07-uCam.w*.012)).r;float a=uK.w*pow(max(1.-h,0.),1.6)*smoothstep(0.,.06,h)*smoothstep(0.,.55,f)*(.55+.9*n)*smoothstep(.4,3.,distance(uCam.xyz,vP));oC=vec4(uK.rgb*a,0.);}`;
const RAMPES = []; for (const z of [11.7, 3.2, -3.2, -12.6, -19.6]) for (const x of [-7.25, 7.25]) RAMPES.push([x, z, 5.6, 1.05]); RAMPES.push([-7.25, 20.5, 4.6, .9], [7.25, 20.5, 4.6, .9], [0, 18, 2.6, .8], [0, -3.6, 2.6, .8], [0, -19.5, 2.6, .8]);
const GYROS = [[-9.7, 10.95, -30.55, 1], [9.7, 10.95, -30.55, 1], [-9.7, 3.25, -30.55, .8], [9.7, 3.25, -30.55, .8]]; const F = {};
function maille() { // quatre pans par rampe, deux cones opposes pour un gyrophare
  const V = [], I = [], quad = (P, n, t) => { const k = V.length / 8; P.forEach((p, i) => V.push(...p, ...n, ...t[i])); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (const [x, z, l, w] of RAMPES) { const y = 11.3, a = l / 2, b = w / 2, A = a + 1.5, B = b + 1.9; for (const s of [-1, 1]) { quad([[x - a, y, z + s * b], [x + a, y, z + s * b], [x + A, .02, z + s * B], [x - A, .02, z + s * B]], [0, .17, s], [[0, 0], [1, 0], [1, 1], [0, 1]]); quad([[x + s * a, y, z - b], [x + s * a, y, z + b], [x + s * A, .02, z + B], [x + s * A, .02, z - B]], [s, .13, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); } }
  F.nr = I.length; for (const d of [1, -1]) for (let i = 0; i < 12; i++) { const p = q => { const a = q / 12 * TAU; return [Math.cos(a), Math.sin(a)]; }, [c0, s0] = p(i), [c1, s1] = p(i + 1), L = 8.5, r = .10, R = 1.45, m = p(i + .5); quad([[d * .12, c0 * r, s0 * r], [d * .12, c1 * r, s1 * r], [d * L, c1 * R, s1 * R], [d * L, c0 * R, s0 * R]], [-d * .16, m[0], m[1]], [[0, 0], [1, 0], [1, 1], [0, 1]]); } F.ng = I.length - F.nr;
  F.va = vao([[buffer(new Float32Array(V)), [[0, 3, gl.FLOAT, 0, 32, 0], [1, 3, gl.FLOAT, 0, 32, 12], [2, 2, gl.FLOAT, 0, 32, 24]]]], buffer(new Uint16Array(I), gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER));
}
const raid = S => S.rd && S.rd.in && S.rd.in.t > S.t ? S.rd.in : null;
// ------------------------------------------------------------------ l'ecran : l'armee telle qu'elle est
const PO = '-apple-system,"SF Pro Display",Inter,system-ui,sans-serif', duree = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}` : s >= 60 ? `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')}` : `${Math.max(0, Math.ceil(s))} s`, nb = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' M' : n >= 1e4 ? Math.round(n / 1e3) + ' k' : String(Math.round(n));
function peint(g, w, h, t, j) {
  const { S, Wr, U } = j, R = raid(S), G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#160a06'); G.addColorStop(1, '#070302'); g.fillStyle = G; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,140,70,.09)'; g.lineWidth = 1; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, h); g.stroke(); } for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(w, y + .5); g.stroke(); }
  const T = (s, x, y, z, c, a = 'left', p = 600) => { g.font = `${p} ${z}px ${PO}`; g.fillStyle = c; g.textAlign = a; g.fillText(s, x, y); }, barre = (x, y, l, e, u, c) => { g.fillStyle = 'rgba(255,170,110,.15)'; g.fillRect(x, y, l, e); g.fillStyle = c; g.fillRect(x, y, l * clamp(u), e); }; const P = Wr.places(), or = '#ff9a55', pa = '#e8c4a8';
  T('Puissance', 34, 46, 24, or); T(nb(Wr.puissance()), 34, 112, 62, '#ffffff', 'left', 700); T('Troupes', 34, 164, 21, pa); T(`${P.t[0]} / ${P.t[1]}`, 330, 164, 22, '#ffffff', 'right', 700); barre(34, 174, 296, 11, P.t[0] / Math.max(1, P.t[1]), or); T('Quais', 34, 222, 21, pa); T(`${P.q[0]} / ${P.q[1]}`, 330, 222, 22, '#ffffff', 'right', 700); barre(34, 232, 296, 11, P.q[0] / Math.max(1, P.q[1]), '#ffd9b0');
  NOMS.forEach(([k, n], i) => { const y = 46 + i * 56, ici = (S.u && S.u[k]) || 0, parti = Wr.enVol(k); T(n, 384, y, 26, '#ffffff'); T(String(ici), 660, y, 34, ici ? or : '#7a5c4c', 'right', 700); if (parti) T(`+ ${parti} en mission`, 384, y + 21, 17, pa); }); let v = 0; for (const k in U) if (U[k].air) v += (S.u && S.u[k]) || 0; T('Vaisseaux', 384, 46 + 3 * 56, 26, '#ffffff'); T(String(v), 660, 46 + 3 * 56, 34, v ? '#ffd9b0' : '#7a5c4c', 'right', 700); T(`Raids repoussés : ${(S.n && S.n.def) || 0}`, 384, 262, 19, pa); g.fillStyle = 'rgba(255,150,90,.3)'; g.fillRect(356, 24, 2, 240); g.fillRect(692, 24, 2, 240);
  if (R) { const b = (t % 1) < .55; g.fillStyle = b ? '#d2200f' : '#5c0d06'; g.fillRect(712, 24, 290, 104); T('RAID EN APPROCHE', 857, 62, 25, '#ffffff', 'center', 700); T(duree((R.t - S.t) / 1000), 857, 108, 40, '#ffffff', 'center', 700); } else { T('Entraînement', 716, 46, 24, or); }
  const q = (S.tq && S.tq[0]) || (S.sq && S.sq[0]), y0 = R ? 168 : 100; if (q) { const n = [...(S.tq || []), ...(S.sq || [])].reduce((a, x) => a + x.n, 0), r = (q.end - S.t) / 1000; T(U[q.k].n, 716, y0, 36, '#ffffff', 'left', 700); T(duree(r), 990, y0, 26, '#ffffff', 'right', 700); barre(716, y0 + 16, 274, 12, 1 - r / Math.max(.1, q.d), or); T(n > 1 ? `${n} en attente` : 'Dernier de la file', 716, y0 + 56, 22, pa); } else { T('Personne en formation', 716, y0, 25, '#ffffff'); T("Pupitre à droite de l'ascenseur", 716, y0 + 34, 19, pa); }
}
// ------------------------------------------------------------------ la salle
const LAMPES = [[-7.3, 8.6, 0, 15, .62, .74, .95], [7.3, 8.6, 0, 15, .62, .74, .95], [-7.3, 8.6, -15.5, 15, .55, .66, .86], [7.3, 8.6, -15.5, 15, .55, .66, .86], [0, 7, -28, 16, .9, .10, .04], [9, 4, 19, 12, .75, .40, .18]], ROUGE = [.9, .10, .04];
export const CASERNE = {
  arsenal: {
    n: 'Caserne', porte: [2.7, 2.2, 3.6], seuil: 5.6, expo: 1.7, sonde: [0, 4, 0], bo: [13.5, 14.5, 30.5, 0], asc: [0, 27, 40], vue: 0, dom: [0, 60, 0, .07], bruit: .8, lampes: LAMPES,
    mur: (x, z, y) => { const X = y > 7.3 ? 15.4 : 17.05, a = clamp(x, -X, X), b = clamp(z, -29.7, 31.1); return a !== x || b !== z ? [a, b] : null; },
    toit: (x, z, y) => Math.abs(x) > 12.25 && y < 7.3 ? 7.4 : Math.abs(z - PONT) < 1.8 ? (Math.abs(x) < .7 ? 8.6 : 9.9) : 10.9,
    sol: (x, z, y) => { const a = Math.abs(x); if (a > 12.35 && y > 7.35) return 7.87; const e = Math.hypot(x, z - 27); if (e < 2.35) return e < 1.6 ? .11 : .06; if (x > 11.9 && Math.abs(z - 20) < 3.5) return .2; if (a > 13.35) for (const d of DOCKS) if (Math.abs(z - d) < 2.5) return .22; return 0; },
    obs: [...FIXES],
    postes: [[15.7, 12.9, 17.2, 12.9], [15.7, 10.4, 17.2, 10.4], [13.0, 11.6, 14.4, 11.6], [11.2, 18.6, 13.1, 19.4], [11.4, 21.8, 14.4, 20.4], [12.4, 4, 15.4, 4], [12.4, -4, 15.4, -4], [12.4, -12, 15.4, -12], [12.4, -20, 15.4, -20], [-15.0, 12, -17.2, 12], [-13.4, 12.6, -15.6, 13.6], [-13.0, 20, -16.5, 20], [-12.4, 4, -15.4, 4], [-12.4, -4, -15.4, -4], [-12.4, -12, -15.4, -12], [-12.4, -20, -15.4, -20], [2.2, 15.9, 6, 12], [-2.2, 15.9, -6, 12]],
    nb: j => 3 + Math.ceil((j.S.co.j.ch || 0) / 6), nMax: 7,
    arrive(I, j) { if (!F.pr) { F.pr = new Prog('faisceaux caserne', VF, FF); maille(); } this.garde(I, j); for (const k in REGARD) REGARD[k].fill(0); const ob = j.viv.ob; for (const [x, z] of RANGS.traqueur.slice(0, la(j, 'traqueur'))) ob.push([x, z, .75]); for (const [x, z] of RANGS.commando.slice(0, la(j, 'commando'))) ob.push([x, z, .45]); },
    garde(I, j) { const n = la(j, 'colosse'), c = (j.S.u.chasseur || 0) > 0 ? 1 : 0; if (I.nc === n && I.np === c && this.obs.length > FIXES.length - 1 && I.no === this.obs) return; I.nc = n; I.np = c; this.obs = I.no = [...FIXES, ...this.troupiers(j), ...COLOSSES.slice(0, n), ...(c ? [SOUS_PONT] : [])]; },
    troupiers: j => { const L = []; for (const [k, r, h] of [['traqueur', .62, 1.5], ['commando', .30, 1.85]]) for (const [x, z] of RANGS[k].slice(0, la(j, k))) L.push(cercle(x, z, r, 0, h)); return L; },
    pas(I, dt, j) { guider(j.viv); if ((I.tg = (I.tg || 0) - dt) < 0) { I.tg = .5; const n = la(j, 'traqueur') * 1e4 + la(j, 'commando') * 100 + la(j, 'colosse'); if (n !== I.ng) { I.ng = n; I.no = null; this.garde(I, j); } } const R = raid(j.S), f = R ? 7 : 1.5, p = R ? 1 : .32, o = I.gy = (I.gy || 0) + dt * f; const k = p * (.35 + 1.3 * Math.pow(.5 + .5 * Math.cos(o * 2), 3)); for (let i = 0; i < 3; i++) LAMPES[4][4 + i] = ROUGE[i] * k * 1.5; },
    troupes(I, un, j) { // chacun a sa place ; ils suivent des yeux celui qui passe devant eux
      const p = I.j.p, t = I.t, dt = Math.min(.05, Math.max(0, t - (I.tt || 0))); I.tt = t; for (const k of ['traqueur', 'commando', 'colosse']) { const L = RANGS[k], q = REGARD[k], n = la(j, k), port = k === 'colosse' ? 9 : 5.5, cou = k === 'commando' ? .55 : k === 'colosse' ? .16 : .34; for (let i = 0; i < n; i++) { const l = L[i], x = l[0], z = l[1], a = l[2], dx = p[0] - x, dz = p[2] - z, d = Math.sqrt(dx * dx + dz * dz); let v = 0; if (d < port && p[1] < 6) { v = Math.atan2(dx, dz) - a; v = Math.atan2(Math.sin(v), Math.cos(v)); v = Math.abs(v) > 2.2 ? 0 : clamp(v, -cou, cou) * smooth(port, port * .55, d); } q[i] = damp(q[i], v, 3, dt); un.add(k, x, k === 'colosse' ? .23 : 0, z, a + q[i] + Math.sin(t * .31 + i * 2.4) * .008, 0, 0, 0, 0, 1); } }
      if ((j.S.u.chasseur || 0) > 0) un.add('chasseur', Math.sin(t * .23) * .05, 6.72 + Math.sin(t * .4) * .02, PONT, Math.sin(t * .17) * .03, Math.sin(t * .29) * .012, 0, 0, 0, 1); // suspendu au pont roulant
    },
    actions(I, bon, set, j) { if (bon(13.1, 20, 2.6, -.5)) set({ t: 'Entraîner', i: 'epee', f: () => j.ui.open('armee') }); },
    peint,
    lueurs(I, o, j) {
      const q = F.pr; if (!q || (!q.ready && !q.done())) return; const p = q.use(), k = smooth(0, 1.5, I.t); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(F.va); p.v4('uG', 0, 0, 0, 0).v4('uK', .60, .74, 1, .040 * k); gl.drawElements(gl.TRIANGLES, F.nr, gl.UNSIGNED_SHORT, 0); const R = raid(j.S), f = (R ? .55 : .12) * k; GYROS.forEach(([x, y, z, s], i) => { p.v4('uG', x, y, z, 7 + (I.gy || 0) + i * 1.57).v4('uK', 1, .09, .03, f * s); gl.drawElements(gl.TRIANGLES, F.ng, gl.UNSIGNED_SHORT, F.nr * 2); });
    } } };
