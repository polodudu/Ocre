// Etat visuel du monde : heure, meteo, et traduction de la terraformation en ciel, eau, vie
import { gl, UBO } from './gl.js?v=dc34a0a7';
import { FRAME_FIELDS } from './glsl.js?v=dc34a0a7';
import { SANS, teindre } from './monde.js?v=dc34a0a7';
import { clamp, lerp, smooth, norm, mix3, mat, persp, viewFrom, mul, invert, cross, TAU } from './math.js?v=dc34a0a7';
export const DAY = 1440; // secondes reelles par jour de la planete
export const LAT = 27 * Math.PI / 180, DEC = -12 * Math.PI / 180;
const H0 = Math.acos(-Math.tan(LAT) * Math.tan(DEC)) / TAU * 24; export const RISE = 12 - H0, SETS = 12 + H0; // lever et coucher du soleil
const t4 = (r, g, b) => [r * 4, g * 4, b * 4];
// albedos (lineaires) x4, meme ordre que uTint
const DESERT = [t4(.40, .205, .098), t4(.335, .160, .082), t4(.275, .145, .088), t4(.38, .21, .125), t4(.47, .295, .175), t4(.35, .150, .078), t4(.205, .085, .060), t4(.078, .068, .066), t4(.46, .355, .265), t4(.235, .150, .108), t4(.36, .50, .60), t4(.82, .87, .92), t4(.128, .150, .052), t4(.066, .108, .030), t4(.110, .075, .043), t4(.128, .138, .050)];
const MOIST = [t4(.36, .235, .135), t4(.230, .150, .090), t4(.225, .155, .105), t4(.31, .215, .145), t4(.42, .30, .20), t4(.31, .175, .105), t4(.19, .105, .078), t4(.078, .070, .068), t4(.33, .27, .20), t4(.215, .160, .122), t4(.36, .50, .60), t4(.82, .87, .92), t4(.128, .150, .052), t4(.066, .108, .030), t4(.110, .075, .043), t4(.128, .138, .050)];
export const LAKE = [330, -860, 345]; // le grand cratere se remplit avant la mer
export class Env {
  constructor() {
    this.ubo = new UBO(0, FRAME_FIELDS); this.hour = 8.2; this.time = 0; this.storm = 0; this.rain = 0; this.flash = 0; this.wind = [1, .3]; this.fogT = 0;
    this.st = { p: 0, t: 0, w: 0, o: 0, v: 0 }; this.cloudBias = 0; this.view = mat(); this.proj = mat(); this.vp = mat(); this.ivp = mat(); this.tint = new Float32Array(48); this.mirrorOn = 0; this.shake = 0;
    this.pl = new Float32Array(48); this.scan = [0, 0, 0, 0]; this.sh = { m: new Float32Array(32), p: [0, 0, 0, 0] }; this.lampOn = 0; this.pal = SANS; this.sunK = 1; this.sunC = [1, 1, 1];
  }
  look() { // grandeurs derivees
    const s = this.st, o = this.o || (this.o = {}); const p = .008 + .992 * Math.pow(s.p, 1.15);
    o.pressure = p; o.oxygen = s.o; o.humidity = clamp(s.w * 1.1) * smooth(.1, .4, s.p);
    const clean = smooth(.12, .62, s.w); o.dust = lerp(.38, .05, clean) + this.storm * lerp(1.7, .5, clean); o.fog = this.fogT * (.4 + .6 * s.w) + this.rain * .5;
    o.cover = clamp(lerp(.12, .30, smooth(.05, .4, s.p)) + .30 * smooth(.12, .6, s.w) + this.cloudBias * (.12 + .3 * s.w) + this.rain * .28, 0, .97);
    o.sea = s.w < .10 ? -70 : lerp(-54, 0, Math.pow(smooth(.10, .92, s.w) * .55 + .45 * clamp((s.w - .10) / .82), .92)); o.lake = s.w < .07 ? -60 : lerp(-23.5, 0, Math.pow(clamp((s.w - .07) / .55), .62)); o.river = smooth(.30, .62, s.w); o.veg = s.v; o.forest = smooth(.42, .80, s.v);
    o.snowline = lerp(2900, 330, smooth(.32, .6, s.w)) + 60 * s.t; o.frost = 1 - smooth(.12, .31, s.t); o.ice = 1 - .72 * smooth(.24, .82, s.t); o.dustCover = 1 - .85 * clean; o.moist = smooth(.25, .75, s.w);
    const g = mix3([.27, .135, .072], [.17, .125, .075], o.moist); o.ground = mix3((teindre(this.pal, ...g, g, 0), g), [.075, .10, .035], smooth(.25, .9, s.v) * .7); o.temp = s.t < .30 ? -63 + 63 * Math.pow(s.t / .30, .8) : 16 * (s.t - .30) / .70; return o;
  }
  seaAt(x, z) { const o = this.o || this.look(); return Math.hypot(x - LAKE[0], z - LAKE[1]) < LAKE[2] ? o.lake : o.sea; }
  sun(h) { const H = (h - 12) / 24 * TAU, sl = Math.sin(LAT), cl = Math.cos(LAT), sd = Math.sin(DEC), cd = Math.cos(DEC); return norm([-cd * Math.sin(H), sl * sd + cl * cd * Math.cos(H), sl * cd * Math.cos(H) - cl * sd]); }
  step(dt) {
    this.time += dt; this.hour = this.clock ? this.clock() : (this.hour + dt * 24 / DAY) % 24; const o = this.look(); const S = this.sunDir = this.sun(this.hour); this.day = smooth(-.10, .05, S[1]);
    const sunUp = S[1] > -.045; const nx = (this.hour + 12) % 24 / 24; // 0 = midi, .5 = minuit
    const nd = norm([Math.sin((nx - .5) * TAU * .9) * .95, .72, .95]); const was = this.keySun; this.keySun = sunUp; this.keySwap = was !== undefined && was !== sunUp;
    this.keyDir = sunUp ? norm([S[0], Math.max(S[1], .012), S[2]]) : nd; this.night = 1 - this.day;
  }
  // T : transmittance du soleil, renvoie l'exposition
  light(T, sunE) {
    const S = this.sunDir, o = this.o, nightI = .055 * smooth(-.045, -.13, S[1]) * (1 - .6 * clamp(o.cover - .3)); const f = smooth(-.045, .02, S[1]);
    this.keyCol = this.keySun ? T.map((x, i) => x * sunE[i] * this.sunC[i] / Math.PI * f) : [.86 * nightI, .88 * nightI, .98 * nightI];
    this.nightRad = [.0040, .0052, .0085].map(x => x * smooth(.02, -.14, S[1]) * 1.6);
    const e = S[1], ex = e > .30 ? 1 : e > .05 ? lerp(2.25, 1, (e - .05) / .25) : e > -.07 ? lerp(5.4, 2.25, (e + .07) / .12) : e > -.2 ? lerp(9.4, 5.4, (e + .2) / .13) : 9.4;
    const k = 1 + .75 * clamp((o.dust - .4) / 1.6) + .10 * o.cover; return (this.expo = ex * k * lerp(.95, 1.18, smooth(.2, .7, this.st.w)));
  }
  tints() { const k = this.o.moist, a = this.tint; for (let i = 0; i < 16; i++) { for (let c = 0; c < 3; c++) a[i * 3 + c] = lerp(DESERT[i][c], MOIST[i][c], k); if (i < 10) teindre(this.pal, a[i * 3], a[i * 3 + 1], a[i * 3 + 2], a, i * 3); } return a; }
  camera(pos, yaw, pitch, roll, fov, asp, near = .18) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); const f = [sy * cp, sp, -cy * cp]; let r = [cy, 0, sy]; let u = cross(r, f); if (roll) { const c = Math.cos(roll), s = Math.sin(roll), r2 = r.map((x, i) => x * c + u[i] * s); u = u.map((x, i) => x * c - r[i] * s); r = r2; }
    this.pos = pos; this.fwd = f; this.right = r; this.up = u; this.fov = fov; this.asp = asp; viewFrom(this.view, r, u, f.map(x => -x), pos); persp(this.proj, fov, asp, near, 46000); mul(this.vp, this.proj, this.view); invert(this.ivp, this.vp);
  }
  dans() { // la meme image, mais entre quatre murs : pas de soleil, pas d'air, une lumiere qui tombe du plafond
    const U = this.ubo; U.set('uVP', this.vp); U.set('uView', this.view); U.set('uProj', this.proj); U.set('uInvVP', this.ivp); U.set('uShM', this.sh.m); U.set('uCam', [...this.pos, this.time % 3600]); U.set('uKeyDir', [...this.keyDir, 1]); U.set('uKeyCol', [...this.keyCol, this.expo]); U.set('uSunDir', [0, 1, 0, 1]); U.set('uFog', [1e-7, 1e-7, 1e-7, 0]); U.set('uMist', [0, -1e4, 1, 0]); U.set('uWorld', [-900, 0, 0, 0]); U.set('uWorld2', [2e4, 0, 0, 0]);
    U.set('uWind', [1, 0, 0, 1]); U.set('uScan', [0, 0, 0, 0]); U.set('uShP', [this.sh.p[0], this.sh.p[1], this.sh.p[2], 0]); U.set('uLamp', [0, 0, 0, 0]); U.set('uMisc', [0, 1, 20, 0]); U.set('uPL', this.pl); U.set('uLake', [0, 0, 0, -900]); U.set('uBig', [0, 0, 0, 0]); U.set('uBigB', [0, 0, 0, 0]); U.up();
  }
  upload(ext) {
    const U = this.ubo, o = this.o; U.set('uVP', this.vp); U.set('uView', this.view); U.set('uProj', this.proj); U.set('uInvVP', this.ivp); U.set('uShM', this.sh.m); U.set('uCam', [...this.pos, this.time % 3600]);
    U.set('uKeyDir', [...this.keyDir, this.keySun ? 1 : 0]); U.set('uKeyCol', [...this.keyCol, this.expo]); U.set('uSunDir', [...this.sunDir, this.day]); U.set('uFog', [...ext, this.storm]);
    const mist = (.00035 * smooth(.2, .6, this.st.w) + this.fogT * .0035 * smooth(.05, .4, this.st.w) + this.rain * .0009) * smooth(.05, .3, this.st.p) + this.storm * .0055;
    U.set('uMist', [mist, Math.max(o.sea, -30) - 6, this.storm > .05 ? 120 : 26, 0]); U.set('uWorld', [o.sea, o.veg, o.river, this.rain]); U.set('uWorld2', [o.snowline, o.frost, o.dustCover, o.ice]);
    U.set('uWind', [this.wind[0], this.wind[1], .5 + this.storm, this.sunK]); U.set('uScan', [this.scan[0], this.scan[1], this.scan[2], this.scan[3] / Math.max(.6, this.expo)]); U.set('uShP', [this.sh.p[0], this.sh.p[1], this.sh.p[2], o.cover]); U.set('uLamp', [this.lampOn * smooth(.10, .75, this.night + this.storm * .25) * .22, this.flash, 0, 0]); U.set('uMisc', [this.night, this.detail ?? 1, o.temp, o.forest]); U.set('uPL', this.pl); U.set('uLake', [...LAKE, o.lake]); U.set('uBig', this.big || [0, 0, 0, 0]); U.set('uBigB', this.bigB || [0, 0, 0, 0]); U.up();
  }
}
