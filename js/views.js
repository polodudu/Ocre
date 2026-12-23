// Vue orbitale (la planete entiere) et carte du terrain, dessinees par la carte graphique
import { gl, Prog, FSV, target, bind } from './gl.js?v=8e786680';
import { COMMON } from './glsl.js?v=8e786680';
import { clamp, lerp, smooth, norm, mix3, TAU } from './math.js?v=8e786680';
import { LAT, DEC } from './env.js?v=8e786680';
import { SANS } from './monde.js?v=8e786680';
export class Views {
  pal = SANS; du = [.80, .46, .24];
  programs() {
    this.pp = new Prog('planete', FSV, `#define PI 3.14159265
in vec2 vUv;out vec4 o;uniform sampler2D tNoise;uniform vec4 uC;uniform vec4 uS;uniform vec4 uG;uniform vec4 uH;uniform vec3 uSun;uniform vec4 uB;uniform vec3 uPal,uDu;uniform vec4 uPt;uniform float uT,uAsp;
float n3(vec3 p,vec3 w,float k,int c){vec3 q=p*k;return texture(tNoise,q.yz+.13)[c]*w.x+texture(tNoise,q.zx+.47)[c]*w.y+texture(tNoise,q.xy+.71)[c]*w.z;}
float hgt(vec3 p,vec3 w){float a=n3(p,w,.23,0),b=n3(p,w,.61,2),c=n3(p,w,1.55,2),d=n3(p,w,4.1,0);return a*.56+b*.20+c*.13+d*.11;}
vec3 aces(vec3 v){v*=.9;return clamp((v*(2.51*v+.03))/(v*(2.43*v+.59)+.14),0.,1.);}
vec2 sph(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(-1.);h=sqrt(h);return vec2(-b-h,-b+h);}
float ringD(vec3 q){float R=length(q.xz);if(R<1.36||R>2.28)return 0.;float x=(R-1.36)/.92;float n1=texture(tNoise,vec2(x*.83,.13)).r,n2=texture(tNoise,vec2(x*4.1,.57)).g,n3_=texture(tNoise,vec2(x*17.,.83)).g;float den=smoothstep(.30,.62,n1*.75+n2*.35)*(.45+.75*n3_);return den*smoothstep(0.,.05,x)*smoothstep(1.,.9,x)*(1.-.92*smoothstep(.022,.008,abs(x-.47)))*(1.-.8*smoothstep(.014,.004,abs(x-.71)));}
void main(){vec2 s=(vUv*2.-1.)*vec2(uAsp,1.)-uC.xy;vec3 ro=vec3(0.,0.,uC.z),rd=normalize(vec3(s*uC.w,-1.));float tl=uS.x,ct=cos(tl),st=sin(tl);mat3 T=mat3(1.,0.,0.,0.,ct,st,0.,-st,ct);float rl=.36,cr=cos(rl),sr=sin(rl);T=T*mat3(cr,sr,0.,-sr,cr,0.,0.,0.,1.);ro=ro*T;rd=rd*T;vec3 L=normalize(uSun*T);
 float mk=0.;vec3 c=vec3(0.);{float k=uS.z,cs=cos(k),sn=sin(k);vec3 q=vec3(cs*rd.x+sn*rd.z,rd.y,cs*rd.z-sn*rd.x)*170.;vec3 i=floor(q),f=fract(q)-.5;float h=fract(sin(dot(i,vec3(12.99,78.23,37.72)))*43758.55);c+=step(.9965,h)*smoothstep(.22,.0,length(f))*(.4+1.6*fract(h*917.))*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),fract(h*331.));c+=vec3(.5,.55,.8)*.02*pow(texture(tNoise,rd.xy*.7+rd.z).r,3.);}
 float p=uG.x,t=uG.y,w=uG.z,v=uH.x,dust=uH.y;vec2 hit=sph(ro,rd,1.);float tr=-ro.y/rd.y;vec3 atm=mix(uDu*.55,vec3(.22,.46,1.),smoothstep(.12,.7,w)*smoothstep(.1,.6,p)*.9+.02);float dens=mix(.25,1.,smoothstep(0.,.8,p));
 vec3 rq=ro+rd*tr;float rd_=tr>0.?ringD(rq):0.;float rs=0.;if(rd_>0.){float b=dot(rq,L);rs=(b<0.&&length(rq-b*L)<1.)?.03:1.;}
 vec3 rc=mix(vec3(1.,.86,.70),vec3(.76,.84,.98),texture(tNoise,vec2(length(rq.xz)*3.,.57)).g)*rs*.42;
 if(hit.x>0.){vec3 P=ro+rd*hit.x;float a=uT,ca=cos(a),sa=sin(a);mat3 R=mat3(ca,0.,-sa,0.,1.,0.,sa,0.,ca);vec3 q=R*P;vec3 W=pow(abs(q),vec3(4.));W/=W.x+W.y+W.z;float h=hgt(q,W);vec3 e=vec3(.004,0.,0.);vec3 tx=normalize(cross(vec3(0.,1.,0.),q)),ty=cross(q,tx);vec3 q1=normalize(q+tx*.006),q2=normalize(q+ty*.006);float dx=hgt(q1,W)-h,dy=hgt(q2,W)-h;
  float sea=mix(-.1,.505,smoothstep(.10,.95,w));sea=w<.1?-1.:mix(.36,.53,clamp((w-.1)/.85,0.,1.));bool wa=h<sea;vec3 Nl=wa?q:normalize(q-(tx*dx+ty*dy)*(15.));vec3 N=transpose(R)*Nl;float lat=abs(q.y);float m=n3(q,W,.9,1),m2=n3(q,W,2.7,3);
  vec3 g=mix(vec3(.33,.13,.055),vec3(.47,.245,.115),smoothstep(.35,.65,m));g=mix(g,vec3(.13,.075,.055),smoothstep(.56,.70,m2)*.7);g=mix(g,vec3(.52,.36,.23),smoothstep(.40,.33,h)*.6);g=mix(g,g*vec3(.78,.92,1.),smoothstep(.3,.8,w)*.5);
  g=mix(g*uPal,dot(g,vec3(.3,.6,.1))*uPt.rgb,uPt.a);float gr=smoothstep(1.02-v*.95,1.18-v*.95,(1.-lat*.75)*.62+(.62-h)*.75+m*.35)*step(.02,v);g=mix(g,mix(vec3(.16,.19,.05),vec3(.045,.115,.028),smoothstep(.3,.8,v+m2*.3-.1)),gr*.92);
  float ice=smoothstep(mix(.80,.90,t),mix(.85,.95,t),lat+(m-.5)*.16+(h-.5)*.22);float sn=smoothstep(.60,.68,h+(lat-.5)*.18)*smoothstep(.2,.6,w);g=mix(g,vec3(.74,.80,.86),max(ice,sn));
  if(wa){float dp=(sea-h)*7.;g=mix(vec3(.055,.24,.26),vec3(.010,.045,.105),sat_(dp));float fz=smoothstep(mix(.35,.95,smoothstep(.24,.6,t)),mix(.45,1.02,smoothstep(.24,.6,t)),lat+(m-.5)*.2);g=mix(g,vec3(.62,.72,.80),fz);}
  float nl=max(dot(N,L),0.),nv=max(dot(P,-rd),0.);float sh=1.;{float k=-P.y/L.y;if(k>0.){sh=1.-ringD(P+L*k)*.75;}}
  vec3 cl=vec3(0.);float cv=uH.z;vec3 qc=normalize(R*P);float ck=uT*.13+uS.w;mat3 Rc=mat3(cos(ck),0.,-sin(ck),0.,1.,0.,sin(ck),0.,cos(ck));qc=Rc*qc;vec3 Wc=pow(abs(qc),vec3(4.));Wc/=Wc.x+Wc.y+Wc.z;vec3 wq=qc+(vec3(n3(qc,Wc,.5,0),n3(qc,Wc,.7,1),n3(qc,Wc,.6,3))-.5)*.35;float cn=n3(wq,Wc,.55,3)*.55+n3(wq,Wc,1.7,2)*.28+n3(wq,Wc,5.,0)*.17;float ca2=smoothstep(.80-cv*.25,.95-cv*.25,cn);
  vec3 col=g*(nl*2.0*sh*(1.-ca2*.55)+.006+.012*dens*atm);if(wa){vec3 H=normalize(L-rd);col+=vec3(1.,.9,.75)*pow(max(dot(P,H),0.),90.)*1.3*nl*sh;}
  float pl=max(dot(P,L),0.);col=mix(col,vec3(.92,.93,.95)*mix(vec3(1.),vec3(.95,.72,.5),dust*.8)*(pl*1.25*sh+.008),ca2*.92);
  float rim=pow(1.-nv,2.6);col=mix(col,atm*(pl*1.35+.012)*1.1,clamp(rim*dens*1.25+.10*dens+dust*.12,0.,.94));c=col;if(uB.w>0.){float d=acos(clamp(dot(q,uB.xyz),-1.,1.)),f=fract(uB.w);mk=smoothstep(.034,.026,d)+smoothstep(.010,.0,abs(d-.034-f*.11))*(1.-f)*.8;}}
 else{float b=length(cross(ro,rd));float h=(b-1.);float a=exp(-h*mix(95.,34.,dens))*dens;vec3 P=normalize(ro+rd*max(0.,-dot(ro,rd)));float pl=smoothstep(-.25,.6,dot(P,L));if(dot(ro,rd)<0.)c=c*(1.-a*.8)+atm*a*pl*1.5;}
 if(rd_>0.&&(hit.x<0.||tr<hit.x))c=mix(c,rc,clamp(rd_*1.1,0.,.93));
 c=aces(c*uS.y);c=pow(c,vec3(1./2.2));c=mix(c,vec3(1.,.60,.28),clamp(mk,0.,1.));float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;o=vec4(c+g*.012,1.);}`.replace('void main(){vec2 s=', 'float sat_(float x){return clamp(x,0.,1.);}\nvoid main(){vec2 s='));
    // le systeme vu de dessus : l'etoile au bord, les orbites en arcs, chaque monde eclaire depuis elle. Tout est en pixels, y vers le bas
    this.py = new Prog('systeme', FSV, `in vec2 vUv;out vec4 o;uniform sampler2D tNoise;uniform vec4 uS;uniform vec4 uV;uniform vec4 uO[9];uniform vec4 uP[16];uniform vec4 uQ[16];uniform vec4 uR[16];uniform vec4 uL[8];uniform vec4 uM[8];uniform int uN,uNL;
float n3(vec3 p,vec3 w,float k,int c){vec3 q=p*k;return texture(tNoise,q.yz+.13)[c]*w.x+texture(tNoise,q.zx+.47)[c]*w.y+texture(tNoise,q.xy+.71)[c]*w.z;}
float h1(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}
void main(){vec2 p=vec2(vUv.x,1.-vUv.y)*uV.xy;float px=uV.w,tm=uV.z;vec2 e=p-uS.xy;float d=length(e);
 vec3 c=vec3(.010,.011,.020)+vec3(.05,.035,.06)*pow(texture(tNoise,p/px/900.+.3).a,3.)*1.6+vec3(.02,.05,.08)*pow(texture(tNoise,p/px/1300.+.7).b,4.)*1.4;
 for(int k=0;k<2;k++){vec2 g=p/px/(k==0?13.:29.);vec2 i=floor(g),f=fract(g)-.5;float h=h1(i+float(k)*31.);if(h>.90)c+=smoothstep(k==0?.13:.10,.0,length(f-(vec2(h1(i+3.),h1(i+7.))-.5)*.7))*(.2+.9*h1(i+9.))*mix(vec3(1.,.82,.66),vec3(.72,.86,1.),h1(i+5.))*(.75+.25*sin(tm*1.3+h*60.));}
 float a=atan(e.y,e.x);c+=vec3(1.,.55,.22)*(.20*exp(-(d-uS.z)/(px*95.))+.055*exp(-(d-uS.z)/(px*360.)));
 for(int i=0;i<9;i++){float w=abs(d-uO[i].x);c+=mix(vec3(.55,.50,.46),vec3(1.,.55,.24),uO[i].y)*(smoothstep(px*(.9+uO[i].y*.5),0.,w)*(.17+.45*uO[i].y)+exp(-w/(px*7.))*.03*uO[i].y);}
 if(d<uS.z){float m=sqrt(max(0.,1.-d*d/(uS.z*uS.z)));vec3 q=vec3(e/uS.z,m);float n=texture(tNoise,q.xy*.55/(m+.6)+tm*.004).b*.6+texture(tNoise,q.xy*1.7/(m+.6)-tm*.006).r*.4;c=mix(vec3(1.,.36,.08),vec3(1.,.90,.62),pow(m,.55)*(.55+.75*n))*1.25;}else c+=vec3(1.,.62,.28)*exp(-(d-uS.z)/(px*13.))*(.75+.25*sin(a*9.+tm*.5));
 for(int i=0;i<uNL;i++){vec2 A=uL[i].xy,B=uL[i].zw,v=B-A;float L=length(v),t=clamp(dot(p-A,v)/(L*L),0.,1.);float w=distance(p,A+v*t);vec3 k=uM[i].y>1.5?vec3(1.,.22,.12):uM[i].y>.5?vec3(.4,.9,1.):vec3(1.,.66,.30);c+=k*smoothstep(px*1.3,0.,w)*(.18+.55*step(.5,fract(t*L/px/11.-tm*.9*(uM[i].z>.5?-1.:1.))));float hd=distance(p,A+v*uM[i].x);c+=k*(exp(-hd/(px*4.2))*1.7+smoothstep(px*4.,px*2.6,hd)*1.2);}
 for(int i=0;i<uN;i++){vec2 q=p-uP[i].xy;float r=uP[i].z,l=length(q);if(l>r*2.4)continue;vec2 sd=normalize(uS.xy-uP[i].xy);vec3 S=normalize(vec3(sd,.42));vec4 G=uQ[i],F=uR[i];vec3 at=mix(vec3(G.rgb*1.6),vec3(.32,.58,1.),smoothstep(.1,.6,G.w));
  if(uR[i].w>.5){float ph=fract(tm*.5);c+=vec3(1.,.62,.28)*(smoothstep(px*1.4,0.,abs(l-r*1.42))*.9+smoothstep(px*2.,0.,abs(l-r*(1.42+.6*ph)))*(1.-ph)*.6);}
  if(l<r){vec3 n=vec3(q/r,sqrt(1.-l*l/(r*r)));float s=tm*.05+uP[i].w,cs=cos(s),sn=sin(s);vec3 m=vec3(n.x,-n.y,n.z);m.xy=mat2(.92,-.39,.39,.92)*m.xy;m=vec3(cs*m.x+sn*m.z,m.y,cs*m.z-sn*m.x);vec3 w=pow(abs(m),vec3(4.));w/=w.x+w.y+w.z;vec3 ms=m+uP[i].w;float h=n3(ms,w,.26,0)*.5+n3(ms,w,.7,2)*.3+n3(ms,w,1.9,2)*.2;vec3 g=G.rgb*(.45+1.15*h)*mix(1.,.55,smoothstep(.55,.72,n3(ms,w,1.1,3)));
   float sea=mix(.30,.54,G.w);if(G.w>.08&&h<sea)g=mix(vec3(.05,.22,.27),vec3(.012,.05,.12),clamp((sea-h)*8.,0.,1.));else g=mix(g,vec3(.05,.12,.03),smoothstep(.1,.6,F.x)*smoothstep(.95,.35,abs(m.y)+h*.3));g=mix(g,vec3(.78,.84,.90),smoothstep(F.z,F.z+.09,abs(m.y)+(h-.5)*.35));
   float nl=dot(n,S),li=smoothstep(-.06,.9,nl);float cl=smoothstep(.62,.78,n3(ms+tm*.004,w,.55,3)*.6+n3(ms,w,1.6,2)*.4)*F.y;vec3 k=mix(g,vec3(.9),cl*.85)*(li*2.5+.018);float fr=pow(1.-n.z,2.6);k+=at*fr*(li*1.5+.03)*(.25+F.y);float ni=smoothstep(.10,-.22,nl),lm=step(.70,texture(tNoise,(m.xy+m.z)*2.3).r)*step(.50,h);k+=ni*lm*(uP[i].w<0.?vec3(1.,.13,.05):vec3(1.,.74,.38))*.9;c=mix(c,k,smoothstep(r,r-px*1.2,l));}
  else c+=at*exp(-(l-r)/(r*.11))*(.10+.5*F.y)*smoothstep(-.5,.7,dot(q/l,sd));}
 c=c/(1.+c*.35);c=pow(max(c,0.),vec3(1./2.2));o=vec4(c+(h1(gl_FragCoord.xy)-.5)*.012,1.);}`);
    this.pm = new Prog('carte', FSV, COMMON + `in vec2 vUv;out vec4 o;uniform sampler2D tNorm,tMaskA,tMaskB,tMaskC,tInfl,tHeight,tFar;uniform vec4 uMp;uniform float uAsp;uniform vec3 uTint[16];uniform vec4 uPl;
float hh(vec2 p){vec2 g=clamp((p+2048.)*.5,0.,2046.99);ivec2 i=ivec2(g);vec2 f=g-vec2(i);float a=texelFetch(tHeight,i,0).r,b=texelFetch(tHeight,i+ivec2(1,0),0).r,c=texelFetch(tHeight,i+ivec2(0,1),0).r,d=texelFetch(tHeight,i+ivec2(1,1),0).r;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
void main(){vec2 s=vUv-.5;s.y=-s.y;vec2 p=uMp.xy+s*vec2(uAsp,1.)*uMp.z;vec3 bg=vec3(.055,.035,.026);if(max(abs(p.x),abs(p.y))>2040.){vec2 g=abs(fract(p/500.)-.5);float l=smoothstep(uMp.w*1.2/500.,0.,.5-max(g.x,g.y));o=vec4(bg+l*.02,1.);return;}
 vec2 mu=(p+2048.)/4096.;vec4 A=texture(tMaskA,mu),B=texture(tMaskB,mu),C=texture(tMaskC,mu);vec2 e=texture(tNorm,mu+.5/2048.).rg*2.-1.;e*=abs(e);vec3 N=vec3(e.x,sqrt(max(.02,1.-dot(e,e))),e.y);N.xz*=1.6;N=normalize(N);float h=hh(p);vec4 n1=texture(tNoise,p/47.),n2=texture(tNoise,p/337.+.2);
 vec3 c=mix(uTint[1],uTint[3],A.g*.8)*.25;c=mix(c,uTint[0]*.27,B.a);c=mix(c,uTint[7]*.32,B.b*.85);c=mix(c,uTint[8]*.25,smoothstep(-7.,-16.,h));float st=smoothstep(.80,.6,N.y);c=mix(c,mix(uTint[5],uTint[4],smoothstep(.35,.6,texture(tNoise,vec2(h/118.,.31)).r))*.25,st*.8);
 float ice=smoothstep(.42,.62,B.r*(.35+uWorld2.w*.75))*step(.02,uWorld2.w);c=mix(c,vec3(.62,.72,.80),ice);c=mix(c,vec3(.78,.82,.88),smoothstep(uWorld2.x,uWorld2.x+70.,h+n2.r*60.)*smoothstep(.5,.75,N.y));
 float th=1.10-uWorld.y*1.16;float gv=uWorld.y>0.?smoothstep(th,th+.16,B.g+texture(tInfl,mu).r*1.15+(n1.b-.5)*.24)*smoothstep(.5,.72,N.y):0.;c=mix(c,mix(uTint[12],uTint[13],smoothstep(.3,.7,uWorld.y))*.25,gv*.95);c=mix(c,vec3(.022,.055,.016),smoothstep(.12,.55,texture(tInfl,mu).a)*uMisc.w*.9);
 vec3 L=normalize(vec3(-.55,.62,-.55));c*=.30+1.05*max(dot(N,L),0.);c*=mix(.55,1.,A.r);float sd=A.a*40.-8.+(1.-uWorld.z)*7.5;if(uWorld.z>0.)c=mix(c,vec3(.05,.17,.22),smoothstep(1.,-1.,sd));
 float dp=seaAt(p)-h;if(dp>0.){vec3 w=mix(vec3(.08,.30,.33),vec3(.012,.07,.14),sat(dp/26.));c=w*(.8+.3*N.x);c+=smoothstep(1.6,.0,dp)*.12;}
 float cl=abs(fract(h/20.)-.5);float fw=fwidth(h/20.);c*=1.-.16*smoothstep(fw*1.3,0.,.5-cl)*step(dp,0.);
 float seen=texture(tInfl,mu).g;float k=smoothstep(.15,.6,seen+(n2.g-.5)*.25);vec3 un=mix(bg*1.5,vec3(dot(c,vec3(.33)))*vec3(.36,.25,.19),.42);c=mix(un,c*1.55,k);
 vec2 g=abs(fract(p/500.)-.5);c+=smoothstep(uMp.w*1.1/500.,0.,.5-max(g.x,g.y))*.035;float bd=2040.-max(abs(p.x),abs(p.y));c=mix(c,vec3(1.,.55,.25)*.5,smoothstep(uMp.w*2.,0.,bd));
 if(uPl.z>0.){float d=distance(p,uPl.xy);c+=vec3(.1,.5,.65)*smoothstep(uMp.w*2.,0.,abs(d-uPl.z))*.5;}
 c=pow(clamp(c,0.,1.),vec3(1./2.2));o=vec4(c,1.);}`);
  }
  planet(cw, ch, g, o) { // g : jauges ; o : {x,y,z,zoom,t,cover}
    let sun = o.sun || [-.75, .28, .62], turn = 0, base = [0, 0, 0, 0]; if (o.hour !== undefined) { // vue calee sur l'heure : la base reste devant, c'est l'ombre qui avance
      const pb = 1.98, ps = pb + (o.hour - 12) / 24 * TAU, L = [Math.cos(DEC) * Math.cos(ps), Math.sin(DEC), Math.cos(DEC) * Math.sin(ps)], ct = Math.cos(o.tilt ?? .26), st = Math.sin(o.tilt ?? .26), cr = Math.cos(.36), sr = Math.sin(.36), y = L[0] * sr + L[1] * cr; sun = [L[0] * cr - L[1] * sr, ct * y - st * L[2], st * y + ct * L[2]]; turn = ps;
      const P = [Math.cos(LAT) * Math.cos(pb), Math.sin(LAT), Math.cos(LAT) * Math.sin(pb)], c = Math.cos(o.t), s = Math.sin(o.t); base = [c * P[0] + s * P[2], P[1], c * P[2] - s * P[0], 1 + (o.time * .45) % 1];
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch); const p = this.pp.use(); const dust = lerp(.5, 0, smooth(.12, .62, g.w)); p.v4('uC', o.x || 0, o.y || 0, o.z || 4.2, o.fov || .42).v4('uS', o.tilt ?? .26, o.ex ?? 1, turn, o.drift || 0).v4('uB', ...base).v4('uG', g.p, g.t, g.w, g.o).v4('uH', g.v, dust, clamp(.10 + .35 * smooth(.05, .4, g.p) + .45 * smooth(.12, .7, g.w)), 0).v3('uSun', norm(sun)).v3('uPal', (o.pal || this.pal).c).v4('uPt', ...(o.pal || this.pal).t).v3('uDu', o.du || this.du).f('uT', o.t).f('uAsp', cw / ch);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.va || (this.va = gl.createVertexArray())); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  }
  system(cw, ch, d) { // d : { px, t, sun:[x,y,r], orb:[[rayon, mien]], pl:[{ x, y, r, s, c, w, v, a, ice, sel }], fl:[{ a, b, u, k, back }] }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch); const p = this.py.use(), A = n => new Float32Array(n * 4), O = A(9), P = A(16), Q = A(16), R = A(16), L = A(8), Z = A(8); d.orb.forEach((o, i) => O.set([o[0], o[1], 0, 0], i * 4)); d.pl.slice(0, 16).forEach((b, i) => { P.set([b.x, b.y, b.r, b.s], i * 4); Q.set([...b.c, b.w], i * 4); R.set([b.v, b.a, b.ice, b.sel ? 1 : 0], i * 4); }); d.fl.slice(0, 8).forEach((f, i) => { L.set([...f.a, ...f.b], i * 4); Z.set([f.u, f.k, f.back ? 1 : 0, 0], i * 4); });
    p.v4('uS', d.sun[0], d.sun[1], d.sun[2], 0).v4('uV', cw, ch, d.t, d.px).fv4('uO', O).fv4('uP', P).fv4('uQ', Q).fv4('uR', R).fv4('uL', L).fv4('uM', Z).i('uN', Math.min(16, d.pl.length)).i('uNL', Math.min(8, d.fl.length)); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.va || (this.va = gl.createVertexArray())); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  }
  map(cw, ch, m, tint, scan) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch); const p = this.pm.use(); p.fv3('uTint', tint).v4('uMp', m.x, m.z, m.h, m.h / ch).f('uAsp', cw / ch).v4('uPl', ...(scan || [0, 0, 0, 0])); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.va || (this.va = gl.createVertexArray())); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); }
}
