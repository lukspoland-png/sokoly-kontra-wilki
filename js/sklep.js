// SKLEP: okno zakupów przed rundą. Tylko pokazuje stan i wpisuje zamówienie do rozkazu - o wszystkim decyduje ekonomia.js.
(function (G) {
  'use strict';
  const GRA = G.GRA, $ = (i) => document.getElementById(i), zl = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ') + ' zł'; // twarda spacja
  GRA.zl = zl;
  GRA.Sklep = class {
    constructor() {
      this.otwarty = false; this.kolejka = []; this.pam = ''; this.naZamknij = null; const e = $('sklep');
      const karta = (t, i) => { const B = GRA.BRONIE[t.id], pas = !B || B.granat ? '' : `<dl>${[['Siła', B.srut ? 95 : Math.min(100, B.obrazenia * 0.95)], ['Tempo', Math.min(100, 7.2 / B.odstep)], ['Zasięg', { strzelba: 22, pm: 42, karabin: 74, tur: 70, snajperka: 100 }[t.id]]].map(([n, v]) => `<div><dt>${n}</dt><dd><i style="width:${Math.round(v)}%"></i></dd></div>`).join('')}</dl>`;
        return `<button data-id="${t.id}"><kbd>${i + 1}</kbd><span class="ik">${GRA.IKONY[t.id]}</span><b>${t.nazwa.replace(/^(Karabin snajperski|Karabin maszynowy|Pistolet maszynowy|Karabin|Strzelba) /, '')}</b><small class="rodz">${(/^(Karabin snajperski|Karabin maszynowy|Pistolet maszynowy|Karabin|Strzelba) /.exec(t.nazwa) || ['', ''])[1]}</small><p>${t.opis}</p>${pas}<span class="dol"><em>${zl(t.cena)}</em><u></u></span></button>`; };
      $('towaryB').innerHTML = GRA.TOWARY.slice(0, 5).map(karta).join(''); $('towaryS').innerHTML = GRA.TOWARY.slice(5).map((t, i) => karta(t, i + 5)).join('');
      this.b = [...e.querySelectorAll('[data-id]')]; for (const b of this.b) b.addEventListener('click', () => this.zamow(b.dataset.id));
      $('btnZestaw').onclick = () => this.zamow('zestaw'); $('btnCofnij').onclick = () => this.zamow('cofnij'); $('btnGotowe').onclick = () => this.gotowe();
      for (const b of e.querySelectorAll('button')) b.addEventListener('mousedown', (q) => q.preventDefault()); // klik nie zabiera skupienia, więc klawisze dalej działają
    }
    zamow(n) { if (this.otwarty && this.kolejka.length < 4) this.kolejka.push(n); }
    gotowe() { this.gotow = true; if (this.naZamknij) this.naZamknij(); }
    otworz() { if (this.otwarty) return; this.otwarty = true; this.pam = ''; this.za = null; $('sklep').classList.add('on'); document.body.classList.add('wsklepie'); }
    zamknij() { this.otwarty = false; this.kolejka.length = 0; $('sklep').classList.remove('on'); document.body.classList.remove('wsklepie'); }
    // klawisze działają tylko przy otwartym sklepie; true = klawisz zużyty
    klawisz(k) {
      const n = /^(Digit|Numpad)([1-9])$/.exec(k); if (n) this.zamow(GRA.TOWARY[+n[2] - 1].id); else if (k === 'KeyF') this.zamow('zestaw'); else if (k === 'Backspace' || k === 'KeyZ') this.zamow('cofnij'); else if (k === 'Enter' || k === 'NumpadEnter' || k === 'Space') this.gotowe(); else if (k === 'KeyB') { if (this.naZamknij) this.naZamknij(); } else return false; return true;
    }
    rozkaz(r) { if (!r.zakup && this.kolejka.length) r.zakup = this.kolejka.shift(); r.gotow = !!this.gotow; }
    aktualizuj(s, g) {
      if (!this.otwarty) return; const po = !g.zywy && s.odrodzenia, t = Math.max(0, Math.ceil(po ? g.wraca + GRA.SKLEP_CZEKA - s.czas : s.licznik)); if (this.za !== po) { this.za = po; $('sklepZa').textContent = po ? 'Czekam jeszcze' : s.odrodzenia ? 'Start za' : 'Runda za'; } if (this.t !== t) { this.t = t; $('sklepCzas').textContent = `${t} s`; $('sklepCzas').className = t <= 5 ? 'malo' : ''; }
      const ma = (id) => (id === 'kamizelka' ? g.pancerz : GRA.BRONIE[id].granat ? g.ammo[id].mag : g.glowna === id || g.znal === id), st = GRA.TOWARY.map((q) => [ma(q.id), s.czemuNie(g, q.id)]), pam = JSON.stringify([g.kasa, st, g.glowna, g.znal, g.stos.length]); if (pam === this.pam) return; this.pam = pam;
      $('sklepKasa').textContent = zl(g.kasa); $('btnCofnij').disabled = !g.stos.length; const Z = s.zestaw(g); $('btnZestaw').disabled = !Z.length; $('zestawOpis').textContent = Z.length ? Z.map((n) => (GRA.TOWAR[n].nazwa.match(/„(.+)”/) || [0, { kamizelka: 'kamizelka', odlamkowy: 'granat odłamkowy', blysk: 'granat oślepiający', molotow: 'Mołotow' }[n]])[1]).join(' + ') : 'masz już wszystko, na co cię stać';
      GRA.TOWARY.forEach((q, i) => { const m = st[i][0], nie = st[i][1].replace(/\d+/, (q) => zl(q).slice(0, -3)), b = this.b[i], B = GRA.BRONIE[q.id]; b.className = nie ? (m && !/Brakuje/.test(nie) ? 'mam' : 'nie') : ''; b.setAttribute('aria-disabled', !!nie); b.querySelector('u').textContent = q.id === 'kamizelka' ? (m >= 100 ? 'masz' : nie || (m > 0 ? `zostało ${Math.ceil(m)}%` : '')) : B.granat ? (nie && !/uniesiesz/.test(nie) ? nie : `masz ${m} z ${GRA.MAKS[q.id]}`) : m ? 'masz' : nie; });
      const L = GRA.BRONIE[g.glowna].nazwa, gr = ['odlamkowy', 'blysk', 'molotow'].reduce((a, n) => a + g.ammo[n].mag, 0); $('sklepMasz').innerHTML = `<span>${GRA.IKONY[g.glowna]}${L}${g.glowna === 'kos' ? ' <i>za darmo</i>' : ''}</span>${g.znal ? `<span>${GRA.IKONY[g.znal]}${GRA.BRONIE[g.znal].nazwa}</span>` : ''}<span>${GRA.IKONY.pistolet}Pistolet „Wrona”</span><span>${GRA.IKONY.noz}Nóż</span>${g.pancerz > 0 ? `<span>${GRA.IKONY.kamizelka}Kamizelka ${Math.ceil(g.pancerz)}%</span>` : ''}${gr ? `<span>${GRA.IKONY.odlamkowy}Granaty: ${gr}</span>` : ''}`;
    }
  };
})(window);
