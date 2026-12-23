// Particules, faisceaux, pluie, neige et tempetes de poussiere
import { gl, Prog, buffer, vao, bind } from './gl.js';
import { COMMON, HEIGHT } from './glsl.js';
import { clamp } from './math.js';
const MAX = 900;
// type : 0 fumee/vapeur (eclairee) 1 lueur additive 2 poussiere
export class Fx {
  constructor() { this.p = []; this.a = new Float32Array(MAX * 12); this.beams = []; this.em = new Map(); this.rnd = Math.random; }
  programs() {
    this.ib = buffer(this.a, gl.DYNAMIC_DRAW); this.va = vao([[this.ib, [[0, 4, gl.FLOAT, 0, 48, 0, 1], [1, 4, gl.FLOAT, 0, 48, 16, 1], [2, 4, gl.FLOAT, 0, 48, 32, 1]]]]);
    this.pr = new Prog('particules', COMMON + `layout(location=0) in vec4 iP;layout(location=1) in vec4 iC;layout(location=2) in vec4 iE;out vec2 vU;out vec4 vC;out vec3 vW;flat out vec4 vE;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float a=iE.x,s=sin(a),k=cos(a);vec2 q=vec2(c.x*k-c.y*s,c.x*s+c.y*k);vec3 r=vec3(uView[0].x,uView[1].x,uView[2].x),u=vec3(uView[0].y,uView[1].y,uView[2].y);vec3 w=iP.xyz+(r*q.x+u*q.y)*iP.w;vU=c;vC=iC;vW=w;vE=iE;gl_Position=uVP*vec4(w,1.);}`,
      COMMON + `in vec2 vU;in vec4 vC;in vec3 vW;flat in vec4 vE;layout(location=0) out vec4 o;void main(){float r=length(vU);if(r>1.)discard;if(vE.y>.5){float g=exp(-r*r*5.)-.0067;o=vec4(vC.rgb*g*vC.a,1.);return;}
 float n=texture(tNoise,vU*.22+vE.zw).b*.6+texture(tNoise,vU*.61+vE.wz).b*.4;float a=smoothstep(1.,.15,r+(.55-n)*1.0)*vC.a;if(a<.004)discard;vec3 V=normalize(uCam.xyz-vW);vec3 N=normalize(vec3(uView[0].x,uView[1].x,uView[2].x)*vU.x+vec3(uView[0].y,uView[1].y,uView[2].y)*vU.y+V*.6);float nl=dot(N,uKeyDir.xyz)*.4+.5;float f=pow(sat(dot(-V,uKeyDir.xyz)),6.);vec3 c=vC.rgb*(uKeyCol.rgb*(nl*.8+f*1.4*(1.-a))+ambient(N)*1.05);a*=smoothstep(.4,2.2,length(uCam.xyz-vW));c=applyFog(c,vW);o=vec4(c*a,1.-a);}`);
    this.pb = new Prog('faisceau', COMMON + `uniform vec3 uA,uB2;uniform float uR;out vec2 vU;void main(){float t=float(gl_VertexID>>1),s=float(gl_VertexID&1)*2.-1.;vec3 p=mix(uA,uB2,t);vec3 d=normalize(uB2-uA),v=normalize(uCam.xyz-p);vec3 x=normalize(cross(d,v));vU=vec2(s,t);gl_Position=uVP*vec4(p+x*s*uR,1.);}`,
      COMMON + `in vec2 vU;uniform vec4 uCo;uniform float uL;layout(location=0) out vec4 o;void main(){float r=abs(vU.x);float n=texture(tNoise,vec2(vU.y*uL*.12-uCam.w*2.2,.3)).r;float g=exp(-r*r*30.)*2.2+exp(-r*3.6)*.55*(.5+n);g*=1.-r;o=vec4(uCo.rgb*g*uCo.a,1.);}`);
    // precipitations : grille autour de la camera
    this.pw = new Prog('meteo', COMMON + HEIGHT + `uniform vec4 uK;out vec2 vU;out float vA;out vec3 vW;flat out float vT;void main(){float id=float(gl_InstanceID);vec3 h=vec3(fract(sin(id*12.9898)*43758.5453),fract(sin(id*78.233)*12543.123),fract(sin(id*39.425)*9371.77));vec3 B=uK.x>1.5?vec3(34.,13.,34.):vec3(26.,16.,26.);float t=uCam.w;vec3 v=uK.x<.5?vec3(uWind.x*3.,-13.,uWind.y*3.):uK.x<1.5?vec3(uWind.x*1.6,-1.5,uWind.y*1.6):vec3(uWind.x*15.,-.7,uWind.y*15.);vec3 p=h*B+v*t*(.8+.4*h.x);if(uK.x>.5)p+=vec3(sin(t*1.3+id),sin(t*.9+id*2.),cos(t*1.1+id))*.35;p=mod(p-uCam.xyz,B)-B*.5+uCam.xyz;vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 r=vec3(uView[0].x,uView[1].x,uView[2].x),u=vec3(uView[0].y,uView[1].y,uView[2].y);
 float d=length(p-uCam.xyz);float s=uK.x<.5?.0035+d*.0006:uK.x<1.5?.016+.014*h.y:.007+.012*h.y;vec3 w=p;if(uK.x<.5){vec3 a=normalize(v);vec3 x=normalize(cross(a,uCam.xyz-p));w+=x*c.x*s-a*c.y*.34;}else if(uK.x>1.5){vec3 a=normalize(v);vec3 x=normalize(cross(a,uCam.xyz-p));float q=smoothstep(.1,.5,uK.z);w+=(x*c.x*1.2+a*c.y*mix(4.,9.,q))*s*mix(.42,1.,q);}else w+=(r*c.x+u*c.y)*s;
 vU=c;vA=uK.y*(uK.x>1.5?mix(.55,1.,smoothstep(.1,.5,uK.z)):1.)*smoothstep(B.x*.5,B.x*.32,d)*smoothstep(.5,1.6,d)*step(h.z,uK.z)*step(hMain(w.xz),w.y);vW=w;vT=uK.x;gl_Position=vA>.001?uVP*vec4(w,1.):vec4(2.,2.,2.,1.);}`,
      COMMON + `in vec2 vU;in float vA;in vec3 vW;flat in float vT;uniform vec3 uDu;layout(location=0) out vec4 o;void main(){float r=vT<.5?abs(vU.x):length(vU);float a=(1.-smoothstep(.5,1.,r))*vA;vec3 L=uKeyCol.rgb*.30+ambU()*.95;vec3 c=vT<.5?L*vec3(.75,.85,1.):vT<1.5?L*1.5:uDu*(uKeyCol.rgb*.8+ambU());if(vT<.5)a*=.30*(1.-abs(vU.y)*.8);o=vec4(c*a,1.-a);}`);
    this.v0 = gl.createVertexArray();
  }
  add(x, y, z, o) { if (this.p.length >= MAX) return; this.p.push({ x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, s: o.s || 1, g: o.g || 0, t: 0, l: o.l || 2, c: o.c || [1, 1, 1], a: o.a ?? .5, r: Math.random() * 6.28, w: (Math.random() - .5) * (o.w ?? .5), k: o.k || 0, n1: Math.random(), n2: Math.random(), dr: o.dr || 0, gr: o.gr || 0, wd: o.wd || 0, fi: o.fi || .12 }); }
  burst(n, x, y, z, f) { for (let i = 0; i < n; i++) this.add(x, y, z, f(i)); }
  // emetteurs persistants : cle, position, cadence, fabrique
  emit(key, dt, rate, fn) { let v = (this.em.get(key) || 0) + dt * rate; while (v > 1) { v--; fn(); } this.em.set(key, v); }
  step(dt, wind) {
    const P = this.p; let n = 0; for (let i = 0; i < P.length; i++) { const p = P[i]; p.t += dt; if (p.t >= p.l) continue; const d = Math.exp(-p.dr * dt); p.vx = p.vx * d + wind[0] * p.wd * dt; p.vz = p.vz * d + wind[1] * p.wd * dt; p.vy = p.vy * d - p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.g * dt; p.r += p.w * dt; P[n++] = p; } P.length = n; this.beams = this.beams.filter(b => b.once || (b.t -= dt) > 0);
  }
  draw(cam) {
    const P = this.p, a = this.a; if (P.length) {
      for (const p of P) p.d = (p.x - cam[0]) ** 2 + (p.y - cam[1]) ** 2 + (p.z - cam[2]) ** 2; P.sort((p, q) => q.d - p.d); let k = 0; for (const p of P) { const u = p.t / p.l, f = clamp(u / p.fi) * (1 - u) * (p.k ? 1 : 1.25); a[k] = p.x; a[k + 1] = p.y; a[k + 2] = p.z; a[k + 3] = p.s; a[k + 4] = p.c[0]; a[k + 5] = p.c[1]; a[k + 6] = p.c[2]; a[k + 7] = p.a * Math.min(1, f); a[k + 8] = p.r; a[k + 9] = p.k; a[k + 10] = p.n1; a[k + 11] = p.n2; k += 12; }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a, 0, k); gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE); this.pr.use(); gl.bindVertexArray(this.va); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, P.length); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND);
    }
    if (this.beams.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); const p = this.pb.use(); gl.bindVertexArray(this.v0); for (const b of this.beams) { p.v3('uA', b.a).v3('uB2', b.b).f('uR', b.r).v4('uCo', b.c[0], b.c[1], b.c[2], b.i ?? 1).f('uL', Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1], b.b[2] - b.a[2])); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); this.beams = this.beams.filter(b => !b.once); }
  }
  weather(kind, amt, dust) { if (amt <= .01) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); const p = this.pw.use(); p.v4('uK', kind, kind === 0 ? 1 : .85, clamp(amt), 0).v3('uDu', dust); gl.bindVertexArray(this.v0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, kind === 0 ? 2600 : 1700); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); }
}
