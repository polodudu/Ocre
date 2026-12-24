// La mer et les lacs : surface, reflets du ciel et des montagnes, ecume, banquise
import { gl, Prog, texture, fbo, target, fullscreen, FSV, bind, buffer, vao, mips } from './gl.js?v=2d6470d1';
import { COMMON, SHADOWS, HEIGHT } from './glsl.js?v=2d6470d1';
export class Water {
  constructor() {
    const S = 512; this.nm = texture({ w: S, h: S, ifmt: gl.RGBA8, wrap: gl.REPEAT, mips: true, aniso: 8 }); const f = fbo(this.nm); target(f);
    const p = new Prog('vagues', FSV, `in vec2 vUv;out vec4 o;float h(float x){return fract(sin(x*127.1)*43758.5453);}void main(){vec2 g=vec2(0.);float H=0.;for(int i=0;i<56;i++){float f=float(i);float m=2.+floor(pow(h(f+.3),1.6)*21.);float a=h(f+7.7)*6.2832;vec2 k=floor(vec2(cos(a),sin(a))*m+.5);if(dot(k,k)<1.)k=vec2(3.,1.);float A=1./pow(length(k),1.25);float t=dot(k,vUv)*6.2832+h(f+3.1)*6.2832;float s=sin(t);H+=A*(1.-abs(s))*2.-A;g+=-A*k*cos(t)*sign(s)*.72;g+=A*k*cos(t+1.3)*.55;}g*=.052;vec3 n=normalize(vec3(-g,1.));o=vec4(n.xy*.5+.5,H*.09+.5,1.);}`);
    p.use(); fullscreen(); mips(this.nm); gl.deleteFramebuffer(f.f);
    const v = [], ix = [], A = 112, R = 74; v.push(0, 0); for (let r = 1; r <= R; r++) { const d = 1.1 * Math.pow(1.152, r) + r * .35; for (let a = 0; a < A; a++) { const t = (a + (r & 1) * .5) / A * 6.2831853; v.push(Math.cos(t) * d, Math.sin(t) * d); } }
    const at = (r, a) => 1 + (r - 1) * A + ((a % A + A) % A); for (let a = 0; a < A; a++) ix.push(0, at(1, a + 1), at(1, a)); for (let r = 1; r < R; r++) for (let a = 0; a < A; a++) { const o = r & 1; const p0 = at(r, a), p1 = at(r, a + 1), q0 = at(r + 1, a + (o ? 0 : 0)), q1 = at(r + 1, a + 1); if (o) ix.push(p0, p1, q1, p0, q1, q0); else ix.push(p0, p1, q0, p1, q1, q0); }
    this.n = ix.length; this.va = vao([[buffer(new Float32Array(v)), [[0, 2, gl.FLOAT, 0, 0, 0]]]], buffer(new Uint32Array(ix), gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER));
    this.pr = new Prog('mer', COMMON + HEIGHT + `layout(location=0) in vec2 aP;out vec3 vW;uniform sampler2D tM0;uniform vec4 uLv;void main(){vec2 p=aP+uCam.xz;float d=length(aP);float y=uLv.x;float k=1.-smoothstep(40.,260.,d);if(k>0.){float t=uCam.w;y+=((textureLod(tM0,p/38.+vec2(t*.021,t*.012),1.).b-.5)*.55+(textureLod(tM0,p/17.-vec2(t*.02,-t*.031),1.).b-.5)*.22)*k*(.5+uWind.z*.5);}vW=vec3(p.x,y,p.y);gl_Position=uVP*vec4(vW,1.);}`,
      COMMON + SHADOWS + HEIGHT + `in vec3 vW;layout(location=0) out vec4 oC;uniform sampler2D tM0;uniform sampler2DArray tSolC,tSolN;uniform vec4 uIce,uLv;uniform vec3 uTint[16];
vec2 W(vec2 p){return texture(tM0,p).rg*2.-1.;}
void main(){vec3 wp=vW;if((distance(wp.xz,uLake.xy)<uLake.z)!=(uLv.y>.5))discard;vec3 v=uCam.xyz-wp;float dist=length(v);vec3 V=v/dist;float hT=hBase(wp.xz);float dep=wp.y-hT;if(dep<-.6)discard;
 float t=uCam.w;vec2 p=wp.xz;float fd=smoothstep(30.,600.,dist);vec2 n=W(p/3.1+vec2(t*.031,t*.017))*.34*(1.-fd)+W(p/9.7+vec2(-t*.018,t*.021))*.50*(1.-fd*.7)+W(p/41.+vec2(t*.009,-t*.0074))*.55+W(p/170.+vec2(t*.0031,t*.0017))*.35*fd;
 float calm=smoothstep(0.,2.2,dep);n*=(.35+.65*calm)*(.55+.45*uWind.z)*.62;n+=(hash2(p+floor(t*24.))-.5)*uWorld.w*.22*(1.-fd);vec3 N=normalize(vec3(n.x,1.,n.y));float q0=dot(N,V);if(q0<.09)N=normalize(N+V*(.09-q0)*1.15);float nv=max(dot(N,V),.02);
 vec3 R=reflect(-V,N);R.y=abs(R.y)+.004;R=normalize(R);float F=.02+.98*pow(1.-nv,5.)*mix(1.,.62,fd);
 vec3 sky=skyRefl(R,.03);
 // reflets du relief : marche courte dans la carte des hauteurs
 {float s=6.;float hit=0.;vec3 q=wp;float px=0.;for(int i=0;i<16;i++){q=wp+R*s;ivec2 c=ivec2((q.xz+2048.)*.5);float g=(c.x<0||c.y<0||c.x>2047||c.y>2047)?hFar(q.xz):texelFetch(tHeight,c,0).r;if(g>q.y+.1){hit=sat((g-q.y)/(.8+s*.085));break;}s*=1.42;if(q.y>700.)break;}
  if(hit>0.){float g0=hBase(q.xz+vec2(12.,0.))-hBase(q.xz-vec2(12.,0.)),g1=hBase(q.xz+vec2(0.,12.))-hBase(q.xz-vec2(0.,12.));vec3 gn=normalize(vec3(-g0,24.,-g1));float gr=uWorld.y*smoothstep(.6,.85,gn.y)*smoothstep(260.,60.,q.y);vec3 al=mix(uTint[1]*.25,vec3(.055,.085,.028),gr);al=mix(al,vec3(.7),smoothstep(uWorld2.x+30.,uWorld2.x+110.,q.y));vec3 L=al*(uKeyCol.rgb*sat(dot(gn,uKeyDir.xyz))*sunVis(q)+ambient(gn));float D=s+dist;vec3 T=exp(-uFog.rgb*D);sky=mix(sky,L,T*hit*mix(1.,.72,fd));}}
 float sh=sunVis(wp)*cloudSh(wp);float rg=mix(.055,.17,fd);vec3 sp=spec(N,V,uKeyDir.xyz,rg,vec3(.02))*uKeyCol.rgb*sh;
 float k=dep*(1.+.7/max(V.y,.22));vec3 T=exp(-vec3(.34,.085,.062)*k*.4);vec3 sc=vec3(.010,.060,.066)*(uKeyCol.rgb*max(uKeyDir.y,0.)*sh*.9+ambU()*.9)*(1.-exp(-k*.22));sc+=vec3(.02,.16,.13)*uKeyCol.rgb*sh*pow(max(dot(V,-uKeyDir.xyz),0.),3.)*.12*calm;
 vec3 c=sky*F+sc*(1.-F)+sp;float a=(1.-F)*exp(-k*.10);
 // ecume du rivage
 float sw=sin(t*.55+texture(tNoise,p/60.).r*9.+dep*2.4)*.5+.5;float fo=smoothstep(.20+sw*.16,.02,dep)*smoothstep(.42,.70,texture(tNoise,p/2.9+n*.12).g*.6+texture(tM0,p/6.+t*.01).b*.5);fo+=smoothstep(.60,.68,texture(tM0,p/38.+vec2(t*.021,t*.012)).b)*.25*uWind.z*(1.-fd)*calm;fo=sat(fo);
 vec3 fc=vec3(.80)*(uKeyCol.rgb*max(uKeyDir.y,.0)*sh+ambU());c=mix(c,fc,fo);a*=1.-fo;
 // banquise
 if(uIce.x>0.){float pl=texture(tNoise,p/83.).b*.55+texture(tNoise,p/23.).g*.45;float ic=smoothstep(1.-uIce.x-.05,1.-uIce.x+.03,pl*.8+.12);if(ic>.01){vec3 g=texture(tSolC,vec3(p/8.,9.)).rgb,m=texture(tSolN,vec3(p/8.,9.)).xyz;vec3 In=normalize(vec3((m.x*2.-1.)*.35,1.,(m.y*2.-1.)*.35));float sn=smoothstep(.35,.6,texture(tNoise,p/31.+.5).r);vec3 al=mix(g*uTint[10]*vec3(.52,.62,.70),vec3(.50,.55,.60),sn*.7);vec3 L=al*(uKeyCol.rgb*sat(dot(In,uKeyDir.xyz))*sh+ambient(In));vec3 r2=reflect(-V,In);r2.y=abs(r2.y);L+=skyRefl(r2,.3)*(.03+.5*pow(1.-nv,5.))*(1.-sn);c=mix(c,L,ic);a*=1.-ic;}}
 float ed=smoothstep(-.05,.12,dep);c*=ed;a=mix(1.,a,ed);
 vec3 fg=applyFog(c/max(1.-a,.02),wp);c=fg*max(1.-a,.02);c=mix(c,fg*(1.-a),step(.02,1.-a));oC=vec4(c,a);}`);
  }
  draw(o) {
    bind('tM0', this.nm); const p = this.pr.use(); p.v4('uIce', o.ice, 0, 0, 0); p.fv3('uTint', o.tint); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.va); for (const [lv, k] of o.lv) { p.v4('uLv', lv, k, 0, 0); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_INT, 0); } gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND);
  }
}
