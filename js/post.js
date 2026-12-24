// Image finale : lumiere debordante, rayons du soleil, exposition, rendu film
import { gl, Prog, texture, fbo, msaa, target, fullscreen, FSV, bind, free, caps } from './gl.js?v=dd86f1b9';
export class Post {
  constructor() {
    this.down = new Prog('flou-', FSV, `in vec2 vUv;out vec4 o;uniform sampler2D tP0;uniform vec4 uT;void main(){vec2 e=uT.xy;vec3 a=texture(tP0,vUv+e*vec2(-1.,-1.)).rgb+texture(tP0,vUv+e*vec2(1.,-1.)).rgb+texture(tP0,vUv+e*vec2(-1.,1.)).rgb+texture(tP0,vUv+e*vec2(1.,1.)).rgb;a*=.25;if(uT.w>0.){if(!all(lessThan(abs(a),vec3(6e4))))a=vec3(0.);a=min(a*uT.w,vec3(24.));float l=max(a.r,max(a.g,a.b));a*=smoothstep(.75,2.2,l)*.9+.02;}o=vec4(a,1.);}`);
    this.up = new Prog('flou+', FSV, `in vec2 vUv;out vec4 o;uniform sampler2D tP0;uniform vec4 uT;void main(){vec2 e=uT.xy;vec3 a=texture(tP0,vUv).rgb*4.;a+=(texture(tP0,vUv+vec2(e.x,0.)).rgb+texture(tP0,vUv-vec2(e.x,0.)).rgb+texture(tP0,vUv+vec2(0.,e.y)).rgb+texture(tP0,vUv-vec2(0.,e.y)).rgb)*2.;a+=texture(tP0,vUv+e).rgb+texture(tP0,vUv-e).rgb+texture(tP0,vUv+vec2(e.x,-e.y)).rgb+texture(tP0,vUv+vec2(-e.x,e.y)).rgb;o=vec4(a/16.*uT.z,1.);}`);
    this.rays = new Prog('rayons', FSV, `in vec2 vUv;out vec4 o;uniform sampler2D tP0;uniform vec4 uS;void main(){vec2 d=(uS.xy-vUv);float L=length(d*vec2(uS.w,1.));vec2 s=d/22.*min(1.,.55/max(L,.01));vec3 a=vec3(0.);float w=1.,W=0.;vec2 p=vUv+s*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));for(int i=0;i<22;i++){a+=min(texture(tP0,p).rgb,vec3(3.))*w;W+=w;w*=.94;p+=s;}o=vec4(a/W*uS.z*exp(-L*1.9),1.);}`);
    this.fin = new Prog('image', FSV, `in vec2 vUv;out vec4 o;uniform sampler2D tP0,tP1,tP2,tNoise;uniform vec4 uE;uniform vec4 uG;uniform vec4 uH;uniform vec3 uFlash;
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;v=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
void main(){vec2 u=vUv;vec2 q=u*2.-1.;float r2=dot(q,q);
 vec2 e=uG.xy;vec3 c=texture(tP0,u).rgb;
 if(uG.w>0.){vec3 a=texture(tP0,u+vec2(e.x,0.)).rgb+texture(tP0,u-vec2(e.x,0.)).rgb+texture(tP0,u+vec2(0.,e.y)).rgb+texture(tP0,u-vec2(0.,e.y)).rgb;vec3 s=c+(c-a*.25)*uG.w;c=max(mix(c,s,1.),min(c,a*.25)*.6);}
 if(!all(lessThan(abs(c),vec3(6e4))))c=vec3(0.);c*=uE.x;vec3 b=texture(tP1,u).rgb;c+=b*uE.y;c+=texture(tP2,u).rgb*uE.z;
 // buee et bords du casque
 if(uH.x>0.){float v=smoothstep(1.05,2.1,r2);float f=uH.y*smoothstep(.35,1.15,length(vec2(q.x*.9,q.y+1.25)))*0.;c=mix(c,b*.8+c*.25,v*.55*uH.x);c*=1.-v*.42*uH.x;}
 c*=1.-.17*r2*r2*.5;c=aces(c*1.02);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uE.w);c=mix(c,c*c*(3.-2.*c),.12);
 c=pow(c,vec3(1./2.2));vec2 n=texture(tNoise,gl_FragCoord.xy/256.+uG.z).rg;float g=fract(sin(dot(gl_FragCoord.xy+uG.z*917.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*(.007+.006*(1.-l));c=mix(c,uFlash,uH.z);o=vec4(c,1.);}`);
    this.w = 0;
  }
  resize(w, h) {
    if (w === this.w && h === this.h) return; for (const o of this.all || []) free(o); this.all = []; this.w = w; this.h = h; const keep = o => { this.all.push(o); return o; };
    this.ms = null; if (caps.samples >= 4) { const m = keep(msaa(w, h, gl.RGBA16F, 4)); if (m.ok) this.ms = m; }
    this.hdr = keep(texture({ w, h, ifmt: gl.RGBA16F })); this.hf = keep(fbo(this.hdr));
    if (!this.ms) { const d = keep(texture({ w, h, ifmt: gl.DEPTH_COMPONENT24, min: gl.NEAREST, mag: gl.NEAREST })); this.hf = keep(fbo(this.hdr, undefined, d)); }
    this.lv = []; let a = w >> 1, b = h >> 1; for (let i = 0; i < 6 && a > 6 && b > 6; i++) { const t = keep(texture({ w: a, h: b, ifmt: gl.RGBA16F })), f = keep(fbo(t)); this.lv.push({ t, f }); a >>= 1; b >>= 1; }
    const q = this.lv[1].t; this.ray = keep(texture({ w: q.w, h: q.h, ifmt: gl.RGBA16F })); this.rf = keep(fbo(this.ray));
  }
  begin() { target(this.ms || this.hf); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
  resolve() { if (!this.ms) return; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.hf.f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.f); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }
  end(cw, ch, o) {
    this.resolve(); const L = this.lv; gl.disable(gl.DEPTH_TEST); let src = this.hdr;
    for (let i = 0; i < L.length; i++) { target(L[i].f); bind('tP0', src); this.down.use().v4('uT', .5 / src.w * 1.6, .5 / src.h * 1.6, 0, i ? 0 : o.exposure); fullscreen(); src = L[i].t; }
    let useRays = 0; if (o.sun && o.sun[2] > 0) { target(this.rf); bind('tP0', L[1].t); this.rays.use().v4('uS', o.sun[0], o.sun[1], 1, cw / ch); fullscreen(); useRays = o.rays * o.sun[2]; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = L.length - 1; i > 0; i--) { target(L[i - 1].f); bind('tP0', L[i].t); this.up.use().v4('uT', 1 / L[i].t.w, 1 / L[i].t.h, .85, 0); fullscreen(); } gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.dst ? o.dst.f : null); gl.viewport(0, 0, cw, ch); bind('tP0', this.hdr); bind('tP1', L[0].t); bind('tP2', this.ray);
    this.fin.use().v4('uE', o.exposure, o.bloom, useRays, o.sat).v4('uG', 1 / this.w, 1 / this.h, (o.time * 7.13) % 1, o.sharp).v4('uH', o.helmet, 0, o.flash || 0, 0).v3('uFlash', o.flashC || [1, 1, 1]); fullscreen(); gl.enable(gl.DEPTH_TEST);
  }
}
