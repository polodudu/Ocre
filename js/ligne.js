// Jeu en ligne : un systeme partage par un lien, sans compte (Firebase Realtime Database, par REST et EventSource)
import { S, ev, mod, stage, TURN } from './game.js?v=620d4bff';
import * as Wr from './guerre.js?v=620d4bff';
import { resoudre } from './combat.js?v=620d4bff';
import * as cfg0 from './config.js?v=620d4bff';
export const BASE = () => window.OCRE_BASE || cfg0.BASE, SITE = () => cfg0.SITE || location.origin + location.pathname;
export const SITEOK = !!cfg0.SITE, AMISOK = !!(cfg0.SITE && cfg0.AMIS);
const AL = 'abcdefghjkmnpqrstuvwxyz23456789', code = n => { let s = ''; for (const v of crypto.getRandomValues(new Uint8Array(n))) s += AL[v % AL.length]; return s; };
export const R = { a: {}, b: {}, c: {}, ok: 0, ecart: 0 }; // cartes des joueurs, attaques, cadeaux
export const H = { alerte: null, occupe: () => 1, dit: () => {}, maj: () => {}, fiche: () => {} }; // remplis par main.js
export const now = () => Date.now() + R.ecart, actif = () => !!(BASE() && S.lg), moi = () => S.lg && S.lg.p;
// ---------------------------------------------------------------- echanges
let num = 0, es = null, tFlux = 0;
export async function lire(p) { const r = await fetch(`${BASE()}/${p}.json`); if (!r.ok) throw new Error(r.status + ' ' + p); return r.json(); }
export async function maj(o, vite) { // chaque ecriture porte la preuve de son auteur, dans la meme operation
  const { g, p, s } = S.lg; num = Math.max(num + 1, Date.now()); const r = await fetch(`${BASE()}/.json?print=silent`, { method: 'PATCH', body: JSON.stringify({ [`k/${g}/${p}`]: { s, n: num }, ...o }), keepalive: !!vite }); if (!r.ok) throw new Error('ecriture ' + r.status);
}
const poser = ({ path, data }) => { const K = path.split('/').filter(Boolean); if (!K.length) { const d = data || {}; for (const k of ['a', 'b', 'c']) R[k] = d[k] || {}; } else { let o = R; for (let i = 0; i < K.length - 1; i++) { if (typeof o[K[i]] !== 'object' || !o[K[i]]) o[K[i]] = {}; o = o[K[i]]; } const z = K[K.length - 1]; if (data === null) delete o[z]; else o[z] = data; if (K[0] === 'a' && K[1] === moi() && attendT) { const t = R.a[K[1]] && R.a[K[1]].t; if (typeof t === 'number') R.ecart = Math.round(t - (Date.now() + attendT) / 2); attendT = 0; } } };
let attendT = 0;
export function flux() {
  couper(); if (!actif() || typeof EventSource === 'undefined') return; es = new EventSource(`${BASE()}/r/${S.lg.g}.json`); const lu = f => e => { try { f(JSON.parse(e.data)); } catch (x) { console.warn('flux', x); } R.ok = 1; H.maj(); };
  es.addEventListener('put', lu(poser)); es.addEventListener('patch', lu(d => { if (d && d.data) for (const k in d.data) poser({ path: d.path + '/' + k, data: d.data[k] }); })); es.addEventListener('cancel', () => { R.ok = 0; }); es.onerror = () => { R.ok = 0; if (es && es.readyState === 2) { clearTimeout(tFlux); tFlux = setTimeout(flux, 6000); } H.maj(); };
}
export function couper() { clearTimeout(tFlux); if (es) es.close(); es = null; R.ok = 0; }
// ---------------------------------------------------------------- ce que je montre aux autres
export const debutant = () => S.lg && now() - S.lg.d < 7200e3 && !S.n.agr ? 1 : 0;
const carte = on => ({ j: S.lg.j, n: S.name, pl: S.pl, g: ['p', 't', 'w', 'o', 'v'].map(k => +S.g[k].toFixed(3)), pu: Wr.puissance(), pr: Wr.production(), et: stage(), rp: S.pr || 0, pv: debutant(), nb: S.b.filter(b => b.lv).length, hb: S.co ? Math.floor(S.co.n) : 0, on: on ? 1 : 0, t: { '.sv': 'timestamp' } });
const photo = () => JSON.stringify({ v: 1, b: S.b.filter(b => b.lv).map(b => [b.k, b.x, b.z, +(b.ry || 0).toFixed(2), b.lv, b.dmg ? 1 : 0, b.on || 0, b.id]), u: S.u, q: { armes: S.q.armes || 0, blindage: S.q.blindage || 0, soute: S.q.soute || 0 }, m: { ecr: mod('ecr'), rob: mod('rob'), hum: mod('hum'), arme: mod('arme') }, r: [S.res.fe, S.res.si, S.res.gl].map(Math.floor), ab: Math.round(Wr.abri()), mir: S.n.mir || 0, co: S.co ? { n: Math.floor(S.co.n), so: S.co.so || 0, lv: S.co.lv || 0, j: S.co.j } : null, f: S.f, tz: S.tz, pl: S.pl, g: S.g, n: S.name, t: now() });
const net = (k, v) => (k === 'o' && v && typeof v === 'object') || (k === 'y' && typeof v === 'number') ? undefined : v; // sans les objets 3D
let tC = 0, tP = 0, sale = 1; export const change = () => { sale = 1; };
export function dire(on = 1, vite = 0) { // carte, et photo de la base si elle a change
  if (!actif()) return Promise.resolve(); const { g, p, s } = S.lg, o = { [`r/${g}/a/${p}`]: carte(on) }; tC = 0; if (sale || tP > 150 || vite) { o[`w/${g}/${p}`] = photo(); o[`s/${s}`] = JSON.stringify({ t: S.t, j: S }, net); sale = 0; tP = 0; } attendT = Date.now(); return maj(o, vite).catch(e => { sale = 1; if (vite && Object.keys(o).length > 1) maj({ [`r/${g}/a/${p}`]: o[`r/${g}/a/${p}`] }, 1).catch(() => {}); console.warn(e.message); return e; });
}
// ---------------------------------------------------------------- entrer, sortir
export const lire1 = async g => { const a = await lire(`r/${g}/a`); return a || {}; };
export async function creer(j) { return rejoindre(code(12), j); }
export async function rejoindre(g, j) { S.lg = { g, p: code(9), s: code(26), j: (j || 'Voisin').trim().slice(0, 14) || 'Voisin', d: now() }; sale = 1; num = 0; const e = await dire(1); if (e) throw e; flux(); return S.lg; }
export function quitter() { if (!S.lg) return; const { g, p } = S.lg; maj({ [`r/${g}/a/${p}`]: null, [`w/${g}/${p}`]: null }).catch(() => {}); couper(); delete S.lg; R.a = {}; R.b = {}; R.c = {}; }
export const lien = () => `${SITE()}#g=${S.lg.g}`, lienPerso = () => `${SITE()}#m=${S.lg.g}.${S.lg.p}.${S.lg.s}`;
export const nettoie = t => { const m = String(t || '').match(/#g=([a-z0-9]{10,20})/) || String(t || '').trim().match(/^([a-z0-9]{10,20})$/); return m ? m[1] : null; };
export async function nuage(s) { const t = await lire(`s/${s}`); if (!t) return null; const o = JSON.parse(t); return o && o.j; } // partie gardee en ligne
// transporter une partie d'un site a l'autre par un lien
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, d64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const tuyau = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(T)).arrayBuffer());
export async function emballer(o) { const u = new TextEncoder().encode(JSON.stringify(o)); return typeof CompressionStream === 'undefined' ? '0' + b64(u) : '1' + b64(await tuyau(u, new CompressionStream('deflate'))); }
export async function deballer(t) { const u = d64(t.slice(1)); return JSON.parse(new TextDecoder().decode(t[0] === '1' ? await tuyau(u, new DecompressionStream('deflate')) : u)); }
// ---------------------------------------------------------------- voisins
export const enLigne = id => { const c = R.a[id]; return !!(c && c.on && now() - c.t < 110e3); };
export const amis = () => { const m = moi(); return Object.keys(R.a).filter(i => i !== m && R.a[i] && R.a[i].pl && R.a[i].n).map(i => ({ id: i, ...R.a[i] })); };
const phase = id => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 100003; return h / 100003 * 1.5 - .75; };
// place de chaque voisin sur son orbite : la sienne si elle est libre, sinon la plus proche sans chevauchement
const placer = (L, FX) => { const P = [[S.pl.o, 0], ...Wr.POSTES.map(p => [p.o, FX[p.id]])]; for (const b of [...L].sort((x, y) => (x.id < y.id ? -1 : 1))) { let best = b.f, bs = -1e9; for (let i = -7; i <= 7; i++) { const f = i * .115, d = Math.min(1, ...P.map(q => Math.hypot((q[0] - b.o) * 82, (q[1] - f) * 148) / 92)), s = d * 6 - Math.abs(f - b.f); if (s > bs) { bs = s; best = f; } } b.f = best; P.push([b.o, best]); } return L; };
export const planetes = (FX = {}) => { const f0 = phase(moi() || 'moi'); return placer(amis().map(a => ({ id: a.id, k: 'ami', n: a.n, j: a.j, o: a.pl.o, pl: a.pl, g: { p: a.g[0], t: a.g[1], w: a.g[2], o: a.g[3], v: a.g[4] }, f: Math.max(-.8, Math.min(.8, phase(a.id) - f0)), s: a.j, on: enLigne(a.id), r: 20, c: a })), FX); };
export const classement = k => { const v = { pr: c => c.pr, pu: c => c.pu, vie: c => c.g.reduce((x, y) => x + y, 0) / 5, hb: c => c.hb || 0 }[k], m = moi(), me = m ? { id: m, moi: 1, j: S.lg.j, n: S.name, pl: S.pl, g: ['p', 't', 'w', 'o', 'v'].map(q => S.g[q]), pr: Wr.production(), pu: Wr.puissance(), hb: S.co ? Math.floor(S.co.n) : 0, on: 1 } : null; return [...amis(), ...(me ? [me] : [])].map(c => ({ ...c, val: v(c) || 0 })).sort((a, b) => b.val - a.val); };
export const refus = c => c.rp > now() ? { rp: c.rp - now() } : c.pv ? { pv: 1 } : null;
export const espion = id => { const e = (S.es || {})[id]; return e && now() - e.t < 3 * 3600e3 ? e : null; };
const monde = p => ({ b: p.b.map(a => ({ k: a[0], x: a[1], z: a[2], ry: a[3], lv: a[4], dmg: a[5], on: a[6] || undefined, id: a[7], end: 0 })), u: p.u, q: p.q });
const contre = (p, att, sd, dr) => Wr.cfgBase(att, sd, dr, monde(p), k => p.m[k] || 1);
export const estime = b => { const e = espion(b.id); return e ? (u, s) => contre(e.p, { u, m: Wr.bonus() }, s, s % 628 / 100) : null; };
export const garde = e => { const c = contre(e.p, { u: {}, m: {} }, 1, 0); return { u: c.def.u, tours: c.tours, ecran: c.ecran, butin: { fe: Math.floor(Math.max(0, e.p.r[0] - e.p.ab) * .35), si: Math.floor(Math.max(0, e.p.r[1] - e.p.ab) * .35), gl: Math.floor(Math.max(0, e.p.r[2] - e.p.ab) * .35) } }; };
export async function visite(id) { const t = await lire(`w/${S.lg.g}/${id}`); if (!t) return null; const p = JSON.parse(t), c = R.a[id] || {}; return { ...monde(p), ami: id, j: c.j, name: p.n, pl: p.pl, g: p.g, f: p.f || {}, n: { mir: p.mir }, co: p.co || null, tz: p.tz, res: { fe: 0, si: 0, gl: 0, da: 0 }, sp: {} }; }
export const heureDe = tz => t => { const v = (t || Date.now()) / TURN + tz; return (v - Math.floor(v)) * 24; };
// ---------------------------------------------------------------- flottes envoyees chez un ami
export function parti(f) { if (f.m !== 'att') return; f.b = code(14); S.n.agr = 1; envoyer(f); }
const envoyer = f => { f.te = Date.now(); return maj({ [`r/${S.lg.g}/b/${f.b}`]: { a: moi(), d: f.to, an: S.name, aj: S.lg.j, dn: f.n, u: f.u, m: Wr.bonus(), t0: f.t0 + R.ecart, t1: f.t1 + R.ecart, sd: Math.floor(Math.random() * 1e9), dr: +(Math.random() * 6.28).toFixed(2), so: S.q.soute || 0, h: f.u.spectre ? 1 : 0 } }).catch(e => console.warn(e.message)); };
export const rappel = f => { if (f.b) maj({ [`r/${S.lg.g}/b/${f.b}`]: null }).catch(() => {}); };
const deja = i => (S.bv || []).includes(i), noter = i => { S.bv = [...(S.bv || []), i].slice(-80); };
ev.sub('amis', (f, quiet) => arrive(f, quiet));
async function arrive(f, quiet) { // la flotte est au-dessus de chez l'ami
  if (f.occ || !actif() || !R.ok) return; f.occ = 1; try {
    if (f.m === 'esp') { const t = await lire(`w/${S.lg.g}/${f.to}`); if (t) { S.es = { ...(S.es || {}), [f.to]: { t: now(), p: JSON.parse(t) } }; if (!quiet) ev.emit('espion', f, 0); } rentre(f); }
    else if (f.m === 'don') { await maj({ [`r/${S.lg.g}/c/${code(12)}`]: { a: moi(), d: f.to, an: S.name, aj: S.lg.j, r: f.butin, t: now() } }); f.butin = null; rentre(f); if (!quiet) H.dit(`Cadeau livré à ${f.n}`); }
  } catch (e) { console.warn(e.message); } delete f.occ;
}
const rentre = f => { f.att = 0; f.st = 1; f.t2 = S.t + f.d; };
// ---------------------------------------------------------------- batailles entre joueurs
const encours = new Set();
export const compte = (rec, cfg) => ({ win: rec.win, t: rec.t, pD: rec.pD || {}, pA: rec.pA || {}, tours: rec.tours || [], m: rec.m, ec: rec.ec, cfg });
const publier = (id, B, r, cfg, butin, cote) => { const g = S.lg.g; return maj({ [`r/${g}/b/${id}/r`]: JSON.stringify({ win: r.win, t: r.t, pD: r.pD, pA: r.pA, tours: r.tours, m: r.m, ec: r.ec, butin: butin || {}, par: moi() }), [`f/${g}/${id}`]: { a: B.a, d: B.d, j: JSON.stringify(cfg) }, ...(cote === 'd' ? { [`r/${g}/b/${id}/xd`]: 1 } : {}) }); };
export const filmDe = async id => { const o = await lire(`f/${S.lg.g}/${id}`); return o && JSON.parse(o.j); };
async function tranche(id, B, cote) { // le calcul est fait par celui qui est la, avec les memes chiffres pour tous
  if (encours.has(id)) return; encours.add(id); try {
    const att = { u: { ...B.u }, m: B.m || {} }; if (cote === 'd') { const cfg = Wr.cfgBase(att, B.sd, B.dr), r = resoudre(cfg); await defendu(id, B, cfg, r, 0); }
    else { const t = await lire(`w/${S.lg.g}/${B.d}`); if (!t) return; const p = JSON.parse(t), cfg = contre(p, att, B.sd, B.dr), r = resoudre(cfg), l = {}; if (r.win) ['fe', 'si', 'gl'].forEach((q, i) => { l[q] = Math.max(0, p.r[i] - p.ab) * .35; }); await publier(id, B, r, cfg, r.win ? Wr.partage(l, Wr.soute(Wr.reste(B.u, r.pA), B.so)) : {}, 'a'); }
  } catch (e) { console.warn('bataille', e.message); } setTimeout(() => encours.delete(id), 8000);
}
async function defendu(id, B, cfg, r, vu) { if (deja(id)) return; noter(id); const Q = Wr.subir(cfg, r, { id, n: `${B.aj} (${B.an})`, l: 0, soute: Wr.soute(Wr.reste(B.u, r.pA), B.so) }); Q.ami = 1; Q.vu = vu; S.pr = now() + 6 * 3600e3; sale = 1; H.fiche(Q, vu); await publier(id, B, r, cfg, Q.butin, 'd'); }
export const finLive = (id, B, Q) => { noter(id); Q.ami = 1; S.pr = now() + 6 * 3600e3; sale = 1; publier(id, B, Q.r, Q.cfg, Q.butin, 'd').catch(e => console.warn(e.message)); };
async function applique(id, B) { // le resultat existe : chacun en tire les consequences une seule fois
  if (encours.has(id)) return; encours.add(id); try {
    const rec = JSON.parse(B.r), g = S.lg.g, r = compte(rec); if (B.a === moi() && !B.xa) { const f = S.fl.find(f => f.b === id); if (f && !deja(id)) { noter(id); const Q = Wr.rapport({ id, t: S.t, k: 'att', to: B.d, n: `${B.dn}`, l: 0, ami: 1, r, vu: 0 }); Wr.sauve(Q, f.u); f.u = Wr.reste(f.u, r.pA); f.butin = r.win ? { ...rec.butin } : null; if (f.butin) Q.butin = f.butin; if (r.win) S.n.vic = (S.n.vic || 0) + 1; Wr.epaves(Q, f); if (Object.keys(f.u).length) rentre(f); else S.fl.splice(S.fl.indexOf(f), 1); H.fiche(Q, 0); } await maj({ [`r/${g}/b/${id}/xa`]: 1 }); }
    if (B.d === moi() && !B.xd) { if (!deja(id)) { const cfg = await filmDe(id); noter(id); const Q = Wr.subir(cfg, r, { id, n: `${B.aj} (${B.an})`, l: 0, soute: 1e9, butin: rec.butin }); Q.ami = 1; Q.vu = 0; S.pr = B.t1 + 6 * 3600e3; sale = 1; H.fiche(Q, 0); } await maj({ [`r/${g}/b/${id}/xd`]: 1 }); }
  } catch (e) { console.warn('resultat', e.message); } setTimeout(() => encours.delete(id), 5000);
}
export const menaces = () => { const m = moi(), t = now(); return Object.keys(R.b).map(i => ({ id: i, ...R.b[i] })).filter(b => b.d === m && !b.r && b.a && b.t1 > t && (!b.h || b.t1 - t < 9000)).sort((a, b) => a.t1 - b.t1); };
export const nouvelles = () => Object.keys(R.b).map(i => ({ id: i, ...R.b[i] })).filter(b => b.r).sort((a, b) => b.t1 - a.t1).slice(0, 12).map(b => ({ ...b, r: JSON.parse(b.r) }));
let dernier = 0; export function tick(dt) { // une fois par seconde environ
  if (!actif()) return; tC += dt; tP += dt; if (tC > 45 && !document.hidden) dire(1); dernier += dt; if (dernier < 1 || !R.ok) return; dernier = 0; const t = now(), m = moi(), g = S.lg.g;
  for (const id in R.b) { const B = R.b[id]; if (!B || !B.a || !B.t1) continue; const A = B.a === m, D = B.d === m; if (!A && !D) continue;
    if (B.r) { if ((A && !B.xa) || (D && !B.xd)) applique(id, B); else if (t - B.t1 > 4 * 86400e3) maj({ [`r/${g}/b/${id}`]: null, [`f/${g}/${id}`]: null }).catch(() => {}); continue; }
    if (D) { if (t < B.t1) { if ((!B.h || B.t1 - t < 9000) && B.t1 - t < 170e3 && !H.occupe()) H.alerte(id, B); } else if (!H.enCours(id)) { if (t - B.t1 < 45e3 && !H.occupe()) H.alerte(id, { ...B, t1: t + 3000 }); else if (t - B.t1 > 20e3) tranche(id, B, 'd'); } }
    else if (t > B.t1 + 22e3 && (!enLigne(B.d) || t > B.t1 + 260e3)) tranche(id, B, 'a'); }
  for (const id in R.c) { const c = R.c[id]; if (!c || c.d !== m) continue; if (!deja(id)) { noter(id); for (const q of ['fe', 'si', 'gl']) S.res[q] += (c.r && c.r[q]) || 0; H.dit(`${c.aj} t'envoie un cadeau`, c.r); } maj({ [`r/${g}/c/${id}`]: null }).catch(() => {}); }
  for (const f of S.fl) if (f.att && f.m !== 'att') arrive(f); else if (f.m === 'att' && f.b && !f.st && !R.b[f.b] && Date.now() - (f.te || 0) > 15000 && !deja(f.b)) { if (f.att) rentre(f); else envoyer(f); }
}
