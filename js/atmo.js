// Atmosphere physique : elle change vraiment avec la pression, la poussiere et l'humidite
import { gl, Prog, texture, fbo, target, fullscreen, FSV, bind, UBO } from './gl.js?v=620d4bff';
import { FRAME, COMMON } from './glsl.js?v=620d4bff';
import { clamp, lerp, smooth, mix3 } from './math.js?v=620d4bff';
export const ATMO = `
layout(std140) uniform Atmo{vec4 aRay;vec4 aDuS;vec4 aDuE;vec4 aDuG;vec4 aHz;vec4 aOz;vec4 aGeo;vec4 aGnd;vec4 aNight;vec4 aSun;};
#define PI 3.14159265
float raySph(vec3 o,vec3 d,float R){float b=dot(o,d),c=dot(o,o)-R*R,h=b*b-c;if(h<0.)return -1.;h=sqrt(h);float t=-b-h;if(t>0.)return t;t=-b+h;return t>0.&&c<0.?t:-1.;}
void medium(float h,out vec3 sR,out vec3 sD,out float sH,out vec3 ext){h=max(h,0.);float r=exp(-h/aRay.w),d=exp(-h/aDuS.w),z=exp(-h/aHz.z);sR=aRay.rgb*r;sD=aDuS.rgb*d;sH=aHz.x*z;ext=sR+aDuE.rgb*d+aHz.y*z+aOz.rgb*max(0.,1.-abs(h-aOz.w)/15.);}
vec2 trUV(float r,float mu){float Rg=aGeo.x,Rt=aGeo.y,H=sqrt(Rt*Rt-Rg*Rg),rho=sqrt(max(r*r-Rg*Rg,0.)),disc=r*r*(mu*mu-1.)+Rt*Rt,d=max(0.,-r*mu+sqrt(max(disc,0.))),a=Rt-r,b=rho+H;return vec2((d-a)/max(b-a,1e-4),rho/H);}
`;
const LOOK = `
uniform sampler2D tTrans,tMs;
vec3 Tsun(float r,float mu){float mh=-sqrt(max(0.,1.-aGeo.x*aGeo.x/(r*r)));vec2 u=trUV(r,mu);return texture(tTrans,vec2(u.x*(255./256.)+.5/256.,u.y*(63./64.)+.5/64.)).rgb*smoothstep(-.012,.012,mu-mh);}
vec3 Ms(float r,float mu){vec2 u=vec2(mu*.5+.5,(r-aGeo.x)/(aGeo.y-aGeo.x));return texture(tMs,u*(31./32.)+.5/32.).rgb;}
float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(4.*PI*k*sqrt(k));}
`;
export class Atmosphere {
  constructor() {
    this.ubo = new UBO(1, [['aRay', 4], ['aDuS', 4], ['aDuE', 4], ['aDuG', 4], ['aHz', 4], ['aOz', 4], ['aGeo', 4], ['aGnd', 4], ['aNight', 4], ['aSun', 4]]);
    const T = (w, h) => { const t = texture({ w, h, ifmt: gl.RGBA16F }); return { t, f: fbo(t) }; };
    this.trans = T(256, 64); this.ms = T(32, 32); this.sky = T(256, 160); this.amb = T(4, 1);
    this.pT = new Prog('transmittance', FSV, ATMO + `in vec2 vUv;out vec4 o;void main(){vec2 uv=vec2((vUv.x-.5/256.)*256./255.,(vUv.y-.5/64.)*64./63.);float Rg=aGeo.x,Rt=aGeo.y,H=sqrt(Rt*Rt-Rg*Rg),rho=H*uv.y,r=sqrt(rho*rho+Rg*Rg),a=Rt-r,b=rho+H,d=a+uv.x*(b-a);float mu=d==0.?1.:(H*H-rho*rho-d*d)/(2.*r*d);mu=clamp(mu,-1.,1.);
 vec3 p=vec3(0.,r,0.),v=vec3(sqrt(1.-mu*mu),mu,0.);vec3 od=vec3(0.);float dt=d/40.;for(int i=0;i<40;i++){vec3 q=p+v*(float(i)+.5)*dt;vec3 x,y,e;float z;medium(length(q)-Rg,x,y,z,e);od+=e*dt;}o=vec4(exp(-od),1.);}`);
    this.pM = new Prog('diffusion multiple', FSV, ATMO + LOOK + `in vec2 vUv;out vec4 o;void main(){vec2 uv=(vUv-.5/32.)*32./31.;float mu=uv.x*2.-1.,r=aGeo.x+.01+uv.y*(aGeo.y-aGeo.x-.02);vec3 s=vec3(sqrt(max(0.,1.-mu*mu)),mu,0.),O=vec3(0.,r,0.);vec3 L=vec3(0.),F=vec3(0.);
 for(int a=0;a<8;a++)for(int b=0;b<8;b++){float th=2.*PI*(float(a)+.5)/8.,ct=1.-2.*(float(b)+.5)/8.,st=sqrt(1.-ct*ct);vec3 d=vec3(cos(th)*st,ct,sin(th)*st);float tg=raySph(O,d,aGeo.x),tt=raySph(O,d,aGeo.y);float D=tg>0.?tg:tt;vec3 T=vec3(1.);float dt=D/16.;
  for(int i=0;i<16;i++){vec3 p=O+d*(float(i)+.4)*dt;float rr=length(p);vec3 sR,sD,e;float sH;medium(rr-aGeo.x,sR,sD,sH,e);vec3 sc=sR+sD+sH,Te=exp(-e*dt),ts=Tsun(rr,dot(p,s)/rr);vec3 I=(sc-sc*Te)/max(e,1e-6);L+=T*I*ts/(4.*PI);F+=T*I;T*=Te;}
  if(tg>0.){vec3 p=normalize(O+d*tg);L+=T*Tsun(aGeo.x+.001,dot(p,s))*max(dot(p,s),0.)*aGnd.rgb/PI;}}
 L/=64.;F/=64.;o=vec4(L/(1.-min(F,vec3(.985))),1.);}`);
    this.pS = new Prog('ciel', FSV, ATMO + LOOK + `in vec2 vUv;out vec4 o;void main(){float az=((vUv.x-.004)/.992);az=az*az*PI;float v=vUv.y*2.-1.;float e=sign(v)*v*v*1.5707963;vec3 d=vec3(cos(az)*cos(e),sin(e),sin(az)*cos(e));vec3 s=vec3(sqrt(max(0.,1.-aSun.w*aSun.w)),aSun.w,0.);
 vec3 O=vec3(0.,aGeo.x+aGeo.z,0.);float tg=raySph(O,d,aGeo.x),tt=raySph(O,d,aGeo.y);bool g=tg>0.;float D=g?tg:tt;vec3 T=vec3(1.),L=vec3(0.),N=vec3(0.);float c=dot(d,s);
 float pr=3./(16.*PI)*(1.+c*c);vec3 pd=.50*vec3(hg(c,aDuG.r),hg(c,aDuG.g),hg(c,aDuG.b))+.50*hg(c,.12);float ph=.9*hg(c,aHz.w)+.1*hg(c,-.2);float t0=0.;
 for(int i=0;i<32;i++){float x=float(i+1)/32.;float t1=D*x*x,dt=t1-t0;vec3 p=O+d*(t0+dt*.45);t0=t1;float r=length(p);vec3 sR,sD,E;float sH;medium(r-aGeo.x,sR,sD,sH,E);float mu=dot(p,s)/r;vec3 ts=Tsun(r,mu),ms=Ms(r,mu);vec3 S=(sR*pr+sD*pd+sH*ph)*ts+(sR+sD+sH)*ms;vec3 Te=exp(-E*dt);vec3 k=(1.-Te)/max(E,1e-6);L+=T*S*k;N+=T*(sR+sD+sH)*k;T*=Te;}
 L*=aSun.rgb;if(g)L+=T*aGnd.rgb*(Tsun(aGeo.x+.001,s.y)*max(s.y,0.)/PI+Ms(aGeo.x+.01,s.y))*aSun.rgb;
 L+=N*aNight.rgb+(g?T*aGnd.rgb*aNight.rgb:T*aNight.rgb*.06);o=vec4(L,1.);}`);
    // 0 haut, 1 horizon, 2 sol, 3 brume
    this.pA = new Prog('ambiance', FSV, COMMON + ATMO.replace('#define PI 3.14159265', '') + LOOK + `in vec2 vUv;out vec4 o;void main(){int k=int(gl_FragCoord.x);vec3 L=vec3(0.);float W=0.;vec2 sh=uSunDir.xz/max(1e-5,length(uSunDir.xz));
 for(int a=0;a<16;a++)for(int b=0;b<6;b++){float az=(float(a)+.5)/16.*2.*PI,e=(float(b)+.5)/6.;e=e*1.45+.03;vec3 d=vec3(cos(az)*cos(e),sin(e),sin(az)*cos(e));float w=cos(e)*(k==0?sin(e):k==1?cos(e)*.8+.12:.5+.3*cos(e));L+=skyL(d)*w;W+=w;}
 L/=W;vec3 g=aGnd.rgb*(uKeyCol.rgb*max(uKeyDir.y,0.)*.82+L*.9);if(k==1)L=mix(L,g,.38);if(k==2)L=g;o=vec4(L,1.);}`);
    this.key = ''; this.cur = null;
  }
  // etat physique -> coefficients (par km)
  params(s) {
    const p = s.pressure; // 0..1 (1 = 850 hPa)
    const dust = s.dust, hum = s.humidity;
    const ray = [5.8e-3, 13.5e-3, 33.1e-3].map(x => x * p * .95), rH = 8.2;
    const tau = dust; // epaisseur optique poussiere
    const dE = [1, .985, .97].map(x => x * tau / 11), ssa = this.ssa, dS = dE.map((x, i) => x * ssa[i]);
    const hz = (.0015 + .0042 * hum + s.fog * .05) * smooth(.02, .5, p);
    return { ray, rH, dE, dS, g: [.68, .73, .83], hz, oz: [.65e-3, 1.881e-3, .085e-3].map(x => x * smooth(.25, .9, s.oxygen)), gnd: s.ground };
  }
  // renvoie la transmittance du soleil au sol et l'extinction pour la brume
  update(st, sunY, night) {
    const q = this.q = this.params(st), U = this.ubo, Rg = 3000, Rt = 3080;
    U.set('aRay', [...q.ray, q.rH]); U.set('aDuS', [...q.dS, 11]); U.set('aDuE', [...q.dE, 0]); U.set('aDuG', [...q.g, 0]); U.set('aHz', [q.hz, q.hz * 1.08, 1.7, .78]); U.set('aOz', [...q.oz, 22]);
    U.set('aGeo', [Rg, Rt, .06, 0]); U.set('aGnd', [...q.gnd, 0]); U.set('aNight', [...night, 0]); U.set('aSun', [...this.sunE, sunY]); U.up();
    const key = [...q.ray, ...q.dE, q.hz, ...q.oz, ...q.gnd, ...q.dS].map(x => x.toPrecision(3)).join();
    if (key !== this.key) { this.key = key; this.dirty = true; }
    if (this.dirty) { target(this.trans.f); this.pT.use(); fullscreen(); bind('tTrans', this.trans.t); target(this.ms.f); this.pM.use(); fullscreen(); this.dirty = false; }
  }
  sunE = [10.3, 9.95, 9.35]; ssa = [.976, .868, .665];
  T(mu, h = .06) { // transmittance numerique vers le soleil
    const q = this.q, Rg = 3000, Rt = 3080, r = Rg + h, b = r * mu, D = -b + Math.sqrt(b * b + Rt * Rt - r * r); let o = [0, 0, 0]; const n = 48;
    const mh = -Math.sqrt(1 - Rg * Rg / (r * r)); let t0 = 0;
    for (let i = 0; i < n; i++) { const x = (i + 1) / n, t1 = D * x * x, dt = t1 - t0, t = t0 + dt * .5; t0 = t1; const y = Math.max(0, Math.sqrt(r * r + t * t + 2 * r * t * mu) - Rg), a = Math.exp(-y / q.rH), d = Math.exp(-y / 11), z = Math.exp(-y / 1.7) * q.hz * 1.08, oz = Math.max(0, 1 - Math.abs(y - 22) / 15); for (let k = 0; k < 3; k++) o[k] += (q.ray[k] * a + q.dE[k] * d + z + q.oz[k] * oz) * dt; }
    const f = smooth(-.012, .012, mu - mh); return o.map(x => Math.exp(-x) * f);
  }
  extinction() { const q = this.q; return [0, 1, 2].map(k => (q.ray[k] + q.dE[k] * 1.0 + q.hz * 1.08) / 1000); }
  renderSky(h) { // h : moitie du ciel recalculee, -1 pour tout
    bind('tTrans', this.trans.t); bind('tMs', this.ms.t); target(this.sky.f); if (h >= 0) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, h * 80, 256, 80); } this.pS.use(); fullscreen(); if (h >= 0) gl.disable(gl.SCISSOR_TEST); bind('tSky', this.sky.t); if (h === 1) return; target(this.amb.f); this.pA.use(); fullscreen(); bind('tAmb', this.amb.t);
  }
  bind() { bind('tTrans', this.trans.t); bind('tMs', this.ms.t); bind('tSky', this.sky.t); bind('tAmb', this.amb.t); }
}
