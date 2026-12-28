// ZASOBY: tekstury PBR, nieba i modele CC0 (źródła: CREDITS.md). Pliki dane/*.js to zwykłe skrypty,
// więc gra działa także po dwukliku z dysku, gdzie przeglądarka nie pozwala czytać innych plików.
(function (G) {
  'use strict';
  const GRA = G.GRA, dane = {}, wToku = {}, tex = {}, geo = {}, obr = {}, wyslane = new WeakSet();
  G.GRA_DANE = (n, d) => { dane[n] = d; };
  const skrypt = (n) => new Promise((ok, zle) => { const s = document.createElement('script'); s.src = (GRA.TEL ? 'dane/tel/' : 'dane/') + n + '.js'; /* telefon: mniejsze obrazy i siatki */ s.onload = () => { s.remove(); ok(); }; s.onerror = () => zle(new Error('Nie udało się wczytać pliku dane/' + n + '.js')); document.head.append(s); });
  const obraz = (url) => new Promise((ok, zle) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => zle(new Error('Uszkodzony obraz')); i.src = url; });
  const bajty = (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  async function jeden(n) {
    if (!dane[n]) await skrypt(n); const d = dane[n], o = (obr[n] = {});
    await Promise.all(['diff', 'nor', 'rough', 'arm', 'img'].filter((k) => d[k]).map(async (k) => { o[k] = await obraz(d[k]); d[k] = null; }));
  }
  GRA.zasoby = {
    dane,
    laduj: (lista, postep) => { let i = 0; return Promise.all(lista.map((n) => (wToku[n] || (wToku[n] = jeden(n).catch((e) => { delete wToku[n]; throw e; }))).then(() => postep && postep(++i / lista.length)))); },
    jest: (n) => !!obr[n],
    // Wysyła na kartę wszystkie przygotowane tekstury. Obrazy rozpakowują się w tle (createImageBitmap), a nie w głównym wątku; po wysłaniu rozpakowana kopia od razu znika z pamięci.
    async naKarte(ren, dalej, po) {
      const L = Object.values(tex).filter((t) => !wyslane.has(t)); let i = 0, n = 0; const NARAZ = GRA.TEL ? 2 : 4;
      const jedna = async () => { while (i < L.length) { if (!dalej()) return; const t = L[i++], im = t.source.data; let b = null; wyslane.add(t);
        if (im instanceof HTMLImageElement && G.createImageBitmap) try { b = await createImageBitmap(await (await fetch(im.src)).blob(), { imageOrientation: t.flipY ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (b.width !== im.naturalWidth) { b.close(); b = null; } } catch (e) { b = null; }
        if (b) t.source.data = b; try { ren.initTexture(t); } finally { if (b) { t.source.data = im; b.close(); } } if (po) po(++n / L.length); await new Promise((ok) => setTimeout(ok, 0)); } };
      await Promise.all(Array.from({ length: NARAZ }, jedna));
    },
    // tekstura zasobu; modele glTF mają oś V w dół, dlatego bez odwracania
    tex(n, k) {
      const id = n + k; if (tex[id]) return tex[id]; const i = obr[n] && obr[n][k]; if (!i) return null; const model = n.startsWith('m_') || n === 'zielen';
      const t = new THREE.Texture(i); t.flipY = !model; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = n === 'zielen' && !GRA.TEL ? 1 : GRA.TEL || k === 'nor' || n === 'ziemia' ? 2 : 4; if ((k === 'diff' || k === 'img') && n !== 'm_lakier') t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return (tex[id] = t);
    },
    geo(n, cz) {
      const id = n + '/' + cz; if (geo[id]) return geo[id]; const d0 = dane[n].cz[cz], d = d0.wz ? Object.assign({}, dane[n].cz[d0.wz], d0) : d0, g = new THREE.BufferGeometry(); // wz: druga poza tej samej siatki, lewa: lustrzana
      const roz = (q, k) => { const s = new Uint16Array(bajty(q.d)), o = new Float32Array(s.length); for (let i = 0; i < s.length; i++) o[i] = q.lo[i % k] + (s[i] / 65535) * (q.hi[i % k] - q.lo[i % k]); return o; };
      g.setAttribute('position', new THREE.BufferAttribute(roz(d.p, 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int16Array(bajty(d.n)), (v) => v / 32767), 3)); g.setAttribute('uv', new THREE.BufferAttribute(roz(d.u, 2), 2));
      if (d.s) g.setAttribute('strefa', new THREE.BufferAttribute(Float32Array.from(new Uint8Array(bajty(d.s))), 1));
      if (d.c) g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(new Uint8Array(bajty(d.c)), (v) => v / 255), 3)); { const t = new Uint16Array(bajty(d.i)); if (d.lewa) for (let i = 0; i < t.length; i += 3) { const a = t[i]; t[i] = t[i + 2]; t[i + 2] = a; } g.setIndex(new THREE.BufferAttribute(t, 1)); } g.userData.stale = true; return (geo[id] = g);
    },
  };
})(window);
