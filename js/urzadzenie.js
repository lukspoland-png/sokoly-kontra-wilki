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
  // wybor: ustawienie z menu ('auto' | 'palce' | 'mysz')
  GRA.jakSterowac = (wybor, urz) => (wybor === 'palce' || wybor === 'mysz' ? wybor : urz === 'telefon' ? 'palce' : 'mysz');
  if (typeof document === 'undefined') return;
  const n = G.navigator, mq = (q) => !!(G.matchMedia && G.matchMedia(q).matches), dokladny = mq('(any-pointer: fine)');
  GRA.urzadzenie = GRA.rozpoznaj({ ua: n.userAgent, mobilna: !!(n.userAgentData && n.userAgentData.mobile), punkty: n.maxTouchPoints || 0, zgrubny: mq('(pointer: coarse)'), dokladny });
  // źle rozpoznany telefon: ręczny wybór palców włącza też lżejszą grafikę, o ile nie ma myszy
  GRA.lekko = (u) => GRA.urzadzenie === 'telefon' || (u.sterowanie === 'palce' && !dokladny);
  let u = {}; try { u = JSON.parse(localStorage.getItem('druzyny-3na3-ustawienia')) || {}; } catch (e) { /* tryb prywatny */ }
  GRA.TEL = GRA.lekko(u) ? { oszczedna: u.grafikaT === 'oszczedna' || (u.grafikaT !== 'zwykla' && (!!u.tWolny || (n.deviceMemory || 4) <= 2)) } : null;
})(typeof window !== 'undefined' ? window : globalThis);
