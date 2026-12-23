// Avant la premiere image : chaque programme est tire une fois, dans chaque cible et chaque melange ou il servira.
// Sinon le telephone le prepare au moment ou il apparait (premiere nuit, premiere pluie, premiere bataille) et l'image se fige un instant.
import { gl, target } from './gl.js?v=84cfc7ae';
import { M, plainVao } from './models.js?v=84cfc7ae';
let fait = false, unites = false;
export function chauffe({ sc, st, un, viv, fx, dome, birds, water, sky, shad, post }) {
  if (fait && (unites || !un.ok)) return; const nu = !fait; fait = true; const A = [gl.ONE, gl.SRC_ALPHA], P = [gl.ONE, gl.ONE], v0 = plainVao(M.roche1_1), L = sc.lists, un0 = k => un.K && un.K[k] && un.K[k].va[1];
  const tir = (p, va, melange, a2c, mode = gl.TRIANGLES) => { if (!p || !va) return; p.use(); gl.bindVertexArray(va); if (melange) { gl.enable(gl.BLEND); gl.blendFunc(melange[0], melange[1]); } if (a2c) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.drawArraysInstanced(mode, 0, mode === gl.POINTS ? 1 : 3, 1); if (melange) gl.disable(gl.BLEND); if (a2c) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); };
  const liste = c => { for (const k in L) if (k[0] === c) return L[k].va; return null; };
  gl.disable(gl.CULL_FACE); if (un.ok && !unites) { unites = true; target(shad.f[2]); tir(un.ps, un0('traqueur')); post.begin(); tir(un.pr, un0('traqueur')); } if (!nu) { gl.enable(gl.CULL_FACE); return; }
  target(shad.f[2]); tir(sc.pRs, liste('r')); tir(sc.pTs, liste('o')); tir(sc.pUs, sc.b1 && sc.b1.va); tir(st.pq, v0); tir(st.ps, v0); tir(viv.ps, v0);
  post.begin(); tir(viv.pr, v0); tir(st.pr, v0); tir(st.pn, v0); tir(st.pg, v0, A); tir(st.pr, v0, P); tir(sc.pO, liste('c')); tir(sc.pF, liste('f')); tir(sc.pR, liste('r')); tir(sc.pC, v0); tir(sc.pG, sc.g0 && sc.g0.va); tir(sc.pU, sc.b0 && sc.b0.va, null, 1);
  tir(sc.pT, liste('t'), null, 1); tir(sc.pI, L.imp && L.imp.va, null, 1, gl.TRIANGLE_STRIP); tir(birds.p, birds.v); tir(sky.ps, sky.vs, P, 0, gl.POINTS); tir(water.pr, water.va, A);
  tir(fx.pr, fx.va, A, 0, gl.TRIANGLE_STRIP); tir(fx.pb, fx.bv, P, 0, gl.TRIANGLE_STRIP); tir(fx.pw, fx.v0, A, 0, gl.TRIANGLE_STRIP); tir(dome.pr, dome.va, P); gl.enable(gl.CULL_FACE); gl.bindVertexArray(null);
}
