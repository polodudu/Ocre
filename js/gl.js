// Mince couche WebGL2 : programmes, textures, cibles de rendu, maillages
export let gl = null; export const caps = {};
// Chaque nom d'echantillonneur garde la meme unite partout : on lie les textures communes une fois par image
export const UNIT = { tSky: 0, tAmb: 1, tHeight: 2, tFar: 3, tNorm: 4, tNormF: 5, tMaskA: 6, tMaskB: 7, tMaskC: 8, tSolC: 9, tSolN: 10, tNoise: 11, tSunV: 12, tShadow: 13, tInfl: 14, tM0: 15, tM1: 16, tM2: 17, tTrans: 18, tMs: 19, tVol: 20, tDome: 21, tP0: 22, tP1: 23, tP2: 24, tP3: 25, tRing: 26, tDet: 27, tDW: 28, tInst: 29 };
export function initGL(cv) {
  gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }) || cv.getContext('webgl2', { depth: false });
  if (!gl) return null;
  caps.cbf = gl.getExtension('EXT_color_buffer_float'); caps.cbh = gl.getExtension('EXT_color_buffer_half_float');
  caps.aniso = gl.getExtension('EXT_texture_filter_anisotropic'); caps.par = gl.getExtension('KHR_parallel_shader_compile');
  caps.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  gl.enable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  return gl;
}
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler3D;precision highp sampler2DArrayShadow;
`;
export const programs = [];
export class Prog {
  constructor(name, vs, fs, defs = '') {
    this.name = name; this.ready = false; this.src = [HEAD + defs + vs, HEAD + defs + fs];
    const p = this.p = gl.createProgram(); this.sh = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((t, i) => { const s = gl.createShader(t); gl.shaderSource(s, this.src[i]); gl.compileShader(s); gl.attachShader(p, s); return s; });
    gl.linkProgram(p); programs.push(this);
  }
  done() { return this.ready || !caps.par || gl.getProgramParameter(this.p, caps.par.COMPLETION_STATUS_KHR); }
  finish() {
    if (this.ready) return this;
    const p = this.p;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const log = this.sh.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(p); const m = /ERROR: \d+:(\d+)/.exec(log);
      const which = gl.getShaderParameter(this.sh[0], gl.COMPILE_STATUS) ? 1 : 0; const L = this.src[which].split('\n'), n = m ? +m[1] : 0;
      throw new Error('Shader ' + this.name + ' : ' + log.slice(0, 700) + (n ? '\n' + L.slice(Math.max(0, n - 3), n + 2).join('\n') : ''));
    }
    this.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); gl.useProgram(p); cur = this;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace('[0]', ''); const loc = gl.getUniformLocation(p, a.name); if (!loc) continue; this.u[nm] = loc; if (nm in UNIT) gl.uniform1i(loc, UNIT[nm]); }
    for (const [b, i] of [['Frame', 0], ['Atmo', 1]]) { const k = gl.getUniformBlockIndex(p, b); if (k !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, k, i); }
    this.ready = true; this.sh.forEach(s => gl.deleteShader(s)); return this;
  }
  use() { if (!this.ready) this.finish(); if (cur !== this) { gl.useProgram(this.p); cur = this; } return this; }
  f(n, x) { const l = this.u[n]; if (l) gl.uniform1f(l, x); return this; }
  i(n, x) { const l = this.u[n]; if (l) gl.uniform1i(l, x); return this; }
  v2(n, x, y) { const l = this.u[n]; if (l) gl.uniform2f(l, x, y); return this; }
  v3(n, v) { const l = this.u[n]; if (l) gl.uniform3f(l, v[0], v[1], v[2]); return this; }
  v4(n, a, b, c, d) { const l = this.u[n]; if (l) gl.uniform4f(l, a, b, c, d); return this; }
  fv4(n, v) { const l = this.u[n]; if (l) gl.uniform4fv(l, v); return this; }
  fv3(n, v) { const l = this.u[n]; if (l) gl.uniform3fv(l, v); return this; }
  m4(n, m) { const l = this.u[n]; if (l) gl.uniformMatrix4fv(l, false, m); return this; }
}
let cur = null;
export async function finishAll(tick) {
  let n = 0; for (const p of programs) { while (!p.done()) await new Promise(r => setTimeout(r, 8)); p.finish(); if (tick) { tick(++n / programs.length); if (!(n % 4)) await new Promise(r => setTimeout(r, 0)); } }
}
export function bind(name, tex) { gl.activeTexture(gl.TEXTURE0 + UNIT[name]); gl.bindTexture(tex.target, tex.t); }
export function texture(o) { // {w,h,d,target,ifmt,fmt,type,data,min,mag,wrap,aniso,mips}
  const target = o.target || gl.TEXTURE_2D, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 31); gl.bindTexture(target, t);
  const x = { t, target, w: o.w, h: o.h, d: o.d || 1, ifmt: o.ifmt }; const lv = o.mips ? Math.floor(Math.log2(Math.max(o.w, o.h))) + 1 : 1;
  if (target === gl.TEXTURE_2D) gl.texStorage2D(target, lv, o.ifmt, o.w, o.h); else gl.texStorage3D(target, o.mips === true && target === gl.TEXTURE_3D ? Math.floor(Math.log2(o.w)) + 1 : lv, o.ifmt, o.w, o.h, o.d);
  if (o.data) { if (target === gl.TEXTURE_2D) gl.texSubImage2D(target, 0, 0, 0, o.w, o.h, o.fmt, o.type, o.data); else gl.texSubImage3D(target, 0, 0, 0, 0, o.w, o.h, o.d, o.fmt, o.type, o.data); if (o.mips) gl.generateMipmap(target); }
  const w = o.wrap || gl.CLAMP_TO_EDGE; gl.texParameteri(target, gl.TEXTURE_WRAP_S, w); gl.texParameteri(target, gl.TEXTURE_WRAP_T, o.wrapT || w); if (target === gl.TEXTURE_3D) gl.texParameteri(target, gl.TEXTURE_WRAP_R, w);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, o.mag || gl.LINEAR); gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, o.min || (o.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR));
  if (o.aniso && caps.aniso) gl.texParameterf(target, caps.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.aniso, gl.getParameter(caps.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  if (o.compare) { gl.texParameteri(target, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(target, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
  return x;
}
export function mips(x) { gl.activeTexture(gl.TEXTURE0 + 31); gl.bindTexture(x.target, x.t); gl.generateMipmap(x.target); }
export function fbo(tex, layer, depth, dlayer) {
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  if (tex) { if (layer === undefined) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.t, 0); else gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex.t, 0, layer); }
  if (depth) { if (dlayer === undefined) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth.t, 0); else gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, depth.t, 0, dlayer); if (!tex) { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); } }
  return { f, w: (tex || depth).w, h: (tex || depth).h };
}
export function msaa(w, h, cfmt, samples) {
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); const c = gl.createRenderbuffer(), d = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, cfmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
  gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
  return { f, w, h, c, d, ok: gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE };
}
export function free(o) { if (!o) return; if (o.f) gl.deleteFramebuffer(o.f); if (o.t) gl.deleteTexture(o.t); if (o.c) { gl.deleteRenderbuffer(o.c); gl.deleteRenderbuffer(o.d); } }
export function target(f) { gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.f : null); if (f) gl.viewport(0, 0, f.w, f.h); }
let triVao = null;
export function fullscreen() { // triangle plein ecran
  if (!triVao) triVao = gl.createVertexArray(); gl.bindVertexArray(triVao); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
}
export const FSV = `out vec2 vUv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
export function buffer(data, usage, target) { const b = gl.createBuffer(), t = target || gl.ARRAY_BUFFER; gl.bindVertexArray(null); gl.bindBuffer(t, b); gl.bufferData(t, data, usage || gl.STATIC_DRAW); return b; }
// attrs: [loc,size,type,normalized,stride,offset,divisor,integer]
export function vao(list, index) {
  const v = gl.createVertexArray(); gl.bindVertexArray(v);
  for (const [buf, attrs] of list) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); for (const [l, n, t, nz, st, of, dv, it] of attrs) { gl.enableVertexAttribArray(l); if (it) gl.vertexAttribIPointer(l, n, t, st, of); else gl.vertexAttribPointer(l, n, t, !!nz, st, of); if (dv) gl.vertexAttribDivisor(l, dv); } }
  if (index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bindVertexArray(null); return v;
}
export class UBO { // vec4/mat4 seulement
  constructor(slot, fields) { this.o = {}; let n = 0; for (const [k, s] of fields) { this.o[k] = n; n += s; } this.a = new Float32Array(n); this.b = gl.createBuffer(); this.slot = slot; gl.bindBuffer(gl.UNIFORM_BUFFER, this.b); gl.bufferData(gl.UNIFORM_BUFFER, this.a.byteLength, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, slot, this.b); }
  set(k, v, off = 0) { this.a.set(v, this.o[k] + off); }
  up() { gl.bindBuffer(gl.UNIFORM_BUFFER, this.b); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, this.a); gl.bindBufferBase(gl.UNIFORM_BUFFER, this.slot, this.b); }
}
