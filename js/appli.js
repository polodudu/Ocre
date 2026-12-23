// Le jeu comme une appli : icone sur l'ecran d'accueil, plein ecran, et la partie qui voyage dans le lien
import * as cfg from './config.js?v=620d4bff';
import { emballer, deballer, nettoie } from './ligne.js?v=620d4bff';
const $ = id => document.getElementById(id), mm = q => { try { return matchMedia(q).matches; } catch (e) { return false; } };
export const CLAUDE = !!cfg.SITE, APPLI = navigator.standalone === true || mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)'), IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), DROID = /Android/.test(navigator.userAgent), TACT = IOS || DROID;
// en appli, l'iPhone annonce parfois une hauteur sans la barre d'etat : on prend celle de la page, qui couvre tout l'ecran
if (APPLI) { document.documentElement.classList.add('appli'); try { Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => document.body.clientHeight || screen.height }); } catch (e) { /* rien */ } }
const ICI = () => cfg.SITE || location.origin + location.pathname; let invite = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; });
export const lienPartie = async o => ICI() + (o ? '#p=' + await emballer(o) : '');
export async function copier(t) { try { await navigator.clipboard.writeText(t); return 1; } catch (e) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.focus(); a.select(); a.setSelectionRange(0, 99999); let ok = 0; try { ok = document.execCommand('copy'); } catch (x) { /* rien */ } a.remove(); return ok ? 1 : 0; } }
const PARTAGE = 'Dans Safari, touche <b>•••</b> ou l’icône Partager, puis <b>Sur l’écran d’accueil</b>.', OUVRE = 'Ouvre Ocre depuis sa nouvelle icône : plein écran, sans aucune barre, et ta partie est là.';
function fiche(h, p, L, B) { // B : [texte, action, discret]
  const e = $('inst'); e.innerHTML = '<div><h2></h2><p></p><ol></ol></div>'; const d = e.firstChild; d.querySelector('h2').textContent = h; d.querySelector('p').textContent = p; d.querySelector('ol').innerHTML = L.map(x => `<li><span>${x}</span></li>`).join(''); for (const [t, f, alt] of B) { const b = document.createElement('button'); b.className = 'btn' + (alt ? ' alt' : ''); b.textContent = t; b.onclick = ev => { ev.stopPropagation(); f(b); }; d.append(b); } e.hidden = false; }
export const fermer = () => { $('inst').hidden = true; };
// o : la partie a emporter, ou null
export async function installer(o) {
  let u = ICI(); try { u = await lienPartie(o); } catch (e) { console.warn('partie non emballee', e); }
  if (CLAUDE) { fiche('Ocre en plein écran', 'Le jeu a sa propre adresse, hors de Claude. Il s’installe comme une appli, et ta partie part avec le lien.', ['Copie le lien, puis colle-le dans Safari.', PARTAGE, OUVRE], [['Copier le lien', async b => { const ok = await copier(u); b.textContent = ok ? 'Lien copié, va dans Safari' : 'Copie refusée : copie-le à la main'; if (!ok && !$('inst').querySelector('textarea')) { const a = document.createElement('textarea'); a.className = 'tin'; a.readOnly = true; a.rows = 3; a.value = u; b.before(a); a.focus(); a.select(); } }], ['Ouvrir', () => { const w = document.createElement('a'); w.href = u; w.target = '_blank'; w.rel = 'noopener'; document.body.append(w); w.click(); w.remove(); }, 1], ['Fermer', fermer, 1]]); return; }
  if (invite) { const q = invite; invite = null; q.prompt(); return; }
  if (o) try { history.replaceState(null, '', u.slice(u.indexOf('#'))); } catch (e) { /* rien */ } // l'icone gardera cette adresse, donc la partie
  fiche('Installer Ocre', IOS ? 'Deux gestes, et le jeu devient une appli.' : 'Le jeu s’installe comme une appli.', IOS ? [PARTAGE, 'Laisse l’option d’app web activée, puis touche <b>Ajouter</b>.', OUVRE] : ['Ouvre le menu du navigateur, puis <b>Ajouter à l’écran d’accueil</b>.', 'Ouvre Ocre depuis sa nouvelle icône.'], [['J’ai compris', fermer], ...(o ? [['Copier ma partie, par sécurité', async b => { b.textContent = await copier(u) ? 'Copiée' : 'Copie refusée'; }, 1]] : [])]);
}
// une partie arrive par l'adresse. garde(old, o) : laquelle conserver
export async function recue(t, old) { // renvoie la partie a adopter, ou null
  const o = await deballer(t); if (!o || !o.b) return null; const vide = !old || !(old.b && old.b.length || old.ob); if (vide) return o; if (old.born === o.born) return (o.t || 0) > (old.t || 0) ? o : null; if (APPLI) return null; return confirm(`Remplacer la partie de cet appareil (${old.name}) par celle de ${o.name} ?`) ? o : null;
}
export async function coller() { // reprendre une partie copiee ailleurs ; renvoie { p } , { m } ou null
  let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) { /* demande a la main */ } if (!/#[pmg]=/.test(t)) t = prompt('Colle ici le lien de ta partie') || ''; const m = t.match(/#([pm])=([\w.\-]+)/); if (m) return { [m[1]]: m[2] }; const g = nettoie(t); return g ? { g } : null;
}
export function brancher() { // cote site : fonctionne sans reseau, et installable sur Android
  if (CLAUDE) return; if (DROID) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'ocre.webmanifest'; document.head.append(l); } if ('serviceWorker' in navigator && (location.hostname !== 'localhost' || window.OCRE_SW)) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(e => console.warn('hors ligne indisponible', e.message));
}
