// RUINY: obraz zniszczeń. Mapa jest zlepiona w kilka dużych siatek (szybkie rysowanie), więc zburzona część znika przez wyzerowanie
// swoich trójkątów, a nowa runda wpisuje je z powrotem. Tu są też szyby: całe i z ostrymi resztkami w ramie.
(function (G) {
  'use strict';
  const GRA = G.GRA; let matSz = null;
  const szklane = () => matSz || (matSz = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { niebo: { value: new THREE.Color(0xc4d6e6) } },
    vertexShader: 'attribute vec4 szk; varying vec4 s; varying vec3 n; varying vec3 v; void main(){ s=szk; n=normal; v=cameraPosition-position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0); }',
    // s.xy: miejsce na szybie w metrach, s.z: odległość od brzegu, s.w: 0 cała szyba, 1 odłamek w ramie
    fragmentShader: 'uniform vec3 niebo; varying vec4 s; varying vec3 n; varying vec3 v; void main(){ float d=length(v); vec3 w=v/d; float f=0.10+0.75*pow(1.0-abs(dot(w,n)),3.0); vec3 r=reflect(-w,n); float q=s.x*0.8+s.y*1.1+(r.x+r.z)*0.9; float sm=smoothstep(0.34,0.5,fract(q*0.55))*smoothstep(0.72,0.56,fract(q*0.55))*0.16+smoothstep(0.80,0.83,fract(q*0.55))*smoothstep(0.90,0.87,fract(q*0.55))*0.12; float br=smoothstep(0.05,0.0,s.z)*0.22; float a=mix(f*0.72+sm+br,0.34+f*0.5+smoothstep(0.018,0.0,s.z)*0.5,s.w); vec3 c=niebo*mix(0.62+0.5*max(0.0,r.y),0.95,s.w); gl_FragColor=vec4(c,clamp(a,0.0,0.9)); }' }));

  function siatkaSzyb(lista) {
    const p = [], n = [], s = [], cale = [], rozb = [], zak = [], los = GRA.losowy(17);
    for (const b of lista) {
      const osX = b.x1 - b.x0 > b.z1 - b.z0, W = b.siat ? b.siat.W : osX ? b.x1 - b.x0 : b.z1 - b.z0, H = b.siat ? b.siat.H : b.y1 - b.y0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      const G = b.siat, w = G ? (u, v, br, t) => { const q = G.f(u, v); p.push(q[0], q[1], q[2]); n.push(q[3], q[4], q[5]); s.push(u + b.x0 + b.z0, v, br, t); return p.length / 3 - 1; } : (u, v, br, t) => { p.push(osX ? b.x0 + u : cx, b.y0 + v, osX ? cz : b.z0 + u); n.push(osX ? 0 : 1, 0, osX ? 1 : 0); s.push(u + b.x0 + b.z0, v, br, t); return p.length / 3 - 1; };
      const a = cale.length, M = Math.min(0.2, W / 3, H / 3); if (G) { /* wygięta szyba pojazdu: siatka zamiast jednej płytki */ const K = []; for (let j = 0; j <= G.nv; j++) for (let i = 0; i <= G.nu; i++) { const u = (W * i) / G.nu, v = (H * j) / G.nv; K.push(w(u, v, Math.min(u, v, W - u, H - v, M), 0)); } for (let j = 0; j < G.nv; j++) for (let i = 0; i < G.nu; i++) { const q = j * (G.nu + 1) + i, r = q + G.nu + 1; cale.push(K[q], K[q + 1], K[r + 1], K[q], K[r + 1], K[r]); } } const z = G ? null : [w(0, 0, 0, 0), w(W, 0, 0, 0), w(W, H, 0, 0), w(0, H, 0, 0)], q = G ? null : [w(M, M, M, 0), w(W - M, M, M, 0), w(W - M, H - M, M, 0), w(M, H - M, M, 0)];
      if (!G) { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; cale.push(z[i], z[j], q[j], z[i], q[j], q[i]); } cale.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
      const c = rozb.length; // ostre resztki wzdłuż całej ramy
      const bok = (L, f) => { let t = 0; while (t < L - 0.02) { const d = Math.min(L - t, 0.07 + los() * 0.17), h = los() < 0.16 ? 0.02 : (0.04 + los() * los() * 0.3) * Math.min(1, Math.min(W, H) * 0.8), m = t + d * (0.15 + los() * 0.7); rozb.push(w(...f(t, 0), 0, 1), w(...f(t + d, 0), 0, 1), w(...f(m, h), 0.03 + h * 0.2, 1)); t += d; } };
      bok(W, (t, h) => [t, h]); bok(W, (t, h) => [t, H - h]); bok(H, (t, h) => [h, t]); bok(H, (t, h) => [W - h, t]); zak.push([a, cale.length - a, c, rozb.length - c]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('szk', new THREE.Float32BufferAttribute(s, 4));
    const nr = cale.length, ix = new Uint32Array(nr + rozb.length); ix.set(cale); g.setIndex(new THREE.BufferAttribute(ix, 1)); return { g, zak, nr, cale: new Uint32Array(cale), rozb: new Uint32Array(rozb) };
  }

  // zak: { nr grupy: [{ ix: atrybut indeksów, od, ile }] } - spis trójkątów, robiony przy budowie sceny
  GRA.Ruiny = class {
    constructor(sc, mapa, zak) {
      this.zak = zak; this.mapa = mapa; this.ile = 0; this.obszar = null; this.zaIle = 0; this.zb = new Map(); this.st = new Set(); this.cienie = false; const L = mapa.szyby || [];
      if (L.length) { this.sz = siatkaSzyb(L); const m = (this.m = new THREE.Mesh(this.sz.g, szklane())); szklane().uniforms.niebo.value.set(mapa.swiatlo.gora).lerp(new THREE.Color(0xffffff), 0.35); m.renderOrder = 3; m.name = 'szyby'; m.matrixAutoUpdate = false; m.frustumCulled = false; sc.add(m); }
    }
    zburz(kr) { if (this.zb.has(kr)) return; const L = this.zak[kr] || []; this.zb.set(kr, L.map((q) => { const a = q.ix.array, kopia = a.slice(q.od, q.od + q.ile); a.fill(a[q.od], q.od, q.od + q.ile); q.ix.addUpdateRange(q.od, q.ile); q.ix.needsUpdate = true; return kopia; })); const b = this.mapa.grupy[kr], o = this.obszar; this.zaIle = 3; if (!b) this.cienie = true; else if (!o) this.obszar = { x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, z0: b.z0, z1: b.z1 }; else for (const q of ['x', 'y', 'z']) { o[q + '0'] = Math.min(o[q + '0'], b[q + '0']); o[q + '1'] = Math.max(o[q + '1'], b[q + '1']); } }
    _ind(od, z) { const x = this.sz.g.index; if (z.length) { x.array.set(z, od); x.addUpdateRange(od, z.length); x.needsUpdate = true; } }
    stlucz(nr) { if (this.st.has(nr) || !this.sz) return; this.st.add(nr); const [a, b, c, d] = this.sz.zak[nr]; this._ind(a, new Uint32Array(b)); this._ind(this.sz.nr + c, this.sz.rozb.subarray(c, c + d)); }
    odbuduj() {
      if (this.zb.size) this.cienie = true; for (const [kr, K] of this.zb) this.zak[kr].forEach((q, i) => { q.ix.array.set(K[i], q.od); q.ix.addUpdateRange(q.od, q.ile); q.ix.needsUpdate = true; }); this.zb.clear();
      for (const nr of this.st) { const [a, b, c, d] = this.sz.zak[nr]; this._ind(a, this.sz.cale.subarray(a, a + b)); this._ind(this.sz.nr + c, new Uint32Array(d)); } this.st.clear();
    }
  };
})(window);
