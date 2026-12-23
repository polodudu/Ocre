// Sauvegarde : dans le compte Claude quand c'est possible, toujours aussi sur l'appareil
const KEY = 'ocre-partie-1';
export class Save {
  constructor() { this.doc = null; this.state = 'attente'; this.busy = false; this.lastDb = 0; this.hold = false; }
  local() { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  async open() { // document du compte, ou null
    if (!window.claude || !window.claude.use) return null; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return null; const id = await user.id(); if (!id) return null;
    const doc = db.doc('data/users/' + id + '/partie'), s = await doc.get(); if (!s.exists && s.metadata && s.metadata.fromCache) return null; return { doc, o: s.exists ? JSON.parse(s.data().j) : null };
  }
  async remote() { // null si indisponible ou vide ; si le compte repond trop tard, onLate est prevenu
    const p = this.open().catch(() => null), r = await Promise.race([p, new Promise(r => setTimeout(() => r('tard'), 8000))]);
    if (r === 'tard') { this.state = 'appareil'; p.then(q => { if (q) { this.doc = q.doc; this.state = 'compte'; this.onLate && this.onLate(q.o); } }); return null; }
    if (!r) { this.state = 'appareil'; return null; } this.doc = r.doc; this.state = 'compte'; return r.o;
  }
  async load() { const a = this.local(), b = await this.remote(); if (a && b) return (a.t || 0) >= (b.t || 0) && a.born === b.born ? a : (b.t || 0) > (a.t || 0) ? b : a; return b || a; }
  write(S, force) {
    const j = JSON.stringify(S); try { localStorage.setItem(KEY, j); this.okLocal = true; } catch (e) { this.okLocal = false; }
    const n = Date.now(); if (this.doc && !this.hold && !this.busy && (force || n - this.lastDb > 40000)) { this.busy = true; this.lastDb = n; this.doc.set({ j, t: S.t, nom: S.name }).then(() => { this.busy = false; this.err = false; }, () => { this.busy = false; this.err = true; }); }
  }
  adopt(o) { try { localStorage.setItem(KEY, JSON.stringify({ ...o, t2: Date.now() })); } catch (e) { /* rien */ } }
  clear() { try { localStorage.removeItem(KEY); } catch (e) { /* rien */ } }
  note() { return this.doc && !this.err ? 'Partie sauvegardée dans ton compte Claude et sur cet appareil.' : this.okLocal === false ? "Attention : cet appareil refuse d'enregistrer. La partie sera perdue en fermant." : 'Partie sauvegardée sur cet appareil seulement.'; }
}
