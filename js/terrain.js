// Relief : hauteurs (processeur + carte graphique), niveaux de detail, matiere du sol, ombres des montagnes
import { gl, Prog, texture, fbo, target, fullscreen, FSV, bind, buffer, vao, mips, free } from './gl.js?v=3d820b77';
import { COMMON, SHADOWS, HEIGHT, FRAME } from './glsl.js?v=3d820b77';
import { DETAIL, makeDetail, microDetail } from './detail.js?v=3d820b77';
import { packed, unpack16, image } from './data.js?v=3d820b77';
import { boxIn, clamp } from './math.js?v=3d820b77';
export const N = 2048, HALF = 2048, FN = 1024, FHALF = 20480;
export const T = { h: null, far: null, noise: null, maskB: null, maskC: null, maskA: null };
// ---------- bruit periodique 256x256x4 (partage processeur / carte graphique)
function makeNoise() {
  const S = 256, o = new Uint8Array(S * S * 4), G = [];
  for (let i = 0; i < 1024; i++) { const a = ((i * 2654435761) >>> 0) / 4294967296 * 6.2831853; G.push([Math.cos(a), Math.sin(a)]); }
  const hs = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) & 1023; };
  const pn = (x, y, P, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10), x0 = xi % P, x1 = (xi + 1) % P, y0 = yi % P, y1 = (yi + 1) % P; const a = G[hs(x0, y0, s)], b = G[hs(x1, y0, s)], c = G[hs(x0, y1, s)], d = G[hs(x1, y1, s)]; const p = a[0] * fx + a[1] * fy, q = b[0] * (fx - 1) + b[1] * fy, r = c[0] * fx + c[1] * (fy - 1), t = d[0] * (fx - 1) + d[1] * (fy - 1); return (p + (q - p) * u) * (1 - v) + (r + (t - r) * u) * v; };
  const conf = [[4, 6, .55, 1], [6, 5, .5, 7], [5, 5, .55, 13], [3, 6, .55, 29]];
  for (let c = 0; c < 4; c++) {
    const [P0, oct, g, s] = conf[c], f = new Float32Array(S * S); let mn = 9, mx = -9;
    for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k++) { let a = 1, v = 0, P = P0; for (let q = 0; q < oct; q++) { const n = pn(i / S * P, j / S * P, P, s + q * 17); v += a * (c === 2 ? 1 - Math.abs(n) * 2.4 : n); a *= g; P *= 2; } f[k] = v; if (v < mn) mn = v; if (v > mx) mx = v; }
    for (let k = 0; k < S * S; k++) o[k * 4 + c] = Math.round((f[k] - mn) / (mx - mn) * 255);
  }
  return o;
}
function nz(c, x, y) { const S = 256; x = (x - Math.floor(x)) * S - .5; y = (y - Math.floor(y)) * S - .5; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = T.noise, at = (p, q) => a[(((q + 256) & 255) * 256 + ((p + 256) & 255)) * 4 + c] / 255; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; }
export const noise = nz;
const micro = (x, z) => (nz(0, x / 41, z / 41) - .5) * .34 + (nz(0, x / 11.3 + .31, z / 11.3 + .31) - .5) * .20 + (Math.max(Math.abs(x), Math.abs(z)) < 2047 ? microDetail(x, z) : 0);
function bil(a, n, u, v) { u = clamp(u, 0, n - 1.001); v = clamp(v, 0, n - 1.001); const i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * n + i; return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + n] * (1 - p) + a[k + n + 1] * p) * q; }
function cub(x, z) { // interpolation lisse, identique a hMain
  const u = clamp((x + HALF) / 2, 0, 2046.99), v = clamp((z + HALF) / 2, 0, 2046.99), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = T.h, c = k => k < 0 ? 0 : k > 2047 ? 2047 : k; if (f + g < 2e-4) return a[j * N + i];
  const f2 = f * f, f3 = f2 * f, g2 = g * g, g3 = g2 * g, x0 = -.5 * f3 + f2 - .5 * f, x1 = 1.5 * f3 - 2.5 * f2 + 1, x2 = -1.5 * f3 + 2 * f2 + .5 * f, x3 = .5 * f3 - .5 * f2, y = [-.5 * g3 + g2 - .5 * g, 1.5 * g3 - 2.5 * g2 + 1, -1.5 * g3 + 2 * g2 + .5 * g, .5 * g3 - .5 * g2], i0 = c(i - 1), i2 = c(i + 1), i3 = c(i + 2); let s = 0; for (let k = 0; k < 4; k++) { const q = c(j + k - 1) * N; s += y[k] * (x0 * a[q + i0] + x1 * a[q + i] + x2 * a[q + i2] + x3 * a[q + i3]); } return s;
}
export function baseHeight(x, z) { const w = clamp((2046 - Math.max(Math.abs(x), Math.abs(z))) / 40), f = w < 1 ? bil(T.far, FN, (x + FHALF) / 40, (z + FHALF) / 40) : 0, m = w > 0 ? cub(x, z) : 0; return f * (1 - w) + m * w; }
export const height = (x, z) => baseHeight(x, z) + micro(x, z);
export function normalAt(x, z, e = 1.2) { const a = height(x - e, z), b = height(x + e, z), c = height(x, z - e), d = height(x, z + e), nx = a - b, nz_ = c - d, ny = 2 * e, l = Math.hypot(nx, ny, nz_); return [nx / l, ny / l, nz_ / l]; }
export function mask(m, c, x, z) { const S = m.s, i = clamp(Math.floor((x + HALF) / 4096 * S), 0, S - 1), j = clamp(Math.floor((z + HALF) / 4096 * S), 0, S - 1); return m.a[c][j * S + i] / 255; }
// ---------- chargement
function quadGray(img, s) { // atlas 2x2 gris -> 4 plans processeur
  const c = document.createElement('canvas'); c.width = c.height = s * 2; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, s * 2, s * 2); const d = x.getImageData(0, 0, s * 2, s * 2).data, a = [0, 1, 2, 3].map(() => new Uint8Array(s * s));
  for (let q = 0; q < 4; q++) { const ox = (q & 1) * s, oy = (q >> 1) * s; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) a[q][j * s + i] = d[((oy + j) * s * 2 + ox + i) * 4]; }
  return { s, a };
}
const UPL = (img, ifmt = gl.RGBA8, fmt = gl.RGBA) => { const t = texture({ w: img.width, h: img.height, ifmt }); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.activeTexture(gl.TEXTURE31); gl.bindTexture(gl.TEXTURE_2D, t.t); if (ifmt !== gl.RGBA8) while (gl.getError()); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, fmt, gl.UNSIGNED_BYTE, img); if (ifmt !== gl.RGBA8 && gl.getError()) { free(t); return UPL(img); } return t; };
export const upload = UPL;
export const tex = {};
export const FILES = { 'data/relief.png': 2634913, 'data/lointain.png': 766004, 'data/masques_a.jpg': 751829, 'data/masques_b.jpg': 86413, 'data/masques_c.jpg': 268515 };
export const LAYERS = 11;
export async function load(tick) {
  T.noise = makeNoise(); tex.noise = texture({ w: 256, h: 256, ifmt: gl.RGBA8, fmt: gl.RGBA, type: gl.UNSIGNED_BYTE, data: T.noise, mips: true, wrap: gl.REPEAT }); bind('tNoise', tex.noise);
  const jobs = [packed('data/relief.png').then(u => { T.h = unpack16(u, N, -64, .012); }), packed('data/lointain.png').then(u => { T.far = unpack16(u, FN, -200, .05); })];
  const mk = {}; for (const k of ['a', 'b', 'c']) jobs.push(image(`data/masques_${k}.jpg`).then(i => { mk[k] = i; }));
  const sols = []; for (let i = 0; i < LAYERS; i++) { const n = String(i).padStart(2, '0'); jobs.push(Promise.all([image(`tex/sol${n}_c.jpg`), image(`tex/sol${n}_n.jpg`)]).then(p => { sols[i] = p; })); }
  await Promise.all(jobs); tick && tick('Relief');
  tex.h = texture({ w: N, h: N, ifmt: gl.R32F, fmt: gl.RED, type: gl.FLOAT, data: T.h, min: gl.NEAREST, mag: gl.NEAREST }); tex.far = texture({ w: FN, h: FN, ifmt: gl.R32F, fmt: gl.RED, type: gl.FLOAT, data: T.far, min: gl.NEAREST, mag: gl.NEAREST });
  bind('tHeight', tex.h); bind('tFar', tex.far); pyramid(); await 0;
  // normales
  const pN = new Prog('normales', FSV, `uniform sampler2D tHeight;uniform float uD;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(tHeight,0)-1;
#define H(a,b) texelFetch(tHeight,clamp(p+ivec2(a,b),ivec2(0),m),0).r
 float x=(H(-1,-1)+2.*H(-1,0)+H(-1,1)-H(1,-1)-2.*H(1,0)-H(1,1))/(8.*uD),y=(H(-1,-1)+2.*H(0,-1)+H(1,-1)-H(-1,1)-2.*H(0,1)-H(1,1))/(8.*uD);float c=(H(-3,0)+H(3,0)+H(0,-3)+H(0,3)-4.*H(0,0));vec3 n=normalize(vec3(x,1.,y));
 o=vec4(sign(n.xz)*sqrt(abs(n.xz))*.5+.5,clamp(.5-c*.05,0.,1.),1.);}`);
  for (const [k, s, d, src] of [['norm', N, 2, tex.h], ['normF', FN, 40, tex.far]]) { const t = tex[k] = texture({ w: s, h: s, ifmt: gl.RGBA8, mips: true, aniso: 4 }); const f = fbo(t); target(f); bind('tHeight', src); pN.use().f('uD', d); fullscreen(); mips(t); gl.deleteFramebuffer(f.f); }
  bind('tHeight', tex.h); bind('tNorm', tex.norm); bind('tNormF', tex.normF);
  // masques
  const pQ = new Prog('masques', FSV, `uniform sampler2D tM0;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);int s=textureSize(tM0,0).x/2;o=vec4(texelFetch(tM0,p,0).r,texelFetch(tM0,p+ivec2(s,0),0).r,texelFetch(tM0,p+ivec2(0,s),0).r,texelFetch(tM0,p+ivec2(s,s),0).r);}`);
  for (const k of ['a', 'b', 'c']) { const im = mk[k], s = im.width / 2, src = UPL(im, gl.R8, gl.RED), t = tex['mask' + k] = texture({ w: s, h: s, ifmt: gl.RGBA8, mips: true }), f = fbo(t); target(f); bind('tM0', src); pQ.use(); fullscreen(); mips(t); gl.deleteFramebuffer(f.f); free(src); }
  bind('tMaskA', tex.maska); bind('tMaskB', tex.maskb); bind('tMaskC', tex.maskc);
  T.maskA = quadGray(mk.a, 512); T.maskB = quadGray(mk.b, 256); T.maskC = quadGray(mk.c, 256); for (const k in mk) mk[k].close && mk[k].close(); tick && tick('Matières'); await 0;
  T.noiseTex = tex.noise; makeDetail(T, nz); await 0;
  // sols : couleur + hauteur, normale + hauteur
  const S = 1024; tex.solC = texture({ target: gl.TEXTURE_2D_ARRAY, w: S, h: S, d: LAYERS, ifmt: gl.SRGB8_ALPHA8, mips: true, wrap: gl.REPEAT, aniso: 4 }); tex.solN = texture({ target: gl.TEXTURE_2D_ARRAY, w: S, h: S, d: LAYERS, ifmt: gl.RGBA8, mips: true, wrap: gl.REPEAT, aniso: 2 });
  const pC = new Prog('sol', FSV, `uniform sampler2D tM0,tM1;uniform int uK;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(tM0,p,0).rgb,n=texelFetch(tM1,p,0).rgb;o=uK==0?vec4(pow(c,vec3(2.2)),n.b):vec4(n.rg,n.b,1.);}`);
  for (let i = 0; i < LAYERS; i++) { const a = UPL(sols[i][0]), b = UPL(sols[i][1]); bind('tM0', a); bind('tM1', b); for (let k = 0; k < 2; k++) { const f = fbo(k ? tex.solN : tex.solC, i); target(f); pC.use().i('uK', k); fullscreen(); gl.deleteFramebuffer(f.f); } free(a); free(b); for (const q of sols[i]) q.close && q.close(); if (i % 3 === 2) await new Promise(r => setTimeout(r, 0)); }
  mips(tex.solC); mips(tex.solN); bind('tSolC', tex.solC); bind('tSolN', tex.solN);
  // visibilite du soleil
  tex.sunV = texture({ w: 1024, h: 1024, ifmt: gl.RG8 }); sunF = fbo(tex.sunV); target(sunF); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); bind('tSunV', tex.sunV);
  // zone d'influence des machines (verdure locale), 256x256
  tex.infl = texture({ w: 256, h: 256, ifmt: gl.RGBA8, fmt: gl.RGBA, type: gl.UNSIGNED_BYTE, data: new Uint8Array(256 * 256 * 4) }); bind('tInfl', tex.infl);
  grid();
}
export function setInfluence(u8, j = 0, n = 256) { gl.activeTexture(gl.TEXTURE31); gl.bindTexture(gl.TEXTURE_2D, tex.infl.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, j, 256, n, gl.RGBA, gl.UNSIGNED_BYTE, u8, j * 1024); }
// ---------- ombres portees par le relief
let sunF, pSun, strip = 0;
export function initPrograms() {
  pSun = new Prog('ombres du relief', FSV, FRAME + 'uniform sampler2D tNoise;' + HEIGHT + `out vec4 o;void main(){vec2 p=(gl_FragCoord.xy-.5)*4.-2048.;float h=hMain(p)+1.2;vec2 d=normalize(uKeyDir.xz+1e-5);float k=uKeyDir.y/max(length(uKeyDir.xz),1e-3);float v=1.,t=7.;
 for(int i=0;i<40;i++){vec2 q=p+d*t;float y=h+t*k;if(y>720.&&t>400.)break;ivec2 c=ivec2((q+2048.)*.5);float g=(c.x<0||c.y<0||c.x>2047||c.y>2047)?hFar(q):texelFetch(tHeight,c,0).r;v=min(v,(y-g)/(t*.028+1.5));if(v<-.6)break;t*=1.165;}
 o=vec4(smoothstep(-.55,.75,v),1.,0.,1.);}`);
  P.main = new Prog('terrain', VS, FS); return P;
}
export const P = {};
let bois = null; export function setBois(f) { bois = f; }
export function sunStep(full) { target(sunF); pSun.use(); if (full) { fullscreen(); if (bois) bois(-1); strip = 0; return; } gl.enable(gl.SCISSOR_TEST); gl.scissor(0, strip * 64, 1024, 64); fullscreen(); if (bois) bois(strip); gl.disable(gl.SCISSOR_TEST); strip = (strip + 1) % 16; }
// ---------- quadtree
const S0 = 8, LV = 13, R0 = 26; let alt = 0; let mm = []; const farCache = new Map();
function pyramid() { // min/max par noeud de 16 m puis au-dessus
  let n = 256, a = new Float32Array(n * n * 2);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let lo = 1e9, hi = -1e9; for (let y = j * 8; y <= Math.min(j * 8 + 8, N - 1); y++) for (let x = i * 8; x <= Math.min(i * 8 + 8, N - 1); x++) { const h = T.h[y * N + x]; if (h < lo) lo = h; if (h > hi) hi = h; } a[(j * n + i) * 2] = lo; a[(j * n + i) * 2 + 1] = hi; }
  mm = [{ n, a }]; while (n > 1) { const m = n >> 1, b = new Float32Array(m * m * 2); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { let lo = 1e9, hi = -1e9; for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = ((j * 2 + q) * n + i * 2 + p) * 2; lo = Math.min(lo, a[k]); hi = Math.max(hi, a[k + 1]); } b[(j * m + i) * 2] = lo; b[(j * m + i) * 2 + 1] = hi; } mm.push({ n: m, a: b }); a = b; n = m; }
}
let rLo = 0, rHi = 0; function range(x, z, s, l) { // bornes de hauteur d'un carre, dans rLo et rHi
  if (x >= -2048 && z >= -2048 && x + s <= 2048 && z + s <= 2048 && l <= mm.length) { const g = mm[Math.max(0, l - 1)], q = Math.max(s, 16), k = (Math.floor((z + 2048) / q) * g.n + Math.floor((x + 2048) / q)) * 2; rLo = g.a[k] - 2; rHi = g.a[k + 1] + 2; return; }
  const key = ((z / 8 + 65536) * 131072 + x / 8 + 65536) * 16 + l; let r = farCache.get(key); if (r) { rLo = r[0]; rHi = r[1]; return; } let lo = 1e9, hi = -1e9; const c = v => clamp(Math.floor((v + FHALF) / 40), 0, FN - 1), i0 = c(x), i1 = c(x + s + 40), j0 = c(z), j1 = c(z + s + 40);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const h = T.far[j * FN + i]; if (h < lo) lo = h; if (h > hi) hi = h; }
  if (x < 2048 && z < 2048 && x + s > -2048 && z + s > -2048) { lo = Math.min(lo, -64); hi = Math.max(hi, 640); } r = [lo - 2, hi + 2]; if (farCache.size > 6000) farCache.clear(); farCache.set(key, r); rLo = r[0]; rHi = r[1];
}
let inst = new Float32Array(4 * 900), cnt = 0, vaoT, ibuf, ni; export const stats = { nodes: 0 };
function grid() {
  const n = 32, v = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v.push(i / n, j / n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if ((i + j) & 1) ix.push(a, c, b, b, c, d); else ix.push(a, c, d, a, d, b); }
  ibuf = buffer(inst, gl.DYNAMIC_DRAW); ni = ix.length; const vb = buffer(new Float32Array(v)); vaoT = vao([[vb, [[0, 2, gl.FLOAT, 0, 0, 0]]], [ibuf, [[1, 4, gl.FLOAT, 0, 0, 0, 1]]]], buffer(new Uint16Array(ix), gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER)); vaoH = vao([[vb, [[0, 2, gl.FLOAT, 0, 0, 0]]]]);
}
// ---------- un trou dans le sol, sous les portes de la station : la, les triangles ne sont simplement pas traces. Rien de plus a calculer pour chaque point de l'ecran
let TR = null, tour = 0, vaoH = null; const TROUS = [], UU = new Float32Array(33 * 33), VV = new Float32Array(33 * 33), IX = new Uint16Array(32 * 32 * 6);
export function percer(q) { // { x, z, c, s : centre et cap ; a, b : demi-ouverture ; r : la dalle, qui cache le bord }. null : le sol se referme
  if (!q) { TR = null; return; } if (TR && TR.x === q.x && TR.z === q.z && TR.c === q.c && TR.s === q.s) return; TR = q; for (const t of TROUS) t.ok = 0;
}
function tailler(t) { // les triangles d'un carre de terrain, moins ceux de l'ouverture
  const st = t.w / 32, e = st * 1.15, A = TR.a + e, B = TR.b + e, D = TR.r - .4 - e, D2 = D * 1.4142; let n = 0; for (let j = 0, k = 0; j <= 32; j++) for (let i = 0; i <= 32; i++, k++) { const dx = t.x + i * st - TR.x, dz = t.z + j * st - TR.z; UU[k] = TR.c * dx - TR.s * dz; VV[k] = TR.s * dx + TR.c * dz; }
  const ok = k => { const u = Math.abs(UU[k]), v = Math.abs(VV[k]); return u < D && v < D && u + v < D2; }, tri = (a, b, c) => { const u0 = Math.min(UU[a], UU[b], UU[c]), u1 = Math.max(UU[a], UU[b], UU[c]), v0 = Math.min(VV[a], VV[b], VV[c]), v1 = Math.max(VV[a], VV[b], VV[c]); if (u1 > -A && u0 < A && v1 > -B && v0 < B && ok(a) && ok(b) && ok(c)) return; IX[n++] = a; IX[n++] = b; IX[n++] = c; };
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const a = j * 33 + i, b = a + 1, c = a + 33, d = c + 1; if ((i + j) & 1) { tri(a, c, b); tri(b, c, d); } else { tri(a, c, d); tri(a, d, b); } }
  t.n = n; t.ok = 1; gl.bindVertexArray(vaoH); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, t.i || (t.i = gl.createBuffer())); if (!t.t) { gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IX.byteLength, gl.DYNAMIC_DRAW); t.t = 1; } gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, IX, 0, n);
}
function troue(x, z, w, r) { // ce carre touche-t-il l'ouverture ? Sa liste de triangles n'est refaite que quand il change
  const dx = x + w / 2 - TR.x, dz = z + w / 2 - TR.z, m = TR.b + w * .75; if (w > 128 || dx * dx + dz * dz > m * m) return false; let t = null, l = null; for (let i = 0; i < TROUS.length; i++) { const q = TROUS[i]; if (q.ok && q.x === x && q.z === z && q.w === w) { t = q; break; } if (q.vu !== tour && (!l || !q.ok || q.vu < l.vu)) l = q; }
  if (!t) { if (!l) { if (TROUS.length > 39) return false; TROUS.push(l = { ok: 0, vu: 0, n: 0, x: 0, z: 0, w: 0, r: 0, i: null, t: 0 }); } t = l; t.x = x; t.z = z; t.w = w; tailler(t); } if (t.n === ni) return false; t.vu = tour; t.r = r; return true;
}
function pick(x, z, s, l, c, pl, q) {
  range(x, z, s, l); const lo = rLo, hi = rHi; if (!boxIn(pl, x, lo, z, x + s, hi, z + s)) return;
  if (l > 0) { const r = R0 * q * (1 << (l - 1)), dx = Math.max(x - c[0], 0, c[0] - x - s), dz = Math.max(z - c[2], 0, c[2] - z - s); if (dx * dx + dz * dz + alt * alt < r * r) { const h = s / 2; pick(x, z, h, l - 1, c, pl, q); pick(x + h, z, h, l - 1, c, pl, q); pick(x, z + h, h, l - 1, c, pl, q); pick(x + h, z + h, h, l - 1, c, pl, q); return; } }
  if (TR && troue(x, z, s, R0 * q * (1 << l))) return; if (cnt < 900) { const k = cnt++ * 4; inst[k] = x; inst[k + 1] = z; inst[k + 2] = s; inst[k + 3] = R0 * q * (1 << l); }
}
export function select(cam, pl, q = 1) { cnt = 0; tour++; alt = Math.max(0, cam[1] - height(cam[0], cam[2]) - 2); /* distance a plat : une falaise ne doit pas ouvrir de fente entre deux finesses */ const s = S0 << LV; pick(-s / 2, -s / 2, s, LV, cam, pl, q); stats.nodes = cnt; gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, cnt * 4); }
export function draw(pr) { pr.f('uAlt', alt); gl.bindVertexArray(vaoT); gl.drawElementsInstanced(gl.TRIANGLES, ni, gl.UNSIGNED_SHORT, 0, cnt); if (TR) for (let i = 0; i < TROUS.length; i++) { const t = TROUS[i]; if (t.vu !== tour || !t.ok || !t.n) continue; gl.bindVertexArray(vaoH); gl.vertexAttrib4f(1, t.x, t.z, t.w, t.r); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, t.i); gl.drawElements(gl.TRIANGLES, t.n, gl.UNSIGNED_SHORT, 0); } }
// ---------- matiere
const VS = COMMON + HEIGHT + `
layout(location=0) in vec2 aP;layout(location=1) in vec4 aI;centroid out vec3 vW;out vec2 vMi;uniform sampler2D tNorm;uniform float uAlt;
void main(){vec2 p=aI.xy+aP*aI.z;float st=aI.z/32.;float d=length(vec3(p.x-uCam.x,uAlt,p.y-uCam.z));float k=clamp((d/aI.w-.68)/.29,0.,1.);
 vec2 g=aP*32.;vec2 o=fract(g*.5)*2.;p-=o*st*k;d=length(vec3(p.x-uCam.x,uAlt,p.y-uCam.z));
 if(k>=1.){float k2=clamp((d/(aI.w*2.)-.68)/.29,0.,1.);if(k2>0.){p-=fract((g-o)*.25)*2.*2.*st*k2;d=length(vec3(p.x-uCam.x,uAlt,p.y-uCam.z));}} // suit aussi la maille voisine deux fois plus large
 float h=hBase(p);float f=1.-smoothstep(70.,170.,d),fb=1.-smoothstep(260.,640.,d);vMi=vec2(0.);vec2 off=vec2(0.);
 if(fb>0.&&max(abs(p.x),abs(p.y))<2047.){vec4 w=detW(p);h+=microB(p,w)*fb;if(f>0.){float m=microN(p);h+=(m+microA(p,w))*f;vMi=vec2(m-microN(p+vec2(.35,0.)),m-microN(p+vec2(0.,.35)))/.35*f;}
  vec2 e=textureLod(tNorm,(p+2048.)/4096.+.5/2048.,0.).rg*2.-1.;e*=abs(e);float s=smoothstep(.80,.55,sqrt(max(.02,1.-dot(e,e))))*(1.-smoothstep(130.,260.,d));
  if(s>0.){vec2 a=abs(e);float wx=smoothstep(.35,.65,a.x/(a.x+a.y)),c=mix(textureLod(tDet,vec3(p.x,h,28.)/28.,3.).r,textureLod(tDet,vec3(p.y,h,28.)/28.,3.).r,wx);off=normalize(e+1e-5)*(c-.45)*2.3*s;}}
 vW=vec3(p.x+off.x,h,p.y+off.y);gl_Position=uVP*vec4(vW,1.);}`;
const FS = COMMON + SHADOWS + DETAIL + `
centroid in vec3 vW;in vec2 vMi;layout(location=0) out vec4 oC;
uniform sampler2D tNorm,tNormF,tMaskA,tMaskB,tMaskC,tInfl;uniform sampler2DArray tSolC,tSolN;
uniform vec3 uTint[16];uniform vec4 uPlace;uniform vec4 uPlaceC;
void lay(int l,vec2 u,float d,out vec4 c,out vec3 n){float f=smoothstep(11.,55.,d)*.8+smoothstep(100.,170.,d)*.2;
 if(f<.999){c=texture(tSolC,vec3(u,float(l)));n=texture(tSolN,vec3(u,float(l))).xyz;}
 if(f>.001){vec2 w=vec2(.8*u.x-.6*u.y,.6*u.x+.8*u.y)*.171+.37;vec4 c2=texture(tSolC,vec3(w,float(l)));vec3 n2=texture(tSolN,vec3(w,float(l))).xyz;if(f>=.999){c=c2;n=n2;}else{c=mix(c,c2,f);n=mix(n,n2,f);}}}
vec2 uvG(int l,vec2 p){return l==0?vec2(p.x*.42+p.y*.9,p.y*.42-p.x*.9)/3.6:p/(l==1?2.7:l==2?2.9:l==3?5.2:l==5?3.4:4.1);}
// relief des matieres vu de pres : le regard s'enfonce entre les cailloux
vec2 deep(vec2 p,int l,vec3 V,float dist,float dep,float flat_,out float sh){sh=1.;float f=smoothstep(15.,7.,dist)*uMisc.y*flat_;if(f<=0.)return p;float lod=max(0.,log2(dist*.42));float n=floor(mix(6.,12.,1.-sat(V.y)));vec2 dir=-V.xz/max(V.y,.20)*dep*f/n;float st=1./n,z=1.,h=1.,pd=0.,cd=0.;vec2 q=p;
 for(int i=0;i<12;i++){h=textureLod(tSolN,vec3(uvG(l,q),float(l)),lod).z;cd=z-h;if(cd<=0.||float(i)>=n)break;pd=cd;z-=st;q+=dir;}
 float t=pd-cd>1e-4?clamp(pd/(pd-cd),0.,1.):1.;q-=dir*(1.-t);h=textureLod(tSolN,vec3(uvG(l,q),float(l)),lod).z;
 if(uKeyDir.y>.03){vec2 ld=uKeyDir.xz/max(uKeyDir.y,.16)*dep*.8;float o=0.;for(int i=1;i<5;i++){float k=float(i)*.22;o=max(o,(textureLod(tSolN,vec3(uvG(l,q+ld*k*(1.-h)),float(l)),lod).z-h-k*(1.-h))*(1.15-k));}sh=1.-sat(o*5.)*.75*f;}
 return q;}
void main(){
 vec3 wp=vW;float dist=length(wp-uCam.xyz);vec3 V=(uCam.xyz-wp)/dist;
 vec2 mu=(wp.xz+2048.)/4096.;float inn=smoothstep(0.,.006,min(min(mu.x,1.-mu.x),min(mu.y,1.-mu.y)));
 vec3 N;float cur=.5;vec4 A=vec4(1.,.3,0.,1.),B=vec4(0.),C=vec4(.5,.5,0.,0.);
 {vec4 q=vec4(.5);if(inn<1.){q=texture(tNormF,(wp.xz+20480.)/40960.+.5/1024.);vec4 z=texture(tNoise,wp.xz/2300.+.6);float o=max(abs(wp.x),abs(wp.z))-2048.;B=textureLod(tMaskB,clamp(mu+(z.ga-.5)*.10*smoothstep(0.,500.,o),.004,.996),1.)*(1.-smoothstep(250.,1500.,o+(z.r-.5)*1500.))*(1.-inn);B.r*=1.-smoothstep(40.,380.,o+(z.r-.5)*420.);}
  if(inn>0.){vec4 m=texture(tNorm,mu+.5/2048.);q=mix(q,m,inn);cur=m.b;A=mix(A,texture(tMaskA,mu),inn);B+=texture(tMaskB,mu)*inn;C=mix(C,texture(tMaskC,mu),inn);}
  vec2 e=q.rg*2.-1.;e=e*abs(e);N=vec3(e.x,sqrt(max(.02,1.-dot(e,e))),e.y);N=normalize(N+vec3(vMi.x,0.,vMi.y)*N.y);
  if(inn<1.){float k=(1.-inn)*smoothstep(2100.,3300.,max(abs(wp.x),abs(wp.z)))*smoothstep(15.,260.,wp.y);if(k>0.){vec2 a=wp.xz/3100.,b=wp.xz/870.+.3,g=wp.xz/290.;vec2 h=vec2(3./256.,0.);float a0=texture(tNoise,a).b,b0=texture(tNoise,b).b,g0=texture(tNoise,g).b;vec2 s=vec2(texture(tNoise,a+h).b-a0,texture(tNoise,a+h.yx).b-a0)*170./36.+vec2(texture(tNoise,b+h).b-b0,texture(tNoise,b+h.yx).b-b0)*46./10.2+vec2(texture(tNoise,g+h).b-g0,texture(tNoise,g+h.yx).b-g0)*3.2;N=normalize(N-vec3(s.x,0.,s.y)*k);}}}
 vec4 n1=texture(tNoise,wp.xz/47.),n2=texture(tNoise,wp.xz/337.+.2),n3=texture(tNoise,wp.xz/2300.+.6);
 float sea=seaAt(wp.xz),under=sea-wp.y;
 float rock=sat(A.g*1.25-.1+(n1.r-.5)*.5);if(inn<1.)rock=mix(sat((1.-N.y)*3.+.15),rock,inn);
 float gy=abs(normalize(cross(dFdx(vW),dFdy(vW))).y);float steep=smoothstep(.80,.60,min(N.y,mix(N.y,gy,.9*smoothstep(80.,30.,dist)))+(n1.g-.5)*.16);
 // --- relief fin : deux tailles de motifs, melangees selon l'endroit
 vec4 D=vec4(.12,.35,.40,.5),W2=D,dw=vec4(0.);vec2 ds=vec2(0.);vec3 Nb=N;
 if(inn>0.&&steep<.99&&dist<1500.){dw=texture(tDW,mu)*inn;float fd=1.-smoothstep(240.,460.,dist);const float e=1.5/1024.;
  if(fd>0.){vec2 q=wp.xz/64.;D=texture(tDet,vec3(q,0.));vec4 a=texture(tDet,vec3(q.x+e,q.y,0.))-D,b=texture(tDet,vec3(q.x,q.y+e,0.))-D;ds+=vec2(dot(dw*AMP,a),dot(dw*AMP,b))/(64.*e)*fd;D=mix(vec4(.12,.35,.40,.5),D,fd);}
  vec2 r=wideUV(wp.xz);W2=texture(tDet,vec3(r,0.));vec4 a=texture(tDet,vec3(r.x+e,r.y,0.))-W2,b=texture(tDet,vec3(r.x,r.y+e,0.))-W2;vec2 g=vec2(dot(dw*AMW,a),dot(dw*AMW,b))/(410.*e);ds+=vec2(.8*g.x+.6*g.y,-.6*g.x+.8*g.y)*(1.-smoothstep(900.,1500.,dist));
  ds*=1.-steep;N=normalize(N-vec3(ds.x,0.,ds.y)*N.y);}
 float cav=dot(dw*AMP,D-vec4(.12,.35,.40,.5))/.30+dot(dw*AMW,W2-vec4(.12,.35,.40,.5))/.9; // creux < 0 < bosses
 // --- la verdure couvre tout ? alors le sol et la roche qu'elle cache ne sont pas calcules
 vec4 If=texture(tInfl,mu)*inn;float pot=B.g+If.r*1.15;if(inn<1.)pot=mix(.66+(n3.r-.5)*.8+(n2.g-.5)*.25-smoothstep(90.,460.,wp.y)*.55,pot,inn);
 bool nu=true;if(uWorld.y>0.&&B.r<.25&&wp.y<uWorld2.x-85.){float th=1.10-uWorld.y*1.16;nu=smoothstep(th,th+.16,pot+(n1.b-.5)*.24+(n1.r-.5)*.12-.05)*smoothstep(.55,.74,N.y)*smoothstep(-.4,.5,wp.y-sea)<.985;}
 // --- sol a plat
 vec4 c;vec3 n;vec3 col=vec3(0.),nn=vec3(0.);float sum=0.,hh=0.,psh=1.;
 float dune=B.a,bas=B.b;float mud=smoothstep(-7.,-16.,wp.y+(n2.r-.5)*14.+(n3.r-.5)*30.*(1.-inn))*(1.-steep)*mix(.80,1.,inn);
 float slab=dw.g*smoothstep(.14,.30,D.g+(n1.g-.5)*.10),sto=smoothstep(.10,.24,D.r*(.35+.9*dw.r)),big=dw.g*smoothstep(.16,.34,W2.g)*.6;
 float pav=smoothstep(.46,.56,n2.g*.50+n1.g*.30+(W2.a-.5)*.34+(D.a-.5)*.16+A.b*.12+.05)*(1.-dune)*(1.-B.r);
 pav=mix(pav,smoothstep(.30,.72,n3.g*.55+n2.g*.28+(n3.b-.5)*.3+.10)*.62*(1.-dune)*(1.-B.r),smoothstep(500.,1500.,dist)); float grav=sat(pav+smoothstep(.55,.4,cur)*.2);
 float w3=sat(max(max(slab*1.5,big),rock*.75))*(1.-dune),w5=sto*(1.-dune)*.85,w0=max(dune,dw.b*(.55+.45*smoothstep(.2,.7,D.b))*(1.-pav*.8))*(1.-w3)*(1.-w5);
 w3*=1.-w5;float w4=mud*1.4,w2=(grav*1.2+(1.-slab)*dw.g*.4+dw.r*.12)*(1.-dune)*(1.-w3)*(1.-w5),w1=max(.0,1.-w0-w3-w5-w4*.8-w2*.8)+.04;
 if(!nu)hh=.5;else if(steep<.99){vec2 p=wp.xz;float a;
  if(dist<15.&&under<.6){int l=2;float m=w2;if(w3>m){m=w3;l=3;}if(w0>m){m=w0;l=0;}if(w5>m){m=w5;l=5;}if(w1>m*1.15){m=w1;l=1;}if(w4>m)l=10;p=deep(p,l,V,dist,l==0?.050:l==3?.060:l==5?.020:l==1?.012:.020,smoothstep(.80,.95,Nb.y),psh);}
  if(w0>.03){lay(0,uvG(0,p),dist,c,n);a=w0*(.25+c.a);col+=c.rgb*uTint[0]*a;nn+=vec3(n.xy*2.-1.,1.)*a*vec3(.8,.8,1.);hh+=c.a*a;sum+=a;}
  if(w1>.03){lay(1,uvG(1,p),dist,c,n);a=w1*(.25+c.a);col+=c.rgb*uTint[1]*a;nn+=vec3(n.xy*2.-1.,1.)*a;hh+=c.a*a;sum+=a;}
  if(w2>.03){lay(2,uvG(2,p),dist,c,n);a=w2*(.15+c.a*1.4);col+=c.rgb*uTint[2]*mix(vec3(1.),vec3(.66,.62,.64),pav)*a;nn+=vec3(n.xy*2.-1.,1.)*a;hh+=c.a*a;sum+=a;}
  if(w3>.03){lay(3,uvG(3,p),dist,c,n);a=w3*(.12+c.a*1.4);float pv=fract(D.g*9.7);col+=c.rgb*mix(mix(uTint[3],uTint[4],.35*slab),uTint[7],bas)*(.80+.34*smoothstep(.25,.75,D.g)+.12*pv*slab)*a;nn+=vec3(n.xy*2.-1.,1.)*a;hh+=c.a*a;sum+=a;}
  if(w5>.03){lay(5,uvG(5,p),dist,c,n);a=w5*(.3+c.a);col+=c.rgb*mix(mix(uTint[9],uTint[3],step(.5,fract(D.r*23.))*.8),uTint[7],max(bas,.25))*(.80+.7*D.r)*a;nn+=vec3(n.xy*2.-1.,1.)*a;hh+=c.a*a;sum+=a;}
  if(w4>.03){lay(10,uvG(10,p),dist,c,n);a=w4*(.2+c.a);col+=c.rgb*uTint[8]*a;nn+=vec3(n.xy*2.-1.,1.)*a;hh+=c.a*a;sum+=a;}
  col/=sum;nn/=sum;hh/=sum;
  col*=mix(vec3(1.),uTint[7]/uTint[1]*1.1,bas*.85*(1.-w3));
  {float bl=textureLod(tDet,vec3(wp.xz/64.,0.),3.5).r;col*=1.-.55*dw.r*sat((bl-D.r)*5.)*(1.-w5)*(1.-smoothstep(60.,160.,dist));}
  col*=1.+clamp(cav,-1.,1.)*vec3(.20,.22,.25);col=mix(col,col*vec3(1.12,1.02,.90),smoothstep(.0,-.5,cav)*.6);
 }
 vec3 T1=vec3(1.,0.,0.),T2=vec3(0.,0.,1.);vec3 Nf=normalize(N+(T1*nn.x+T2*nn.y)*1.15);
 float ao=mix(.30,1.,A.r)*mix(.66,1.,smoothstep(.05,.6,hh))*mix(1.,.70+.30*smoothstep(-.55,.05,cav),1.-steep);
 // --- falaises : bancs, joints et feuillets sculptes dans la paroi
 if(nu&&steep>.01){vec3 an=abs(Nb);float wx=smoothstep(.35,.65,an.x/(an.x+an.z));vec4 c2=vec4(0.);vec3 m2=vec3(0.);int L=bas>.5||wp.y>215.+n2.r*90.?5:4;float sc=L==4?7.:5.5,R=0.,Rb=0.,fc=1.-smoothstep(320.,700.,dist);vec2 rg=vec2(0.);const float e=2./1024.;
  if(wx>.02){lay(L,vec2(wp.z*sign(Nb.x),-wp.y)/sc,dist*.45,c,n);c2+=c*wx;m2+=vec3(0.,-(n.y*2.-1.),(n.x*2.-1.)*sign(Nb.x))*wx;if(fc>0.){vec2 q=wp.zy/28.;vec4 r=texture(tDet,vec3(q,1.));vec2 g=vec2(texture(tDet,vec3(q.x+e,q.y,1.)).a,texture(tDet,vec3(q.x,q.y+e,1.)).a)-r.a;R+=r.a*wx;Rb+=r.b*wx;m2-=clamp(vec3(0.,g.y,g.x)*(1.5/(28.*e)),-1.6,1.6)*wx*fc;}}
  if(wx<.98){lay(L,vec2(-wp.x*sign(Nb.z),-wp.y)/sc,dist*.45,c,n);c2+=c*(1.-wx);m2+=vec3(-(n.x*2.-1.)*sign(Nb.z),-(n.y*2.-1.),0.)*(1.-wx);if(fc>0.){vec2 q=wp.xy/28.;vec4 r=texture(tDet,vec3(q,1.));vec2 g=vec2(texture(tDet,vec3(q.x+e,q.y,1.)).a,texture(tDet,vec3(q.x,q.y+e,1.)).a)-r.a;R+=r.a*(1.-wx);Rb+=r.b*(1.-wx);m2-=clamp(vec3(g.x,g.y,0.)*(1.5/(28.*e)),-1.6,1.6)*(1.-wx)*fc;}}
  float y=wp.y+(n1.r-.5)*5.+(n2.r-.5)*16.;float s1=texture(tNoise,vec2(y/118.,.31)).r,s2=texture(tNoise,vec2(y/31.,.77)).g;
  vec3 st=mix(uTint[5],uTint[4],smoothstep(.35,.62,s1));st=mix(st,uTint[6],smoothstep(.52,.75,s2)*.8);if(L==5)st=mix(uTint[9],uTint[7],bas);
  vec3 cc=c2.rgb*st;R=mix(.5,R,fc);cc*=mix(1.,.72+.55*Rb,fc);cc*=.70+.50*smoothstep(.12,.62,R);
  float k=smoothstep(.25,.75,steep+(c2.a-hh)*.35);col=mix(col,cc,k);hh=mix(hh,c2.a,k);Nf=normalize(mix(Nf,normalize(Nb+m2*1.05),k));ao=mix(ao,mix(.30,1.,A.r)*mix(.70,1.,smoothstep(.05,.6,c2.a))*(.50+.50*smoothstep(.10,.46,R)),k);}
 {float dk=smoothstep(.52,.74,n3.r*.55+n2.b*.45),pa=smoothstep(.55,.78,n3.g*.6+n2.g*.4);col*=mix(vec3(1.),vec3(.56,.60,.68),dk*.75*(1.-w4));col*=mix(vec3(1.),vec3(1.28,1.34,1.38),pa*.6);}col*=.86+.28*n2.r;col*=mix(.82,1.12,smoothstep(.35,.62,cur));
 float rough=.93;vec3 f0=vec3(.035);
 // --- givre, glace, neige
 float ice=B.r*step(.02,uWorld2.w);if(ice>0.){float k=smoothstep(.42,.62,ice*(.35+uWorld2.w*.75)+(n1.r-.5)*.25);if(k>.01){vec2 u=wp.xz/6.5;lay(9,steep>.5?vec2(wp.x+wp.z,wp.y)/7.:u,dist,c,n);vec3 ic=c.rgb*mix(uTint[10],uTint[11],smoothstep(.45,.8,n1.g+(N.y-.7)));col=mix(col,ic,k);Nf=normalize(mix(Nf,normalize(N+vec3(n.x*2.-1.,0.,n.y*2.-1.)*.5),k));rough=mix(rough,.34,k);ao=mix(ao,A.r,k);}}
 float snow=smoothstep(uWorld2.x,uWorld2.x+70.,wp.y+(n1.r-.5)*46.+(n2.r-.5)*80.)*smoothstep(.55,.74,N.y);snow=max(snow,uWorld2.y*smoothstep(.45,.75,B.r+(n1.g-.5)*.4+(n2.g-.4)*.35)*.7*inn);
 // --- vie
 float gv=0.;
 if(uWorld.y>0.&&snow<.9){float th=1.10-uWorld.y*1.16;gv=smoothstep(th,th+.16,pot+(n1.b-.5)*.24+(n1.r-.5)*.12+(hh-.5)*.10)*smoothstep(.55,.74,N.y)*smoothstep(-.4,.5,wp.y-sea)*(1.-snow);
  if(gv>.01){float lush=smoothstep(.30,.72,uWorld.y+(pot-.5)*.5+(n2.r-.5)*.3);vec3 g=vec3(0.),gn=vec3(0.);
   if(lush<.99){lay(6,wp.xz/2.6,dist,c,n);g+=c.rgb*uTint[12]*(1.-lush);gn+=vec3(n.xy*2.-1.,c.a)*(1.-lush);}
   if(lush>.01){lay(7,wp.xz/2.1,dist,c,n);g+=c.rgb*mix(uTint[13],uTint[15],smoothstep(.4,.75,n2.g))*lush;gn+=vec3(n.xy*2.-1.,c.a)*lush;}
   float fo=smoothstep(.15,.75,If.a+(n1.g-.5)*.35)*uMisc.w;if(fo>.01){lay(8,wp.xz/2.8,dist,c,n);g=mix(g,c.rgb*uTint[14],fo*.75);}
   if(inn<1.)g*=mix(1.,.46,(1.-inn)*smoothstep(.40,.56,n2.b*.5+n3.g*.5)*uMisc.w);
   col=mix(col,g,gv);Nf=normalize(mix(Nf,normalize(N+vec3(gn.x,0.,gn.y)*.8),gv));ao=mix(ao,A.r*mix(.7,1.,gn.z),gv);}}
 if(snow>.01){col=mix(col,uTint[11]*.25,snow);Nf=normalize(mix(Nf,N,snow*.6));rough=mix(rough,.6,snow);ao=mix(ao,A.r,snow);}
 // --- eau : humidite, rivieres, fond
 float wet=uWorld.w*(.55+.45*smoothstep(.6,.35,hh))*smoothstep(.4,.9,N.y);wet=max(wet,smoothstep(1.5,.15,wp.y-sea+(n1.r-.5)*.8)*step(-55.,sea));
 vec3 wn=vec3(0.,1.,0.);float riv=0.;
 if(uWorld.z>0.&&inn>0.){vec2 wu=mu+(n1.rg-.5)*.0022;float sd=texture(tMaskA,wu).a*40.-8.+(1.-uWorld.z)*7.5;wet=max(wet,smoothstep(7.,.5,sd)*.9);riv=smoothstep(.35,-.5,sd)*smoothstep(-.2,.6,wp.y-sea);
  if(riv>.01){vec2 fl=normalize(C.rg*2.-1.+1e-4);float t=uCam.w;float sl=1.-N.y;vec2 q=wp.xz;float p1=fract(t*.35),p2=fract(t*.35+.5);vec2 a=texture(tNoise,(q-fl*p1*3.2)/4.3).rg+texture(tNoise,(q-fl*p1*3.2)/1.45).rg,b=texture(tNoise,(q-fl*p2*3.2)/4.3+.5).rg+texture(tNoise,(q-fl*p2*3.2)/1.45+.5).rg;vec2 w=mix(a,b,abs(p1*2.-1.))-1.;wn=normalize(vec3(w.x*.5,1.,w.y*.5)+vec3(N.x,0.,N.z)*.7);
   float foam=smoothstep(.70,1.15,w.x*.7+w.y*.5+.5+min(sl*3.,.5))*smoothstep(-6.,.2,sd)*.45;col=mix(col*vec3(.30,.36,.38),vec3(.75),foam);rough=mix(rough,.07+foam*.5,riv);Nf=normalize(mix(Nf,wn,riv));wet=1.;ao=mix(ao,1.,riv);f0=vec3(.03);}}
 wet=sat(wet);col*=mix(1.,.55,wet*(1.-riv)*(1.-snow));rough=mix(rough,.42,wet*.75*(1.-riv));
 // --- eclairage
 float nl=sat(dot(Nf,uKeyDir.xyz));float sh=nl>0.?shadowAll(wp,Nb)*mix(psh,1.,max(steep,gv))*boisSh(wp,dist):0.;float geo=smoothstep(-.02,.12,dot(N,uKeyDir.xyz));
 vec3 L=col*uKeyCol.rgb*nl*geo*sh+col*ambient(Nf)*ao*(1.+.75*If.a*gv)+col*uKeyCol.rgb*vec3(.055,.075,.030)*If.a*gv*max(uKeyDir.y,0.)+lights(wp,Nf,col);
 if(rough<.8){vec3 r=reflect(-V,Nf);float nv=sat(dot(Nf,V));L+=skyRefl(r,rough)*envF(f0,rough,nv)*ao*smoothstep(.8,.5,rough)+spec(Nf,V,uKeyDir.xyz,max(rough,.09),f0)*uKeyCol.rgb*sh;}
 if(under>0.){float k=under*(1.+1./max(.25,V.y));vec2 q=wp.xz;float ca=texture(tNoise,q/13.+uCam.w*.011).b*texture(tNoise,q/17.-uCam.w*.009).b;L*=exp(-vec3(.42,.105,.078)*k*.55);L*=1.+(smoothstep(.22,.55,ca)-.25)*.75*exp(-under*.30)*smoothstep(0.,.8,under)*sh;}
 // --- balayage du scanner et zone de pose
 if(uScan.w>0.){float d=distance(wp.xz,uScan.xy),e=uScan.z-d;float g=smoothstep(.93,1.,max(abs(fract(wp.x*.25)*2.-1.),abs(fract(wp.z*.25)*2.-1.)));L+=vec3(.10,.75,.95)*uScan.w*step(0.,e)*(exp(-max(e,0.)*.09)*(.22+g*.9)+exp(-e*e*.5)*1.6);}
 if(uPlace.w>0.){float d=distance(wp.xz,uPlace.xy);float r=uPlace.z;L+=uPlaceC.rgb*(exp(-abs(d-r)*5.)*1.3+step(d,r)*(.10+.20*smoothstep(.9,1.,max(abs(fract(wp.x*.5)*2.-1.),abs(fract(wp.z*.5)*2.-1.)))))+vec3(.1,.6,.8)*uPlaceC.w*exp(-abs(d-uPlace.w)*1.2)*.5;}
 oC=vec4(applyFog(L,wp),1.);}`;
export const FSsrc = FS;
