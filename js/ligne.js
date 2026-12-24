// Jeu en ligne : un systeme partage par un lien, sans compte (Firebase Realtime Database, par REST et EventSource)
import { S, ev, mod, stage, TURN } from './game.js?v=3d820b77';
import * as Wr from './guerre.js?v=3d820b77';
import { espece } from './peuple.js?v=3d820b77';
import { VOIS, placesVois } from './monde.js?v=3d820b77';
import { resoudre } from './combat.js?v=3d820b77';
import * as cfg0 from './config.js?v=3d820b77';
export const BASE = () => window.OCRE_BASE || cfg0.BASE, SITE = () => cfg0.SITE || location.origin + location.pathname;
export const SITEOK = !!cfg0.SITE, AMISOK = !!(cfg0.SITE && cfg0.AMIS);
const AL = 'abcdefghjkmnpqrstuvwxyz23456789', code = n => { let s = ''; for (const v of crypto.getRandomValues(new Uint8Array(n))) s += AL[v % AL.length]; return s; };
export const R = { a: {}, b: {}, c: {}, m: {}, e: {}, p: {}, ok: 0, ecart: 0, neuf: undefined }; // cartes des joueurs, attaques, cadeaux, messages, echanges, pactes ; neuf : 0 si la base ne connait pas encore les trois derniers
export const H = { alerte: null, occupe: () => 1, dit: () => {}, maj: () => {}, fiche: () => {}, // remplis par main.js
  manque: () => '', dire: () => '', prendre: () => {}, rendre: () => {}, livre: () => 0, sauve: () => {}, courrier: () => {} }; // remplis par voisins.js : marchandises, vaisseaux, un mot a l'ecran
export const now = () => Date.now() + R.ecart, actif = () => !!(BASE() && S.lg), moi = () => S.lg && S.lg.p;
// ---------------------------------------------------------------- echanges
let num = 0, es = null, tFlux = 0;
export async function lire(p) { const r = await fetch(`${BASE()}/${p}.json`); if (!r.ok) throw new Error(r.status + ' ' + p); return r.json(); }
export async function maj(o, vite) { // chaque ecriture porte la preuve de son auteur, dans la meme operation
  const { g, p, s } = S.lg; num = Math.max(num + 1, Date.now()); const r = await fetch(`${BASE()}/.json?print=silent`, { method: 'PATCH', body: JSON.stringify({ [`k/${g}/${p}`]: { s, n: num }, ...o }), keepalive: !!vite }); if (!r.ok) throw new Error('ecriture ' + r.status);
}
const CLE = /^\w{1,40}$/, propre = v => { if (v && typeof v === 'object') for (const k in v) if (CLE.test(k)) propre(v[k]); else delete v[k]; return v; }; // seulement des cles faites de lettres et de chiffres
const poser = ({ path, data }) => { const K = path.split('/').filter(Boolean); if (K.some(k => !CLE.test(k))) return; propre(data); if (!K.length) { const d = data || {}; for (const k of ['a', 'b', 'c', 'm', 'e', 'p']) R[k] = d[k] || {}; } else { let o = R; for (let i = 0; i < K.length - 1; i++) { if (typeof o[K[i]] !== 'object' || !o[K[i]]) o[K[i]] = {}; o = o[K[i]]; } const z = K[K.length - 1]; if (data === null) delete o[z]; else o[z] = data; if (K[0] === 'a' && K[1] === moi() && attendT) { const t = R.a[K[1]] && R.a[K[1]].t; if (typeof t === 'number') R.ecart = Math.round(t - (Date.now() + attendT) / 2); attendT = 0; } } };
let attendT = 0;
export function flux() {
  couper(); if (!actif() || typeof EventSource === 'undefined') return; es = new EventSource(`${BASE()}/r/${S.lg.g}.json`); const lu = f => e => { try { f(JSON.parse(e.data)); } catch (x) { console.warn('flux', x); } R.ok = 1; if (R.neuf === undefined) sonder(); H.maj(); };
  es.addEventListener('put', lu(poser)); es.addEventListener('patch', lu(d => { if (d && d.data) for (const k in d.data) poser({ path: d.path + '/' + k, data: d.data[k] }); })); es.addEventListener('cancel', () => { R.ok = 0; }); es.onerror = () => { R.ok = 0; if (es && es.readyState === 2) { clearTimeout(tFlux); tFlux = setTimeout(flux, 6000); } H.maj(); };
}
export function couper() { clearTimeout(tFlux); if (es) es.close(); es = null; R.ok = 0; R.neuf = undefined; }
// ---------------------------------------------------------------- ce que je montre aux autres
export const debutant = () => S.lg && now() - S.lg.d < 7200e3 && !S.n.agr ? 1 : 0;
const carte = on => ({ j: S.lg.j, n: S.name, pl: S.pl, g: ['p', 't', 'w', 'o', 'v'].map(k => +S.g[k].toFixed(3)), pu: Wr.puissance(), pr: Wr.production(), et: stage(), rp: S.pr || 0, pv: debutant(), nb: S.b.filter(b => b.lv).length, hb: S.co ? Math.floor(S.co.n) : 0, e: espece(), on: on ? 1 : 0, t: { '.sv': 'timestamp' } });
const photo = () => JSON.stringify({ v: 1, b: S.b.filter(b => b.lv).map(b => [b.k, b.x, b.z, +(b.ry || 0).toFixed(2), b.lv, b.dmg ? 1 : 0, b.on || 0, b.id]), u: S.u, q: { armes: S.q.armes || 0, blindage: S.q.blindage || 0, soute: S.q.soute || 0 }, m: { ecr: mod('ecr'), rob: mod('rob'), hum: mod('hum'), arme: mod('arme') }, r: [S.res.fe, S.res.si, S.res.gl].map(Math.floor), ab: Math.round(Wr.abri()), mir: S.n.mir || 0, co: S.co ? { n: Math.floor(S.co.n), so: S.co.so || 0, lv: S.co.lv || 0, j: S.co.j } : null, f: S.f, tz: S.tz, pl: S.pl, g: S.g, n: S.name, t: now(), ren: Wr.ALLIES.renforts() || undefined });
const net = (k, v) => (k === 'o' && v && typeof v === 'object') || (k === 'y' && typeof v === 'number') ? undefined : v; // sans les objets 3D
let tC = 0, tP = 0, sale = 1; export const change = () => { sale = 1; };
export function dire(on = 1, vite = 0) { // carte, et photo de la base si elle a change
  if (!actif()) return Promise.resolve(); const { g, p, s } = S.lg, o = { [`r/${g}/a/${p}`]: carte(on) }; tC = 0; if (sale || tP > 150 || vite) { o[`w/${g}/${p}`] = photo(); o[`s/${s}`] = JSON.stringify({ t: S.t, j: S }, net); sale = 0; tP = 0; } attendT = Date.now(); return maj(o, vite).catch(e => { sale = 1; if (vite && Object.keys(o).length > 1) maj({ [`r/${g}/a/${p}`]: o[`r/${g}/a/${p}`] }, 1).catch(() => {}); console.warn(e.message); return e; });
}
// ---------------------------------------------------------------- entrer, sortir
export const lire1 = async g => { const a = await lire(`r/${g}/a`); return a || {}; };
export async function creer(j) { return rejoindre(code(12), j); }
export async function rejoindre(g, j) { S.lg = { g, p: code(9), s: code(26), j: (j || 'Voisin').trim().slice(0, 14) || 'Voisin', d: now() }; sale = 1; num = 0; const e = await dire(1); if (e) throw e; flux(); return S.lg; }
export function quitter() { if (!S.lg) return; const { g, p } = S.lg; if (R.neuf === 1) { const o = { [`r/${g}/m/${p}`]: null }; for (const k in R.p) if (R.p[k] && (R.p[k].a === p || R.p[k].d === p)) o[`r/${g}/p/${k}`] = null; maj(o).catch(() => {}); } for (const i in S.ech || {}) { const q = S.ech[i], e = etatE(q.m ? p : q.d, q.n, i); if (e && e.s === 'o') { conclure(i); continue; } if (q.m) { if (q.s) maj({ [`r/${g}/e/${p}/${q.n}`]: null }).catch(() => {}); H.rendre(q.g); } else H.rendre(q.r); } delete S.ech; maj({ [`r/${g}/a/${p}`]: null, [`w/${g}/${p}`]: null }).catch(() => {}); couper(); delete S.lg; R.a = {}; R.b = {}; R.c = {}; R.m = {}; R.e = {}; R.p = {}; }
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
const placer = (L, FX) => { const F0 = Wr.POSTES.map(p => [p.o, FX[p.id]]), V0 = placesVois(S.pl.o, F0), P = [[S.pl.o, 0], ...F0, ...VOIS.map(v => [v.pl.o, V0[v.id]])]; for (const b of [...L].sort((x, y) => (x.id < y.id ? -1 : 1))) { let best = b.f, bs = -1e9; for (let i = -7; i <= 7; i++) { const f = i * .115, d = Math.min(1, ...P.map(q => Math.hypot((q[0] - b.o) * 82, (q[1] - f) * 148) / 92)), s = d * 6 - Math.abs(f - b.f); if (s > bs) { bs = s; best = f; } } b.f = best; P.push([b.o, best]); } return L; };
export const planetes = (FX = {}) => { const f0 = phase(moi() || 'moi'); return placer(amis().map(a => ({ id: a.id, k: 'ami', n: a.n, j: a.j, o: a.pl.o, pl: a.pl, g: { p: a.g[0], t: a.g[1], w: a.g[2], o: a.g[3], v: a.g[4] }, f: Math.max(-.8, Math.min(.8, phase(a.id) - f0)), s: a.j, on: enLigne(a.id), r: 20, c: a })), FX); };
export const classement = k => { const v = { pr: c => c.pr, pu: c => c.pu, vie: c => c.g.reduce((x, y) => x + y, 0) / 5, hb: c => c.hb || 0 }[k], m = moi(), me = m ? { id: m, moi: 1, j: S.lg.j, n: S.name, pl: S.pl, g: ['p', 't', 'w', 'o', 'v'].map(q => S.g[q]), pr: Wr.production(), pu: Wr.puissance(), hb: S.co ? Math.floor(S.co.n) : 0, on: 1 } : null; return [...amis(), ...(me ? [me] : [])].map(c => ({ ...c, val: v(c) || 0 })).sort((a, b) => b.val - a.val); };
export const refus = c => allie(c.id) ? { al: 1 } : c.rp > now() ? { rp: c.rp - now() } : c.pv ? { pv: 1 } : null;
export const espion = id => { const e = (S.es || {})[id]; return e && now() - e.t < 3 * 3600e3 ? e : null; };
const monde = p => ({ b: p.b.map(a => ({ k: a[0], x: a[1], z: a[2], ry: a[3], lv: a[4], dmg: a[5], on: a[6] || undefined, id: a[7], end: 0 })), u: p.u, q: p.q, ren: p.ren || null });
const contre = (p, att, sd, dr) => Wr.cfgBase(att, sd, dr, monde(p), k => p.m[k] || 1);
export const estime = b => { const e = espion(b.id); return e ? (u, s) => contre(e.p, { u, m: Wr.bonus() }, s, s % 628 / 100) : null; };
export const garde = e => { const c = contre(e.p, { u: {}, m: {} }, 1, 0); return { u: c.def.u, tours: c.tours, ecran: c.ecran, butin: { fe: Math.floor(Math.max(0, e.p.r[0] - e.p.ab) * .35), si: Math.floor(Math.max(0, e.p.r[1] - e.p.ab) * .35), gl: Math.floor(Math.max(0, e.p.r[2] - e.p.ab) * .35) } }; };
export async function visite(id) { const t = await lire(`w/${S.lg.g}/${id}`); if (!t) return null; const p = JSON.parse(t), c = R.a[id] || {}; return { ...monde(p), ami: id, j: c.j, name: p.n, pl: p.pl, g: p.g, f: p.f || {}, n: { mir: p.mir }, co: p.co || null, tz: p.tz, res: { fe: 0, si: 0, gl: 0, da: 0 }, sp: {} }; }
export const heureDe = tz => t => { const v = (t || Date.now()) / TURN + tz; return (v - Math.floor(v)) * 24; };
// ---------------------------------------------------------------- flottes envoyees chez un ami
export async function releve(id) { const t = await lire(`w/${S.lg.g}/${id}`); if (t) S.es = { ...(S.es || {}), [id]: { t: now(), p: JSON.parse(t) } }; return t; } // la photo d'une base, pour une campagne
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
export const finLive = (id, B, Q) => { noter(id); Q.ami = 1; S.pr = now() + 6 * 3600e3; sale = 1; publier(id, B, Wr.complet(Q), Q.cfg, Q.butin, 'd').catch(e => console.warn(e.message)); };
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
  for (const id in R.c) { const c = R.c[id]; if (!c || c.d !== m) continue; if (!deja(id)) { noter(id); const r = biens(c.r); if (H.livre({ id: 'c' + id, de: c.a, n: c.an, c: r, mot: `Un cadeau de ${c.aj}, depuis ${c.an}.` })) H.dit(`${c.aj} t'envoie un cadeau : un vaisseau arrive`); else { for (const q of ['fe', 'si', 'gl']) S.res[q] += r[q] || 0; H.dit(`${c.aj} t'envoie un cadeau`, r); } } maj({ [`r/${g}/c/${id}`]: null }).catch(() => {}); }
  if (R.neuf === 1) { suivre(); courrier(); }
  for (const f of S.fl) if (f.m === 'att' && !f.st && f.b && allie(f.to) && R.b[f.b] && !R.b[f.b].r) { rappel(f); Wr.rappeler(f); H.dit(`Vous êtes alliés : ta flotte rentre de ${f.n}`); } else if (f.att && f.m !== 'att') arrive(f); else if (f.m === 'att' && f.b && !f.st && !R.b[f.b] && Date.now() - (f.te || 0) > 15000 && !deja(f.b)) { if (f.att) rentre(f); else envoyer(f); }
}
// ---------------------------------------------------------------- nouveautes entre amis : messages, echanges, pactes. Si la base les refuse, elles se cachent et tout le reste marche
let sondeT = 0; function sonder() { // effacer une case vide : permis seulement par les nouvelles regles
  if (!actif() || Date.now() - sondeT < 5000) return; sondeT = Date.now(); const { g, p } = S.lg; maj({ [`r/${g}/m/${p}/${p}/a`]: null }).then(() => { R.neuf = 1; H.maj(); }, e => { if (/ecriture 4/.test(e.message)) { R.neuf = 0; H.maj(); } });
}
const refuse = e => /ecriture 4/.test(e.message), BIENS = ['fe', 'si', 'gl', 'da', 'vi', 'ha'], sv = { '.sv': 'timestamp' }, COUPE = 'Pas de connexion pour le moment', FERME = 'Entre amis, cela ouvre bientôt';
const coder = o => BIENS.filter(k => o[k] > 0).map(k => k + o[k]).join(); // { fe: 1500, vi: 20 } devient fe1500,vi20
const biens = o => { const r = {}; if (typeof o === 'string') { const q = {}; for (const x of o.slice(0, 40).split(',')) q[x.slice(0, 2)] = +x.slice(2); o = q; } if (o && typeof o === 'object') for (const k of BIENS) { const v = Math.floor(+o[k]); if (v > 0 && v <= 1e6) r[k] = v; } return r; }; // rien d'autre que des quantites connues ne passe
const pretes = () => !actif() || !R.ok ? COUPE : R.neuf === 0 ? FERME : '';
// messages : douze cases par destinataire, la plus ancienne est remplacee
const CASES = 'abcdefghijkl', recus = id => { const L = (R.m[id] || {})[moi()] || {}, o = []; for (const k in L) if (L[k] && typeof L[k].x === 'string' && L[k].t) o.push(L[k]); return o; };
let dernierM = 0; export async function message(id, t) { // vide si c'est parti, sinon la raison
  t = String(t).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 200); if (!t) return ''; const w = pretes(); if (w) return w; if (Date.now() - dernierM < 700) return 'Doucement'; dernierM = Date.now(); const { g, p } = S.lg, L = (R.m[p] || {})[id] || {}; let c = 'a', v = Infinity; for (const k of CASES) { if (!L[k]) { c = k; break; } if (L[k].t < v) { v = L[k].t; c = k; } }
  try { await maj({ [`r/${g}/m/${p}/${id}/${c}`]: { x: t, t: sv } }); return ''; } catch (e) { return refuse(e) ? "Ce message n'est pas passé" : COUPE; }
}
export const fil = id => { const p = moi(), M = (R.m[p] || {})[id] || {}, o = recus(id).map(q => [q.t / 1000, 0, q.x.slice(0, 200)]); for (const k in M) if (M[k] && typeof M[k].x === 'string') o.push([(M[k].t || now()) / 1000, 1, M[k].x.slice(0, 200)]); return o.sort((a, b) => a[0] - b[0]).slice(-14); }; // [temps, 1 si c'est moi, texte]
export const nonLus = id => { const v = (S.lu && S.lu[id]) || 0; return recus(id).reduce((a, q) => a + (q.t > v ? 1 : 0), 0); }, vus = id => { const t = recus(id).reduce((a, q) => Math.max(a, q.t), 0); if (t > ((S.lu && S.lu[id]) || 0)) S.lu = { ...(S.lu || {}), [id]: t }; };
export const attend = id => R.neuf === 1 ? nonLus(id) + offres(id).filter(e => !e.moi && e.s === 'p').length + (q => q && q.s === 'p' && q.d === moi() ? 1 : 0)(pacte(id)) : 0;
const annonces = {}; function courrier() { for (const a of amis()) { const t = recus(a.id).reduce((x, q) => Math.max(x, q.t), 0), n = nonLus(a.id); if (n && t > (annonces[a.id] || 0)) H.courrier('message', a.id); annonces[a.id] = Math.max(annonces[a.id] || 0, t); for (const e of offres(a.id)) if (!e.moi && e.s === 'p' && !annonces[e.id]) { annonces[e.id] = 1; H.courrier('offre', a.id); } const q = pacte(a.id), k = q && 'p' + a.id + q.s + q.t; if (q && !annonces[k]) { annonces[k] = 1; if (q.d === moi() && q.s === 'p') H.courrier('pacte', a.id); else if (q.s === 'o' && q.a === moi() && now() - q.t < 86400e3 && !(S.av || []).includes(k)) { S.av = [...(S.av || []), k].slice(-12); H.courrier('allie', a.id); } } } }
// pactes : une alliance a deux, proposee par l'un, acceptee par l'autre
export const pacte = id => { const m = moi(), q = R.p[`${m}_${id}`] || R.p[`${id}_${m}`]; return q && q.s ? q : null; }, allie = id => { const q = pacte(id); return !!q && q.s === 'o'; }, allies = () => amis().filter(a => allie(a.id));
const cleP = id => { const m = moi(); return R.p[`${m}_${id}`] ? `${m}_${id}` : `${id}_${m}`; }, ecrire = async o => { const w = pretes(); if (w) return w; try { await maj(o); sale = 1; return ''; } catch (e) { return refuse(e) ? 'Ce n\'est plus possible' : COUPE; } };
export const proposerPacte = id => ecrire({ [`r/${S.lg.g}/p/${moi()}_${id}`]: { a: moi(), d: id, s: 'p', t: sv } }), accepterPacte = id => ecrire({ [`r/${S.lg.g}/p/${cleP(id)}/s`]: 'o' }), finPacte = id => ecrire({ [`r/${S.lg.g}/p/${cleP(id)}`]: null });
export const renfort = id => { const c = R.a[id] || {}, v = +c.pu || 0; return { chasseur: Math.max(1, Math.min(10, Math.round(Math.sqrt(v) / 5))), ...(v > 600 ? { croiseur: v > 3000 ? 2 : 1 } : {}), ...(v > 9000 ? { cuirasse: 1 } : {}) }; }; // ce qu'un ami allie envoie, selon sa puissance
// echanges : ce que je propose est mis de cote tout de suite (S.ech). La base garde l'etat : p propose, o accepte, n refuse ; une seule reponse gagne.
// S.ed : echanges deja regles, pour ne jamais recevoir deux fois. On enregistre toujours la partie AVANT de le dire a la base.
const JOUR = 86400e3, PLACES = 'abcd', lien_ = (a, n) => `r/${S.lg.g}/e/${a}/${n}`, regle = i => (S.ed || []).includes(i), mien = i => S.ech && S.ech[i];
const ferme = i => { S.ed = [...(S.ed || []), i].slice(-60); if (S.ech) { const { [i]: _x, ...o } = S.ech; S.ech = o; } }, etatE = (a, n, i) => { const e = (R.e[a] || {})[n]; return e && e.i === i ? e : null; };
export const offres = id => { const m = moi(), o = []; for (const n in R.e[m] || {}) { const e = R.e[m][n]; if (e && e.d === id && e.i && e.s === 'p' && mien(e.i)) o.push({ id: e.i, a: m, d: id, n, moi: 1, s: e.s, t: e.t, g: biens(e.g), r: biens(e.r) }); } for (const n in R.e[id] || {}) { const e = R.e[id][n]; if (e && e.d === m && CLE.test(e.i) && e.s === 'p' && now() - e.t < JOUR && !mien(e.i) && !regle(e.i)) o.push({ id: e.i, a: id, d: m, n, moi: 0, s: e.s, t: e.t, g: biens(e.g), r: biens(e.r) }); } return o; };
const cherche = i => { for (const a of amis()) for (const e of offres(a.id)) if (e.id === i) return e; return null; };
const nomE = id => { const c = R.a[id] || {}; return [c.j || 'Un ami', c.n || 'sa planète']; };
function recevoir(i, de, c, e) { const [j, n] = nomE(de); if (!H.livre({ id: 'x' + i, de, n, c, e, mot: `Échange avec ${j} : ${H.dire(c)}${H.dire(e) ? `. Il repart avec ${H.dire(e)}` : ''}.` })) H.rendre(c); } // par la station, ou droit dans les reserves
export async function proposer(id, g, r) { // vide si c'est parti, sinon la raison
  const w = pretes(); if (w) return w; const m = moi(), pris = Object.values(S.ech || {}).filter(q => q.m).map(q => q.n), n = [...PLACES].find(k => !(R.e[m] || {})[k] && !pris.includes(k)); if (!n) return 'Quatre propositions à la fois, pas plus'; g = biens(g); r = biens(r); if (!Object.keys(g).length) return 'Choisis ce que tu donnes'; const q = H.manque(g); if (q) return q;
  const i = code(12); H.prendre(g); S.ech = { ...(S.ech || {}), [i]: { m: 1, d: id, g, r, n, s: 0, t: now() } }; H.sauve(); return poserE(i);
}
const enVol = new Set(); async function poserE(i) { // ecrit la proposition ; en cas de doute on relit avant de rendre quoi que ce soit
  const q = mien(i); if (!q || enVol.has(i)) return ''; q.te = Date.now(); enVol.add(i); const o = { i, d: q.d, g: coder(q.g), r: coder(q.r), t: sv, s: 'p' }; let ko = ''; try { await maj({ [lien_(moi(), q.n)]: o }); q.s = 1; } catch (e) { if (refuse(e)) { let v; try { v = await lire(`r/${S.lg.g}/e/${moi()}/${q.n}`); } catch (x) { enVol.delete(i); return ''; } if (v && v.i === i) q.s = 1; else if (mien(i)) { H.rendre(q.g); ferme(i); H.sauve(); ko = R.neuf === 1 ? "Cette proposition n'est pas passée, tout t'est rendu" : FERME; } } } enVol.delete(i); return ko;
}
export async function annuler(i) { // je reprends ma proposition, sauf si elle vient d'etre acceptee
  const q = mien(i); if (!q || !q.m) return ''; try { await maj({ [lien_(moi(), q.n)]: null }); } catch (e) { return refuse(e) ? 'Trop tard : elle vient d\'être acceptée' : COUPE; } if (mien(i)) { H.rendre(q.g); ferme(i); H.sauve(); } return '';
}
export async function refuser(i) { const e = cherche(i); if (!e) return 'Trop tard'; try { await maj({ [lien_(e.a, e.n) + '/s']: 'n' }); return ''; } catch (x) { return refuse(x) ? 'Elle a été retirée' : COUPE; } }
export async function accepter(i) { const e = cherche(i); if (!e) return 'Trop tard'; const w = pretes(); if (w) return w; const m = H.manque(e.r); if (m) return m; H.prendre(e.r); S.ech = { ...(S.ech || {}), [i]: { m: 0, d: e.a, g: e.g, r: e.r, n: e.n, s: 0, t: now() } }; H.sauve(); return ouiE(i); }
async function ouiE(i) { // ma part est deja mise de cote ; la base dit si la reponse arrive a temps
  const q = mien(i); if (!q || enVol.has(i)) return ''; q.te = Date.now(); enVol.add(i); let ko = ''; try { await maj({ [lien_(q.d, q.n) + '/s']: 'o' }); if (mien(i)) conclure(i); } catch (e) { if (refuse(e)) { let v; try { v = await lire(`r/${S.lg.g}/e/${q.d}/${q.n}`); } catch (x) { enVol.delete(i); return ''; } if (v && v.i === i && v.s === 'o') { if (mien(i)) conclure(i); } else if (mien(i)) { H.rendre(q.r); ferme(i); H.sauve(); ko = 'Trop tard : la proposition a été retirée. Tout t\'est rendu.'; } } } enVol.delete(i); return ko;
}
function conclure(i) { // l'echange est fait : chacun recoit sa part, une seule fois, puis le dit a la base
  const q = mien(i); if (!q || regle(i)) return; const [c, e] = q.m ? [q.r, q.g] : [q.g, q.r]; recevoir(i, q.d, c, e); ferme(i); H.sauve(); if (q.m) H.courrier('fait', q.d); maj({ [lien_(q.m ? moi() : q.d, q.n) + (q.m ? '/xa' : '/xd')]: 1 }).catch(() => {});
}
let vieuxE = 0; function suivre() { // une fois par seconde : ou en sont mes echanges, meme apres une coupure
  const m = moi(); for (const i in S.ech || {}) { const q = S.ech[i]; if (enVol.has(i)) continue; const e = etatE(q.m ? m : q.d, q.n, i), tard = Date.now() - (q.te || 0) > 6000;
    if (q.m) { if (e) { q.s = 1; if (e.s === 'o') conclure(i); else if (e.s === 'n') { H.rendre(q.g); ferme(i); H.sauve(); H.courrier('refus', q.d); maj({ [lien_(m, q.n)]: null }).catch(() => {}); } else if (now() - e.t > JOUR && tard) { q.te = Date.now(); annuler(i).then(r => { if (!r) H.courrier('expire', q.d); }); } } else if (tard) { if (!q.s) poserE(i); else { q.s = 2; H.rendre(q.g); ferme(i); H.sauve(); } } }
    else if (e && e.s === 'o') conclure(i); else if (tard) { if (e && e.s === 'p') ouiE(i); else { H.rendre(q.r); ferme(i); H.sauve(); } } }
  if (Date.now() - vieuxE < 4000) return; vieuxE = Date.now(); const net = o => maj(o).catch(() => {}); for (const n in R.e[m] || {}) { const e = R.e[m][n]; if (!e || !e.i || mien(e.i)) continue; const k = lien_(m, n); // ma sauvegarde est plus vieille que la base, ou tout est deja regle
    if (e.s === 'o' && !regle(e.i) && !e.xa) { const g = biens(e.g), r = biens(e.r); H.prendre(g); recevoir(e.i, e.d, r, g); ferme(e.i); H.sauve(); net({ [k + '/xa']: 1 }); } else if (e.s !== 'o' || e.xd) net({ [k]: null }); else if (!e.xa) net({ [k + '/xa']: 1 }); }
  for (const a in R.e) if (a !== m) for (const n in R.e[a] || {}) { const e = R.e[a][n]; if (!e || e.d !== m || e.s !== 'o' || !e.i || mien(e.i)) continue; const k = lien_(a, n); if (!regle(e.i)) { if (e.xd) continue; const g = biens(e.g), r = biens(e.r); H.prendre(r); recevoir(e.i, a, g, r); ferme(e.i); H.sauve(); net({ [k + '/xd']: 1 }); } else if (!e.xd) net({ [k + '/xd']: 1 }); else if (e.xa) net({ [k]: null }); }
}
