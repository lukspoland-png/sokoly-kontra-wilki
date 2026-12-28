// PŁYNNOŚĆ (tylko komputer): pilnuje ok. 60 klatek. Telefon ma własny, prostszy regulator w js/gra.js.
// Najpierw sprawdza, KTO nie nadąża. Gdy procesor, zmniejszanie ostrości nic by nie dało, więc jej nie rusza.
// Gdy karta graficzna: 0) mniej próbek wygładzania krawędzi (js/obraz.js), 1) rzadsza trawa w oddali i krótszy zasięg cieni postaci, 2) jeszcze rzadsza, 3) dopiero wtedy ostrość, małymi krokami i nie niżej niż dol().
// Po zejściu do dol() sprawdza, czy to w ogóle coś dało. Jeśli klatek prawie nie przybyło, wraca do pełnej ostrości i na dłużej daje jej spokój.
// Poniżej dol() schodzi tylko w ostateczności: gdy mimo wszystko jest wyraźnie mniej niż 45 klatek.
(function (G) {
  'use strict';
  const GRA = G.GRA, KR = 0.04;
  GRA.Plynnosc = class {
    // ustaw(skala): zmiana ostrości obrazu
    constructor(ren, ustaw) { this.gl = ren.getContext(); this.x = this.gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.q = []; this.wolne = []; this.ustaw = ustaw; this.gpu = 0; this.cpu = 0; this.zeruj(1); }
    zeruj(skala) { this.skala = skala; this.poz = 0; this.sum = this.ile = this.dlugie = 0; this.spok = 0; this.cisza = 0; this.czekaj = 100; this.kara = 0; this.ciezko = 0; this.sr1 = 0; this.nieWarto = 0; this.pr = null; this.luz = 0; }
    // próbki wygładzania: Średnia zaczyna od 2, a gdy karta ma duży zapas, dostaje 4; Wysoka i Ultra zaczynają od 4
    probki(j) { if (j !== this.jak) { this.jak = j; this.pr = null; this.luz = 0; this.sred = j === 'srednia'; } return this.pr === null ? (this.sred ? 2 : 4) : this.pr; }
    dol() { return GRA.clamp(Math.sqrt(0.86e6 / Math.max(1, this.gl.drawingBufferWidth * this.gl.drawingBufferHeight)), 0.66, 0.85); }
    start() { this.t0 = performance.now(); this.nr = (this.nr || 0) + 1; this.mierzy = false; if (!this.x || this.nr % 5 || this.q.length > 4) return; const q = this.wolne.pop() || this.gl.createQuery(); this.gl.beginQuery(this.x.TIME_ELAPSED_EXT, q); this.q.push(q); this.mierzy = true; }
    stop() {
      const gl = this.gl; if (this.mierzy) gl.endQuery(this.x.TIME_ELAPSED_EXT); const c = performance.now() - this.t0; this.cpu += (c - this.cpu) * 0.05;
      if (this.q.length > 1 && gl.getQueryParameter(this.q[0], gl.QUERY_RESULT_AVAILABLE)) { const q = this.q.shift(), v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; this.wolne.push(q); if (v < 80) /* odrzuca pomiary zaburzone; pytanie karty o zakłócenia zatrzymywałoby klatkę */ this.gpu += (v - this.gpu) * (this.gpu ? 0.12 : 1); }
    }
    // czy to karta graficzna jest wąskim gardłem
    karta(prog) { return this.gpu ? this.gpu > prog : this.cpu < 13; }
    krok(dt) {
      if (dt > 0.1) return; if (this.czekaj > 0) { this.czekaj--; return; } this.sum += dt; if (dt > 0.021) this.dlugie++; if (++this.ile < 90) return;
      const sr = this.sum / this.ile, zle = sr > 0.0181, d = this.dlugie / this.ile; this.sum = this.ile = this.dlugie = 0; if (this.kara > 0) this.kara--;
      if (zle && this.karta(10.5)) { this.spok = 0; if (this.probowal) { this.kara = 14; this.probowal = false; } if (this.ilePr > 0) { this.pr = this.ilePr === 2 || this.gpu > 20 ? 0 : 2; this.luz = -99; return; } if (this.poz < 2) { this.poz++; return; } if (sr < 0.0192 || !this.karta(13.5)) return; /* 52 klatki i więcej: ostry obraz jest ważniejszy */ const D = this.dol(); if (this.nieWarto > 0) { this.nieWarto--; return; } if (this.skala === 1) this.sr1 = sr; else if (this.skala <= D && this.sr1 && sr > this.sr1 * 0.975) { this.skala = 1; this.nieWarto = 25; this.ustaw(1); return; } else if (this.skala <= D) this.sr1 = 0; /* pomogło: zostajemy */ this.ciezko = this.skala <= D && sr > 0.0225 ? this.ciezko + 1 : 0; const s = this.skala <= D ? (this.ciezko > 2 ? Math.max(D - 0.1, this.skala - KR) : this.skala) : Math.max(D, sr > 0.023 ? this.skala * GRA.clamp(Math.sqrt(0.0175 / sr), 0.72, 0.93) : this.skala - KR); /* duży brak: od razu blisko celu, a nie po trochu */ if (s < this.skala) { this.skala = s; this.ustaw(s); } return; }
      if (zle || d > 0.06 || (this.gpu && this.gpu > 12.5)) { this.spok = 0; return; } this.probowal = false; if (this.sred && this.pr === null && this.gpu && this.gpu < 6 && ++this.luz > 3) this.pr = 4;
      if (++this.spok < 3 || this.kara) return; this.spok = 0; if (this.skala < 1) { this.skala = Math.min(1, this.skala + KR); this.probowal = true; this.ustaw(this.skala); } else if (this.poz > 0) { this.poz--; this.probowal = true; }
    }
    // trawa: pełna blisko, rzadsza daleko; kępki dalekiego kawałka znikają po kilka, więc nic nie mruga
    trawa(sc, kam) {
      const L = sc.userData.kepki; if (!L || this.nr % 4) return; const P = kam.position; for (const o of L) { const c = o.boundingSphere.center, d = Math.hypot(c.x - P.x, c.z - P.z), n = o.userData.ile, u = [d < 34 ? 1 : 0.8, d < 24 ? 1 : d < 42 ? 0.6 : 0.4, d < 18 ? 0.9 : d < 34 ? 0.5 : 0.28][this.poz], cel = Math.round(n * u), kr = Math.ceil(n * 0.03); o.count += GRA.clamp(cel - o.count, -kr, kr); }
    }
    get cienZasieg() { return [42, 30, 22][this.poz]; }
  };
})(window);
