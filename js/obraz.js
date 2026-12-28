// OBRAZ (komputer, Średnia i wyżej): gra rysuje do własnego bufora, a na koniec klatki przenosi go na ekran.
// Wbudowane wygładzanie przeglądarki ma zawsze 4 próbki i na słabych kartach zabierało 3-9 ms z klatki. Tu liczbę próbek (4, 2 albo 0) można zmienić w locie,
// a zamiast nich krawędzie wygładza jedno tanie przejście po gotowym obrazie. Dzięki temu gra nie musi obniżać rozdzielczości.
(function (G) {
  'use strict';
  const GRA = G.GRA; let ren = null, gl = null, bind = null, W = 0, H = 0, F = null, FT = null, cR = null, dR = null, T = null, wl = false, swiezy = false, S = null, K = null, Q = null, M = null;
  const O = (GRA.obraz = { probki: 0, get wl() { return wl; } });
  // ekran (null) podmieniony na nasz bufor; trójwymiarowa biblioteka o niczym nie wie
  O.start = (r) => { ren = r; gl = r.getContext(); if (gl._obraz) return; gl._obraz = true; bind = gl.bindFramebuffer.bind(gl); const db = gl.drawBuffers.bind(gl); gl.bindFramebuffer = (t, f) => bind(t, f === null && wl ? F : f); gl.drawBuffers = (a) => db(wl && a[0] === gl.BACK ? [gl.COLOR_ATTACHMENT0] : a); };
  function zwolnij() { for (const f of [F, FT]) if (f) gl.deleteFramebuffer(f); for (const b of [cR, dR]) if (b) gl.deleteRenderbuffer(b); if (T) T.dispose(); F = FT = cR = dR = T = null; }
  function zbuduj() {
    zwolnij(); W = gl.drawingBufferWidth; H = gl.drawingBufferHeight; const n = Math.min(O.probki, gl.getParameter(gl.MAX_SAMPLES)); T = new THREE.FramebufferTexture(W, H); T.minFilter = T.magFilter = THREE.LinearFilter; ren.initTexture(T); const t = ren.properties.get(T).__webglTexture, ko = (p) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, p, 0);
    const rb = (f) => { const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); if (n) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, W, H); else gl.renderbufferStorage(gl.RENDERBUFFER, f, W, H); return b; };
    F = gl.createFramebuffer(); bind(gl.FRAMEBUFFER, F); if (n) { cR = rb(gl.RGBA8); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, cR); } else ko(t); dR = rb(gl.DEPTH24_STENCIL8); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, dR); gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    if (n) { FT = gl.createFramebuffer(); bind(gl.FRAMEBUFFER, FT); ko(t); bind(gl.FRAMEBUFFER, F); }
  }
  // na początku klatki: bufor w dobrym rozmiarze i z dobrą liczbą próbek
  O.ustaw = (wlacz, probki) => { if (!gl) return; if (!wlacz) { if (wl) { wl = false; ren.setRenderTarget(null); zwolnij(); bind(gl.FRAMEBUFFER, null); W = 0; } return; } const zm = !wl || probki !== O.probki; O.probki = probki; wl = true; ren.setRenderTarget(null); if (zm || W !== gl.drawingBufferWidth || H !== gl.drawingBufferHeight) zbuduj(); bind(gl.FRAMEBUFFER, F); swiezy = false; };
  // gotowy obraz jako tekstura (po połączeniu próbek)
  O.kopia = () => { if (FT) { bind(gl.READ_FRAMEBUFFER, F); bind(gl.DRAW_FRAMEBUFFER, FT); gl.disable(gl.SCISSOR_TEST); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); bind(gl.FRAMEBUFFER, F); } swiezy = true; return T; };
  // wygładzanie krawędzi na gotowym obrazie: tam, gdzie jasność się nie zmienia (większość ekranu), piksel zostaje nietknięty;
  // na krawędzi szukamy jej końców i przesuwamy próbkę o ułamek piksela. B: odblaski i snopy z js/rozblyski.js, s: ostrość (część bufora)
  const FR = `precision highp float; uniform sampler2D t; uniform vec2 k; uniform float s; varying vec2 u; float J(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
#ifdef BLYSK
 uniform sampler2D b;
#endif
#ifdef KRAW
 vec3 kraw(vec2 p, vec2 mx){ vec3 c = textureLod(t, p, 0.0).rgb; float m = J(c), g = J(textureLodOffset(t, p, 0.0, ivec2(0, 1)).rgb), d = J(textureLodOffset(t, p, 0.0, ivec2(0, -1)).rgb), l = J(textureLodOffset(t, p, 0.0, ivec2(-1, 0)).rgb), r = J(textureLodOffset(t, p, 0.0, ivec2(1, 0)).rgb); float a = max(m, max(max(g, d), max(l, r))), z = a - min(m, min(min(g, d), min(l, r))); if (z < max(0.055, a * 0.17)) return c;
  float gL = J(textureLodOffset(t, p, 0.0, ivec2(-1, 1)).rgb), gr = J(textureLodOffset(t, p, 0.0, ivec2(1, 1)).rgb), dl = J(textureLodOffset(t, p, 0.0, ivec2(-1, -1)).rgb), dr = J(textureLodOffset(t, p, 0.0, ivec2(1, -1)).rgb);
  float eH = abs(gL - 2.0 * l + dl) + 2.0 * abs(g - 2.0 * m + d) + abs(gr - 2.0 * r + dr), eV = abs(gL - 2.0 * g + gr) + 2.0 * abs(l - 2.0 * m + r) + abs(dl - 2.0 * d + dr); bool po = eH >= eV;
  float a1 = po ? d : l, a2 = po ? g : r, g1 = abs(a1 - m), g2 = abs(a2 - m), kr = po ? k.y : k.x; float sr; if (g1 >= g2) { kr = -kr; sr = 0.5 * (a1 + m); } else sr = 0.5 * (a2 + m); float pr = 0.25 * max(g1, g2);
  vec2 q = p, o = po ? vec2(k.x, 0.0) : vec2(0.0, k.y); if (po) q.y += kr * 0.5; else q.x += kr * 0.5; vec2 A = q - o, B = q + o; float e1 = J(textureLod(t, A, 0.0).rgb) - sr, e2 = J(textureLod(t, B, 0.0).rgb) - sr; bool k1 = abs(e1) >= pr, k2 = abs(e2) >= pr; float w = 1.5;
  for (int i = 0; i < 3; i++) { if (k1 && k2) break; if (!k1) { A -= o * w; e1 = J(textureLod(t, A, 0.0).rgb) - sr; k1 = abs(e1) >= pr; } if (!k2) { B += o * w; e2 = J(textureLod(t, B, 0.0).rgb) - sr; k2 = abs(e2) >= pr; } w += 1.5; }
  float D1 = po ? p.x - A.x : p.y - A.y, D2 = po ? B.x - p.x : B.y - p.y; bool bl = D1 < D2; float of = 0.0; if (((bl ? e1 : e2) < 0.0) != (m - sr < 0.0)) of = 0.5 - min(D1, D2) / (D1 + D2);
  float x = clamp(abs((2.0 * (g + d + l + r) + gL + gr + dl + dr) / 12.0 - m) / z, 0.0, 1.0); x = x * x * (3.0 - 2.0 * x); of = max(of, x * x * 0.55); if (po) p.y += of * kr; else p.x += of * kr; return textureLod(t, min(p, mx), 0.0).rgb; }
#endif
 void main(){ vec2 p = u * s, mx = vec2(s) - k * 0.5;
#ifdef KRAW
 vec3 c = kraw(min(p, mx), mx);
#else
 vec3 c = textureLod(t, min(p, mx), 0.0).rgb;
#endif
#ifdef BLYSK
 c += texture2D(b, u).rgb + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
#endif
 gl_FragColor = vec4(c, 1.0); }`;
  function shadery() { const z = { t: { value: null }, b: { value: null }, k: { value: new THREE.Vector2() }, s: { value: 1 } }; S = new THREE.Scene(); K = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); Q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); Q.frustumCulled = false; S.add(Q); M = [0, 1, 2, 3].map((i) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms: z, defines: Object.assign({}, i & 1 ? { KRAW: 1 } : {}, i & 2 ? { BLYSK: 1 } : {}), vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FR })); M.z = z; }
  O.szykuj = () => { if (!M) shadery(); const s = new THREE.Scene(); for (const m of M) s.add(new THREE.Mesh(Q.geometry, m)); return ren.compileAsync(s, K); };
  // koniec klatki: blysk = tekstura z odblaskami albo null
  O.pokaz = (skala, blysk) => {
    if (!wl) return; if (!M) shadery();
    if (FT && !blysk && skala === 1 && !swiezy) { ren.setRenderTarget(null); bind(gl.READ_FRAMEBUFFER, F); bind(gl.DRAW_FRAMEBUFFER, null); gl.disable(gl.SCISSOR_TEST); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (gl.getError && !O.spr) { O.spr = 1; O.wprost = gl.getError() === 0; } if (O.wprost) { bind(gl.FRAMEBUFFER, F); return; } } // najkrócej: próbki łączą się od razu na ekranie
    const t = swiezy && (blysk || !FT) ? T : O.kopia(), z = M.z; ren.setRenderTarget(null); bind(gl.FRAMEBUFFER, null); ren.setViewport(0, 0, G.innerWidth, G.innerHeight); z.t.value = t; z.b.value = blysk || null; z.k.value.set(1 / W, 1 / H); z.s.value = skala; Q.material = M[(O.probki ? 0 : 1) + (blysk ? 2 : 0)];
    ren.render(S, K); bind(gl.FRAMEBUFFER, F); if (gl.invalidateFramebuffer && FT) gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_STENCIL_ATTACHMENT]); swiezy = false;
  };
})(typeof window !== 'undefined' ? window : globalThis);
