// ZASOBY: tekstury PBR, nieba i modele CC0 (źródła: CREDITS.md). Pliki dane/*.js to zwykłe skrypty,
// więc gra działa także po dwukliku z dysku, gdzie przeglądarka nie pozwala czytać innych plików.
(function (G) {
  'use strict';
  const GRA = G.GRA, dane = {}, wToku = {}, tex = {}, geo = {}, obr = {};
  G.GRA_DANE = (n, d) => { dane[n] = d; };
  const skrypt = (n) => new Promise((ok, zle) => { const s = document.createElement('script'); s.src = 'dane/' + n + '.js'; s.onload = () => { s.remove(); ok(); }; s.onerror = () => zle(new Error('Nie udało się wczytać pliku dane/' + n + '.js')); document.head.append(s); });
  const obraz = async (url) => { const i = new Image(); i.src = url; await i.decode(); return i; };
  const bajty = (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  async function jeden(n) {
    if (!dane[n]) await skrypt(n); const d = dane[n], o = (obr[n] = {});
    await Promise.all(['diff', 'nor', 'rough', 'arm', 'img'].filter((k) => d[k]).map(async (k) => { o[k] = await obraz(d[k]); d[k] = null; }));
    if (d.glb) { d.gltf = await new THREE.GLTFLoader().parseAsync(bajty(d.glb), ''); d.glb = null; }
  }
  GRA.zasoby = {
    dane,
    laduj: (lista) => Promise.all(lista.map((n) => wToku[n] || (wToku[n] = jeden(n).catch((e) => { delete wToku[n]; throw e; })))),
    jest: (n) => !!obr[n],
    // tekstura zasobu; modele glTF mają oś V w dół, dlatego bez odwracania
    tex(n, k) {
      const id = n + k; if (tex[id]) return tex[id]; const i = obr[n] && obr[n][k]; if (!i) return null; const model = n.startsWith('m_') || n === 'zielen';
      const t = new THREE.Texture(i); t.flipY = !model; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (k === 'diff' || k === 'img') t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return (tex[id] = t);
    },
    geo(n, cz) {
      const id = n + '/' + cz; if (geo[id]) return geo[id]; const d = dane[n].cz[cz], g = new THREE.BufferGeometry();
      const roz = (q, k) => { const s = new Uint16Array(bajty(q.d)), o = new Float32Array(s.length); for (let i = 0; i < s.length; i++) o[i] = q.lo[i % k] + (s[i] / 65535) * (q.hi[i % k] - q.lo[i % k]); return o; };
      g.setAttribute('position', new THREE.BufferAttribute(roz(d.p, 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int16Array(bajty(d.n)), (v) => v / 32767), 3)); g.setAttribute('uv', new THREE.BufferAttribute(roz(d.u, 2), 2));
      if (n === 'm_karabin') { const m = new THREE.Matrix4().set(100, 0, 0, 0, 0, 0, 100, 0, 0, -100, 0, 0, 0, 0, 0, 1); g.attributes.position.applyMatrix4(m); g.attributes.normal.applyMatrix4(m.makeRotationX(Math.PI / 2)); g.attributes.normal.needsUpdate = true; } // ten model ma inne osie i skalę
      if (d.c) g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(new Uint8Array(bajty(d.c)), (v) => v / 255), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bajty(d.i)), 1)); g.userData.stale = true; return (geo[id] = g);
    },
  };
})(window);
