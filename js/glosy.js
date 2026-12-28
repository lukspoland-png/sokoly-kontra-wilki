// GŁOSY I MUZYKA: odtwarzanie gotowych nagrań. Pliki do słuchania i podmiany: glosy/ i muzyka/, do gry trafiają przez dane/glosy.js i dane/muzyka.js
// (PODMIEN-GLOSY.bat robi to sam). Nic tu nie wstrzymuje wczytywania: głosy dochodzą po starcie meczu, muzyka po pierwszym kliknięciu w menu.
(function (G) {
  'use strict';
  const GRA = G.GRA, D = GRA.dzwiek, P = D.constructor.prototype, SR = 22050, MAKS = 36, HS_SILA = 0.7;
  const wczytaj = (n) => new Promise((ok, zle) => { if (GRA.zasoby.dane[n]) return ok(GRA.zasoby.dane[n]); const s = document.createElement('script'); s.src = 'dane/' + n + '.js'; s.onload = () => { s.remove(); ok(GRA.zasoby.dane[n]); }; s.onerror = () => { s.remove(); zle(new Error('brak pliku dane/' + n + '.js')); }; document.head.append(s); });
  const bajty = (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  // rozpakowanie z niższym próbkowaniem: połowa pamięci, a głosy i tak nie mają wyższych tonów
  const rozpakuj = (c, b, sr) => new Promise((ok, zle) => { let o = c; try { const A = G.OfflineAudioContext || G.webkitOfflineAudioContext; if (sr) o = new A(1, 1, sr); } catch (e) { o = c; } const p = o.decodeAudioData(b, ok, zle); if (p && p.catch) p.catch(zle); });
  // cudze nagranie może mieć ciszę na początku i dowolną głośność: tu się to wyrównuje
  GRA.zmierzGlos = (d, sr) => {
    let mx = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > mx) mx = a; } if (mx < 0.001) return null; const pr = mx * 0.05; let a = 0, b = d.length - 1; while (a < b && Math.abs(d[a]) < pr) a++; while (b > a && Math.abs(d[b]) < pr) b--;
    let e = 0; for (let i = a; i <= b; i++) e += d[i] * d[i]; const rms = Math.sqrt(e / (b - a + 1)); return { od: Math.max(0, a / sr - 0.012), dl: Math.min(6, (b - a) / sr + 0.08), g: Math.min(0.16 / rms, 0.95 / mx) };
  };

  Object.assign(P, {
    // ---- głosy
    async wczytajGlosy() { if (this.gl || this._glW) return; this._glW = true; try { const d = await wczytaj('glosy'); this.gl = { p: d.p, n: Object.keys(d.p), gotowe: new Map(), ile: {} }; this.gl.glosy = [...new Set(this.gl.n.map((k) => k.split('/')[0]))].sort(); for (const k of this.gl.n) { const [a, b] = k.split('/'), kl = a + '/' + b.replace(/-\d+$/, ''); (this.gl.ile[kl] = this.gl.ile[kl] || []).push(k); } } catch (e) { this._glW = false; /* bez głosów gra działa dalej */ } },
    _plikGlosu(id, k, nr) { // głos zależy od miejsca w meczu; gdy ktoś nagrał tylko część okrzyków, brakujące mówi inny głos
      const g = this.gl, N = g.glosy.length; for (let i = 0; i < N; i++) { const v = g.glosy[(id + i) % N], L = g.ile[v + '/' + k]; if (!L) continue; if (nr !== undefined) { const q = L.find((n) => n.endsWith('-' + (nr + 1))); if (q) return q; } let q = L[(Math.random() * L.length) | 0]; if (L.length > 1 && q === g.ost) q = L[(L.indexOf(q) + 1) % L.length]; return q; } return null;
    },
    async _nagranie(n) { const g = this.gl; let q = g.gotowe.get(n); if (q) { g.gotowe.delete(n); g.gotowe.set(n, q); return q; } const b = await rozpakuj(this.c, bajty(g.p[n]), SR); const m = GRA.zmierzGlos(b.getChannelData(0), b.sampleRate); q = { b, m }; g.gotowe.set(n, q); if (g.gotowe.size > MAKS) g.gotowe.delete(g.gotowe.keys().next().value); return q; },
    // p: { x, y, z } mówiącego; o: { moj, radio }. Zwraca od razu przybliżoną długość, bo samo rozpakowanie trwa kilka milisekund
    mow(id, k, nr, p, o) {
      if (!this.gl || !this.glosyWl || !this.c || this.c.state !== 'running') return 0; const n = this._plikGlosu(id, k, nr); if (!n) return 0; this.gl.ost = n; const jest = this.gl.gotowe.get(n), dl = jest ? (jest.m ? jest.m.dl : 0) : Math.min(5, (this.gl.p[n].length * 0.75 * 8) / 32000);
      this._nagranie(n).then((q) => { if (q.m && this.c.state === 'running') this._pusc(q, p, o || {}); }).catch(() => { delete this.gl.p[n]; const kl = n.replace(/-\d+$/, ''); this.gl.ile[kl] = (this.gl.ile[kl] || []).filter((x) => x !== n); if (!this.gl.ile[kl].length) delete this.gl.ile[kl]; }); // uszkodzony plik: więcej go nie próbujemy
      return dl;
    },
    _pusc(q, p, o) {
      const c = this.c, t = c.currentTime + 0.01, src = c.createBufferSource(); src.buffer = q.b; const g = c.createGain(); g.gain.value = q.m.g * 1.55; src.connect(g); const l = o.moj ? 0 : Math.hypot(p.x - this.uszy.x, (p.y || 0) - this.uszy.y, p.z - this.uszy.z); let co = false;
      const w = this.kan(o.moj ? null : p, o.radio ? 34 : 38, 0.16); if (w) { const v = c.createGain(); v.gain.value = o.moj ? 0.34 : 1; g.connect(v); v.connect(w); co = true; } // z miejsca, w którym stoi
      if (o.radio) { // to samo w słuchawce: wąskie pasmo, lekki przester i trzask włączanego radia; im dalej kolega, tym wyraźniej
        const r = Math.min(1, Math.max(0, (l - 3) / 14)); if (r > 0.02) { const a = c.createBiquadFilter(), b = c.createBiquadFilter(), z = c.createWaveShaper(), v = c.createGain(); a.type = 'highpass'; a.frequency.value = 480; a.Q.value = 0.9; b.type = 'lowpass'; b.frequency.value = 2700; b.Q.value = 1.1; z.curve = KRZYWA; v.gain.value = 0.30 * (0.35 + 0.65 * r); g.connect(a); a.connect(z); z.connect(b); b.connect(v); v.connect(this.gluchy); const h = this.kan(null); this.sz(h, 'bandpass', 2300, 1700, 4, 0.10 * r, 0.045); this.sz(h, 'bandpass', 2000, 1500, 5, 0.09 * r, 0.05, q.m.dl + 0.03); co = true; }
      }
      if (co) src.start(t, q.m.od, q.m.dl);
    },
    // ---- zapowiedzi z megafonu (stacja, lotnisko): osobny mały plik, pobierany dopiero w trakcie meczu na tej mapie
    async wczytajZapowiedzi(mapa) { if (!['stacja', 'lotnisko'].includes(mapa) || (this.zap && this.zap.mapa === mapa)) return; this.zap = null; try { const d = await wczytaj('zapowiedzi-' + mapa); if (this._tlo === mapa) this.zap = { mapa, l: d.l, b: [], i: (Math.random() * d.l.length) | 0 }; } catch (e) { /* bez zapowiedzi gra działa dalej */ } },
    async zapowiedz() {
      const z = this.zap; if (!z || z.mapa !== this._tlo || !this.glosyWl || !this.c || this.c.state !== 'running') return 0; const i = z.i++ % z.l.length;
      try { const q = z.b[i] || (z.b[i] = await (async () => { const b = await rozpakuj(this.c, bajty(z.l[i]), SR); return { b, m: GRA.zmierzGlos(b.getChannelData(0), b.sampleRate) }; })()); if (!q.m || z !== this.zap || this._tlo !== z.mapa) return 0; const c = this.c, t = c.currentTime + 0.05, w = c.createGain(), a = c.createBiquadFilter(), b = c.createBiquadFilter(), su = c.createGain(), po = c.createGain(); a.type = 'highpass'; a.frequency.value = 420; b.type = 'lowpass'; b.frequency.value = 3400; su.gain.value = 0.34; po.gain.value = 0.62; w.connect(a); a.connect(b); b.connect(su); b.connect(po); su.connect(this.gluchy); po.connect(this.pog);
        (z.mapa === 'stacja' ? [587, 740, 880] : [784, 622]).forEach((f, j) => { const o = c.createOscillator(), g = c.createGain(), s = t + j * 0.36; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.42, s + 0.012); g.gain.exponentialRampToValueAtTime(0.002, s + 1.1); o.connect(g); g.connect(w); o.start(s); o.stop(s + 1.15); });
        const s = c.createBufferSource(), g = c.createGain(), dl = Math.min(12, q.b.duration - q.m.od); s.buffer = q.b; g.gain.value = q.m.g * 1.25; s.connect(g); g.connect(w); s.start(t + 1.35, q.m.od, dl); return dl + 1.4; } catch (e) { z.l.splice(i, 1); z.b = []; if (!z.l.length) this.zap = null; return 0; }
    },
    // ---- dźwięk do napisu HEADSHOT! (dzwieki/headshot.mp3): rozpakowany już przy wczytywaniu meczu, więc gra bez opóźnienia. Bez pliku albo z uszkodzonym plikiem gra działa dalej, tylko po cichu
    async wczytajHeadshot() { if (this.hsB || this._hsW || !this.c) return; this._hsW = true; try { const d = await wczytaj('headshot'); this.hsB = await rozpakuj(this.c, bajty(d.mp3)); } catch (e) { this.hsB = null; } finally { this._hsW = false; } },
    // nowy zastępuje poprzedni, a dwa trafienia jednym strzałem to jeden dźwięk
    headshot() {
      if (!this.hsB || !this.c || (this.c.state !== 'running' && !this.test)) return; try { const c = this.c, t = c.currentTime, p = this.hsG; if (p && t - p.t < 0.03) return; if (p) { p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(p.g.gain.value, t); p.g.gain.linearRampToValueAtTime(0, t + 0.015); p.s.stop(t + 0.02); }
        const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.hsB; g.gain.value = HS_SILA * Math.min(1, 0.7 / (this.glos || 0.7)); /* przy głośności gry powyżej zwykłej już nie rośnie, bo razem z hukiem snajperki przesterowałby głośniki */ s.connect(g); g.connect(this.gluchy); s.start(); const q = (this.hsG = { s, g, t }); s.onended = () => { g.disconnect(); if (this.hsG === q) this.hsG = null; }; } catch (e) { /* napis i gra działają dalej */ }
    },
    // ---- muzyka w menu
    async muzyka(gra) { // gra = ma być słychać
      this.muzMa = gra; if (gra && this.muzGl > 0 && !this.muz && !this._muW && this.c) {
        this._muW = true; try { const d = await wczytaj('muzyka'); if (!this.muzMa) return; const b = await rozpakuj(this.c, bajty(d.mp3), GRA.TEL ? SR : 0); this.muz = { b: GRA.TEL ? mono(this.c, b) : b, od: d.od, dl: d.dl }; } catch (e) { return; } finally { this._muW = false; }
      }
      const m = this.muz; if (!m || !this.c) return; const c = this.c, t = c.currentTime; if (!m.g) { m.g = c.createGain(); m.g.gain.value = 0; m.g.connect(this.ogr || this.wyj); }
      const ma = this.muzMa && this.muzGl > 0; if (ma && !m.s) { const s = (m.s = c.createBufferSource()); s.buffer = m.b; s.loop = true; s.loopStart = m.od; s.loopEnd = m.od + m.dl; s.connect(m.g); s.start(0, m.od); }
      m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(ma ? this._muzSila() : 0, t, ma ? 0.6 : 0.35); if (!ma && m.s) { const s = m.s; m.s = null; s.stop(t + 2.4); }
    },
    // Muzyka ma własną drogę do głośników. „Głośność gry” na zwykłym ustawieniu (0,7) już jej nie ścisza; niżej przycisza ją łagodnie, a zero wycisza wszystko.
    _muzSila() { return this.muzGl * 0.95 * Math.min(1, Math.sqrt(this.glos / 0.7)); },
    glosnoscMuzyki(v) { this.muzGl = v; if (this.muz && this.muz.g && this.muz.s && v > 0) this.muz.g.gain.setTargetAtTime(this._muzSila(), this.c.currentTime, 0.05); else if (this.muzMa !== undefined) this.muzyka(this.muzMa); },
  });
  const KRZYWA = (() => { const k = new Float32Array(257); for (let i = 0; i < 257; i++) k[i] = Math.tanh(((i - 128) / 128) * 3.2) / Math.tanh(3.2) * 0.8; return k; })();
  const mono = (c, b) => { const q = c.createBuffer(1, b.length, b.sampleRate), d = q.getChannelData(0); for (let k = 0; k < b.numberOfChannels; k++) { const s = b.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] += s[i] / b.numberOfChannels; } return q; }; // telefon: jeden kanał, czwarta część pamięci
  D.glosyWl = true; D.muzGl = 0.5;
})(window);
