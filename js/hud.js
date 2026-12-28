// HUD: wszystko, co widać na ekranie poza światem 3D.
(function (G) {
  'use strict';
  const GRA = G.GRA, $ = (i) => document.getElementById(i), esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  // Mapka rysowana zwykłym procesorem, nie kartą graficzną: przeglądarka przy pierwszym nowym kształcie (np. kółku pożaru) potrafiła stanąć na 0,1 s
  const RYS = { willReadFrequently: true };
  const K = (k, n) => (GRA.dotyk ? `„${n}”` : k); // telefon: nazwa przycisku zamiast klawisza
  const IK = { // własne ikonki broni (SVG)
    karabin: '<svg viewBox="0 0 64 22"><path d="M62 6.500H56.400V7H48l-1-1.800H27.500V1.300H23v3.900h-2l-2.700 2H3v7h1.500L14 9.800h3.200l-1.600 7.400 2.700.7 2.200-7.400H27L28.300 21l4.600-.6-1.400-9.900h15L48 8.200h8.400v.4H62z"/></svg>',
    pistolet: '<svg viewBox="0 0 64 22"><path d="M16 4h32v6H34l-2 4h-6l-3 7h-8l3-11h-2z"/></svg>',
    odlamkowy: '<svg viewBox="0 0 64 22"><circle cx="31" cy="14" r="7.5"/><path d="M28 2h9l5 7-3 1-3-5h-8z"/></svg>',
    blysk: '<svg viewBox="0 0 64 22"><path d="M26 7h12v14H26zM29 3h8l4 6-2 1-3-4h-7z"/><path d="M44 12h7M43 7l5-4M43 17l5 3M20 12h-7M21 7l-5-4M21 17l-5 3" stroke="currentColor" stroke-width="2"/></svg>',
    molotow: '<svg viewBox="0 0 64 22"><path d="M28 8h8l3 5v8H25v-8zM30 4h4v4h-4z"/><path d="M33 4c5-6 9 1 6 4" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    strzelba: '<svg viewBox="0 0 64 22"><path d="M2 10l14-3h20V6h26v2.6H36V11h12v2.6H30l-8 .4-3 7h-6l2-7-5 .5-8 3z"/></svg>',
    pm: '<svg viewBox="0 0 64 22"><path d="M59.400 6.200H51v.8h-1.100V5.500H30.200V1.200h-3.700v4.300L24 5.700l-3 1.400H4.500v7H6V8.300h14.800l.2 1.400-3 7.500 2.900.7 2.600-7.400h7l1 11.200 3.100-.4-.6-10.600h15.900V8.200H51v.8h8.400z"/></svg>',
    kos: '<svg viewBox="0 0 64 22"><path d="M2 9l13-2h22V5h3v2h22v2H44v3H31l1 7h-6l-1-7h-6l-3 4h-4l1-4-9 4H2z"/></svg>',
    snajperka: '<svg viewBox="0 0 64 22"><path d="M1 10h14l3-1h21V8h24v2.4H40V13h-8l1 5h-6v-5h-6l-3 6h-4l1-6-9 4H1zM19 3h5l1 1h9l1-1h6v5h-6l-1-1h-9l-1 1h-5zM25 7h2v2h-2zM32 7h2v2h-2z"/></svg>',
    tur: '<svg viewBox="0 0 64 22"><path d="M1 8h14V6h9l2-3h7v2h-5l-1 1h16v1h14V5h4v5h-4v1H43v2h-6v7H26v-7h-4l-3 6h-5l2-6-10 4H1zM44 11l6 9h-2l-7-9z"/></svg>',
    noz: '<svg viewBox="0 0 64 22"><path d="M25 9h29c4 0 7 2 9 5H25zM22 5h3v13h-3zM3 9h19v6H3z"/></svg>',
    kamizelka: '<svg viewBox="0 0 64 22"><path d="M22 1h6c1 3 7 3 8 0h6v6c0 2 2 3 4 3v11H18V10c2 0 4-1 4-3zM24 12v5h6v-5zM34 12v5h6v-5z" fill-rule="evenodd"/></svg>',
    butla: '<svg viewBox="0 0 64 22"><path d="M27 21V8c0-2 2-3 3-3V2h5v3c1 0 3 1 3 3v13z"/><path d="M22 6l-6-4M21 12h-8M22 17l-6 4M43 6l6-4M44 12h8M43 17l6 4" stroke="currentColor" stroke-width="2"/></svg>',
    gasnica: '<svg viewBox="0 0 64 22"><path d="M24 21V10c0-2 2-3 3-3V4h-3V2h12v2h-4v3c1 0 3 1 3 3v11z"/><path d="M34 3c5 0 6 3 6 6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="45" cy="13" r="4"/><circle cx="52" cy="10" r="5"/><circle cx="52" cy="17" r="4"/></svg>',
    bomba: '<svg viewBox="0 0 64 22"><path d="M18 10h28v11H18zM21 3h20v5H21zM43 1h2v8h-2zM23 13v5h11v-5zM37 13v2h2v-2zM41 13v2h2v-2zM37 16v2h2v-2zM41 16v2h2v-2z" fill-rule="evenodd"/></svg>',
    upadek: '<svg viewBox="0 0 64 22"><path d="M28 2h8v9h7L32 21 21 11h7z"/></svg>',
  };
  IK.flaga = '<svg viewBox="19 0 25 22"><path d="M20 1h2.500v20H20zM24 2c6-2 9 3 19 0v11c-10 3-13-2-19 0z"/></svg>';
  GRA.IKONY = IK;
  GRA.rysujMape = (c, mapa, sk) => { // widok z góry, wspólny dla minimapy i kart w menu
    const g = c.getContext('2d', RYS), B = mapa.granice, W = B.x1 - B.x0, H = B.z1 - B.z0; c.width = W * sk; c.height = H * sk; g.fillStyle = mapa.mapaTlo; g.fillRect(0, 0, c.width, c.height);
    for (const k of mapa.ksztalty) if (k.typ === 'podloga' && k.mat === 'woda') { g.fillStyle = '#3f7386'; g.fillRect((k.x0 - B.x0) * sk, (k.z0 - B.z0) * sk, (k.x1 - k.x0) * sk, (k.z1 - k.z0) * sk); }
    for (const b of mapa.bryly.filter((q) => q.mapka !== false && q.y1 > 0.4).sort((p, q) => p.y1 - q.y1)) { if (b.y0 > 5) continue; if (b.y1 - b.y0 < 0.6 && b.y0 > 3.3) continue; const v = Math.min(1, b.y1 / 6); g.fillStyle = b.mapka === 'drzewo' ? '#2f4424' : `rgb(${150 + v * 70},${146 + v * 68},${136 + v * 62})`; if (b.mapka === 'drzewo') { g.beginPath(); g.arc(((b.x0 + b.x1) / 2 - B.x0) * sk, ((b.z0 + b.z1) / 2 - B.z0) * sk, sk * 0.75, 0, 7); g.fill(); } else g.fillRect((b.x0 - B.x0) * sk, (b.z0 - B.z0) * sk, (b.x1 - b.x0) * sk, (b.z1 - b.z0) * sk); }
    return c;
  };
  const HS = 1; // ile sekund widać „HEADSHOT!”
  GRA.Hud = class {
    constructor() { this.kom = 0; this.hs = 0; this.traf = 0; this.bol = 0; this.kier = []; this.pam = {}; this.mm = $('minimapa'); this.mg = this.mm.getContext('2d', RYS); this.cel = $('celownik'); this.mt = 0; $('kierunki').innerHTML = '<i></i>'.repeat(5); this.ki = [...$('kierunki').children]; }
    esc(t) { return esc(t); }
    nowa(mapa) { this.mapa = mapa; this.sk = 4; this.tlo = GRA.rysujMape(document.createElement('canvas'), mapa, this.sk); this.tlo0 = document.createElement('canvas'); this.tlo0.width = this.tlo.width; this.tlo0.height = this.tlo.height; this.tlo0.getContext('2d', RYS).drawImage(this.tlo, 0, 0); this.nar = false; this.hs = 0; $('headshot').className = ''; $('killfeed').innerHTML = ''; this.pam = {}; this.kier.length = 0; this.bol = 0; this.podp = ''; this.wpl = []; $('wplaty').innerHTML = ''; this.kasaW = null; $('oslepienie').style.opacity = 0; $('komunikat').className = ''; $('znaczniki').innerHTML = ''; this.zn = {}; $('radio').innerHTML = ''; }
    // krótka odpowiedź kolegi przez radio
    radio(kto, tekst) { const e = document.createElement('div'), f = $('radio'); e.innerHTML = `<i>${esc(kto)}:</i> ${tekst}`; f.append(e); while (f.children.length > 4) f.firstChild.remove(); setTimeout(() => (e.style.opacity = 0), 3200); setTimeout(() => e.remove(), 3700); }
    // jedno zdanie: co teraz zrobić (tryb z bombą)
    coRobic(s, ja) {
      if (s.trening) return ['', false]; if (s.flagi && s.faza !== 'mecz' && s.faza !== 'koniec') return this.coZFlaga(s, ja); const b = s.bomba; if (!b || s.faza === 'mecz' || s.faza === 'koniec') return ['', false]; const at = ja.druzyna === s.atak, M = s.miejsca.map((m) => `<b>${m.nr}</b> (${m.nazwa})`).join(' albo '), I = IK.bomba;
      if (b.stan === 'podlozona') return at ? [`${I}Bomba podłożona! <b>Nie daj jej rozbroić</b> i odejdź przed wybuchem`, false] : [`${I}Bomba tyka na miejscu <b>${b.miejsce}</b>! Podejdź i <b>przytrzymaj ${K('E', 'Rozbrój')}</b>`, true];
      if (!at) return [`Bronisz: nie daj podłożyć bomby na miejscu ${M}`, false]; if (b.stan === 'lezy') return [`${I}Bomba leży na ziemi. <b>Wejdź na nią</b>, żeby ją podnieść`, true];
      if (b.kto === ja.id) return s.miejsceTu(ja.x, ja.y, ja.z) && s.faza === 'walka' ? [`${I}Jesteś na miejscu. Stań i <b>przytrzymaj ${K('E', 'Podłóż')}</b>`, true] : [`${I}<b>Masz bombę.</b> Zanieś ją na miejsce ${M}`, false]; return [`${I}Bombę niesie <b>${esc(s.gracze[b.kto].nazwa)}</b>. Osłaniaj w drodze na miejsce ${M}`, false];
    }
    coZFlaga(s, ja) {
      const m = s.flagi[ja.druzyna], w = s._wrogaFlaga(ja), I = IK.flaga, kto = (f) => esc(s.gracze[f.kto].nazwa); if (ja.flaga) return [`${I}<b>Masz flagę!</b> Biegnij do koła przy swojej bazie`, true];
      if (m.stan === 'niesie') return [`${I}<b>${kto(m)}</b> ucieka z waszą flagą. Zatrzymaj go!`, true]; if (m.stan === 'lezy') return [`${I}Wasza flaga leży. <b>Wejdź na nią</b>, a wróci do bazy (sama za ${Math.ceil(m.t)} s)`, true];
      if (w.stan === 'niesie') return [`${I}Flagę niesie <b>${kto(w)}</b>. Osłaniaj w drodze do bazy`, false]; if (w.stan === 'lezy') return [`${I}Flaga Wilków leży. <b>Podnieś ją</b> i zanieś do bazy`, true]; return [`${I}<b>Zabierz flagę Wilków</b> i donieś ją do swojej bazy`, false];
    }
    // znaczniki w świecie: miejsca podłożenia, bomba, punkty pilnowane przez kolegów
    znaczniki(s, ja, kam) {
      const L = [], b = s.bomba, at = b && ja.druzyna === s.atak, W = innerWidth, H = innerHeight, gra = s.faza === 'walka' || s.faza === 'przygotowanie';
      if (s.kurs) for (const q of s.kurs.znaki) L.push({ k: q.k, kl: 'kurs', t: '▼', op: q.op, x: q.x, y: q.y, z: q.z, brzeg: q.brzeg });
      if (b && gra) { const po = b.stan === 'podlozona', le = b.stan === 'lezy' && at; if (!po && !le) for (const m of s.miejsca) L.push({ k: 'm' + m.nr, kl: '', t: m.nr, x: m.x, y: m.y + 2.9, z: m.z, brzeg: at && b.kto === ja.id }); if (po || le) L.push({ k: 'b', kl: 'bomba', t: IK.bomba, x: b.x, y: b.y + 0.75, z: b.z, brzeg: true }); }
      if (s.flagi && gra && !(this.kom > 0 && !ja.zywy)) { const m = s.flagi[ja.druzyna], w = s._wrogaFlaga(ja); if (ja.flaga) L.push({ k: 'cel', kl: 'fa', t: IK.flaga, op0: 'baza ', x: m.bx, y: m.by + 2.9, z: m.bz, brzeg: true }); else L.push({ k: 'fb', kl: 'fb' + (w.stan === 'baza' ? '' : ' ruch'), t: IK.flaga, x: w.x, y: w.y + 2.9, z: w.z, brzeg: true }); if (m.stan !== 'baza') L.push({ k: 'fa', kl: 'fa ruch', t: IK.flaga, x: m.x, y: m.y + 2.9, z: m.z, brzeg: true }); }
      if (gra) for (const w of s.gracze) if (w.zywy && w.polec && w.polec.co === 'pilnuj' && w.druzyna === ja.druzyna) { const o = L.find((q) => q.nr === w.polec.nr); if (o) o.op += ', ' + esc(w.nazwa); else L.push({ k: 'p' + w.polec.nr, nr: w.polec.nr, kl: 'straz', t: '⛨', op: 'pilnuje: ' + esc(w.nazwa), x: w.polec.x, y: w.polec.y + 1.15, z: w.polec.z }); }
      const P = this.zn, V = this.V || (this.V = new THREE.Vector3()), juz = new Set();
      for (const q of L) {
        juz.add(q.k); let e = P[q.k]; if (!e) { e = P[q.k] = document.createElement('u'); e.className = q.kl; e._k = q.kl; e.innerHTML = `<b>${q.t}</b><span></span>`; $('znaczniki').append(e); } if (e._k !== q.kl) e.className = e._k = q.kl; V.set(q.x, q.y, q.z).applyMatrix4(kam.matrixWorldInverse); const tyl = V.z > -0.05; V.applyMatrix4(kam.projectionMatrix); let x = V.x, y = V.y; const d = Math.round(Math.hypot(q.x - ja.x, q.z - ja.z)); if (tyl) { x = -x; y = -1; const l = Math.max(Math.abs(x), 0.01); x = (x / l) * 2; }
        const poza = tyl || Math.abs(x) > 0.93 || y > 0.72 || y < -0.62; if ((poza && !q.brzeg) || (d < 4 && ja.zywy && !q.op) || this.luneta) { if (e._w !== 0) { e._w = 0; e.style.display = 'none'; } continue; } if (poza && GRA.dotyk) { x = GRA.clamp(x, -0.72, 0.9); y = q.t === '2' ? 0.46 : 0.26; } /* na telefonie: nad przyciskami, nie pod nimi */ x = GRA.clamp(x, -0.93, 0.93); y = GRA.clamp(y, -0.62, 0.72); if (e._w !== 1) { e._w = 1; e.style.display = 'flex'; }
        const op = q.op ? q.op : ja.zywy ? (q.op0 || '') + d + ' m' : ''; if (e._o !== op) { e._o = op; e.children[1].textContent = ''; e.children[1].innerHTML = op; } e.style.transform = `translate(${((x + 1) * W / 2).toFixed(1)}px,${((1 - y) * H / 2).toFixed(1)}px) translate(-50%,-50%)`; const sr = this.hs > 0 && Math.abs(x) < 0.34 && (this.hsD ? y < -0.2 && y > -0.56 : y > 0.04 && y < 0.42) ? 0 : /* pod napisem HEADSHOT */ Math.hypot(x, y) < 0.16 ? 0.35 : 0.92; if (e._p !== sr) { e._p = sr; e.style.opacity = sr; }
      }
      for (const k in P) if (!juz.has(k)) { P[k].remove(); delete P[k]; }
    }
    // koledzy: kto żyje, kto ma jaki rozkaz
    druzyna(s, ja, kogo) {
      if (s.tryb === 'kazdy') { if (s.faza === 'mecz') return ''; const L = s.ranking(), n = GRA.dotyk ? 4 : 6, W = L.slice(0, n); if (!W.includes(ja)) W[n - 1] = ja; return W.map((w) => `<div class="rk ${w === ja ? 'wyb' : ''} ${w.zywy ? '' : 'nz'}"><i>${L.indexOf(w) + 1}.</i><span>${esc(w.nazwa)}</span><b>${w.zabicia}</b></div>`).join(''); }
      const L = s.gracze.filter((w) => w !== ja && w.druzyna === ja.druzyna && !w.schowany); if (s.faza === 'mecz' || !L.some((w) => w.bot)) return '';
      return L.map((w) => `<div class="${!w.zywy ? 'nz' : kogo === null || kogo === w.id ? 'wyb' : ''}">${esc(w.nazwa)}${s.maBombe && s.maBombe(w) ? ' <em>ma bombę</em>' : w.flaga ? ' <em>ma flagę</em>' : ''} <s>· ${!w.zywy ? (s.odrodzenia ? `wraca za ${Math.ceil(s.ilePowrot(w))} s` : 'nie żyje') : w.robi ? (w.robi.co === 'podklada' ? 'podkłada bombę' : 'rozbraja bombę') : w.polec ? `</s><em>${w.polec.kto === ja.id ? GRA.ROZKAZY[w.polec.co].stan : 'ma rozkaz'}</em><s>` : 'bez rozkazu'}</s></div>`).join('') + (ja.zywy && !GRA.dotyk ? `<p><kbd>Z</kbd> za mną <kbd>X</kbd> pilnuj tu <kbd>T</kbd> odwołaj<br><kbd>F</kbd> rozkaz dla: <em>${kogo === null ? 'wszyscy' : esc(s.gracze[kogo].nazwa)}</em></p>` : '');
    }
    // zburzone rzeczy znikają też z mapki
    zburz(g) { this.nar = true; const c = this.tlo.getContext('2d', RYS), B = this.mapa.granice, s = this.sk; c.fillStyle = this.mapa.mapaTlo; for (const b of g.b) if (b.mapka !== false && b.y0 < 5) c.fillRect((b.x0 - B.x0) * s, (b.z0 - B.z0) * s, (b.x1 - b.x0) * s, (b.z1 - b.z0) * s); }
    odbuduj() { if (this.nar) { this.tlo.getContext('2d', RYS).drawImage(this.tlo0, 0, 0); this.nar = false; } }
    // przy wczytywaniu pokazuje na moment wszystkie rzadkie elementy, żeby przeglądarka przygotowała je przed walką
    async rozgrzej() {
      const p = [['bol', '', '.02'], ['oslepienie', '', '.02'], ['trafienie', 'on zab'], ['headshot', 'on'], ['komunikat', 'on dobrze'], ['podpowiedz', 'on']].map(([id, kl, o]) => { const e = $(id), b = [e, e.className, e.style.opacity, e.innerHTML]; if (kl) e.className = kl; if (o) e.style.opacity = o; return b; });
      $('komunikat').innerHTML = '<b>Wyeliminowano 0123456789</b><span>Ładowanie</span>'; $('podpowiedz').innerHTML = '<kbd>E</kbd> Otwórz'; this.ki.forEach((e, i) => { e.style.opacity = 0.02; e.style.transform = `rotate(${i * 1.3}rad)`; }); $('przelad').style.display = 'block'; const f = document.createElement('div'); f.className = 'kf moj'; f.innerHTML = '<i>Ą</i>' + Object.values(IK).join('') + '<em>◎</em>'; $('killfeed').append(f); $('ladowanie').style.opacity = 0.99;
      for (let i = 0; i < 5; i++) await new Promise((ok) => { const t = setTimeout(ok, 120); requestAnimationFrame(() => { clearTimeout(t); ok(); }); });
      for (const [e, k, o, h] of p) { e.className = k; e.style.opacity = o; e.innerHTML = h; } f.remove(); for (const e of this.ki) e.style.opacity = 0; $('przelad').style.display = 'none'; $('ladowanie').style.opacity = ''; this.pam = {};
    }
    t(id, v) { if (this.pam[id] !== v) { this.pam[id] = v; $(id).innerHTML = v; } }
    komunikat(a, b, kl, czas) { const e = $('komunikat'); e.innerHTML = `<b>${a}</b>${b ? `<span>${b}</span>` : ''}`; e.className = 'on ' + (kl || ''); this.kom = czas || 2.5; this.komM = kl === 'male'; if (this.hs > 0) this.hsMiejsce(); }
    // „HEADSHOT!”: wyskakuje raz, a kolejne trafienie tylko go odświeża (dwie takie same animacje na zmianę, bo ta sama nie ruszyłaby od nowa)
    headshot() { if (this.hs === HS) return; /* ten sam strzał */ this.hsK = this.hs > 0 ? (this.hsK === 'znow1' ? 'znow2' : 'znow1') : ''; this.hs = HS; this.hsD = false; this.hsMiejsce(); }
    // zwykle nad celownikiem; gdy u góry stoi duży komunikat, a ekran jest niski, napis schodzi pod celownik (małe komunikaty są wtedy schowane)
    hsMiejsce() { if (this.kom > 0) this.hsD = !this.komM; $('headshot').className = `on ${this.hsK}${this.hsD ? ' dol' : ''}`; }
    podpowiedz(t) { if (this.pam.podpowiedz === t) return; this.t('podpowiedz', t); $('podpowiedz').className = t ? 'on' : ''; }
    zabojstwo(s, z, moj) {
      const w = s.gracze[z.id], k = s.gracze[z.kto], e = document.createElement('div'), im = (g) => `<i style="color:${GRA.DRUZYNY[g.druzyna].kolor}">${esc(g.nazwa)}</i>`; e.className = 'kf' + (z.id === moj || z.kto === moj ? ' moj' : '');
      e.innerHTML = `${k && k !== w ? im(k) : ''}${IK[z.czym] || ''}${z.glowa ? '<em title="strzał w głowę">◎</em>' : z.tyl ? '<em title="w plecy">↩</em>' : ''}${im(w)}`; const f = $('killfeed'); f.append(e); while (f.children.length > (GRA.dotyk ? 3 : 5)) f.firstChild.remove(); setTimeout(() => e.remove(), 6000);
    }
    // kasa: suma i krótko, za co wpłynęło; takie same wpłaty zbierają się w jeden wiersz
    wplata(ile, za) {
      const L = this.wpl; let w = L.find((q) => q.za === za && q.t > 0.6); if (!w) { w = { za, ile: 0, n: 0, e: document.createElement('div') }; $('wplaty').append(w.e); L.push(w); if (L.length > 5) L.shift().e.remove(); } w.ile += ile; w.n++; w.t = 4.2; w.e.innerHTML = `<b>+${GRA.zl(w.ile)}</b> ${GRA.ZA_CO[za]}${w.n > 1 && za !== 'trafienie' ? ' ×' + w.n : ''}`; w.e.className = 'on';
    }
    trafienie(z) { this.traf = z.smierc ? 0.4 : 0.2; $('trafienie').className = 'on' + (z.smierc ? ' zab' : z.glowa ? ' gl' : ''); }
    rana(g, kto, ile) { this.bol = Math.min(1, this.bol + 0.25 + ile / 90); if (kto) this.kier.push({ x: kto.x, z: kto.z, t: 1.4 }); }
    aktualizuj(s, ja, patrzy, dt, kamYaw, rozrzut, fov) {
      const zyje = ja.zywy;
      const m = Math.max(0, Math.ceil(s.licznik)), cz = s.faza === 'walka' ? `${(m / 60) | 0}:${String(m % 60).padStart(2, '0')}` : s.faza === 'przygotowanie' ? `0:${String(m).padStart(2, '0')}` : '—';
      if (this.kasaW !== ja.kasa) { const w = this.kasaW === null ? ja.kasa : Math.round(this.kasaW + (ja.kasa - this.kasaW) * Math.min(1, dt * 9)); this.kasaW = Math.abs(w - ja.kasa) < 6 ? ja.kasa : w; this.t('kasaIle', GRA.zl(this.kasaW)); }
      for (let i = this.wpl.length - 1; i >= 0; i--) { const w = this.wpl[i], p = w.t; w.t -= dt; if (p > 0.4 && w.t <= 0.4) w.e.className = ''; if (w.t <= 0) { w.e.remove(); this.wpl.splice(i, 1); } }
      this.t('czas', cz); $('czas').classList.toggle('malo', s.faza === 'walka' && s.licznik < 15); this.gora(s, ja); if (s.bomba) { for (const d of ['A', 'B']) this.t('rola' + d, d === s.atak ? 'atak' : 'obrona'); } else if (s.flagi) { for (const d of ['A', 'B']) { const f = s.flagi[d]; this.t('rola' + d, f.stan === 'baza' ? 'flaga w bazie' : f.stan === 'niesie' ? 'flaga zabrana!' : 'flaga leży'); } } else { this.t('rolaA', ''); this.t('rolaB', ''); }
      { const [tx, pil] = this.coRobic(s, ja); this.t('cel', zyje && !(this.kom > 0 && $('komunikat').classList.contains('zadanie')) ? tx : ''); if (this.pam._pil !== pil) { this.pam._pil = pil; $('cel').className = pil ? 'pilne' : ''; } } this.t('druzyna', this.druzyna(s, ja, this.kogo === undefined ? null : this.kogo));
      { const o = zyje && s.odrodzenia ? ja.ochrona - s.czas : 0; this.t('ochrona', o > 0 ? `Ochrona ${Math.ceil(o)} s <small>znika, gdy zaatakujesz${s.flagi ? ' albo weźmiesz flagę' : ''}</small>` : ''); }
      const rb = zyje && ja.robi; if (this.pam._rb !== !!rb) { this.pam._rb = !!rb; $('robi').style.display = rb ? 'block' : 'none'; $('komunikat').style.visibility = $('headshot').style.visibility = rb ? 'hidden' : ''; } if (rb) { this.t('robiCo', rb.co === 'podklada' ? 'Podkładasz bombę' : 'Rozbrajasz bombę'); $('robiP').style.width = (100 * Math.min(1, rb.t / rb.ile)).toFixed(1) + '%'; }
      for (const d of ['A', 'B']) this.t('zywi' + d, s.gracze.filter((g) => g.druzyna === d).map((g) => `<u class="${g.zywy ? 'z' : ''}"></u>`).join(''));
      const hp = Math.ceil(patrzy.hp); this.t('hp', '' + hp); if (this.pam._hp !== hp) { this.pam._hp = hp; $('hpPasek').style.width = hp + '%'; $('zycie').classList.toggle('malo', hp < 30); }
      const pan = Math.ceil(patrzy.pancerz || 0); if (this.pam._pan !== pan) { this.pam._pan = pan; this.t('pancerz', '' + pan); $('panPasek').style.width = pan + '%'; $('zycie').classList.toggle('pan', pan > 0); }
      const B = GRA.BRONIE[patrzy.bron], A = patrzy.ammo[patrzy.bron]; this.t('amunicja', B.bialy ? '<b>∞</b>' : B.granat ? `<b>${A.mag}</b>` : `<b class="${A.mag <= B.magazynek * 0.2 ? 'malo' : ''}">${A.mag}</b><s>/ ${A.zapas}</s>`); this.t('nazwaBroni', B.nazwa);
      this.t('sloty', GRA.sloty(patrzy).filter(([, k]) => !GRA.BRONIE[k].granat || patrzy.ammo[k].mag > 0).map(([nr, k]) => { const a = patrzy.ammo[k], gr = GRA.BRONIE[k].granat; return `<div class="${k === patrzy.bron ? 'on' : ''} ${gr && !a.mag ? 'brak' : ''}"><kbd>${nr}</kbd>${IK[k]}${gr ? `<small>×${a.mag}</small>` : ''}</div>`; }).join(''));
      const pr = zyje && ja.przel > 0; $('przelad').style.display = pr && !rb ? 'block' : 'none'; if (pr) $('przeladP').style.width = 100 * (1 - ja.przel / B.przeladowanie) + '%';
      this.kom -= dt; if (this.kom <= 0 && this.kom > -1) { $('komunikat').className = ''; this.kom = -2; }
      if (this.hs > 0 && (this.hs -= dt) <= 0) $('headshot').className = '';
      this.traf -= dt; if (this.traf <= 0 && this.traf > -1) { $('trafienie').className = ''; this.traf = -2; }
      this.cel.style.display = zyje && !this.luneta && !(B.luneta && ja.zywy) ? 'block' : 'none'; const px = 4 + (Math.tan(rozrzut) / Math.tan((fov * Math.PI) / 360)) * innerHeight * 0.5 * 0.9; this._px = GRA.lerp(this._px || px, px, Math.min(1, dt * 18)); this.cel.style.setProperty('--r', this._px.toFixed(1) + 'px'); this.cel.classList.toggle('cel', !!ja.celuje);
      this.bol = Math.max(0, this.bol - dt * 0.9); $('bol').style.opacity = Math.min(1, this.bol + (zyje && ja.hp < 30 ? 0.35 : 0));
      // oślepienie: pełna biel, potem powolne odsłanianie
      const o = zyje && ja.oslep > 0 ? Math.min(1, (ja.oslep / ja.oslepMax) * 1.7) * Math.min(1, 0.25 + ja.oslepMax / 2.2) : Math.max(this.proszek || 0, this.blask > 0 ? this.blask * 0.9 : 0); if (this.blask > 0) this.blask = Math.max(0, this.blask - dt * 2.4); if (this.pam.os !== o) { this.pam.os = o; $('oslepienie').style.opacity = o.toFixed(3); }
      /* stałe łuki, tylko obracane i wygaszane: tworzone od nowa w każdej klatce zatrzymywały obraz na 30-60 ms */ if (this.kier.length > 5) this.kier.splice(0, this.kier.length - 5); if (this.kier.length || this.pam.kr) this.ki.forEach((e, i) => { const k = this.kier[i]; if (!k) { e.style.opacity = 0; return; } k.t -= dt; const a = Math.atan2(-(k.x - ja.x), -(k.z - ja.z)); e.style.transform = `rotate(${(kamYaw - a).toFixed(3)}rad)`; e.style.opacity = Math.max(0, Math.min(1, k.t)).toFixed(2); }); this.pam.kr = this.kier.length; this.kier = this.kier.filter((k) => k.t > 0);
      this.t('obserwacja', zyje ? '' : s.faza === 'mecz' ? '' : s.odrodzenia ? (s.faza === 'walka' ? `Wracasz za <b>${Math.ceil(s.ilePowrot(ja))} s</b> · ${GRA.dotyk ? 'dotknij „Sklep”' : '<kbd>B</kbd> sklep'}` : '') : patrzy !== ja ? `Obserwujesz: <b>${esc(patrzy.nazwa)}</b> · ${GRA.dotyk ? 'dotknij' : 'kliknij'}, aby zmienić` : 'Nie żyjesz — wrócisz w następnej rundzie');
      this.mt -= dt; if (this.mt <= 0) { this.mt = 0.033; this.mini(s, ja, patrzy, kamYaw); }
    }
    // górny pasek: rundy albo flagi drużyn, a w „każdy na każdego” ja i najlepszy z pozostałych
    gora(s, ja) {
      if (s.tryb === 'kazdy') { const n = s.ranking().find((g) => g !== ja); this.t('wynikA', '' + ja.zabicia); this.t('wynikB', '' + n.zabicia); this.t('nazwaA', 'Ty'); this.t('nazwaB', esc(n.nazwa)); this.t('nrRundy', `do ${s.doWygranej} zabójstw`); return; }
      this.t('wynikA', '' + s.wynik.A); this.t('wynikB', '' + s.wynik.B); this.t('nazwaA', GRA.DRUZYNY.A.nazwa); this.t('nazwaB', GRA.DRUZYNY.B.nazwa); this.t('nrRundy', s.flagi ? (s.dogrywka ? 'dogrywka' : `do ${s.doWygranej} flag`) : `Runda ${s.runda}`);
    }
    mini(s, ja, p, yaw) {
      const g = this.mg, W = this.mm.width, q = W / 2, sk = this.sk, B = this.mapa.granice, zo = 0.95; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W); g.save(); g.beginPath(); g.arc(q, q, q - 2, 0, 7); g.clip(); g.fillStyle = '#1d2126'; g.fillRect(0, 0, W, W);
      g.translate(q, q); g.rotate(yaw); g.scale(zo, zo); g.translate(-(p.x - B.x0) * sk, -(p.z - B.z0) * sk); g.drawImage(this.tlo, 0, 0);
      const pkt = (w, kol, a) => { g.save(); g.globalAlpha = a; g.translate((w.x - B.x0) * sk, (w.z - B.z0) * sk); g.rotate(-w.yaw); g.fillStyle = kol; g.strokeStyle = '#000'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.stroke(); g.fill(); g.restore(); };
      for (const k of s.skrzynki) { if (k.otwarta) continue; const X = (k.x - B.x0) * sk, Z = (k.z - B.z0) * sk; g.fillStyle = '#111'; g.fillRect(X - 5, Z - 5, 10, 10); g.fillStyle = '#' + GRA.KOLORY_ZAPASOW[k.typ].toString(16).padStart(6, '0'); g.fillRect(X - 3.6, Z - 3.6, 7.2, 7.2); }
      if (s.bomba) { const b = s.bomba, po = b.stan === 'podlozona'; for (const m of s.miejsca) { g.save(); g.translate((m.x - B.x0) * sk, (m.z - B.z0) * sk); g.rotate(-yaw); g.fillStyle = 'rgba(255,178,26,.9)'; g.strokeStyle = '#17191a'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#17191a'; g.font = '900 19px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.nr, 0, 1); g.restore(); } if (po || (ja.druzyna === s.atak && b.stan !== 'wybuchla' && b.stan !== 'rozbrojona')) { const r = po ? 7 + 4 * Math.abs(Math.sin(s.czas * 5)) : 5; g.fillStyle = '#ff3b30'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.rect((b.x - B.x0) * sk - r, (b.z - B.z0) * sk - r, r * 2, r * 2); g.fill(); g.stroke(); } }
      if (s.flagi) for (const d of ['A', 'B']) { const f = s.flagi[d], K = GRA.DRUZYNY[d].kolor; g.strokeStyle = K; g.lineWidth = 3; g.beginPath(); g.arc((f.bx - B.x0) * sk, (f.bz - B.z0) * sk, 10, 0, 7); g.stroke(); g.save(); g.translate((f.x - B.x0) * sk, (f.z - B.z0) * sk); g.rotate(-yaw); if (f.stan !== 'baza') g.scale(1.25 + 0.25 * Math.sin(s.czas * 6), 1.25 + 0.25 * Math.sin(s.czas * 6)); g.fillStyle = K; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-5, 9); g.lineTo(-5, -10); g.lineTo(10, -5); g.lineTo(-5, 1); g.stroke(); g.fill(); g.restore(); }
      for (const w of s.gracze) if (w.zywy && w.polec && w.polec.co === 'pilnuj' && w.druzyna === ja.druzyna) { g.strokeStyle = GRA.DRUZYNY[w.druzyna].kolor; g.lineWidth = 3; g.strokeRect((w.polec.x - B.x0) * sk - 7, (w.polec.z - B.z0) * sk - 7, 14, 14); }
      for (const o of s.ognie) { g.fillStyle = 'rgba(255,120,30,.75)'; g.beginPath(); g.arc((o.x - B.x0) * sk, (o.z - B.z0) * sk, o.r * sk, 0, 7); g.fill(); }
      for (const w of s.gracze) { if (w === p) continue; const X = (w.x - B.x0) * sk, Z = (w.z - B.z0) * sk; if (!w.zywy) { if (w.druzyna !== ja.druzyna) continue; g.strokeStyle = GRA.DRUZYNY[w.druzyna].kolor; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X - 4, Z - 4); g.lineTo(X + 4, Z + 4); g.moveTo(X + 4, Z - 4); g.lineTo(X - 4, Z + 4); g.stroke(); continue; } if (w.druzyna === ja.druzyna) pkt(w, GRA.DRUZYNY[w.druzyna].kolor, 1); else { const t = s.tryb === 'kazdy' ? (Math.hypot(w.x - ja.x, w.z - ja.z) < 48 ? s.czas - (w.ostStrzal === undefined ? -9 : w.ostStrzal) : 9) : s.tryb === 'noze' && s.faza === 'walka' && s.dlRundy - s.licznik > s.tr.wszyscyWidza ? 0 : s.czas - w.widziany; if (t < 2) { g.globalAlpha = 1 - t / 2.4; g.fillStyle = '#ff3b30'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(X, Z, 5, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1; } } }
      pkt(p, '#ffffff', 1); g.restore();
    }
    tabela(s, ja) {
      if (s.tryb === 'kazdy') return `<table><caption>Każdy na każdego <b>do ${s.doWygranej}</b></caption><tr><th>Miejsce</th><th class="im">Gracz</th><th>Zabójstwa</th><th>Asysty</th><th>Śmierci</th></tr>${s.ranking().map((g, i) => `<tr class="${g === ja ? 'ja' : ''} ${g.zywy ? '' : 'martwy'}"><td>${i + 1}.</td><td class="im">${esc(g.nazwa)}${g === ja ? ' (Ty)' : ''}</td><td>${g.zabicia}</td><td>${g.asysty}</td><td>${g.smierci}</td></tr>`).join('')}</table>`;
      const fl = !!s.flagi, ks = s.tryb !== 'noze';
      const t = (d) => `<table><caption style="color:${GRA.DRUZYNY[d].kolor}">${GRA.DRUZYNY[d].nazwa} <b>${s.wynik[d]}</b></caption><tr><th>Gracz</th>${fl ? '<th title="Doniesione flagi">Flagi</th>' : ''}<th title="Zabicia">Z</th><th title="Asysty">A</th><th title="Śmierci">Ś</th>${ks && d === ja.druzyna ? '<th>Kasa</th>' : ''}</tr>${s.gracze.filter((g) => g.druzyna === d).sort((a, b) => b.zabicia - a.zabicia || a.smierci - b.smierci).map((g) => `<tr class="${g === ja ? 'ja' : ''} ${g.zywy ? '' : 'martwy'}"><td>${esc(g.nazwa)}${g === ja ? ' (Ty)' : ''}</td>${fl ? `<td>${g.flagi || 0}</td>` : ''}<td>${g.zabicia}</td><td>${g.asysty}</td><td>${g.smierci}</td>${ks && d === ja.druzyna ? `<td>${GRA.zl(g.kasa)}</td>` : ''}</tr>`).join('')}</table>`; return t('A') + t('B');
    }
  };
})(window);
