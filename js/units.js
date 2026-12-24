// Troupes et vaisseaux : dessin en nombre, jambes animees par la carte graphique, couleurs de camp
import { gl, Prog, buffer } from './gl.js?v=dd86f1b9';
import { COMMON, FRAME } from './glsl.js?v=dd86f1b9';
import { FS } from './structs.js?v=dd86f1b9';
import { loadModels, instVao, VIN } from './models.js?v=dd86f1b9';
import { ballIn, clamp } from './math.js?v=dd86f1b9';
export const FILES = {}; // armee.png et geants.png arrivent apres le demarrage
const KIND = { commando: 1, traqueur: 2, colosse: 3, arche: 4, porteur: 2, porteurc: 2, navette: 5, navettep: 5 }, GE = { cargo: 184, recup: 220, croiseur: 268, spectre: 176, cuirasse: 700, arche: 1500, titan: 2500, leviathan: 1700 }, SOMBRE = { navette: .40, navettep: .34, cargo: .55, recup: .55, croiseur: 1, spectre: 1, cuirasse: 1, arche: 1, titan: 1, leviathan: 1 }, MAXI = 160;
// position d'un sommet : membres, puis orientation. iA : place et cap ; iB : phase ou roulis, marche ou assiette, camp + eclat, taille
const POSE = VIN + `layout(location=5) in vec4 iA;layout(location=6) in vec4 iB;uniform vec3 uPv[5];uniform float uKd;
mat3 rX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
mat3 rZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
void pose(out vec3 w,out vec3 n,out vec3 l,out float em){float ex=floor(aEx*255.+.5);int k=int(ex/16.);em=ex-16.*float(k);vec3 p=aPos*uS+uO;n=aNor;l=p;
 if(uKd>4.5){if(k>0){mat3 R=rX((k<3?1.5:-1.5)*(1.-iB.x));p=uPv[k]+R*(p-uPv[k]);n=R*n;}mat3 R=rX(-iB.y);p=R*p;n=R*n;} // navettes : trains d'atterrissage (iB.x : 1 sortis, 0 replies), assiette
 else if(uKd>3.5){if(k>0){mat3 R=rZ(uCam.w*.055);p=uPv[k]+R*(p-uPv[k]);n=R*n;}mat3 R=rX(-iB.y)*rZ(iB.x);p=R*p;n=R*n;}
 else if(uKd>.5){float ph=iB.x,m=iB.y;
  if(k>0){if(uKd>1.5&&uKd<2.5){float o=(k==1||k==4)?0.:3.1416;mat3 R=rX(sin(ph+o)*.46*m);p=uPv[k]+R*(p-uPv[k]);n=R*n;p.y+=max(0.,cos(ph+o))*.12*m;}
   else{float o=k>2?3.1416:0.,A=uKd>2.5?.36:.52;int h=k>2?3:1;if(k==2||k==4){mat3 K=rX(max(0.,cos(ph+o+.35))*(uKd>2.5?.62:.95)*m);p=uPv[k]+K*(p-uPv[k]);n=K*n;}mat3 R=rX(-sin(ph+o)*A*m);p=uPv[h]+R*(p-uPv[h]);n=R*n;}}
  p.y+=(abs(cos(ph))-.6)*(uKd>2.5?.13:.045)*m+(k==0?sin(uCam.w*1.7+iA.x)*.006:0.);}
 else{mat3 R=rX(-iB.y)*rZ(iB.x);p=R*p;n=R*n;}
 float c=cos(iA.w),s=sin(iA.w);mat3 Y=mat3(c,0.,-s,0.,1.,0.,s,0.,c);w=iA.xyz+Y*(p*iB.w);n=Y*n;}
`;
const GEANT = `uniform float uGe;uniform float uHz;uniform sampler2D tDome;
// fenetres : des points de lumiere dont la taille a l'ecran reste fine, de pres comme de loin
float fen(vec2 g,float dens){vec2 w=fwidth(g);float fw=max(max(w.x,w.y),1e-4),lod=max(0.,log2(fw*2.3)),l0=floor(lod),r=0.;for(int i=0;i<2;i++){float s=exp2(l0+float(i));vec2 q=g/s,id=floor(q),f=fract(q);float on=step(1.-dens,hash1(id+17.3+s))*(.35+.95*hash1(id*1.31+5.));r+=on*step(.18,f.x)*step(f.x,.82)*step(.24,f.y)*step(f.y,.80)*(i==0?1.-(lod-l0):lod-l0);}return r;}
vec2 lu;float cote,cs;
void geo(vec3 l){vec3 n=abs(normalize(cross(dFdx(l),dFdy(l))+1e-7));cote=1.-step(.62,n.y);lu=n.y>.62?l.xz:n.x>n.z?l.zy:l.xy;cs=clamp(uGe/200.,2.0,12.5);}
float plaques(){vec2 a=lu/(cs*7.3),b=lu/(cs*2.1);float A=1.-smoothstep(.2,.6,max(fwidth(a.x),fwidth(a.y))),B=1.-smoothstep(.2,.6,max(fwidth(b.x),fwidth(b.y)));vec2 f=abs(fract(a)-.5),h=abs(fract(b)-.5);return (1.+(hash1(floor(a)+3.)-.5)*.62*A+(hash1(floor(b)+7.)-.5)*.46*B)*(1.-.50*A*smoothstep(.462,.485,max(f.x,f.y)))*(1.-.28*B*smoothstep(.44,.48,max(h.x,h.y)));}
float ponts(){float b=texture(tNoise,vec2(lu.x/(uGe*.42)+floor(lu.y/(cs*9.))*.37,floor(lu.y/(cs*9.))*.137)).r;return fen(lu/vec2(cs*1.25,cs*.92),.03+.27*smoothstep(.48,.70,b))*cote;}
// l'air entre la coque et l'oeil : brume, voiles de poussiere, puis nuages plus proches que le vaisseau
vec3 air(vec3 L,vec3 wp,float feu){vec3 v=wp-uCam.xyz;float d=length(v);vec3 k=v/d;float alt=max(wp.y-uCam.y,0.);vec3 sk=skyL(normalize(vec3(k.x,max(k.y,.015),k.z)));float h=1.-exp(-d*uHz*(1.+420./uGe));L=mix(L,sk*.97,h*(1.-.55*feu));vec4 q=voile(k);float a=q.a*smoothstep(250.,2300.,alt)*(1.-.4*feu);L=mix(L,mix(q.rgb,sk*1.22,.35),sat(a*1.25));
 if(uShP.w>.01&&k.y>0.){vec4 c=texture(tDome,k.xz/(1.+k.y)*.5+.5);float al=1.-c.b;if(al>.003){float D=c.a*90000.,f=smoothstep(-900.,500.,d-D)*.96;float cc=dot(k,uKeyDir.xyz);vec3 cl=(uKeyCol.rgb*c.r*(.55+.55*pow(sat(cc),6.))+(ambU()*1.15+.12*uKeyCol.rgb*max(uKeyDir.y,0.))*c.g)/max(al,.02);L=mix(L,mix(sk,cl,exp(-uFog.g*D*.55)),al*f);}}return L;}
`;
const VS = COMMON + POSE + `uniform mat4 uZ;out vec3 vW,vN,vL;out vec2 vU;flat out float vM,vE;out float vA;flat out vec2 vT;void main(){vec3 w,n,l;float e;pose(w,n,l,e);vW=w;vN=n;vL=l;vU=aUV*uUK;vM=aMA.x;vA=aMA.y/255.;vE=e;vT=vec2(floor(iB.z),fract(iB.z));gl_Position=uVP*vec4(w,1.);}`;
export class Units {
  constructor() { this.K = {}; this.L = new Map(); this.A = []; this.n = 0; }
  programs() {
    const F = FS.replace('void main(){int m=int(vM+.5);', GEANT + 'void main(){int m=int(vM+.5);if(uGe>0.)geo(vL);').replace('flat in float vM,vE;', 'flat in float vM,vE;flat in vec2 vT;uniform float uSb;').replace('float ro=c.a,me=t.b,ao=vA*t.a;', 'float ro=c.a,me=t.b,ao=vA*t.a;if(vT.x>.5){if(m==2)al=vec3(.36,.022,.018);else if(m!=11&&m!=9)al*=vec3(.30,.29,.33);}if(uSb>0.&&m!=11){float q0=.62+.95*dot(c.rgb,vec3(.33));vec3 k0=m==0?vec3(.080,.082,.090):m==1?vec3(.056,.057,.063):m==2?vec3(.12,.036,.014):m==4?vec3(.17):m==9?vec3(.017):vec3(.032,.033,.038);al=mix(al,k0*q0,uSb);if(uGe>0.)al*=mix(1.,plaques(),.35+.65*uSb);ro=mix(ro,.62,uSb*.75);me*=1.-.7*uSb;}').replace('float w=smoothstep(.25,.95,N.y)*(.42', 'du*=1.-uSb;float w=smoothstep(.25,.95,N.y)*(.42').replace('vec3 q=uLC[e];float k=1.;', 'vec3 q=uLC[e];float k=1.;if(vT.x>.5&&e!=7)q=vec3(1.,.10,.035);').replace('L=q*k*(uP.y>0.', 'if(uGe>0.&&e!=7&&e!=3){float w=fen(lu/vec2(cs*1.05,cs*.80),.72);k=w*1.75*(.55+.45*k);}else if(uGe>0.&&e==7){float w=fen(lu/vec2(cs*1.6),.93);k*=(.10+.42*w)*mix(.75,1.2,uMisc.x);q=mix(q,vec3(1.,.13,.02),.5);}L=q*k*(uP.y>0.').replace('if(uB.y>0.)L+=', 'L+=vT.y*vec3(1.,.75,.45)*(.5+1.2*pow(1.-nv,2.))*ie;if(uGe>0.&&m!=11)L+=(vT.x>.5?vec3(1.,.20,.07):vec3(1.,.70,.38))*ponts()*uSb*mix(.42,1.5,uMisc.x)*pow(ie,.5);if(uB.y>0.)L+=').replace('oC=vec4(applyFog(L,vW),1.);}`', 'oC=vec4(applyFog(L,vW),1.);}`').replace('L+=spec(N,V,uKeyDir.xyz,max(ro,.07),f0)*K+skyRefl(R,ro)', 'float gs=uGe>0.?.16:1.;L+=gs*spec(N,V,uKeyDir.xyz,max(ro,.07),f0)*K+(uGe>0.?.45:1.)*skyRefl(R,ro)').replace('oC=vec4(applyFog(L,vW),1.);}', 'vec3 G=applyFog(L,vW);if(uGe>0.)G=air(G,vW,m==11?1.:0.);oC=vec4(G,1.);}');
    this.pr = new Prog('unites', VS, F); this.ps = new Prog('ombre unites', FRAME + POSE + `uniform mat4 uL;void main(){vec3 w,n,l;float e;pose(w,n,l,e);gl_Position=uL*vec4(w,1.);}`, `void main(){}`);
  }
  async load(ready, url) { const meta = await loadModels(url); await ready; for (const m of meta) { const [k, l] = m.n.split('.'), q = this.K[k] || (this.K[k] = { l: [], ib: [], va: [], r: 0 }); q.l[+l] = m; if (l === '0') { const pv = new Float32Array(15); m.pv.forEach((v, i) => pv.set(v, i * 3)); q.pv = pv; q.r = Math.hypot(...m.s); q.h = m.o[1] + m.s[1]; } } for (const k in this.K) { const q = this.K[k]; if (q.ib[0]) continue; for (let i = 0; i < 3; i++) { q.ib[i] = buffer(new Float32Array(MAXI * 8), gl.DYNAMIC_DRAW); q.va[i] = instVao(q.l[i], q.ib[i]); } } this.ok = true; }
  begin() { for (const L of this.A) L.n = 0; this.n = 0; }
  // team : 0 ami, 1 ennemi ; flash 0..0.9
  add(k, x, y, z, ry, a = 0, b = 0, team = 0, flash = 0, s = 1) { let L = this.L.get(k); if (!L) { this.L.set(k, L = { k, n: 0, v: new Float32Array(MAXI * 8), o: [0, 1, 2].map(() => new Int32Array(MAXI)), m: [0, 0, 0] }); this.A.push(L); } if (L.n >= MAXI) return; const i = L.n++ * 8, v = L.v; v[i] = x; v[i + 1] = y; v[i + 2] = z; v[i + 3] = ry; v[i + 4] = a; v[i + 5] = b; v[i + 6] = team + clamp(flash, 0, .95); v[i + 7] = s; this.n++; }
  sort(cam, pl) { // tri par niveau de detail, hors champ ecarte
    let g = 0; for (const L of this.A) { const q = this.K[L.k], m = L.m; m[0] = m[1] = m[2] = 0; if (!L.n || !q) continue; for (let i = 0; i < L.n; i++) { const j = i * 8, x = L.v[j], y = L.v[j + 1], z = L.v[j + 2], r = q.r * L.v[j + 7]; if (pl && !ballIn(pl, x, y, z, r + 1)) continue; const a = x - cam[0], b = y - cam[1], c = z - cam[2], d = Math.sqrt(a * a + b * b + c * c); if (d > r * 700) continue; const l = r > 60 ? (d < r * (this.fin ? 5 : 1.6) ? 0 : d < r * 12 ? 1 : 2) : d < 9 + r * 7 ? 0 : d < 30 + r * 26 ? 1 : 2; L.o[l][m[l]++] = j; g++; } } return g;
  }
  fill(p) { // envoie puis dessine chaque modele, un trace par finesse
    const t = this.tmp || (this.tmp = new Float32Array(MAXI * 8)); for (const L of this.A) for (let l = 0; l < 3; l++) { const n = L.m[l]; if (!n) continue; const q = this.K[L.k], m = q.l[l], o = L.o[l], v = L.v; for (let i = 0; i < n; i++) for (let c = 0, j = o[i]; c < 8; c++) t[i * 8 + c] = v[j + c]; gl.bindBuffer(gl.ARRAY_BUFFER, q.ib[l]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, t, 0, n * 8);
      p.v3('uS', m.s).v3('uO', m.o).f('uUK', 1 / m.k).f('uKd', KIND[L.k] || 0).f('uSb', SOMBRE[L.k] || 0).f('uGe', p === this.pr ? GE[L.k] || 0 : 0).fv3('uPv', q.pv); gl.bindVertexArray(q.va[l]); gl.drawElementsInstanced(gl.TRIANGLES, m.ni, m.w ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0, n); }
  }
  draw(cam, pl, tint, st) { if (!this.ok || !this.n || !this.sort(cam, pl)) return; st.begin(this.pr, tint); this.pr.f('uHz', this.hz || 1 / 8200); this.pr.v4('uB', 1, 0, 0, 0).v4('uP', 1, 0, 0, .3).v2('uYr', 0, 1); this.fill(this.pr); }
  shadow(L, C, R) { if (!this.ok || !this.n) return; let g = 0; for (const q of this.A) { const m = q.m, K = this.K[q.k]; m[0] = m[1] = m[2] = 0; if (!q.n || !K) continue; const e = R * 1.4 + K.r + 30; for (let i = 0; i < q.n; i++) { const j = i * 8, x = q.v[j] - C[0], z = q.v[j + 2] - C[2]; if (x * x + z * z < e * e && q.v[j + 1] - C[1] < 150) { q.o[1][m[1]++] = j; g++; } } } if (!g) return; const p = this.ps.use(); p.m4('uL', L); this.fill(p); }
}
