// Relief fin du sol et des parois : motifs calcules une fois au chargement, partages par la carte graphique et le processeur
import { gl, Prog, texture, fbo, target, fullscreen, FSV, mips, bind } from './gl.js?v=3d820b77';
import { clamp, smooth } from './math.js?v=3d820b77';
export const TILE = 64, WIDE = 410, DS = 1024, CS = 256, WS = 512;
export const AMP = [.13, .40, .13, .34], AMW = [.35, .42, .55, 1.05]; // metres : pierres, dalles, rides, bosses (fin puis large)
const CAR = 28; // metres par motif de paroi
export const det = { a: null, w: null };
const v4 = a => `vec4(${a.map(x => x.toFixed(3)).join()})`;
export const DETAIL = `
uniform highp sampler2DArray tDet;uniform sampler2D tDW;
const vec4 AMP=${v4(AMP)},AMW=${v4(AMW)};
vec2 wideUV(vec2 p){return vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y)/${WIDE.toFixed(1)}+.23;}
vec4 detW(vec2 p){return textureLod(tDW,(p+2048.)/4096.,0.);}
float microN(vec2 p){return (textureLod(tNoise,p/41.,0.).r-.5)*.34+(textureLod(tNoise,p/11.3+.31,0.).r-.5)*.20;}
float microA(vec2 p,vec4 w){return dot(w*AMP,textureLod(tDet,vec3(p/${TILE.toFixed(1)},0.),2.)-vec4(.12,.35,.40,.5));}
float microB(vec2 p,vec4 w){return dot(w*AMW,textureLod(tDet,vec3(wideUV(p),0.),2.)-vec4(.12,.35,.40,.5));}
float micro(vec2 p){vec4 w=detW(p);return microN(p)+microA(p,w)+microB(p,w);}
`;
const GEN = `in vec2 vUv;out vec4 o;uniform sampler2D tNoise;uniform int uK;
vec4 H4(vec2 p){vec4 q=fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099));q+=dot(q,q.wzxy+33.33);return fract((q.xxyz+q.yzzw)*q.zywx);}
vec4 ch(vec2 c,float P,float s){return H4(mod(c,P)+s*17.31+3.7);}
float N(vec2 u,int c){return texture(tNoise,u)[c];}
vec4 voro(vec2 x,float P,float s,out vec2 id){vec2 n=floor(x),f=fract(x),mg,mr;float md=8.;
 for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(i,j),r=g+ch(n+g,P,s).xy*.8+.1-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
 float me=8.;for(int j=-2;j<3;j++)for(int i=-2;i<3;i++){vec2 g=mg+vec2(i,j),r=g+ch(n+g,P,s).xy*.8+.1-f;vec2 q=r-mr;if(dot(q,q)>1e-5)me=min(me,dot(.5*(mr+r),normalize(q)));}id=mod(n+mg,P);return vec4(me,mr,md);}
// pierres anguleuses a moitie enterrees
float stones(vec2 u,float P,float s,float pr,float rm){vec2 x=u*P,n=floor(x),f=fract(x);float h=0.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(i,j);vec4 k=ch(n+g,P,s),k2=ch(n+g,P,s+5.);if(k.z>pr)continue;vec2 p=f-g-(k.xy*.6+.2);float r=rm*(.35+.65*k.w*k.w);float a=k2.x*6.283;p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;p.y*=1.+.9*k2.y;
  float d=length(p)/r;for(int q=0;q<4;q++){float b=k2.z*6.283+float(q)*1.72+k2.w*float(q);d=max(d,dot(p,vec2(cos(b),sin(b)))/(r*(.62+.25*fract(k2.w*7.3+float(q)*.37))));}
  float t=1.-d;if(t>0.){float top=min(1.,t*3.2)*(.78+.45*dot(p/r,k2.zw-.5));h=max(h,top*r/rm*(.55+.45*k2.y));}}return h;}
float crat(vec2 u,float P,float s,float pr){vec2 x=u*P,n=floor(x),f=fract(x);float h=0.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(i,j);vec4 k=ch(n+g,P,s);if(k.z>pr)continue;vec2 p=f-g-(k.xy*.5+.25);float r=.12+.24*k.w*k.w;float q=length(p)/r;h+=(q<1.?-(1.-q*q)*.62:0.)*r*3.2+exp(-pow((q-1.02)/.22,2.))*r*1.05;}return h;}
void main(){vec2 u=vUv;vec4 c;
 if(uK==0){
  vec2 wr=vec2(N(u*3.,0),N(u*3.+.37,0))-.5,w2=vec2(N(u*9.,1),N(u*9.+.51,1))-.5;float fi=N(u*8.,1);
  float cz=.35+.65*smoothstep(.40,.62,N(u*3.+.6,2));float st=max(max(stones(u,42.,1.,.16*cz,.40)*1.,stones(u,96.,2.,.50*cz,.42)*.62),stones(u,196.,3.,.62*cz,.44)*.36);c.r=st*(.88+.24*fi);
  vec2 id;vec4 v=voro(u*20.+wr*1.5+w2*.35,20.,7.,id);vec4 k=H4(id*3.1+9.);float ba=k.x<.16?.10:.42+.40*k.y;ba+=dot(v.yz,k.zw-.5)*.42;ba=mix(ba,(floor(ba*7.)+smoothstep(.55,.95,fract(ba*7.)))/7.,.65);
  vec2 i2;vec4 v2=voro(u*62.+w2*1.1,62.,8.,i2);float sub=mix(1.,smoothstep(.0,.11,v2.x)*.75+.25,step(k.w,.62)*.55);
  float e=smoothstep(.012,.075,v.x)*(.80+.20*smoothstep(.06,.24,v.x));c.g=clamp(ba*e*sub+(fi-.5)*.10*e,0.,1.);
  float ph=u.y*27.+(wr.x)*3.4+w2.x*.55,fr=fract(ph);float rp=fr<.70?pow(fr/.70,1.35):pow(1.-(fr-.70)/.30,.85);float am=smoothstep(.22,.55,N(u*4.+.2,3));float p2=u.y*88.+u.x*12.+wr.y*5.+w2.y*1.8,f2=fract(p2);float r2=f2<.68?f2/.68:1.-(f2-.68)/.32;c.b=clamp(rp*.74*am+.18*(1.-am)+r2*.20*(1.-rp*.6),0.,1.);
  float md=(N(u*2.,0)-.5)*.55+(N(u*5.+.3,3)-.5)*.28;c.a=clamp(.5+md+crat(u,7.,4.,.55)*.42+crat(u,18.,6.,.42)*.22+(fi-.5)*.05,0.,1.);
 }else{ // paroi : bancs horizontaux, joints verticaux, feuillets
  vec2 wr=vec2(N(u*vec2(3.,2.),0),N(u*vec2(2.,3.)+.37,0))-.5,w2=vec2(N(u*9.,1),N(u*9.+.51,1))-.5;float fi=N(u*vec2(7.,11.),1);
  float y=u.y*11.+wr.x*.9+w2.x*.16,n=floor(y),f=fract(y);vec4 a=H4(vec2(mod(n,11.),3.)),b=H4(vec2(mod(n+1.,11.),3.));float jt=.16+.6*a.w;float up=step(jt,f);float rw=mod(n+up,11.);vec4 R=H4(vec2(rw,8.));float ed=up>0.?min(f-jt,1.+.16+.6*b.w-f):min(jt-f,f+1.-(.16+.6*H4(vec2(mod(n-1.,11.),3.)).w));
  float W=4.+floor(R.y*7.);float x=u.x*W+R.z*W+w2.y*.35+wr.y*.4,m=floor(x),g=fract(x);vec4 B=H4(vec2(mod(m,W)+40.,rw));float ju=.5+.32*(B.w-.5);float ex=abs(g-.5)*-1.+.5;float jo=mix(1.,smoothstep(.0,.045,ex/(1.+.6*W/7.)),step(B.x,.75));
  float h=.30+.42*R.x+.26*(B.y-.5)+(f-.5)*.10;h*=mix(.55,1.,smoothstep(.0,.10,ed))*mix(.72,1.,jo);
  float s=u.y*74.+wr.x*5.+w2.x*1.6,sf=fract(s);float fe=(smoothstep(0.,.25,sf)-smoothstep(.55,1.,sf))*(.4+.6*H4(vec2(mod(floor(s),74.),5.)).x);
  vec2 id;vec4 v=voro(u*vec2(16.,24.)+w2*.9,16.,21.,id);c.r=clamp(h+fe*.10+(fi-.5)*.16,0.,1.);c.g=clamp(fe,0.,1.);c.b=clamp(R.x*.6+B.y*.4,0.,1.);c.a=clamp((h+fe*.10)*mix(.6,1.,smoothstep(0.,.12,v.x))+(fi-.5)*.12,0.,1.);
 }
 float dt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;o=c+dt/255.;}`;
export const CLIFF = CAR;
export function makeDetail(T, rnd) { // T : masques cote processeur ; rnd : bruit cote processeur
  const t = det.tex = texture({ target: gl.TEXTURE_2D_ARRAY, w: DS, h: DS, d: 2, ifmt: gl.RGBA8, mips: true, wrap: gl.REPEAT, aniso: 4 }), p = new Prog('relief fin', FSV, GEN); p.use(); bind('tNoise', T.noiseTex);
  for (let k = 0; k < 2; k++) { const f = fbo(t, k); target(f); p.use().i('uK', k); fullscreen(); gl.deleteFramebuffer(f.f); } mips(t);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t.t, 2, 0); det.a = new Uint8Array(CS * CS * 4); gl.readPixels(0, 0, CS, CS, gl.RGBA, gl.UNSIGNED_BYTE, det.a); gl.deleteFramebuffer(f);
  // poids par endroit : pierres, dalles, rides, bosses
  const W = det.w = new Uint8Array(WS * WS * 4), A = T.maskA, B = T.maskB, q = 4096 / WS; for (let j = 0, k = 0; j < WS; j++) for (let i = 0; i < WS; i++, k += 4) {
    const x = (i + .5) * q - 2048, z = (j + .5) * q - 2048, ia = Math.floor((j + .5) / WS * A.s) * A.s + Math.floor((i + .5) / WS * A.s), ib = Math.floor((j + .5) / WS * B.s) * B.s + Math.floor((i + .5) / WS * B.s);
    const rock = A.a[1][ia] / 255, sd = A.a[3][ia] / 255 * 40 - 8, ice = B.a[0][ib] / 255, dune = B.a[3][ib] / 255, n = rnd(1, x / 337 + .2, z / 337 + .2), n2 = rnd(2, x / 337 + .2, z / 337 + .2), n3 = rnd(0, x / 700 + .4, z / 700 + .1);
    const riv = smooth(5, 14, sd), dry = (1 - dune) * (1 - ice), near = .45 + .55 * smooth(60, 190, Math.hypot(x + 120, z - 420)), edge = smooth(2046, 1960, Math.max(Math.abs(x), Math.abs(z)));
    const slab = smooth(.20, .62, rock + (n3 - .5) * .9) * dry, rip = Math.max(dune, smooth(.52, .72, n2) * .8 * (1 - slab) * (1 - ice)), sto = clamp(.22 + smooth(.46, .66, n) * .75 + rock * .3) * dry * (1 - rip * .7), mnd = (1 - dune * .8) * (1 - ice * .7);
    W[k] = 255 * sto * riv * (.6 + .4 * near) * edge; W[k + 1] = 255 * slab * riv * edge * near; W[k + 2] = 255 * rip * riv * edge; W[k + 3] = 255 * mnd * riv * near * edge;
  }
  det.wt = texture({ w: WS, h: WS, ifmt: gl.RGBA8, fmt: gl.RGBA, type: gl.UNSIGNED_BYTE, data: W }); bind('tDet', t); bind('tDW', det.wt);
}
// memes calculs que microA et microB
const w4 = new Float32Array(4), d4 = new Float32Array(4);
function bil(a, S, u, v, wrap, o) { u = u * S - .5; v = v * S - .5; let i = Math.floor(u), j = Math.floor(v); const p = u - i, q = v - j; let i1 = i + 1, j1 = j + 1; if (wrap) { const m = S - 1; i &= m; j &= m; i1 &= m; j1 &= m; } else { const m = S - 1; i = clamp(i, 0, m); j = clamp(j, 0, m); i1 = clamp(i1, 0, m); j1 = clamp(j1, 0, m); }
  const a0 = (j * S + i) * 4, b0 = (j * S + i1) * 4, c0 = (j1 * S + i) * 4, e0 = (j1 * S + i1) * 4, A = (1 - p) * (1 - q) / 255, B = p * (1 - q) / 255, C = (1 - p) * q / 255, D = p * q / 255; for (let k = 0; k < 4; k++) o[k] = a[a0 + k] * A + a[b0 + k] * B + a[c0 + k] * C + a[e0 + k] * D; return o; }
export function microDetail(x, z) {
  if (!det.a) return 0; bil(det.w, WS, (x + 2048) / 4096, (z + 2048) / 4096, 0, w4); let s = 0; const M = [.12, .35, .40, .5];
  bil(det.a, CS, x / TILE, z / TILE, 1, d4); for (let k = 0; k < 4; k++) s += w4[k] * AMP[k] * (d4[k] - M[k]);
  bil(det.a, CS, (.8 * x - .6 * z) / WIDE + .23, (.6 * x + .8 * z) / WIDE + .23, 1, d4); for (let k = 0; k < 4; k++) s += w4[k] * AMW[k] * (d4[k] - M[k]); return s;
}
