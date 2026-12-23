// Blocs GLSL communs a tous les materiaux
import { DETAIL } from './detail.js?v=84cfc7ae';
export const FRAME_FIELDS = [['uVP', 16], ['uView', 16], ['uProj', 16], ['uInvVP', 16], ['uShM', 32], ['uCam', 4], ['uKeyDir', 4], ['uKeyCol', 4], ['uSunDir', 4], ['uFog', 4], ['uMist', 4], ['uWorld', 4], ['uWorld2', 4], ['uWind', 4], ['uScan', 4], ['uShP', 4], ['uLamp', 4], ['uMisc', 4], ['uLake', 4], ['uBig', 4], ['uBigB', 4], ['uPL', 48]];
export const FRAME = `
layout(std140) uniform Frame{
 mat4 uVP;mat4 uView;mat4 uProj;mat4 uInvVP;mat4 uShM[2];
 vec4 uCam;    // position, temps
 vec4 uKeyDir; // direction de la lumiere principale, w=1 soleil / 0 nuit
 vec4 uKeyCol; // eclairement/pi, w=exposition
 vec4 uSunDir; // soleil reel, w=jour 0..1
 vec4 uFog;    // extinction par metre rgb, w=densite de tempete
 vec4 uMist;   // densite, altitude, epaisseur, brume chaude
 vec4 uWorld;  // niveau de la mer, vegetation, eau vive, pluie/humidite
 vec4 uWorld2; // altitude de neige, givre, poussiere, glace restante
 vec4 uWind;   // direction xz, force, rafale
 vec4 uScan;   // origine xz, rayon, force
 vec4 uShP;    // tailles de texel des cascades (la seconde negative : couche 2), distance max, nuages
 vec4 uLamp;   // lampe du casque, eclairs, -, -
 vec4 uMisc;   // nuit 0..1, qualite, temperature, foret
 vec4 uLake;   // lac du grand cratere : centre xz, rayon, niveau
 vec4 uBig;    // vaisseau geant : centre, cap
 vec4 uBigB;   // demi-longueur, demi-largeur, force de l'ombre
 vec4 uPL[12]; // 6 lumieres : position+rayon, couleur
};
#define PI 3.14159265
`;
export const COMMON = FRAME + `
uniform sampler2D tSky,tAmb,tNoise;
float sat(float x){return clamp(x,0.,1.);}
float seaAt(vec2 p){return distance(p,uLake.xy)<uLake.z?uLake.w:uWorld.x;}
float hash1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec2 skyUV(vec3 d){float e=asin(clamp(d.y,-1.,1.));vec2 h=d.xz/max(1e-5,length(d.xz));vec2 s=uSunDir.xz/max(1e-5,length(uSunDir.xz));
 return vec2(sqrt(acos(clamp(dot(h,s),-1.,1.))/PI)*.992+.004,.5+.5*sign(e)*sqrt(abs(e)/1.5707963));}
vec3 skyL(vec3 d){return texture(tSky,skyUV(d)).rgb;}
vec3 ambU(){return texelFetch(tAmb,ivec2(0,0),0).rgb;}
// voiles d'altitude : poussiere et cristaux etires par le vent (couleur, opacite)
vec4 voile(vec3 d){if(d.y<=.004)return vec4(0.);vec2 q=d.xz/(d.y+.05)*.060+vec2(uCam.w*.00022,0.);q=vec2(q.x*.82+q.y*.57,q.y*.82-q.x*.57);float w1=texture(tNoise,q*vec2(.55,1.3)).r;vec2 z=q+vec2(w1*.2,(w1-.5)*.30);
 float f=texture(tNoise,z*vec2(.31,1.9)).a*.46+texture(tNoise,z*vec2(.83,5.7)+.3).g*.32+texture(tNoise,z*vec2(2.1,15.)+.7).r*.22,bg=texture(tNoise,q*.23+.6).a;float dc=uWorld2.z,m=smoothstep(.44,.76,f*.64+bg*.46)*smoothstep(.0,.20,d.y);
 float mu=dot(d,uKeyDir.xyz);vec3 vl=uKeyCol.rgb*(.075+.05*mu*mu+.55*pow(sat(mu),9.))+ambU()*.62;return vec4(vl,m*mix(.42,.62,dc));}
vec3 ambient(vec3 n){vec3 H=texelFetch(tAmb,ivec2(1,0),0).rgb;return n.y>0.?mix(H,texelFetch(tAmb,ivec2(0,0),0).rgb,n.y):mix(H,texelFetch(tAmb,ivec2(2,0),0).rgb,-n.y);}
vec3 skyRefl(vec3 r,float rough){vec2 uv=skyUV(normalize(vec3(r.x,max(r.y,.02),r.z)));vec3 a=textureLod(tSky,uv,0.).rgb;return mix(a,ambient(r),sat(rough*1.25-.1));}
void brume(vec3 wp,out vec3 M,out vec3 S){ // l'air entre l'oeil et ce point : couleur * M + S
 vec3 v=wp-uCam.xyz;float d=max(length(v),.001);vec3 dir=v/d;M=exp(-uFog.rgb*d);
 S=skyL(normalize(vec3(dir.x,max(dir.y,.015),dir.z)))*(1.-M);
 if(uMist.x>0.){float h=uMist.z;float a=(uCam.y-uMist.y)/h,b=(wp.y-uMist.y)/h;float k=abs(b-a)<.01?exp(-max(a,-3.)):(exp(-max(a,-3.))-exp(-max(b,-3.)))/(b-a);
  float t=exp(-uMist.x*d*max(k,0.));vec3 A=texelFetch(tAmb,ivec2(3,0),0).rgb;float f=max(dot(dir,uKeyDir.xyz),0.);
  S=mix(A+uKeyCol.rgb*(.05+.30*pow(f,10.)),S,t);M*=t;}}
vec3 applyFog(vec3 c,vec3 wp){vec3 M,S;brume(wp,M,S);return c*M+S;}
vec3 lights(vec3 wp,vec3 n,vec3 alb){vec3 s=vec3(0.);
 for(int i=0;i<6;i++){vec4 p=uPL[i*2];if(p.w<=0.)continue;vec3 l=p.xyz-wp;float q=dot(l,l),a=max(0.,1.-q/(p.w*p.w));a=a*a/(1.+q*.08);s+=uPL[i*2+1].rgb*a*sat(dot(n,l)*inversesqrt(q)*.8+.2);}
 if(uLamp.x>0.){vec3 l=uCam.xyz-wp;float q=dot(l,l);l*=inversesqrt(q);vec3 f=-vec3(uView[0].z,uView[1].z,uView[2].z);float c=dot(-l,f);s+=uLamp.x*vec3(1.,.93,.82)*(smoothstep(.80,.97,c)*1.0+smoothstep(.3,.9,c)*.10)/(1.+q*.02)*sat(dot(n,l)*.85+.15);}
 return s*alb;}
vec3 spec(vec3 n,vec3 v,vec3 l,float r,vec3 f0){vec3 h=normalize(v+l);float a=r*r,nh=sat(dot(n,h)),nl=sat(dot(n,l)),nv=sat(dot(n,v))+1e-3,a2=a*a;float d=nh*nh*(a2-1.)+1.;float D=a2/(PI*d*d);float k=a*.5;float V=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));return min(D*V,60.)*nl*(f0+(1.-f0)*pow(1.-sat(dot(v,h)),5.))*PI;}
vec3 envF(vec3 f0,float r,float nv){vec4 c=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(c.x*c.x,exp2(-9.28*nv))*c.x+c.y;vec2 AB=vec2(-1.04,1.04)*a+c.zw;return max(f0*AB.x+AB.y,vec3(0.));}
`;
export const SOLEIL = `
uniform sampler2D tSunV;
float cloudSh(vec3 wp){vec2 p=wp.xz+uKeyDir.xz/max(uKeyDir.y,.12)*(1800.-wp.y);p-=uWind.xy*uCam.w*9.;float c=textureLod(tNoise,p/27000.,0.).a*.66+textureLod(tNoise,p/8300.+.37,0.).a*.34;return 1.-.78*smoothstep(-.02,.16,c-(1.-uShP.w*.66));}
float boisSh(vec3 wp,float d){float k=smoothstep(70.,95.,d);if(k<=0.)return 1.;vec2 u=(wp.xz+2048.)/4096.;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))return 1.;return mix(1.,texture(tSunV,u+.5/1024.).g,k);} // ombre des arbres trop loin pour la carte d'ombres fine
float sunVis(vec3 wp){vec2 u=(wp.xz+2048.)/4096.;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))return 1.;vec2 s=texture(tSunV,u+.5/1024.).rg;return mix(1.,s.r,smoothstep(0.,.03,min(min(u.x,1.-u.x),min(u.y,1.-u.y))));}
float bigSh(vec3 wp){if(uBigB.z<=0.)return 1.;float t=(uBig.y-wp.y)/max(uKeyDir.y,.10);if(t<0.)return 1.;vec2 p=wp.xz+uKeyDir.xz*t-uBig.xz;float c=cos(uBig.w),s=sin(uBig.w);vec2 q=abs(vec2(p.x*c-p.y*s,p.x*s+p.y*c))-uBigB.yx;float d=length(max(q,0.))+min(max(q.x,q.y),0.);return mix(1.,smoothstep(-30.,70.,d),uBigB.z);} // ombre d'un vaisseau geant
`;
// nombre au hasard propre a chaque point de l'ecran : fondus entre deux finesses sans transparence
export const TRAME = `float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
export const SHADOWS = SOLEIL + TRAME + `uniform sampler2DArrayShadow tShadow;
float csm(vec3 wp,vec3 n){if(uShP.z<=0.)return 1.;vec3 v=wp-uCam.xyz;float d=length(v);if(d>uShP.z)return 1.;
 int c=d+(ign(gl_FragCoord.xy)-.5)*uShP.z*.06<uShP.z*.24?0:1;float tx=c==0?uShP.x:abs(uShP.y);vec3 q=wp+n*tx*1.6+uKeyDir.xyz*tx*.8;vec4 s=uShM[c]*vec4(q,1.);vec3 p=s.xyz*.5+.5;if(any(lessThan(p.xy,vec2(.002)))||any(greaterThan(p.xy,vec2(.998))))return 1.;
 float o=1./2048.*(c==0?1.4:1.);float r=0.;for(int i=0;i<4;i++){vec2 e=vec2(i&1,i>>1)*2.-1.;e=vec2(e.x*.92-e.y*.39,e.x*.39+e.y*.92);r+=texture(tShadow,vec4(p.xy+e*o,c==0?0.:uShP.y>0.?1.:2.,p.z-.00035));}
 r*=.25;return mix(r,1.,smoothstep(.8,1.,d/uShP.z));}
float shadowAll(vec3 wp,vec3 n){float s=sunVis(wp);if(s>.01)s*=csm(wp,n)*cloudSh(wp)*bigSh(wp);return s;}
`;
// Hauteurs du terrain, identiques au calcul cote processeur
export const HEIGHT = `
uniform sampler2D tHeight,tFar;
float hT(ivec2 i){return texelFetch(tHeight,clamp(i,ivec2(0),ivec2(2047)),0).r;}
float hMain(vec2 p){vec2 g=clamp((p+2048.)*.5,0.,2046.99);ivec2 i=ivec2(g);vec2 f=g-vec2(i);if(f.x+f.y<2e-4)return texelFetch(tHeight,i,0).r;
 vec2 a=f*f,b=a*f;vec4 X=vec4(-.5*b.x+a.x-.5*f.x,1.5*b.x-2.5*a.x+1.,-1.5*b.x+2.*a.x+.5*f.x,.5*b.x-.5*a.x),Y=vec4(-.5*b.y+a.y-.5*f.y,1.5*b.y-2.5*a.y+1.,-1.5*b.y+2.*a.y+.5*f.y,.5*b.y-.5*a.y);float s=0.;
 for(int j=0;j<4;j++){ivec2 q=i+ivec2(-1,j-1);s+=Y[j]*dot(X,vec4(hT(q),hT(q+ivec2(1,0)),hT(q+ivec2(2,0)),hT(q+ivec2(3,0))));}return s;}
float hFar(vec2 p){vec2 g=clamp((p+20480.)/40.,0.,1022.99);ivec2 i=ivec2(g);vec2 f=g-vec2(i);
 float a=texelFetch(tFar,i,0).r,b=texelFetch(tFar,i+ivec2(1,0),0).r,c=texelFetch(tFar,i+ivec2(0,1),0).r,d=texelFetch(tFar,i+ivec2(1,1),0).r;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float edgeW(vec2 p){return clamp((2046.-max(abs(p.x),abs(p.y)))/40.,0.,1.);}
${DETAIL}float farD(vec2 p,float h){float m=max(abs(p.x),abs(p.y));float k=smoothstep(2100.,3300.,m)*smoothstep(15.,260.,h);return k<=0.?0.:k*((textureLod(tNoise,p/3100.,0.).b-.55)*170.+(textureLod(tNoise,p/870.+.3,0.).b-.55)*46.);}
float hBase(vec2 p){float w=edgeW(p);if(w<=0.){float h=hFar(p);return h+farD(p,h);}if(w>=1.)return hMain(p);return mix(hFar(p),hMain(p),w);}
`;
