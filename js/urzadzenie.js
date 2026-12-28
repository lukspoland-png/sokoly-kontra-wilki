// URZĄDZENIE: telefon czy komputer. Od tego zależy sterowanie (palce albo mysz) i zestaw grafiki (GRA.TEL = lżejszy, z dane/tel).
(function (G) {
  'use strict';
  const GRA = G.GRA;
  // o: { ua, mobilna, punkty: ile palców obsługuje ekran, zgrubny: główny wskaźnik to palec, dokladny: jest też mysz albo gładzik }
  GRA.rozpoznaj = (o) => {
    const ua = o.ua || '', palce = (o.punkty || 0) > 0;
    if (/iPhone|iPod|iPad/.test(ua) || (/Macintosh/.test(ua) && o.punkty > 1)) return 'telefon'; // iPad przedstawia się jak Mac, ale Mac nie ma ekranu dotykowego
    if (/Android/.test(ua) && !/CrOS/.test(ua)) return palce ? 'telefon' : 'komputer'; // telewizor z Androidem nie ma dotyku
    if (o.mobilna && palce) return 'telefon';
    return palce && o.zgrubny && !o.dokladny ? 'telefon' : 'komputer'; // laptop z ekranem dotykowym ma też mysz albo gładzik
  };
  // pierwsze uruchomienie: jakość grafiki na podstawie nazwy karty. Nazwa bywa ukryta, wtedy zostaje bezpieczna Średnia.
  GRA.jakoscKarty = (n, piks) => {
    n = String(n || ''); piks = piks || 2e6; if (/SwiftShader|llvmpipe|Basic Render|Software/i.test(n)) return 'niska';
    if (/Intel/i.test(n) && !/Arc/i.test(n)) return /HD Graphics (?:[2-5]\d{3}|\d{3}\b(?<=[1-4]\d\d|50\d|51\d))|HD Graphics(?:\s*(?:\(|Family|Direct|,|$))|GMA/i.test(n) && !/UHD|Iris/i.test(n) ? 'niska' : 'srednia';
    if (/RTX\s*(?:30[678]0|40[678]0|4090|50[678]0|5090)|RX\s*(?:6[789]\d\d|7[789]\d\d|90\d\d)|Apple M\d+ (?:Max|Ultra)/i.test(n)) return piks > 4.2e6 ? 'wysoka' : 'ultra';
    if (/RTX|GTX\s*(?:9[78]0|1[06][5678]0|1080)|RX\s*(?:5[789]0|5[567]\d\d|6[456]\d\d|7[456]\d\d)|Arc|Apple M\d/i.test(n)) return 'wysoka'; return 'srednia';
  };
  // wybor: ustawienie z menu ('auto' | 'palce' | 'mysz')
  GRA.jakSterowac = (wybor, urz) => (wybor === 'palce' || wybor === 'mysz' ? wybor : urz === 'telefon' ? 'palce' : 'mysz');
  if (typeof document === 'undefined') return;
  const n = G.navigator, mq = (q) => !!(G.matchMedia && G.matchMedia(q).matches), dokladny = mq('(any-pointer: fine)');
  GRA.urzadzenie = GRA.rozpoznaj({ ua: n.userAgent, mobilna: !!(n.userAgentData && n.userAgentData.mobile), punkty: n.maxTouchPoints || 0, zgrubny: mq('(pointer: coarse)'), dokladny });
  // źle rozpoznany telefon: ręczny wybór palców włącza też lżejszą grafikę, o ile nie ma myszy
  GRA.lekko = (u) => GRA.urzadzenie === 'telefon' || (u.sterowanie === 'palce' && !dokladny);
  GRA.dobierzJakosc = () => { try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER), x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return GRA.jakoscKarty(n, innerWidth * innerHeight * Math.pow(G.devicePixelRatio || 1, 2)); } catch (e) { return 'srednia'; } };
  let u = {}; try { u = JSON.parse(localStorage.getItem('druzyny-3na3-ustawienia')) || {}; } catch (e) { /* tryb prywatny */ }
  GRA.TEL = GRA.lekko(u) ? { oszczedna: u.grafikaT === 'oszczedna' || (u.grafikaT !== 'zwykla' && (!!u.tWolny || (n.deviceMemory || 4) <= 2)) } : null;
})(typeof window !== 'undefined' ? window : globalThis);
