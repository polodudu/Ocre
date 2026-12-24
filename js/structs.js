// Batiments, epaves, rover, objets : dessin, animation, construction, niveaux de detail
import { gl, Prog, texture, fbo, target, fullscreen, FSV, bind, mips, free } from './gl.js?v=dd86f1b9';
import { COMMON, SHADOWS, FRAME } from './glsl.js?v=dd86f1b9';
import { M, loadModels, plainVao, VIN } from './models.js?v=dd86f1b9';
import { image } from './data.js?v=dd86f1b9';
import { upload } from './terrain.js?v=dd86f1b9';
import { mat, mul, ident, trs, ballIn, clamp, smooth } from './math.js?v=dd86f1b9';
export const FILES = { 'data/batiments.png': 3205529, 'tex/bati_c.jpg': 400199, 'tex/bati_n.jpg': 906037, 'tex/bati_r.jpg': 89505 };
export const KIT = {}; // nom -> {parts, r, h}
const LC = [[0, 0, 0], [1, .72, .42], [.25, .85, 1], [1, .05, .03], [1, .42, .06], [.18, 1, .28], [.30, .52, 1], [1, .22, .03]];
export const FS = COMMON + SHADOWS + `in vec3 vW,vN,vL;in vec2 vU;flat in float vM,vE;in float vA;layout(location=0) out vec4 oC;uniform sampler2DArray tM0,tM1,tSolC;uniform vec3 uTint[16];uniform vec4 uB;uniform vec4 uP;uniform vec4 uGh;uniform vec3 uLC[8];uniform vec2 uYr;
void main(){int m=int(vM+.5);if(uB.z>0.){float n=ign(gl_FragCoord.xy);if(uB.z<2.?n<uB.z-1.:n>=uB.z-2.)discard;}float ie=1./max(uKeyCol.w,.6);vec3 N0=normalize(vN);vec3 V=uCam.xyz-vW;float d=length(V);V/=d;
 if(uGh.w>0.){float fr=pow(1.-abs(dot(N0,V)),2.);float g=smoothstep(.86,1.,max(abs(fract(vL.x*.5)*2.-1.),max(abs(fract(vL.y*.5)*2.-1.),abs(fract(vL.z*.5)*2.-1.))));float sc=.5+.5*sin(vW.y*9.-uCam.w*5.);oC=vec4(uGh.rgb*(.13+fr*.6+g*.22+sc*.06)*uGh.w,.0);return;}
 float bh=0.;if(uB.x<1.){float y=mix(uYr.x,uYr.y,uB.x);float h=vL.y-y;if(h>0.){vec3 q=abs(fract(vL*.75)*2.-1.);float g=max(q.x,max(q.y,q.z));if(g<.93||h>uYr.y*.9+3.)discard;vec3 c=vec3(.12,.75,1.)*(.55+.45*sin(vW.y*4.-uCam.w*6.))*exp(-h*.10)*1.1*ie;oC=vec4(c,1.);return;}bh=exp(h*7.);}
 vec2 u=vU/3.;vec4 c=texture(tM0,vec3(u,vM)),t=texture(tM1,vec3(u,vM));vec3 al=c.rgb;float ro=c.a,me=t.b,ao=vA*t.a;
 vec3 N=N0;if(d<90.){vec3 dp1=dFdx(vW),dp2=dFdy(vW);vec2 d1=dFdx(vU),d2=dFdy(vU);vec3 a=cross(dp2,N0),b=cross(N0,dp1);vec3 T=a*d1.x+b*d2.x,B=a*d1.y+b*d2.y;float iv=inversesqrt(max(dot(T,T),dot(B,B))+1e-12);vec2 n=(t.rg*2.-1.)*(1.-smoothstep(40.,90.,d));N=normalize(N0+(T*n.x+B*n.y)*iv*1.1);}
 vec4 n1=texture(tNoise,vW.xz/9.+vW.y*.07),n2=texture(tNoise,vec2(vW.x+vW.z,vW.y*1.3)/5.);
 if(m==7)al*=mix(vec3(1.),uTint[1]*.25/vec3(.33,.20,.13),.55);
 if(m<4||m==8){ // coulures, eclats de peinture et traces sous les joints
  float vs=1.-smoothstep(.35,.8,abs(N0.y)),s1=texture(tNoise,vec2((vW.x-vW.z)*.29,vW.y*.026)).b,s2=texture(tNoise,vec2((vW.x+vW.z)*1.1,vW.y*.08)).r,st=smoothstep(.50,.86,s1*.62+s2*.50)*vs;al*=mix(vec3(1.),vec3(.60,.49,.40),st*.62);ro=mix(ro,.85,st*.5);
  float gg=texture(tNoise,vU*.83).r*.6+texture(tNoise,vU*2.9).g*.4,ch=smoothstep(.655,.70,gg+(1.-t.a)*.30)*(m==3?.35:.75)*smoothstep(70.,25.,d);al=mix(al,vec3(.235,.215,.205)*(.7+.6*n2.g),ch*.75);me=max(me,ch*.55);ro=mix(ro,.46,ch);}
 if(uP.z>.5){vec3 q=vL*.42;vec3 w=pow(abs(N0),vec3(3.));w/=w.x+w.y+w.z;vec4 g=texture(tSolC,vec3(q.zy,5.))*w.x+texture(tSolC,vec3(q.xz,5.))*w.y+texture(tSolC,vec3(q.xy,5.))*w.z;float nv0=texture(tNoise,vL.xy*.17+vL.z*.11).b;float ve=smoothstep(.055,.02,abs(nv0-.62))*smoothstep(.35,.6,n2.r+.12);al=mix(g.rgb*vec3(.62,.36,.26)*(.6+.8*g.a),vec3(.80,.40,.20),ve);me=ve*.9;ro=mix(.88,.36,ve);ao=vA*mix(.6,1.,g.a);m=20;}
 // usure des epaves
 if(uP.y>0.){float r=smoothstep(.62-uP.y*.35,.85,n1.b*.6+n2.r*.5);al=mix(al*(1.-.35*uP.y),vec3(.16,.062,.028)*(.6+.8*n2.g),r*uP.y);me*=1.-r;ro=mix(ro,.9,r*uP.y);}
 // poussiere, neige, mousse
 float du=uWorld2.z*(1.+uP.y*.6)*(1.-uP.z*.55);float w=smoothstep(.25,.95,N.y)*(.42+.4*smoothstep(.35,.7,n1.r))+smoothstep(1.7,.0,vL.y+(n2.r-.5)*1.6)*.55*smoothstep(-.5,.3,N0.y+.2);w=sat(w*du);if(m!=11&&m!=6)al=mix(al,uTint[1]*.25*(.9+.3*n2.b),w);else if(m==6)al=mix(al,uTint[1]*.25,w*.25);ro=mix(ro,.95,w);me*=1.-w;
 if(uP.y>0.&&uWorld.y>.15){float g=smoothstep(.35,.9,N.y+(n1.b-.5))*smoothstep(.15,.6,uWorld.y)*uP.y;al=mix(al,uTint[12]*.25,g*.8);ro=mix(ro,.95,g);me*=1.-g;}
 float sn=smoothstep(uWorld2.x,uWorld2.x+60.,vW.y)*smoothstep(.45,.8,N.y);al=mix(al,vec3(.8,.85,.9),sn);me*=1.-sn;
 float wet=uWorld.w*(.4+.6*smoothstep(.2,.8,N.y));al*=1.-.3*wet*(1.-me);ro=mix(ro,.18,wet*.7);
 vec3 f0=mix(vec3(.04),al,me),df=al*(1.-me);float nl=sat(dot(N,uKeyDir.xyz));float sh=nl>0.?shadowAll(vW,N0):0.;vec3 K=uKeyCol.rgb*sh;
 vec3 L=df*K*nl+df*ambient(N)*ao+lights(vW,N,df+f0*.25);float nv=sat(dot(N,V));vec3 R=reflect(-V,N);
 L+=spec(N,V,uKeyDir.xyz,max(ro,.07),f0)*K+skyRefl(R,ro)*envF(f0,ro,nv)*ao*mix(.35,1.,smoothstep(-.25,.2,R.y))*(m==10?.42:1.);
 float pw=uP.x;
 if(m==10){vec2 q=vU*vec2(1.333,1.333);vec2 f=abs(fract(q)-.5);float mu=smoothstep(.455,.475,max(f.x,f.y));vec3 rm=mix(vec3(.020,.024,.030),vec3(.085,.070,.052),smoothstep(.2,.9,fract(q.y)))*(.55+.9*texture(tNoise,floor(q)*.37+q*.11-V.xz*.10).r);L=mix(L+rm*(uKeyCol.rgb*.10+ambU()*.7),vec3(.055)*(uKeyCol.rgb*nl*sh*.6+ambient(N)),mu*.85);L+=vec3(1.,.74,.44)*.060*pw*uMisc.x*(.4+n2.r)*(1.-mu);}
 else if(m==11){int e=int(vE+.5);vec3 q=uLC[e];float k=1.;if(e==3)k=.15+.85*smoothstep(.55,.75,sin(uCam.w*2.6+uP.w*20.));if(e==7)k=.75+.35*sin(uCam.w*3.+vL.x*3.)*n2.r;if(e==6)k=.85+.25*sin(uCam.w*7.+vL.y*2.);float mu=0.;if(e==1||(e==2&&d>1.6)){vec2 w=vU*vec2(1.6,1.1);vec2 f=abs(fract(w)-.5);mu=smoothstep(.44,.47,max(f.x,f.y));float rm=texture(tNoise,floor(w)*.37+w*.10-V.xz*.12).r;k=mix(e==1?.10:.16,1.,uMisc.x)*(.45+1.0*rm)*(1.-mu);vec3 rf=skyRefl(R,.05)*envF(vec3(.05),.05,nv)*.8;L=rf*(1.-mu)+vec3(.05)*(uKeyCol.rgb*nl*sh+ambient(N))*mu;al=L*50.;}L=q*k*(uP.y>0.?.0:1.)*pw*mix(1.5,2.6,uMisc.x)*pow(ie,.5)+al*.02;if(uP.y>0.)L+=vec3(.02)+q*pw*step(uP.y,.5)*1.6;}
 else if(m==14){float fr=pow(1.-nv,3.);L+=vec3(.22,.62,.85)*(.10+.30*fr+.25*pow(sat(dot(-V,uKeyDir.xyz)),3.)*uKeyCol.rgb.r)+vec3(.12,.55,.8)*.35*uMisc.x*(.6+.4*sin(uCam.w+uP.w*9.));}
 else if(m==15){float b=texture(tNoise,vec2(vU.x*.35,vU.y*.18-uCam.w*.05)).r;L=L*.35+vec3(.03,.42,.08)*(.35+.9*b)*(pw*.9+.1)*mix(1.,1.7,uMisc.x);}
 L+=vec3(.15,.8,1.)*bh*2.2*ie;if(uScan.w>0.){float e=uScan.z-distance(vW.xz,uScan.xy);L+=vec3(.1,.75,.95)*uScan.w*step(0.,e)*(exp(-max(e,0.)*.09)*.3+exp(-e*e*.5));}
 if(uB.y>0.)L+=uB.y*vec3(.2,.9,1.)*(.12+.5*pow(1.-nv,3.))*ie;
 oC=vec4(applyFog(L,vW),1.);}`;
const VS = COMMON + VIN + `uniform mat4 uM;out vec3 vW,vN,vL;out vec2 vU;flat out float vM,vE;out float vA;void main(){vec3 p=aPos*uS+uO;vec4 w=uM*vec4(p,1.);vW=w.xyz;vL=p;vN=mat3(uM)*aNor;vU=aUV*uUK;vM=aMA.x;vA=aMA.y/255.;vE=floor(aEx*255.+.5);gl_Position=uVP*w;}`;
// les memes pieces tracees en nombre : place, usure et etat de chacune sont lus dans une petite texture, un seul trace par modele
const LOT = `uniform highp sampler2D tInst;uniform int uBase;vec4 lot(int k){int j=uBase+gl_InstanceID;return texelFetch(tInst,ivec2((j%48)*5+k,j/48),0);}`, LMAX = 48 * 40;
const VSN = COMMON + VIN + LOT + `out vec3 vW,vN,vL;out vec2 vU;flat out float vM,vE;out float vA;flat out vec4 uB,uP;flat out vec2 uYr;void main(){vec4 a=lot(0),b=lot(1),c=lot(2),e=lot(4);uP=lot(3);uB=vec4(e.xyw,0.);uYr=vec2(0.,e.z);vec3 p=aPos*uS+uO;vec4 q=vec4(p,1.);vW=vec3(dot(a,q),dot(b,q),dot(c,q));vL=p;vN=vec3(dot(a.xyz,aNor),dot(b.xyz,aNor),dot(c.xyz,aNor));vU=aUV*uUK;vM=aMA.x;vA=aMA.y/255.;vE=floor(aEx*255.+.5);gl_Position=uVP*vec4(vW,1.);}`;
const FSN = FS.replace('uniform vec4 uB;uniform vec4 uP;', 'flat in vec4 uB,uP;').replace('uniform vec2 uYr;', 'flat in vec2 uYr;');
export class Structs {
  constructor() { this.list = []; this.tmp = mat(); this.tmp2 = mat(); this.t = 0; this.vis = []; this.nv = 0; this.buf = new Float32Array(LMAX * 20); this.G = [[], [], []]; }
  programs() {
    this.pr = new Prog('batiments', VS, FS); this.pn = new Prog('batiments en nombre', VSN, FSN); this.pq = new Prog('ombres en nombre', FRAME + VIN + LOT + `uniform mat4 uL;void main(){vec4 q=vec4(aPos*uS+uO,1.);gl_Position=uL*vec4(dot(lot(0),q),dot(lot(1),q),dot(lot(2),q),1.);}`, `void main(){}`); this.ps = new Prog('ombre batiments', FRAME + VIN + `uniform mat4 uM,uL;void main(){gl_Position=uL*(uM*vec4(aPos*uS+uO,1.));}`, `void main(){}`);
    this.pg = new Prog('verre', VS, COMMON + SHADOWS + `in vec3 vW,vN,vL;in vec2 vU;flat in float vM,vE;in float vA;layout(location=0) out vec4 oC;uniform vec4 uP,uB;void main(){if(uB.x<1.)discard;vec3 N=normalize(vN),V=normalize(uCam.xyz-vW);if(dot(N,V)<0.)N=-N;float nv=sat(dot(N,V));vec3 R=reflect(-V,N);float F=.05+.95*pow(1.-nv,5.);float du=uWorld2.z*.16;float sh=shadowAll(vW,N);vec3 c=skyRefl(R,.04)*F+spec(N,V,uKeyDir.xyz,.06,vec3(.05))*uKeyCol.rgb*sh+vec3(.30,.20,.13)*du*(uKeyCol.rgb*sat(dot(N,uKeyDir.xyz))*sh+ambient(N));c+=vec3(1.,.75,.42)*.05*uP.x*uMisc.x;float a=(1.-F)*(1.-du)*.90;vec3 f=applyFog(c/max(1.-a,.02),vW)*max(1.-a,.02);oC=vec4(f,a);}`);
  }
  async load(ready) {
    const [meta, c, n, r] = await Promise.all([loadModels('data/batiments.png'), image('tex/bati_c.jpg'), image('tex/bati_n.jpg'), image('tex/bati_r.jpg')]); await ready; for (const u of ['data/bati_station.png', 'data/bati_mairie.png']) try { meta.push(...await loadModels(u)); } catch (e) { console.warn('pas encore', u); }
    for (const m of meta) { const [nm, lod] = m.n.split('.'), base = nm.split('_')[0], k = KIT[base] || (KIT[base] = { parts: {}, r: 0, h: 0 }); const p = k.parts[nm] || (k.parts[nm] = { n: nm, l: [], x: m }); p.l[+lod] = m; if (!m.tier && +lod === 0) { k.h = Math.max(k.h, m.o[1] + m.s[1]); k.r = Math.max(k.r, Math.hypot(Math.abs(m.o[0]) + m.s[0], Math.abs(m.o[2]) + m.s[2])); } }
    for (const b in KIT) { const k = KIT[b]; k.parts = Object.values(k.parts); for (const p of k.parts) for (let i = 1; i < 3; i++) if (!p.l[i]) p.l[i] = p.l[i - 1]; }
    for (const [k, a] of [['station', 'spatioport'], ['mairie', 'atelier']]) if (!KIT[k]) KIT[k] = KIT[a]; // tant que le modele n'est pas la
    for (let i = 0; i < 3; i++) { const q = [1, 0, 4][i]; KIT['filon' + i] = { r: 1.2, h: 1.2, parts: [{ n: 'filon' + i, x: {}, l: [M[`roche${q}_0`], M[`roche${q}_1`], M[`roche${q}_2`]] }] }; }
    const S = 512, L = 16; this.tc = texture({ target: gl.TEXTURE_2D_ARRAY, w: S, h: S, d: L, ifmt: gl.SRGB8_ALPHA8, mips: true, wrap: gl.REPEAT, aniso: 4 }); this.tn = texture({ target: gl.TEXTURE_2D_ARRAY, w: S, h: S, d: L, ifmt: gl.RGBA8, mips: true, wrap: gl.REPEAT, aniso: 2 });
    const A = upload(c), B = upload(n), C = upload(r); bind('tP0', A); bind('tP1', B); bind('tP2', C);
    const p = new Prog('matieres batiments', FSV, `uniform sampler2D tP0,tP1,tP2;uniform int uK,uI;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy)+ivec2(uI%4,uI/4)*512;vec3 r=texture(tP2,(vec2(p)+.5)/2048.).rgb;if(uK==0)o=vec4(pow(texelFetch(tP0,p,0).rgb,vec3(2.2)),r.r);else{vec3 n=texelFetch(tP1,p,0).rgb;o=vec4(n.rg,r.g,n.b);}}`);
    for (let i = 0; i < L; i++) for (let k = 0; k < 2; k++) { const f = fbo(k ? this.tn : this.tc, i); target(f); p.use().i('uK', k).i('uI', i); fullscreen(); gl.deleteFramebuffer(f.f); } mips(this.tc); mips(this.tn); free(A); free(B); free(C); this.lc = new Float32Array(LC.flat());
  }
  add(o) { o.m = mat(); o.b = o.b ?? 1; o.pw = o.pw ?? 1; o.seed = o.seed ?? Math.random(); o.lv = o.lv ?? 1; o.ph = o.ph ?? Math.random() * 50; this.place(o); this.list.push(o); return o; }
  place(o) { const k = KIT[o.k]; if (o.basis) { const [r, u, f] = o.basis, s = o.s || 1, m = o.m; m[0] = r[0] * s; m[1] = r[1] * s; m[2] = r[2] * s; m[3] = 0; m[4] = u[0] * s; m[5] = u[1] * s; m[6] = u[2] * s; m[7] = 0; m[8] = f[0] * s; m[9] = f[1] * s; m[10] = f[2] * s; m[11] = 0; m[12] = o.x; m[13] = o.y; m[14] = o.z; m[15] = 1; } else trs(o.m, o.x, o.y, o.z, o.ry || 0, o.s || 1); o.R = (Math.hypot(k.r, k.h * .6) + 3) * (o.s || 1) * (o.lv >= 4 ? 1.9 : 1); o.cy = k.h * .5 * (o.s || 1); }
  remove(o) { const i = this.list.indexOf(o); if (i >= 0) this.list.splice(i, 1); }
  // matrice d'animation d'une piece
  anim(o, p, out) {
    const a = p.x.an; if (!a) return o.m; const t = o.ph * (p.x.sp || 1), v = p.x.pv, A = ident(this.tmp2); let ang = t, ax = 1, dy = 0, dx = 0, dz = 0;
    if (a === 'sun') ang = o.sun || 0; else if (a === 'drill') dy = -1.2 + 1.2 * Math.sin(o.ph * .45); else if (a === 'ty') { ang = 0; dz = Math.sin(o.ph * p.x.sp) * (p.x.amp || 2); } else if (a === 'fusee') { ang = 0; dy = o.fly || 0; } else if (a === 'rx') ax = 0; else if (a === 'rz') ax = 2; else if (a === 'aim') ang = o.ay || 0; else if (a === 'aimp') { const y = o.ay || 0, q = -(o.ap || 0), c = Math.cos(y), s = Math.sin(y), d = Math.cos(q), e = Math.sin(q); A[0] = c; A[1] = 0; A[2] = -s; A[4] = s * e; A[5] = d; A[6] = c * e; A[8] = s * d; A[9] = -e; A[10] = c * d; const y0 = v[1] * (1 - d) + v[2] * e, z0 = v[2] - v[1] * e - v[2] * d; A[12] = s * z0; A[13] = y0; A[14] = c * z0; return mul(out, o.m, A); }
    const c = Math.cos(ang), s = Math.sin(ang); if (ax === 1) { A[0] = c; A[2] = -s; A[8] = s; A[10] = c; } else if (ax === 0) { A[5] = c; A[6] = s; A[9] = -s; A[10] = c; } else { A[0] = c; A[1] = s; A[4] = -s; A[5] = c; }
    A[12] = v[0] - (A[0] * v[0] + A[4] * v[1] + A[8] * v[2]) + dx; A[13] = v[1] - (A[1] * v[0] + A[5] * v[1] + A[9] * v[2]) + dy; A[14] = v[2] - (A[2] * v[0] + A[6] * v[1] + A[10] * v[2]) + dz; return mul(out, o.m, A);
  }
  update(dt, sunAz) { for (const o of this.list) { o.ph += dt * (o.b >= 1 ? o.pw : 0); if (o.k === 'solaire') { o.sun = sunAz - (o.ry || 0) + Math.PI; } } }
  // o.f : part deja prise par la finesse suivante (0 : rien). Autour de chaque seuil, les deux modeles se partagent les points de l'ecran
  lod(o, cam) { const x = o.x - cam[0], z = o.z - cam[2], y = o.y + o.cy - cam[1], d = Math.max(0, Math.sqrt(x * x + z * z + y * y) - o.R * .7), R = o.R || 5, a = 34 + R * 1.6, b = 190 + R * 5; o.d = d; const l = d < a * 1.13 ? 0 : d < b * 1.10 ? 1 : 2; o.f = l < 2 ? smooth(l ? b * .92 : a * .90, l ? b * 1.10 : a * 1.13, d) : 0; return l; }
  // pieces d'un batiment dans son etat du moment (0 : pleines, 1 : vitrees) ; la liste n'est refaite que quand il change
  pieces(o) { const lb = o.lvb === undefined ? 99 : o.lvb, c = o.lv * 256 + lb * 2 + (o.noF ? 1 : 0); let z = o.pz; if (z && z.c === c && z.k === o.k && !o.skip) return z; z = o.pz = { c, k: o.k, l: [[], []], r: [], u: [] }; for (const p of KIT[o.k].parts) { const t = p.x.tier || 0, q = t === 1 ? 4 : 8; if (t && (o.lv < q || lb < q)) continue; if ((p.x.an === 'fusee' && o.noF) || p.n === 'rover_W' || (o.skip && o.skip(p))) continue; z.l[p.x.blend ? 1 : 0].push(p); } for (let i = 0; i < z.l[0].length; i++) { z.r.push(new Float32Array(20)); z.u.push(null); } return z; }
  begin(p, tint) { p.use(); bind('tM0', this.tc); bind('tM1', this.tn); p.fv3('uTint', tint); p.fv3('uLC', this.lc); p.v4('uGh', 0, 0, 0, 0); }
  one(p, o, l, blend) { const k = KIT[o.k]; p.v4('uB', o.b, o.hi || 0, 0, 0); p.v4('uP', o.b >= 1 ? (o.pw > 0 ? 1 : .05) : 0, o.wear || 0, o.ore || 0, o.seed); p.v2('uYr', 0, k.h + .3); for (const q of this.pieces(o).l[blend ? 1 : 0]) { const m = q.l[l]; p.m4('uM', this.anim(o, q, this.tmp)); p.v3('uS', m.s).v3('uO', m.o).f('uUK', 1 / m.k); gl.bindVertexArray(plainVao(m)); gl.drawElements(gl.TRIANGLES, m.ni, gl.UNSIGNED_SHORT, 0); } }
  // une fois par image : range par modele chaque piece visible (G[0]) et chaque piece qui porte une ombre dans l'une des deux cartes (G[1], G[2]). Rien n'est cree en route : la memoire ne se remplit pas
  met(g, m, r) { const L = m.li || (m.li = [null, null, null]); let l = L[g]; if (!l) this.G[g].push(l = L[g] = { m, a: [], k: 0, b: 0, n: 0 }); l.a[l.k++] = r; }
  prepare(cam, pl, sh) {
    if (!this.ti) this.ti = texture({ w: 240, h: 40, ifmt: gl.RGBA32F, min: gl.NEAREST, mag: gl.NEAREST }); const G = this.G, B = this.buf, V = this.vis; for (let g = 0; g < 3; g++) for (let i = 0; i < G[g].length; i++) G[g][i].k = 0; let nv = 0;
    for (let i = 0; i < this.list.length; i++) { const o = this.list[i]; if (o.hide) continue; const l = this.lod(o, cam), v = o.d <= (o.far || 5000) && ballIn(pl, o.x, o.y + o.cy, o.z, o.R + 4); if (v) { o.vl = l; let j = nv++; while (j > 0 && V[j - 1].d > o.d) { V[j] = V[j - 1]; j--; } V[j] = o; }
      let d0 = 0, d1 = 0, c0 = false, c1 = false; if (!o.noSh) { let x = o.x - sh[0][0], z = o.z - sh[0][1]; d0 = Math.sqrt(x * x + z * z); c0 = d0 <= sh[0][2] * 1.5 + o.R + 30; x = o.x - sh[1][0]; z = o.z - sh[1][1]; d1 = Math.sqrt(x * x + z * z); c1 = d1 <= sh[1][2] * 1.5 + o.R + 30; } if (!v && !c0 && !c1) continue;
      const H = KIT[o.k].h, pw = o.b >= 1 ? (o.pw > 0 ? 1 : .05) : 0, z = this.pieces(o), P = z.l[0]; for (let i = 0; i < P.length; i++) { const q = P[i], M = this.anim(o, q, this.tmp), r = z.r[i]; r[0] = M[0]; r[1] = M[4]; r[2] = M[8]; r[3] = M[12]; r[4] = M[1]; r[5] = M[5]; r[6] = M[9]; r[7] = M[13]; r[8] = M[2]; r[9] = M[6]; r[10] = M[10]; r[11] = M[14]; r[12] = pw; r[13] = o.wear || 0; r[14] = o.ore || 0; r[15] = o.seed; r[16] = o.b; r[17] = o.hi || 0; r[18] = H + .3; r[19] = 0;
        if (v) { this.met(0, q.l[l], r); if (o.f > .004 && q.l[l] !== q.l[l + 1]) { const u = z.u[i] || (z.u[i] = new Float32Array(20)); u.set(r); r[19] = 1 + o.f; u[19] = 2 + o.f; this.met(0, q.l[l + 1], u); } } for (let c = 0; c < 2; c++) if (c ? c1 : c0) { const m = q.l[(c ? d1 : d0) < 40 ? 0 : 1]; if (o.b >= 1 || m.o[1] - m.s[1] <= H * o.b) this.met(c + 1, m, r); } } }
    this.nv = nv; for (let i = nv; i < V.length; i++) V[i] = null; let n = 0; for (let g = 0; g < 3; g++) for (let i = 0; i < G[g].length; i++) { const l = G[g][i]; l.b = n; for (let k = 0; k < l.k && n < LMAX; k++) B.set(l.a[k], n++ * 20); l.n = n - l.b; } if (n) { bind('tInst', this.ti); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 240, Math.ceil(n / 48), gl.RGBA, gl.FLOAT, B); }
  }
  lots(p, L, m) { for (let i = m === 1 ? 1 : 0, e = m === undefined ? 1 : 2; i < L.length; i += e) { const l = L[i], m = l.m; if (!l.n || !l.k) continue; p.i('uBase', l.b).v3('uS', m.s).v3('uO', m.o).f('uUK', 1 / m.k); gl.bindVertexArray(plainVao(m)); gl.drawElementsInstanced(gl.TRIANGLES, m.ni, gl.UNSIGNED_SHORT, 0, l.n); } }
  draw(tint) { if (!this.nv) return; bind('tInst', this.ti); this.begin(this.pn, tint); this.lots(this.pn, this.G[0]); }
  glass() { let on = false; for (let i = this.nv; i--;) { const o = this.vis[i]; if (!this.pieces(o).l[1].length) continue; if (!on) { on = true; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); this.pg.use(); } this.one(this.pg, o, o.vl, true); } if (on) { gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); } }
  ghost(o, col, tint) { this.begin(this.pr, tint); this.pr.v4('uGh', col[0], col[1], col[2], 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); this.one(this.pr, o, 1, false); gl.depthMask(true); gl.disable(gl.BLEND); this.pr.v4('uGh', 0, 0, 0, 0); }
  shadow(L, c, m) { const p = this.pq.use(); bind('tInst', this.ti); p.m4('uL', L); this.lots(p, this.G[c + 1], m); } // m : une moitie des modeles seulement
}
export class Shadows {
  constructor(size = 2048) { this.s = size; this.t = texture({ target: gl.TEXTURE_2D_ARRAY, w: size, h: size, d: 3, ifmt: gl.DEPTH_COMPONENT24, min: gl.LINEAR, mag: gl.LINEAR, compare: true }); this.f = [0, 1, 2].map(i => fbo(null, undefined, this.t, i)); this.R = [19, 72]; this.max = 96; this.v = mat(); this.p = mat(); this.m = [mat(), mat()]; this.lo = 1; this.C = null; bind('tShadow', this.t); this.k = 0; }
  ou(env) { const fl = Math.hypot(env.fwd[0], env.fwd[2]) || 1; return this.R.map((R, c) => { const o = R * (c ? .62 : .55); return [env.pos[0] + env.fwd[0] / fl * o, env.pos[2] + env.fwd[2] / fl * o, R]; }); }
  render(env, fn, both) {
    const d = env.keyDir, up = Math.abs(d[1]) > .95 ? [0, 0, 1] : [0, 1, 0]; const b = d, rx = [up[1] * b[2] - up[2] * b[1], up[2] * b[0] - up[0] * b[2], up[0] * b[1] - up[1] * b[0]], l = Math.hypot(...rx), r = rx.map(x => x / l), u = [b[1] * r[2] - b[2] * r[1], b[2] * r[0] - b[0] * r[2], b[0] * r[1] - b[1] * r[0]];
    this.k++; gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); gl.disable(gl.CULL_FACE); const re = 3 - this.lo;
    if (this.C && !both && !(this.k % 2)) { target(this.f[re]); fn(this.m[1], 1, this.C, this.R[1], 1); env.sh.m.set(this.m[1], 16); this.lo = re; this.C = null; } // seconde moitie de la grande carte : elle entre en service
    for (let c = 0; c < 2; c++) {
      if (c === 1 && !both && !(this.k % 2)) continue; // premiere moitie : une image sur deux, dans la couche de reserve
      const R = this.R[c], fl = Math.hypot(env.fwd[0], env.fwd[2]) || 1, off = R * (c ? .62 : .55), C = [env.pos[0] + env.fwd[0] / fl * off, env.pos[1] - 1, env.pos[2] + env.fwd[2] / fl * off], tx = 2 * R / this.s; const q = v => Math.round(v / tx) * tx; const cx = q(C[0] * r[0] + C[1] * r[1] + C[2] * r[2]), cy = q(C[0] * u[0] + C[1] * u[1] + C[2] * u[2]), cz = C[0] * b[0] + C[1] * b[1] + C[2] * b[2];
      const V = this.v; V[0] = r[0]; V[4] = r[1]; V[8] = r[2]; V[12] = -cx; V[1] = u[0]; V[5] = u[1]; V[9] = u[2]; V[13] = -cy; V[2] = b[0]; V[6] = b[1]; V[10] = b[2]; V[14] = -cz; V[3] = V[7] = V[11] = 0; V[15] = 1; const P = this.p; P.fill(0); P[0] = 1 / R; P[5] = 1 / R; P[10] = -1 / 170; P[15] = 1; mul(this.m[c], P, V);
      target(this.f[c ? re : 0]); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); if (c && !both) { fn(this.m[1], 1, C, R, 0); this.C = C; continue; } fn(this.m[c], c, C, R); env.sh.m.set(this.m[c], c * 16); if (c) { this.lo = re; this.C = null; }
    }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.CULL_FACE); env.sh.p = [2 * this.R[0] / this.s, 2 * this.R[1] / this.s * (this.lo === 1 ? 1 : -1), this.max, 0];
  }
}
