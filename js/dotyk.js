// DOTYK: sterowanie palcami. Lewy kciuk = pływający drążek, prawy = rozglądanie się, przyciski dookoła prawego kciuka.
// Każdy palec jest śledzony osobno. Wynik trafia do tego samego rozkazu co klawiatura i mysz (js/wejscie.js).
(function (G) {
  'use strict';
  const GRA = G.GRA, clamp = GRA.clamp, ik = (d, x) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/>${x || ''}</svg>`;
  const I = {
    strzal: ik('M12 1v5M12 18v5M1 12h5M18 12h5', '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.6" class="p"/>'), celuj: ik('M2 9V2h7M15 2h7v7M22 15v7h-7M9 22H2v-7', '<circle cx="12" cy="12" r="3.2"/>'), cios: ik('M4 20l5-5M7 13l4 4M10 13L20 3l-1 6-7 7z'),
    skok: ik('M12 20V5M5 11l7-7 7 7'), kuc: ik('M12 4v13M5 11l7 7 7-7M4 21h16'), laduj: ik('M20 5v6h-6M4.5 14a8 8 0 1 0 2-7.5L20 11'), cicho: ik('M7 21c-3-5 1-8 0-12-.6-3 1-6 3.500-6S14 6 13 9c-1 5 0 6-1 9M15 18c3 1 5 1 6 3H12'), rozkazy: ik('M3 10v5h4l8 5V5L7 10zM18 9c2 2 2 5 0 7'), wyniki: ik('M9 5h12M9 12h12M9 19h12M3.5 5h1M3.500 12h1M3.500 19h1'), mocno: ik('M4 20l5-5M7 13l4 4M10 13L20 3l-1 6-7 7zM13 21h8M17 17h4'),
    pauza: ik('M8 4v16M16 4v16'), sklep: ik('M3 4h3l3 11h9l3-8H7', '<circle cx="10" cy="19.500" r="1.500"/><circle cx="17" cy="19.500" r="1.500"/>'), akcja: ik('M7 12V6a1.500 1.500 0 0 1 3 0v5-7a1.500 1.500 0 0 1 3 0v7-6a1.500 1.500 0 0 1 3 0v7-4a1.500 1.500 0 0 1 3 0v7c0 4-2 7-6 7s-5-2-7-5l-3-5c0-2 2-2 3-1z'),
  };
  const GRANATY = ['odlamkowy', 'blysk', 'molotow'], NAZWA = { odlamkowy: 'Granat', blysk: 'Oślep.', molotow: 'Mołotow' }, SLOT = { glowna: 'Główna', pistolet: 'Pistolet', znaleziona: 'Znaleziona', noz: 'Nóż' };
  // --d średnica, --x od prawej (albo --l od lewej), --y od dołu (albo --g od góry); jednostka --u rośnie z ekranem
  const P = (n, st, ikona, napis, kl) => `<div class="p ${kl || ''}" data-b="${n}" role="button" aria-label="${napis}" style="${st}">${ikona}<small>${napis}</small></div>`;
  const HTML = `<div class="baza"><i></i></div>
${P('strzal', '--d:70;--x:76;--y:66', I.strzal, 'Strzał', 'glow')}${P('celuj', '--d:54;--x:12;--y:88', I.celuj, 'Celuj')}${P('skok', '--d:54;--x:12;--y:22', I.skok, 'Skok')}${P('kuc', '--d:48;--x:76;--y:10', I.kuc, 'Kucnij')}${P('przeladuj', '--d:48;--x:154;--y:48', I.laduj, 'Ładuj')}
${GRANATY.map((g, i) => P('g:' + g, `--d:50;--x:${12 + i * 56};--y:154`, GRA.IKONY ? GRA.IKONY[g] : '', NAZWA[g], 'gran')).join('')}
${P('akcja', '--d:66;--x:182;--y:104', I.akcja, 'Akcja', 'akcja')}${P('sklep', '--d:66;--x:182;--y:104', I.sklep, 'Sklep', 'akcja')}
${P('rozkazy', '--d:46;--l:10;--g:100', I.rozkazy, 'Rozkazy')}${P('cicho', '--d:46;--l:10;--g:152', I.cicho, 'Cicho')}${P('pauza', '--d:44;--x:8;--g:8', I.pauza, 'Pauza', 'ikona')}${P('trening', '--d:50;--x:8;--g:60', '', 'Pomiń', 'tren')}
<div class="bronie"></div><div class="anuluj" data-b="anuluj">Przesuń tu palec, żeby nie rzucać</div>
<div class="menuR"><div data-b="r:zaMna"><b>Za mną</b><small>idą z tobą</small></div><div data-b="r:pilnuj"><b>Pilnuj tu</b><small>gdzie patrzysz</small></div><div data-b="r:odwolaj"><b>Odwołaj</b><small>robią swoje</small></div><div data-b="komu"><b>Komu?</b><small class="komu"></small></div><div data-b="odloz"><b>Odłóż bombę</b><small>weźmie ją kolega</small></div><div data-b="wyniki"><b>Wyniki</b><small>tabela</small></div></div>`;

  GRA.Dotyk = class {
    // w: Wejscie; f: { pauza, sklep, wyniki, obserwuj } - co ma zrobić gra
    constructor(w, f) {
      this.w = w; this.f = f; this.p = new Map(); this.czulosc = 1; this.auto = true; this.pomoc = true; this.as = new GRA.Autostrzal(); this.jx = this.jy = 0; this.gr = null; this.pam = {}; this.pusc();
      const e = (this.e = document.createElement('div')); e.id = 'dotyk'; e.innerHTML = HTML; document.getElementById('hud').after(e); const q = (s) => e.querySelector(s); this.baza = q('.baza'); this.galka = q('.baza i'); this.bronie = q('.bronie'); this.menuR = q('.menuR'); this.b = {}; for (const b of e.querySelectorAll('[data-b]')) this.b[b.dataset.b] = b;
      // zwykłe zdarzenia dotyku tylko blokujemy: bez tego przeglądarka przewija, powiększa i udaje kliknięcia myszy
      for (const n of ['touchstart', 'touchmove']) e.addEventListener(n, (z) => z.cancelable && z.preventDefault(), { passive: false });
      e.addEventListener('pointerdown', (z) => this.dol(z)); e.addEventListener('pointermove', (z) => this.ruch(z)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, (z) => this.gora(z, n === 'pointerup'));
      addEventListener('resize', () => this.rozmiar()); this.rozmiar();
    }
    // wielkość przycisków: ekran bez wycięć podzielony na 640 x 360 kratek
    rozmiar() { const s = getComputedStyle(this.e), f = (k) => parseFloat(s[k]) || 0, w = innerWidth - f('paddingLeft') - f('paddingRight'), h = innerHeight - f('paddingBottom') * 0.5; document.documentElement.style.setProperty('--u', clamp(Math.min(w / 640, h / 360), 0.8, 1.5).toFixed(3) + 'px'); }
    pusc() { this.strzal = this.stukS = this.celuje = this.celT = this.skok = this.stukJ = this.kuca = this.cichy = this.laduj = this.akcja = this.upusc = false; this.gr = null; this.rozw = false; }
    // wszystkie palce w górę (pauza, inna aplikacja)
    oderwij() { this.p.clear(); this.jx = this.jy = 0; this.pusc(); if (this.baza) this.baza.classList.remove('on'); }

    dol(z) {
      if (!this.w.aktywne || (z.pointerType === 'mouse' && z.button)) return; try { this.e.setPointerCapture(z.pointerId); } catch (e) { /* palec już oderwany */ }
      const b = z.target.closest && z.target.closest('[data-b]'); let n = b ? b.dataset.b : ''; if (this.wyniki) { this.f.wyniki(false); return; }
      if (!n) { if (this.rozw) this.rozw = false; n = z.clientX < innerWidth * 0.42 && ![...this.p.values()].some((q) => q.n === 'drazek') ? 'drazek' : 'wzrok'; if (n === 'wzrok') this.f.obserwuj(); }
      const q = { n, x: z.clientX, y: z.clientY, x0: z.clientX, y0: z.clientY, t: z.timeStamp, rusz: n === 'wzrok' }; this.p.set(z.pointerId, q); if (n === 'drazek') { this.baza.classList.add('on'); this.drazek(q); return; } if (n !== 'wzrok') this.nacisnij(n);
    }
    nacisnij(n) {
      const w = this.w; if (n === 'strzal') this.strzal = this.stukS = true; else if (n === 'celuj') { this.celT = true; this.celuje = !this.celuje; } else if (n === 'skok') this.skok = this.stukJ = true; else if (n === 'kuc') this.kuca = !this.kuca; else if (n === 'cicho') this.cichy = !this.cichy; else if (n === 'przeladuj') this.laduj = true; else if (n === 'akcja') this.akcja = true;
      else if (n === 'pauza') this.f.pauza(); else if (n === 'sklep') this.f.sklep(); else if (n === 'trening') this.f.trening(); else if (n === 'rozkazy') { if (this.bezR) this.f.wyniki(true); else this.rozw = !this.rozw; } else if (n === 'komu') w.naKogo && w.naKogo(); else if (n === 'odloz') { this.upusc = true; this.rozw = false; } else if (n === 'wyniki') { this.rozw = false; this.f.wyniki(true); }
      else if (n[1] === ':') { const co = n.slice(2); if (n[0] === 'r') { w.komenda = co; this.rozw = false; } else if (n[0] === 'g') { if (!this.gr) this.gr = { typ: co, faza: 'trzyma', t: 0 }; } else { w.bron = co; this.gr = null; this.celuje = false; } }
    }
    ruch(z) {
      const q = this.p.get(z.pointerId); if (!q) return; const dx = z.clientX - q.x, dy = z.clientY - q.y, dt = Math.max(1, z.timeStamp - q.t); if (q.n === 'drazek') { q.x = z.clientX; q.y = z.clientY; this.drazek(q); return; }
      // palec na przycisku też może obracać kamerę, gdy wyraźnie się przesunie
      if (!q.rusz) { if (Math.hypot(z.clientX - q.x0, z.clientY - q.y0) < 9) return; q.rusz = true; q.x = z.clientX; q.y = z.clientY; q.t = z.timeStamp; return; }
      q.x = z.clientX; q.y = z.clientY; q.t = z.timeStamp; if (q.n[1] === ':' && q.n[0] === 'g') { const a = this.b.anuluj.getBoundingClientRect(); q.nie = q.x > a.left && q.x < a.right && q.y > a.top && q.y < a.bottom; } else if (['pauza', 'rozkazy', 'komu', 'cicho'].includes(q.n)) return;
      // przesunięcie przez całą szerokość ekranu = mniej więcej pełny obrót; wolny ruch jest dokładniejszy, szybki sięga dalej
      const w = this.w, s = (4.6 / innerWidth) * this.czulosc * w.zoom * clamp(0.72 + (Math.hypot(dx, dy) / dt) * 0.32, 0.72, 1.55); w.yaw -= dx * s; w.pitch = clamp(w.pitch - dy * s * 0.8, -1.5, 1.5); w.mx += dx * 1.5; w.my += dy * 1.5;
    }
    gora(z, ok) {
      const q = this.p.get(z.pointerId); if (!q) return; this.p.delete(z.pointerId); const n = q.n; if (n === 'drazek') { this.jx = this.jy = 0; this.baza.classList.remove('on'); this.baza.style.transform = this.galka.style.transform = ''; } else if (n === 'strzal') this.strzal = false; else if (n === 'celuj') this.celT = false; else if (n === 'skok') this.skok = false; else if (n === 'akcja') this.akcja = false;
      else if (n[0] === 'g' && n[1] === ':' && this.gr && this.gr.faza === 'trzyma') this.gr.faza = q.nie || !ok ? 'chowa' : 'rzuca';
    }
    drazek(q) { // podstawa jedzie za kciukiem, gdy ten wyjdzie poza nią
      const R = 50 * parseFloat(document.documentElement.style.getPropertyValue('--u')); let x = q.x - q.x0, y = q.y - q.y0; const l = Math.hypot(x, y); if (l > R * 1.15) { const o = l - R * 1.15; q.x0 += (x / l) * o; q.y0 += (y / l) * o; x = q.x - q.x0; y = q.y - q.y0; } const m = Math.min(1, Math.max(0, l / R - 0.14) / 0.72), k = l > 0.01 ? m / l : 0;
      this.jx = x * k; this.jy = -y * k; this.baza.style.transform = `translate(${q.x0}px,${q.y0}px)`; const g = l > R ? R / l : 1; this.galka.style.transform = `translate(${x * g}px,${y * g}px)`;
    }

    // wołane w każdym kroku gry, zaraz po klawiaturze
    rozkaz(r, g, s, dt) {
      const w = this.w, B = GRA.BRONIE[g.bron], A = g.ammo[g.bron], rob = this.akcja && s.coZBomba && s.coZBomba(g); if (!g.zywy) { this.gr = null; this.as.id = -1; this.kuca = this.celuje = false; }
      r.przod = clamp(r.przod + this.jy, -1, 1); r.bok = clamp(r.bok + this.jx, -1, 1); r.skok = r.skok || this.skok || this.stukJ; r.kuc = r.kuc || this.kuca; r.cicho = r.cicho || this.cichy; r.przeladuj = r.przeladuj || this.laduj; r.uzyj = r.uzyj || this.akcja; r.upusc = r.upusc || this.upusc; if (this.stukJ || r.skok) this.kuca = false;
      let st = this.strzal || this.stukS; const pulsuj = !B.auto && !B.bialy; if (st && pulsuj && !this.stukS) st = !g.spustPop; // przytrzymany przycisk strzela dalej także z broni jednostrzałowej
      this.stukS = this.stukJ = this.laduj = this.upusc = false; r.celuj = r.celuj || (B.granat || B.bialy ? this.celT : this.celuje); const au = this.as.krok(s, g, dt);
      if (this.auto && !this.gr && !this.akcja && au) st = st || (pulsuj ? !g.spustPop && g.nast <= 0 : true);
      if (rob) { r.przod = r.bok = 0; r.skok = false; st = false; } // przy bombie drgnięcie kciuka nie przerywa
      else if (this.akcja) st = false; r.strzal = r.strzal || st;
      if (g.zywy && !B.granat && !B.bialy && A.mag === 0 && g.przel <= 0) { if (A.zapas > 0) r.przeladuj = true; else if (g.bron !== 'pistolet' && g.ammo.pistolet.mag + g.ammo.pistolet.zapas > 0 && !r.bron) r.bron = 'pistolet'; } // sama się ładuje, a bez naboi sam sięga po pistolet
      this._granat(r, g, s, dt); if (r.bron && r.bron !== g.bron) this.celuje = false;
    }
    // jeden gest: naciśnij (granat w ręce, widać tor lotu), wyceluj, puść = rzut. Potem wraca poprzednia broń.
    _granat(r, g, s, dt) {
      const q = this.gr; if (!q) return; q.t += dt; if (!q.pop) q.pop = GRA.BRONIE[g.bron].granat ? g.glowna : g.bron; const ma = g.ammo[q.typ].mag > 0; if (q.faza !== 'leci' && !g.rzut) { r.strzal = r.celuj = false; if (!ma) { this.gr = null; return; } if (q.faza !== 'chowa' && g.bron !== q.typ) r.bron = q.typ; }
      if (q.faza === 'chowa') { r.bron = q.pop; this.gr = null; } else if (q.faza === 'rzuca') { if (s.faza !== 'walka') q.faza = 'chowa'; else if (g.rzut) q.faza = 'leci'; else if (g.bron === q.typ && g.zmiana <= 0) r.strzal = !g.spustPop; if (q.t > 30) this.gr = null; } else if (q.faza === 'leci' && !g.rzut) { if (g.bron === q.typ) r.bron = q.pop; this.gr = null; }
    }
    // lekkie przyciąganie celownika do widocznego wroga tuż obok, tylko gdy palec jest na ekranie
    _przyciagaj(s, g, dt) {
      const w = this.w, B = GRA.BRONIE[g.bron]; if (!this.pomoc || !g.zywy || !this.p.size || s.faza !== 'walka' || B.granat || (B.bialy && s.tryb !== 'noze') || g.oslep > 0.4) return; const o = s.oczy(g); let naj = B.bialy ? 0.6 : 0.085, c = null; // walka na noże: obraca w stronę wroga tuż obok
      for (const v of s.gracze) { if (!v.zywy || v.druzyna === g.druzyna) continue; const q = { x: v.x, y: v.y + v.h * 0.68, z: v.z }, l = Math.hypot(q.x - o.x, q.z - o.z); if (l > (B.bialy ? 4.2 : 48) || v.ochrona > s.czas || l > GRA.zasiegWzroku(s, v, 120)) continue; const k = GRA.katy(q.x - o.x, q.y - o.y, q.z - o.z), a = GRA.katRoznica(k.yaw, w.yaw), b = k.pitch - w.pitch - g.punch, r = Math.hypot(a, b * 0.7); if (r < naj && s.swiat.widac(o, q) && !s.zaslona(o, q)) { naj = r; c = [a, b]; } }
      if (c) { const k = 1 - Math.exp(-dt * (g.pomoc ? 5 : 2.8) * (g.celuje ? 0.7 : 1)); w.yaw += c[0] * k; w.pitch = clamp(w.pitch + c[1] * k * 0.8, -1.5, 1.5); }
    }
    kl(n, k, v) { const id = n + k; if (this.pam[id] !== v) { this.pam[id] = v; (n ? this.b[n] : this.e).classList.toggle(k, v); } }
    // raz na klatkę: co widać, co wyszarzone, ile sztuk. co: { bomba: 'podklada' | 'rozbraja' | null, skrzynka }
    klatka(s, g, dt, co) {
      this._przyciagaj(s, g, dt); const zy = g.zywy, B = GRA.BRONIE[g.bron], prz = s.faza === 'przygotowanie', ak = zy && (g.robi ? g.robi.co : co.bomba || (co.skrzynka ? 'skrzynka' : '')); this.kl('', 'martwy', !zy); this.kl('', 'rzut', !!this.gr && this.gr.faza === 'trzyma'); this.kl('', 'rozw', this.rozw && zy && !prz); this.kl('', 'wyn', !!this.wyniki);
      this.kl('strzal', 'w', this.strzal || (this.auto && this.as.id >= 0 && zy)); this.kl('celuj', 'w', !!this.celuje); this.kl('kuc', 'w', !!this.kuca); this.kl('cicho', 'w', !!this.cichy); this.kl('skok', 'w', !!this.skok); this.kl('akcja', 'w', !!this.akcja); this.kl('rozkazy', 'w', !!this.rozw); this.kl('akcja', 'on', !!ak); this.kl('sklep', 'on', s.mozeKupic(g) && (zy ? s.licznik > 2.2 : s.ilePowrot(g) > 0.6)); this.bezR = s.tryb === 'kazdy'; this.kl('trening', 'on', !!s.trening && !(s.kurs && s.kurs.koniec)); this.kl('rozkazy', 'brak', !!s.trening && !(s.kolega && s.kolega.zywy)); this.kl('', 'wraca', !zy && !!s.odrodzenia);
      this.kl('odloz', 'nie', !(g.flaga || (s.maBombe && s.maBombe(g)))); if (this.pam.odl !== !!g.flaga) { this.pam.odl = !!g.flaga; this.b.odloz.firstElementChild.textContent = g.flaga ? 'Odłóż flagę' : 'Odłóż bombę'; } this.kl('przeladuj', 'nie', !!B.granat || !!B.bialy || g.ammo[g.bron].mag >= B.magazynek || !g.ammo[g.bron].zapas); this.kl('przeladuj', 'malo', !B.granat && !B.bialy && g.ammo[g.bron].mag <= B.magazynek * 0.2 && g.ammo[g.bron].zapas > 0);
      const t = (n, v) => { if (this.pam['t' + n] !== v) { this.pam['t' + n] = v; this.b[n].lastElementChild.textContent = v; } }; if (s.trening) t('trening', s.kurs ? 'Pomiń' : s.proba ? 'Stop' : 'Próba'); t('akcja', { podklada: 'Podłóż', rozbraja: 'Rozbrój', skrzynka: 'Otwórz' }[ak] || 'Akcja'); const ob = (n, i) => { if (this.pam['i' + n] !== i) { this.pam['i' + n] = i; this.b[n].firstElementChild.outerHTML = I[i]; } }; ob('strzal', B.bialy ? 'cios' : 'strzal'); ob('celuj', B.bialy ? 'mocno' : 'celuj'); ob('rozkazy', this.bezR ? 'wyniki' : 'rozkazy'); t('rozkazy', this.bezR ? 'Wyniki' : 'Rozkazy'); t('celuj', B.bialy ? 'Mocno' : B.granat ? 'Lekko' : B.luneta ? 'Luneta' : 'Celuj'); t('strzal', B.bialy ? 'Cios' : B.granat ? 'Rzut' : 'Strzał'); t('komu', this.w.kogo === null ? 'wszyscy' : s.gracze[this.w.kogo].nazwa);
      for (const n of GRANATY) { const i = g.ammo[n] ? g.ammo[n].mag : 0; this.kl('g:' + n, 'on', i > 0); t('g:' + n, `${NAZWA[n]} ×${i}`); }
      const L = [['glowna', g.glowna], ['pistolet', 'pistolet'], ...(g.znal ? [['znaleziona', g.znal]] : []), ['noz', 'noz']].filter(([, n]) => !g.tylkoNoz || n === 'noz'), h = L.map(([k, n]) => { const a = g.ammo[n], on = n === g.bron; return `<div data-b="b:${k}" class="${on ? 'on' : ''}" role="button" aria-label="${SLOT[k]}">${GRA.IKONY[n]}${n === 'noz' ? '<small>nóż</small>' : `<small class="${a.mag <= GRA.BRONIE[n].magazynek * 0.2 ? 'malo' : ''}"><b>${a.mag}</b>/${a.zapas}</small>`}</div>`; }).join(''); if (this.pam.br !== h) { this.pam.br = h; this.bronie.innerHTML = h; }
    }
    // tor lotu granatu, póki palec trzyma przycisk: te same obliczenia co prawdziwy rzut
    luk(sc, s, g) {
      const q = this.gr, on = !!q && q.faza === 'trzyma' && g.zywy && g.ammo[q.typ].mag > 0; if (!on) { if (this.kr) this.kr.visible = false; return; }
      if (!this.kr) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 3), 3)); this.kr = new THREE.Points(b, new THREE.PointsMaterial({ color: 0xffd76a, size: 5, sizeAttenuation: false, transparent: true, opacity: 0.95, depthWrite: false, fog: false, toneMapped: false })); this.kr.frustumCulled = false; this.kr.renderOrder = 8; b.userData.stale = true; const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); c.userData.stale = true; this.kon = new THREE.Points(c, this.kr.material.clone()); this.kon.material.color.set(0xff5a36); this.kon.material.depthTest = false; this.kon.frustumCulled = false; this.kon.renderOrder = 9; this.kr.add(this.kon); } if (this.kr.parent !== sc) sc.add(this.kr);
      const B = GRA.BRONIE[q.typ], n = Object.assign(s.oczy(g), GRA.predkoscRzutu(g, false)), a = this.kr.geometry.attributes.position; let i = 0, j = 0, k = null; const kr = 1 / 30; for (let t = 0; t < Math.min(B.zapalnik, 2.6) && i < 64; t += kr) { GRA.krokGranatu(s.swiat, n, kr); if (t > 0.09 && j++ % 2 === 0) a.setXYZ(i++, n.x, n.y, n.z); if (!k && (n.dotyk || n.odbity)) k = [n.x, n.y, n.z]; if (n.dotyk && q.typ === 'molotow') break; } a.needsUpdate = true; this.kr.geometry.setDrawRange(0, i); this.kr.visible = true; this.kr.material.size = Math.max(3, 0.0085 * s_(sc)); if (!k) k = [n.x, n.y, n.z]; const K = this.kon.geometry.attributes.position; K.setXYZ(0, ...k); K.needsUpdate = true; this.kon.material.size = this.kr.material.size * 2.6;
    }
  };
  const s_ = () => Math.max(360, (G.__gra ? G.__gra.ren.domElement.height * G.__gra.skala : 540));
})(window);
