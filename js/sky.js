// Fond du ciel : soleil, anneaux de debris, lunes, etoiles, nuages volumetriques calcules petit a petit
import { gl, Prog, texture, fbo, target, fullscreen, FSV, bind, buffer, vao } from './gl.js?v=84cfc7ae';
import { COMMON, FRAME } from './glsl.js?v=84cfc7ae';
import { ATMO } from './atmo.js?v=84cfc7ae';
import { rng } from './math.js?v=84cfc7ae';
const LAT = 27 * Math.PI / 180;
export const POLE = [0, Math.sin(LAT), -Math.cos(LAT)];
const CLOUDF = `
float covg(vec2 p){p-=uWind.xy*uCam.w*9.;return textureLod(tNoise,p/27000.,0.).a*.66+textureLod(tNoise,p/8300.+.37,0.).a*.34-(1.-uShP.w*.66);}`;
const FS = COMMON + ATMO.replace('#define PI 3.14159265', '') + `
in vec2 vUv;layout(location=0) out vec4 oC;uniform sampler2D tTrans,tDome;uniform vec3 uPole;uniform vec4 uRingP;uniform mat3 uCel;uniform vec4 uMirror;uniform float uAur;
uniform vec4 uBp[12],uBl[12],uBc[12],uBe[12];uniform int uBn;
float n3(vec3 p,vec3 w,float k,int c){vec3 q=p*k;return texture(tNoise,q.yz+.13)[c]*w.x+texture(tNoise,q.zx+.47)[c]*w.y+texture(tNoise,q.xy+.71)[c]*w.z;}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
// crateres : pente (xyz) et clarte des ejections (w)
vec4 crat(vec3 p,float s,float o){vec3 P=p*s+o,I=floor(P),f=P-I;vec4 R=vec4(0.);for(int k=0;k<27;k++){vec3 c=vec3(k%3-1,(k/3)%3-1,k/9-1);vec3 q=h3(I+c);float r=.16+.36*q.x*q.x;vec3 e=f-c-.5-(q.yzx-.5)*.7;float l=length(e),d=l/r;if(d>2.4)continue;float u=sat((d-.30)/.62),g=exp(-(d-1.)*(d-1.)*20.);float s1=.66*6.*u*(1.-u)/.62-.34*40.*(d-1.)*g;R.xyz+=e/max(l,1e-3)*s1*smoothstep(1.9,1.2,d)*(.45+.55*q.z);R.w+=(q.y>.74?1.:.18)*exp(-d*1.5)*smoothstep(2.4,1.6,d)-.30*(1.-u)*step(d,.95);}return R;}
// lune ou planete voisine : disque eclaire par le soleil, a sa taille apparente
// lune : 0 roche, 1 glace, 2 soufre, 3 ocean, 4 brume, 5 braise, 6 brisee, 7 a anneau
vec3 lune(int T,vec3 g,vec3 u,vec3 w,vec3 n,vec3 L,vec3 col,float s,float r,mat3 M,float l,out float nl){
 float mu=dot(n,L),dt=smoothstep(.006,.05,r);nl=0.;vec3 G=vec3(0.),k;float ex=0.;vec3 em=vec3(0.);
 if(T==3){float cl=smoothstep(.50,.72,n3(g+uCam.w*.0004,w,.42,3)*.55+n3(g,w,1.3,2)*.45),il=smoothstep(.62,.68,n3(g,w,.5,2));k=mix(mix(vec3(.010,.055,.115),vec3(.03,.16,.20),n3(g,w,.3,0)),vec3(.22,.25,.12),il);nl=smoothstep(-.06,1.,mu);k=mix(k,vec3(.80,.84,.88),cl*.9);k+=(1.-cl)*(1.-il)*vec3(1.,.93,.80)*pow(sat(dot(n,normalize(L+M[2]))),70.)*.8;return k*(nl*3.+.01)+vec3(.30,.60,1.)*pow(l,5.)*.40*nl;}
 if(T==4){float b=n3(vec3(g.x*.2,g.y*2.2,g.z*.2),w,.5,1);nl=smoothstep(-.22,1.,mu);k=mix(vec3(.62,.36,.10),vec3(.80,.55,.24),smoothstep(.35,.65,b));return k*(nl*2.7+.012)+vec3(1.,.62,.26)*pow(l,3.5)*.55*nl;}
 vec4 A=crat(u,1.7,s),B=vec4(0.),D=B;if(dt>0.){B=crat(u,4.3,s+7.);if(r>.03)D=crat(u,11.,s+19.);}
 float mar=smoothstep(.40,.60,n3(g,w,.21,0)*.7+n3(g,w,.55,2)*.3),fi=n3(g,w,2.6,2),gr=n3(g,w,1.1,3);float ck=1.;
 if(T==1){float a1=abs(n3(g,w,.37,0)-.5),a2=abs(n3(g+3.,w,.83,2)-.5),a3=abs(n3(g+7.,w,1.9,2)-.5);float f=max(smoothstep(.020,.003,a1),max(smoothstep(.022,.004,a2)*.75,smoothstep(.03,.006,a3)*.45*dt));k=mix(vec3(.62,.70,.76),vec3(.80,.83,.84),fi);k=mix(k,vec3(.70,.62,.52),smoothstep(.55,.75,n3(g,w,.3,3))*.5);k=mix(k,vec3(.40,.20,.11),f*.85);ck=.22;G=vec3(0.);ex=.25;}
 else if(T==2){k=mix(vec3(.62,.44,.10),vec3(.80,.70,.36),smoothstep(.3,.7,n3(g,w,.45,2)));k=mix(k,vec3(.56,.20,.06),smoothstep(.55,.72,n3(g,w,.7,0)));k=mix(k,vec3(.82,.82,.74),smoothstep(.60,.72,gr)*.7);float cr=sat(-(A.w+.06)*6.)+sat(-(B.w+.09)*5.)*.7*dt;k=mix(k,vec3(.05,.035,.03),sat(cr));float ring=smoothstep(.10,.30,A.w);k=mix(k,vec3(.70,.16,.05),ring*.6);ck=.30;em=vec3(1.,.30,.05)*sat(cr)*smoothstep(.45,.75,fi)*.55;ex=.1;}
 else if(T==5){float a1=abs(n3(g,w,.55,0)-.5),a2=abs(n3(g+5.,w,1.35,2)-.5);float f=max(smoothstep(.030,.002,a1),smoothstep(.032,.004,a2)*.8);k=mix(vec3(.030,.026,.026),vec3(.085,.070,.064),fi);k=mix(k,vec3(.16,.08,.05),smoothstep(.55,.7,gr)*.5);ck=.8;em=vec3(1.,.27,.035)*f*(.45+.75*smoothstep(.35,.65,n3(g,w,.33,3)))*1.1;}
 else k=col*max(mix(.40,1.,mar)*(.72+.42*fi+.30*(gr-.5))+A.w*.22+B.w*.16*dt+D.w*.10,.16);
 G=(A.xyz*.30*mix(.45,1.,mar)+B.xyz*.26*mix(.5,1.,mar)*dt+D.xyz*.17*smoothstep(.03,.09,r))*ck;G=M*G;G-=n*dot(G,n);vec3 N=normalize(n-G*.62);nl=sat(dot(N,L))*smoothstep(-.06,.10,mu);nl=nl/(nl*.35+.65);return k*(nl*3.+.012)+em*(1.-.75*nl);}
vec3 astre(vec3 d,int i,out float a){vec4 m=uBp[i];float c=dot(d,m.xyz),r=m.w;a=0.;int Ty=uBl[i].w<.5?int(uBe[i].x+.5):0;if(c<cos(min(r*(Ty>=6?2.35:Ty==3||Ty==4?1.25:1.10),1.5)))return vec3(0.);vec3 t=normalize(cross(m.xyz,vec3(0.,1.,.01))),b=cross(t,m.xyz);vec2 q=vec2(dot(d,t),dot(d,b))/sin(r);float l=length(q);vec4 C=uBc[i],F=uBe[i];vec3 L=uBl[i].xyz;float kd=uBl[i].w;
 vec3 n=normalize(-m.xyz*sqrt(max(0.,1.-l*l))+t*q.x+b*q.y);if(Ty==7){vec2 e=vec2(q.x*.94+q.y*.342,q.y*.94-q.x*.342);float rr=length(vec2(e.x,e.y/.30));if(rr>1.38&&rr<2.2&&(e.y<0.||l>1.)){float x=(rr-1.38)/.82,de=smoothstep(0.,.08,x)*smoothstep(1.,.85,x)*(.35+.65*texture(tNoise,vec2(x*1.9,.3)).r)*(1.-.9*smoothstep(.035,.012,abs(x-.55)));vec3 P=t*q.x+b*q.y;float sh=smoothstep(.95,1.04,length(P-L*dot(P,L)))+step(0.,dot(P,L));a=de*.92;return C.rgb*1.35*(.45+.75*texture(tNoise,vec2(x*7.,.7)).g)*min(sh,1.)*2.1;}}
 if(Ty==6){vec2 bd=normalize(vec2(cos(C.w*2.1),sin(C.w*2.1)+.35));float bz=dot(q,bd);for(int j=0;j<11;j++){vec3 h=h3(vec3(float(j)*7.3+C.w,3.,9.));vec2 o=bd*(.80+h.x*1.15)+vec2(-bd.y,bd.x)*(h.y-.5)*(1.05-.2*h.x);float R=.035+.13*h.z*h.z*(1.3-h.x*.7);vec2 e=q-o;float am=.75+.5*texture(tNoise,e/R*.11+h.xy).g;float y=length(e*vec2(1.,.8+.6*h.x))/(R*am);if(y<1.){vec3 N=normalize(-m.xyz*sqrt(1.-y*y*.9)+(t*e.x+b*e.y)/R*.9+(h-.5)*.7);a=smoothstep(1.,.9,y);return C.rgb*(.55+.6*h.y)*(sat(dot(N,L))*2.6+.02);}}
  float ed=.30+.30*(texture(tNoise,q*.31+C.w).g-.5)+.22*(texture(tNoise,q*1.1+C.w).r-.5);if(l<1.&&bz>ed){float z=(bz-ed),cr=texture(tNoise,q*.33+.3+C.w).g,c2=texture(tNoise,q*1.1+C.w).r,ep=(.36+.55*(cr-.5))*sqrt(max(0.,1.-l*l));if(z>ep||l>.985)return vec3(0.);a=smoothstep(.985,.95,l)*smoothstep(ep,ep-.02,z);vec3 N=normalize(-m.xyz*.60+(t*bd.x+b*bd.y)*.62+(t*(cr-.5)+b*(c2-.5))*1.5);float st=.70+.55*texture(tNoise,vec2(z*1.6+C.w,q.x*.2+q.y*.25)).b,heat=smoothstep(.60,.74,c2)*exp(-z*3.);return C.rgb*vec3(.80,.66,.56)*st*(sat(dot(N,L))*2.3+.03)+vec3(1.,.28,.04)*heat*.55;}}
 if(l>1.){if(kd<.5){if(Ty==3||Ty==4){float h=l-1.;return (Ty==3?vec3(.30,.60,1.):vec3(1.,.60,.24))*exp(-h*(Ty==3?26.:15.))*(sat(dot(n,L)+.35)*(Ty==3?.45:.75));}return vec3(0.);}float h=l-1.;a=0.;return vec3(.35,.60,1.)*exp(-h*26.)*(.15+F.z)*sat(dot(n,L)+.35)*.7;}
 a=smoothstep(1.,1.-min(.4,.0009/r),l);float sp=uCam.w*.004+C.w,cs=cos(sp),sn=sin(sp);vec3 g=vec3(dot(n,t),dot(n,b),dot(n,-m.xyz));g=vec3(cs*g.x+sn*g.z,g.y,cs*g.z-sn*g.x);vec3 w=pow(abs(g),vec3(4.));w/=w.x+w.y+w.z;g+=C.w;
 if(kd<.5){float nl;mat3 M=mat3(vec3(cs,0.,sn).x*t+vec3(0.),b,-m.xyz);M=mat3(cs*t-sn*(-m.xyz),b,sn*t+cs*(-m.xyz));vec3 k=lune(Ty,g,g-C.w,w,n,L,C.rgb,C.w,r,M,l,nl);if(F.y>0.){float q0=length(q-vec2(.22,.16));k+=vec3(1.,.55,.18)*(exp(-q0*q0*r*r*9e5)*3.+exp(-q0*q0*r*r*6e4)*.35)*(.55+.45*sin(uCam.w*2.4));}return k;}
 float h=n3(g,w,.30,0)*.5+n3(g,w,.8,2)*.3+n3(g,w,2.1,2)*.2,la=abs(g.y-C.w);vec3 k=C.rgb*(.45+1.15*h)*mix(1.,.55,smoothstep(.55,.72,n3(g,w,1.2,3)));float sea=mix(.30,.54,F.x);if(F.x>.08&&h<sea)k=mix(vec3(.05,.22,.27),vec3(.012,.05,.12),sat((sea-h)*8.));else k=mix(k,vec3(.05,.12,.03),smoothstep(.1,.6,F.y)*smoothstep(.95,.35,la+h*.3));k=mix(k,vec3(.78,.84,.90),smoothstep(F.w,F.w+.09,la+(h-.5)*.35));
 float nl=smoothstep(-.05,.95,dot(n,L)),cl=smoothstep(.60,.78,n3(g+uCam.w*.0006,w,.6,3)*.6+n3(g,w,1.7,2)*.4)*F.z;k=mix(k,vec3(.9),cl*.85)*(nl*3.+.008);k+=vec3(.35,.60,1.)*pow(l,5.)*(.12+F.z)*nl*.9;return k;}
void main(){vec2 s=vUv*2.-1.;vec4 h=uInvVP*vec4(s,1.,1.);vec3 d=normalize(h.xyz/h.w-uCam.xyz);vec3 c=skyL(d.y<.0012?normalize(vec3(d.x,.0012,d.z)):d);
 float r=aGeo.x+.06;vec2 tu=trUV(r,max(d.y,-.015));vec3 T=texture(tTrans,vec2(tu.x*(255./256.)+.5/256.,tu.y*(63./64.)+.5/64.)).rgb*smoothstep(-.03,-.002,d.y);
 vec3 sp=vec3(0.);float nt=1.-uSunDir.w;
 // voie lactee
 if(nt>.02){vec3 g=uCel*d;float b=dot(g,normalize(vec3(.42,.35,-.84)));vec2 q=vec2(atan(g.x,g.z)*.318,b*.9);float m=exp(-b*b*14.)*(.25+1.1*texture(tNoise,q*vec2(1.,1.4)).r*texture(tNoise,q*3.1).b);m*=1.-.75*exp(-b*b*160.)*texture(tNoise,q*2.3+.4).g*1.4;sp+=vec3(.72,.78,1.)*m*.0042*nt;}
 // anneaux : intersection avec le plan equatorial
 float k=dot(d,uPole);if(k<-.0008){float t=-uPole.y/k;vec3 Q=d*t+vec3(0.,1.,0.);float R=length(Q);if(R>uRingP.x&&R<uRingP.y){float x=(R-uRingP.x)/(uRingP.y-uRingP.x);
   vec3 ax=normalize(cross(uPole,vec3(1.,0.,0.)));float az=atan(dot(Q,ax),Q.x);
   float n1=texture(tNoise,vec2(x*.83,.13)).r,n2=texture(tNoise,vec2(x*4.1,.57)).g,n3=texture(tNoise,vec2(x*17.,.83)).g;float den=smoothstep(.30,.62,n1*.75+n2*.35)*(.45+.75*n3);
   den*=smoothstep(0.,.05,x)*smoothstep(1.,.90,x)*(1.-.92*smoothstep(.022,.008,abs(x-.47)))*(1.-.8*smoothstep(.014,.004,abs(x-.71)));
   float cl=texture(tNoise,vec2(az*.55+x*3.,x*9.)).b*.6+texture(tNoise,vec2(az*1.3-x*5.,x*23.)).g*.4;den*=.70+.55*smoothstep(.35,.70,cl);float gl=pow(texture(tNoise,vec2(az*23.,x*61.)).g,8.)*2.2;
   vec3 S=uSunDir.xyz;float w=dot(Q,S);float ld=length(Q-w*S);float sh=w<0.?smoothstep(.985,1.03,ld):1.;float ph=.75+.5*pow(sat(dot(d,S)),6.);
   vec3 rc=mix(vec3(1.,.84,.66),vec3(.72,.80,.95),smoothstep(.3,.7,n2))*(.7+.6*n3)*(den+gl*den);sp=mix(sp,rc*uRingP.z*ph*sh,sat(den*1.3));}}
 for(int i=0;i<uBn;i++){float a;vec3 m=astre(d,i,a);sp=mix(sp,m*uRingP.w,a)+(a<=0.?m*uRingP.w:vec3(0.));float r=uBp[i].w;if(r<.012){float q=acos(min(dot(d,uBp[i].xyz),1.));sp+=(uBc[i].rgb*1.4+.25)*exp(-q*q/(r*r*2.6+7e-6))*uRingP.w*.55*(1.-smoothstep(.006,.012,r));}}
 // soleil
 float cs=dot(d,uSunDir.xyz);float ds=acos(min(cs,1.))/uWind.w;sp+=vec3(1.,.96,.88)*smoothstep(.0070,.0056,ds)*140.*sqrt(max(.05,1.-ds*ds/5.2e-5));
 // miroir orbital
 if(uMirror.w>0.){float q=acos(min(dot(d,uMirror.xyz),1.));sp+=vec3(1.,.97,.9)*(smoothstep(.0065,.0045,q)*14.+.10*exp(-q*90.))*uMirror.w;}
 c+=sp*T;
 if(uAur>.01&&d.y>.02){float t=uCam.w;vec3 A=vec3(0.);for(int i=0;i<7;i++){float h=1.+float(i)*.09;vec2 q=d.xz/(d.y+.12)*h;float w=texture(tNoise,q*.045+vec2(t*.0011,0.)).r;float b=abs(fract(q.y*.16+w*2.4+t*.004)-.5);float f=exp(-b*b*190.)*(.35+texture(tNoise,vec2(q.x*.30+w*.7,t*.013)).g*1.1);A+=mix(vec3(.10,1.,.48),vec3(.52,.20,1.),float(i)/6.)*f*(1.-float(i)*.10);}c+=A*.0165*uAur*smoothstep(.02,.30,d.y)*smoothstep(.55,-.75,d.z*.0-d.y*.4)*T;}
 // voiles d'altitude : poussiere et cristaux etires par le vent
 {vec4 v=voile(d);c=mix(c,mix(v.rgb,c*1.22,.35),v.a);}
 // nuages
 if(uShP.w>.01&&d.y>-.01){vec2 p=d.xz/(1.+max(d.y,0.))*.5+.5;vec4 q=texture(tDome,p);float al=1.-q.b;if(al>.003){float cc=dot(d,uKeyDir.xyz);float g1=.72,g2=-.18;float P=mix((1.-g1*g1)/pow(1.+g1*g1-2.*g1*cc,1.5),(1.-g2*g2)/pow(1.+g2*g2-2.*g2*cc,1.5),.55)*.55;
  vec3 cl=(uKeyCol.rgb*q.r*P*1.35+(ambU()*1.15+.12*uKeyCol.rgb*max(uKeyDir.y,0.))*q.g)/max(al,.02)*min(al,1.);float D=q.a*90000.;vec3 F=exp(-uFog.rgb*D*.55-uFog.w*3.2);c=c*q.b+mix(skyL(normalize(vec3(d.x,max(d.y,.02),d.z)))*al,cl,F);}}
 if(uMist.x>0.){float od=uMist.x*uMist.z*exp(-max((uCam.y-uMist.y)/uMist.z,-3.))/max(d.y,.012);vec3 A=texelFetch(tAmb,ivec2(3,0),0).rgb;float f=max(dot(d,uKeyDir.xyz),0.);c=mix(A+uKeyCol.rgb*(.05+.30*pow(f,10.)),c,exp(-od));}
 if(uLamp.y>0.)c+=vec3(.7,.75,1.)*uLamp.y*(.15+texture(tNoise,d.xz/(d.y+.3)*.4).r)*.6;
 oC=vec4(c,1.);}`;
const DOME = COMMON + CLOUDF + `
out vec4 o;uniform sampler3D tVol;uniform float uJit;
float den(vec3 p,float h,float lod){float c=covg(p.xz);if(c<=-.05)return 0.;float cv=sat((c+.05)*3.4);float sh=smoothstep(0.,.10,h)*smoothstep(1.,.28+.5*cv,h);vec3 q=vec3(p.x-uWind.x*uCam.w*9.,p.y*.95,p.z-uWind.y*uCam.w*9.);vec4 n=textureLod(tVol,q/4700.,lod);float nn=n.r*.72+n.b*.28;float b=nn-(1.-cv*sh*.80);b=sat(b/max(cv*sh*.80,.05))*cv;if(b<=0.)return 0.;vec4 m=textureLod(tVol,q/1050.,lod);float er=mix(1.-m.g,m.g,sat(h*5.));b-=er*.34*(1.-b*.6);return sat(b*1.9);}
void main(){vec2 p=gl_FragCoord.xy/1024.*2.-1.;float r2=dot(p,p);if(r2>1.05||uShP.w<=.01){o=vec4(0.,0.,1.,1.);return;}vec3 d=vec3(2.*p.x,1.-r2,2.*p.y)/(1.+r2);d.y=max(d.y,.006);d=normalize(d);
 const float R=3.0e6,B=1400.,H=1050.;float b=R*d.y;float t0=-b+sqrt(b*b+2.*R*B+B*B),t1=-b+sqrt(b*b+2.*R*(B+H)+(B+H)*(B+H));t1=min(t1,t0+9000.);
 const int N=28;float dt=(t1-t0)/float(N);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uJit);float T=1.,E=0.,A=0.,W=0.,Dm=0.;
 for(int i=0;i<N;i++){float t=t0+(float(i)+j)*dt;vec3 q=d*t;float hh=length(vec3(q.x,q.y+R,q.z))-R;float h=(hh-B)/H;vec3 w=vec3(q.x,hh,q.z)+vec3(uCam.x,0.,uCam.z);float n=den(w,h,0.);
  if(n>.004){float tau=0.;float st=110.;vec3 l=vec3(uKeyDir.x,max(uKeyDir.y,.10),uKeyDir.z);for(int k=0;k<4;k++){vec3 z=w+l*st*(float(k)+.6);float hz=(z.y-B)/H;if(hz<1.)tau+=den(z,hz,1.)*st;st*=1.45;}tau*=.0078;
   float e=max(exp(-tau),.42*exp(-tau*.22))*(1.-.55*exp(-n*7.));float a=1.-exp(-n*dt*.0060);E+=T*a*e;A+=T*a*(.45+.55*h);Dm+=T*a*t;W+=T*a;T*=1.-a;if(T<.02)break;}}
 o=vec4(E,A,T,W>0.?clamp(Dm/W/90000.,0.,1.):1.);}`;
export class Sky {
  constructor() {
    this.pr = new Prog('fond', `out vec2 vUv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vUv=p*.5+.5;gl_Position=vec4(p,1.,1.);}`, FS);
    this.pd = new Prog('nuages', FSV, DOME);
    this.vol = texture({ target: gl.TEXTURE_3D, w: 64, h: 64, d: 64, ifmt: gl.RGBA8, wrap: gl.REPEAT, mips: true });
    const pv = new Prog('bruit 3D', FSV, `out vec4 o;uniform float uZ;
uint H(ivec3 p){uint h=uint(p.x)*374761393u+uint(p.y)*668265263u+uint(p.z)*2147483647u+uint(p.x*p.y+7)*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2654435769u;return h^(h>>15);}
vec3 h3(ivec3 p){uint h=H(p);return vec3(float(h&1023u),float((h>>10)&1023u),float((h>>20)&1023u))/1023.;}
float wor(vec3 p,int P){ivec3 i=ivec3(floor(p));vec3 f=fract(p);float m=9.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec3 g=ivec3(x,y,z);ivec3 c=(i+g+P)%P;vec3 r=vec3(g)+h3(c)-f;m=min(m,dot(r,r));}return 1.-sqrt(m);}
float per(vec3 p,int P){ivec3 i=ivec3(floor(p));vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);float v=0.;for(int k=0;k<8;k++){ivec3 g=ivec3(k&1,(k>>1)&1,k>>2);vec3 q=h3((i+g)%P)*2.-1.;vec3 w=mix(1.-u,u,vec3(g));v+=dot(q,f-vec3(g))*w.x*w.y*w.z;}return v;}
void main(){vec3 p=vec3(gl_FragCoord.xy/64.,uZ);float w4=wor(p*4.,4),w8=wor(p*8.,8),w16=wor(p*16.,16);float pf=(per(p*4.,4)+.5*per(p*8.,8)+.25*per(p*16.,16))*.75+.5;float wf=w4*.625+w8*.25+w16*.125;float pw=clamp(mix(pf,wf,.55)*1.05,0.,1.);o=vec4(pw,w8*.6+w16*.4,wf,pf);}`);
    for (let z = 0; z < 64; z++) { const f = fbo(this.vol, z); target(f); pv.use().f('uZ', (z + .5) / 64); fullscreen(); gl.deleteFramebuffer(f.f); }
    gl.activeTexture(gl.TEXTURE31); gl.bindTexture(gl.TEXTURE_3D, this.vol.t); gl.generateMipmap(gl.TEXTURE_3D); bind('tVol', this.vol);
    this.dome = texture({ w: 1024, h: 1024, ifmt: gl.RGBA8 }); this.df = fbo(this.dome); target(this.df); gl.clearColor(0, 0, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); bind('tDome', this.dome);
    this.k = 0; this.fr = 0; this.stars();
  }
  stars() {
    const R = rng(5), n = 3200, a = new Float32Array(n * 5); for (let i = 0; i < n; i++) { const z = R() * 2 - 1, t = R() * 6.2832, r = Math.sqrt(1 - z * z), m = Math.pow(R(), 7); a.set([r * Math.cos(t), z, r * Math.sin(t), .05 + m * 1.1, R()], i * 5); }
    this.ns = n; this.vs = vao([[buffer(a), [[0, 4, gl.FLOAT, 0, 20, 0], [1, 1, gl.FLOAT, 0, 20, 16]]]]);
    this.ps = new Prog('etoiles', FRAME + `layout(location=0) in vec4 aP;layout(location=1) in float aC;uniform mat3 uCelT;uniform float uPx;uniform vec4 uBp[12];uniform int uBn;out vec4 vC;void main(){vec3 d=uCelT*aP.xyz;gl_Position=uVP*vec4(uCam.xyz+d*900.,1.);gl_Position.z=gl_Position.w*.999999;float tw=.75+.35*sin(uCam.w*(3.+aC*5.)+aC*90.);float x=smoothstep(.01,.30,d.y);vC=vec4(mix(vec3(1.,.80,.62),vec3(.72,.84,1.),aC),aP.w*tw*x*smoothstep(-.05,-.22,uSunDir.y)*(1.-uShP.w*.6));gl_PointSize=uPx*(1.15+min(aP.w,1.)*1.2);if(d.y<0.)gl_PointSize=0.;for(int i=0;i<uBn;i++)if(dot(d,uBp[i].xyz)>cos(uBp[i].w))gl_Position=vec4(2.,2.,2.,1.);}`,
      FRAME + `in vec4 vC;layout(location=0) out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float a=exp(-dot(q,q)*3.2);o=vec4(vC.rgb*vC.a*a*.35,0.);}`);
  }
  clouds(full) { // 1/16 du dome par image
    bind('tVol', this.vol); target(this.df); this.pd.use().f('uJit', (this.fr * .618) % 1); gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    if (full) { for (let i = 0; i < 6; i++) { gl.blendColor(0, 0, 0, 1 / (i + 1)); this.pd.use().f('uJit', (i * .618) % 1); fullscreen(); } gl.disable(gl.BLEND); return; } gl.blendColor(0, 0, 0, .34);
    gl.enable(gl.SCISSOR_TEST); const i = this.k % 16; gl.scissor((i % 4) * 256, (i >> 2) * 256, 256, 256); fullscreen(); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); this.k++; if (!(this.k % 16)) this.fr++;
  }
  draw(o) { // apres les objets opaques
    bind('tDome', this.dome); const p = this.pr.use(); p.v3('uPole', POLE); const B = o.astres.slice(0, 12), P = this.bp || (this.bp = [0, 1, 2, 3].map(() => new Float32Array(48))); B.forEach((b, i) => { P[0].set([...b.d, b.r], i * 4); P[1].set([...b.l, b.k], i * 4); P[2].set([...b.c, b.s], i * 4); P[3].set(b.e, i * 4); }); p.i('uBn', B.length).fv4('uBp', P[0]).fv4('uBl', P[1]).fv4('uBc', P[2]).fv4('uBe', P[3]); p.fv4('uRingP', o.ring); p.fv4('uMirror', o.mirror); p.f('uAur', o.aurora || 0); gl.uniformMatrix3fv(p.u.uCel || null, true, o.cel);
    gl.bindVertexArray(null); gl.depthMask(false); gl.disable(gl.CULL_FACE); if (!this.va) this.va = gl.createVertexArray(); gl.bindVertexArray(this.va); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (o.night > .02) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); this.ps.use().f('uPx', o.px).i('uBn', B.length).fv4('uBp', P[0]); gl.uniformMatrix3fv(this.ps.u.uCelT, false, o.cel); gl.bindVertexArray(this.vs); gl.drawArrays(gl.POINTS, 0, this.ns); gl.disable(gl.BLEND); }
    gl.enable(gl.CULL_FACE); gl.depthMask(true);
  }
}
