// Oiseaux : arrivent quand la planete devient vraiment vivante
import { gl, Prog } from './gl.js?v=620d4bff';
import { COMMON } from './glsl.js?v=620d4bff';
import { height } from './terrain.js?v=620d4bff';
import { clamp, damp, TAU } from './math.js?v=620d4bff';
const PER = 13;
export class Birds {
  constructor() { this.f = []; this.t = 0; }
  programs() {
    this.p = new Prog('oiseaux', COMMON + `uniform vec4 uF,uD;out vec3 vN,vW;out float vC;
const vec3 V[24]=vec3[24](vec3(0.,.02,.42),vec3(-.075,0.,.02),vec3(.075,0.,.02),vec3(-.075,0.,.02),vec3(0.,0.,-.46),vec3(.075,0.,.02),
 vec3(-.05,0.,.15),vec3(-.05,0.,-.14),vec3(-.46,1.,.17),vec3(-.05,0.,-.14),vec3(-.46,1.,-.10),vec3(-.46,1.,.17),vec3(-.46,1.,.17),vec3(-.46,1.,-.10),vec3(-1.02,2.,-.09),
 vec3(.05,0.,-.14),vec3(.05,0.,.15),vec3(.46,1.,.17),vec3(.46,1.,-.10),vec3(.05,0.,-.14),vec3(.46,1.,.17),vec3(.46,1.,-.10),vec3(.46,1.,.17),vec3(1.02,2.,-.09));
void main(){float id=float(gl_InstanceID)+uD.y*17.;vec3 h=fract(sin(vec3(id*12.99,id*78.23,id*37.72))*43758.5453);float t=uCam.w;
 float a=uF.w+(h.x-.5)*.35+sin(t*.31+id)*.12;vec3 o=vec3((h.x-.5)*30.,(h.y-.5)*9.,(h.z-.5)*26.)+vec3(sin(t*.23+id*1.7)*4.,sin(t*.37+id*2.9)*1.6,cos(t*.19+id*2.3)*4.);
 float g=smoothstep(-.35,.45,sin(t*.42+id*1.9)),w=t*(7.5+h.y*2.)+id*2.4;float f1=sin(w)*mix(.08,.46,g)+.13,f2=sin(w-1.)*mix(.05,.50,g)+.02;
 vec3 p=V[gl_VertexID];float s=sign(p.x),e=p.y;vec3 q=vec3(p.x,p.y>=1.?0.:p.y,p.z);if(e>=1.)q=vec3(s*(.05+cos(f1)*.41),sin(f1)*.41,p.z);if(e>=2.)q=vec3(s*(.05+cos(f1)*.41+cos(f1+f2)*.58),sin(f1)*.41+sin(f1+f2)*.58,p.z);
 vec3 n=e>=1.?normalize(vec3(-s*sin(f1+(e>1.5?f2:0.)),cos(f1+(e>1.5?f2:0.)),0.)):vec3(0.,1.,0.);float k=uD.z*(.85+.3*h.z),c=cos(a),u=sin(a);
 #define RT(v) vec3(c*(v).x+u*(v).z,(v).y,u*(v).x-c*(v).z)
 vec3 r=RT(q*k),O=RT(o);vW=uF.xyz+O+r;vN=RT(n);vC=e>1.5?1.:e>.5?.35:0.;gl_Position=uVP*vec4(vW,1.);}`,
      COMMON + `in vec3 vN,vW;in float vC;uniform vec4 uD;layout(location=0) out vec4 o;void main(){vec3 N=normalize(vN),V=normalize(uCam.xyz-vW);if(dot(N,V)<0.)N=-N;float l=dot(N,uKeyDir.xyz);vec3 a=mix(uD.w>.5?vec3(.72,.70,.66):vec3(.16,.13,.11),vec3(.09,.085,.085),smoothstep(.45,1.,vC));vec3 c=a*(uKeyCol.rgb*(max(l,0.)*.9+max(-l,0.)*.32)+ambient(N));o=vec4(applyFog(c,vW),1.);}`);
    this.v = gl.createVertexArray();
  }
  put(b, p, near) { const a = Math.random() * TAU, r = near ? 90 + Math.random() * 120 : 380 + Math.random() * 260; b.x = p[0] + Math.cos(a) * r; b.z = p[2] + Math.sin(a) * r; b.a = Math.random() * TAU; b.y = p[1] + 45; b.w = Math.random() * 9; }
  step(dt, p, sea, amt) {
    this.t += dt; const n = Math.round(clamp(amt) * 5); while (this.f.length < n) { const b = { s: 9 + Math.random() * 4, id: this.f.length, big: this.f.length % 2 }; this.put(b, p, this.f.length < 2); this.f.push(b); } if (this.f.length > n) this.f.length = n;
    for (const b of this.f) { const dx = p[0] - b.x, dz = p[2] - b.z, d = Math.hypot(dx, dz); if (d > 900) { this.put(b, p); continue; } const home = Math.atan2(dx, -dz); let da = home - b.a; da = Math.atan2(Math.sin(da), Math.cos(da)); b.t = damp(b.t || 0, d > 260 ? clamp(da, -.35, .35) : Math.sin(this.t * .13 + b.w) * .22, .8, dt); b.a += b.t * dt; b.x += Math.sin(b.a) * b.s * dt; b.z -= Math.cos(b.a) * b.s * dt; const g = Math.max(height(b.x, b.z), height(b.x + Math.sin(b.a) * 60, b.z - Math.cos(b.a) * 60), sea) + (b.big ? 30 : 17) + Math.sin(this.t * .17 + b.w * 3) * 9; b.y = damp(b.y, g, .5, dt); }
  }
  draw(cam, fwd) { if (!this.f.length) return; const P = this.p.use(); gl.bindVertexArray(this.v); gl.disable(gl.CULL_FACE); for (const b of this.f) { const dx = b.x - cam[0], dy = b.y - cam[1], dz = b.z - cam[2]; if (dx * fwd[0] + dy * fwd[1] + dz * fwd[2] < -30) continue; P.v4('uF', b.x, b.y, b.z, b.a).v4('uD', 0, b.id, b.big ? 1.25 : .8, b.big); gl.drawArraysInstanced(gl.TRIANGLES, 0, 24, PER); } gl.enable(gl.CULL_FACE); }
}
