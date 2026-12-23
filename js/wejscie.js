// WEJŚCIE: klawiatura i mysz -> rozkaz gracza. Jedyne miejsce, które zna klawisze.
(function (G) {
  'use strict';
  const GRA = G.GRA;
  GRA.Wejscie = class {
    constructor(plotno) {
      this.p = plotno; this.k = new Set(); this.stuk = new Set(); // stuk: krótkie naciśnięcia, żeby nie ginęły między klatkami
      this.lpm = this.ppm = false; this.yaw = 0; this.pitch = 0; this.czulosc = 1; this.mx = this.my = 0; this.bron = null; this.aktywne = false; this.zoom = 1; this.komenda = null; this.kogo = null; this.naUtrate = null; this.naKlik = null; this.dot = null; /* sterowanie palcami (js/dotyk.js) */
      addEventListener('keydown', (e) => {
        if (!this.aktywne) return; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code) || e.code.startsWith('Digit')) e.preventDefault(); if (e.ctrlKey && e.code !== 'ControlLeft') e.preventDefault();
        if (e.repeat) return; this.k.add(e.code); this.stuk.add(e.code); const n = +e.code.replace('Digit', ''); if (e.code.startsWith('Digit') && n >= 1 && n <= 7) this.bron = ['glowna', 'pistolet', 'odlamkowy', 'blysk', 'molotow', 'znaleziona', 'noz'][n - 1]; if (e.code === 'KeyV') this.bron = 'noz'; if (e.code === 'KeyQ') this.bron = 'poprzednia';
        const roz = { KeyZ: 'zaMna', KeyX: 'pilnuj', KeyT: 'odwolaj' }[e.code]; if (roz && !e.ctrlKey && !e.altKey && !e.metaKey) this.komenda = roz; if (e.code === 'KeyF' && this.naKogo) this.naKogo();
      });
      addEventListener('keyup', (e) => this.k.delete(e.code)); addEventListener('blur', () => this.pusc());
      addEventListener('mousedown', (e) => { if (!this.aktywne || this.dot) return; if (e.button === 0) { this.lpm = true; this.stuk.add('LPM'); if (this.naKlik) this.naKlik(); } if (e.button === 2) { this.ppm = true; this.stuk.add('PPM'); } });
      addEventListener('mouseup', (e) => { if (e.button === 0) this.lpm = false; if (e.button === 2) this.ppm = false; });
      addEventListener('contextmenu', (e) => e.preventDefault());
      addEventListener('mousemove', (e) => {
        if (!this.aktywne || this.dot) return; let x = e.movementX, y = e.movementY; if (Math.abs(x) > 500 || Math.abs(y) > 500) return; // błędne skoki niektórych przeglądarek
        const s = 0.0021 * this.czulosc * this.zoom; this.yaw -= x * s; this.pitch = GRA.clamp(this.pitch - y * s, -1.5, 1.5); this.mx += x; this.my += y;
      });
      addEventListener('wheel', (e) => { if (this.aktywne) this.bron = e.deltaY > 0 ? 'nastepna' : 'wczesniejsza'; }, { passive: true });
      document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== this.p && this.aktywne) { this.aktywne = false; this.pusc(); if (this.naUtrate) this.naUtrate(); } });
    }
    pusc() { this.k.clear(); this.stuk.clear(); this.komenda = null; this.lpm = this.ppm = false; if (this.dot) this.dot.pusc(); }
    // Zwraca obietnicę: true, gdy mysz została złapana
    zlap() {
      if (this.dot) { this.aktywne = true; return Promise.resolve(true); } // palce nie potrzebują przejęcia myszy
      return new Promise((ok) => {
        if (document.pointerLockElement === this.p) { this.aktywne = true; return ok(true); }
        let k = false; const fin = (v) => { if (k) return; k = true; document.removeEventListener('pointerlockchange', a); document.removeEventListener('pointerlockerror', b); this.aktywne = v; ok(v); };
        const a = () => fin(document.pointerLockElement === this.p), b = () => fin(false); document.addEventListener('pointerlockchange', a); document.addEventListener('pointerlockerror', b); setTimeout(() => fin(document.pointerLockElement === this.p), 1500);
        try { const o = this.p.requestPointerLock(); if (o && o.catch) o.catch(() => fin(false)); } catch (e) { fin(false); }
      });
    }
    pusc_mysz() { this.aktywne = false; this.pusc(); if (document.pointerLockElement) document.exitPointerLock(); }
    rozkaz(r, g) {
      const k = this.k, w = (...t) => t.some((q) => k.has(q) || this.stuk.has(q)); r.przod = (w('KeyW', 'ArrowUp') ? 1 : 0) - (w('KeyS', 'ArrowDown') ? 1 : 0); r.bok = (w('KeyD', 'ArrowRight') ? 1 : 0) - (w('KeyA', 'ArrowLeft') ? 1 : 0);
      r.yaw = this.yaw; r.pitch = this.pitch; r.skok = w('Space'); r.kuc = w('KeyC', 'ControlLeft'); r.cicho = w('ShiftLeft', 'ShiftRight'); r.strzal = this.lpm || this.stuk.has('LPM'); r.celuj = this.ppm || this.stuk.has('PPM'); r.przeladuj = w('KeyR'); r.uzyj = w('KeyE'); r.upusc = w('KeyG'); r.komenda = this.komenda ? { co: this.komenda, kogo: this.kogo } : null; this.komenda = null; r.bron = null; this.stuk.clear();
      if (this.bron) {
        let b = this.bron; this.bron = null; const jest = (n) => GRA.maBron(g, n), L = GRA.sloty(g).map((q) => q[1]).filter(jest);
        if (b === 'znaleziona') b = g.znal; else if (b === 'glowna') b = g.glowna; else if (b === 'poprzednia') b = g.poprz && jest(g.poprz) ? g.poprz : g.bron === g.glowna ? 'pistolet' : g.glowna; else if (b === 'nastepna' || b === 'wczesniejsza') b = L[(Math.max(0, L.indexOf(g.bron)) + (b === 'nastepna' ? 1 : L.length - 1)) % L.length];
        r.bron = b;
      }
    }
  };
})(window);
