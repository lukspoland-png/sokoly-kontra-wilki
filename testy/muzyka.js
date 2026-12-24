// Głośność muzyki w menu bez dźwięku: node testy/muzyka.js
// Suwak muzyki na maksimum ma dawać pełną moc, zwykła „Głośność gry” jej nie ścisza, w meczu muzyka milknie, a po powrocie do menu wraca do pełna.
const fs = require('fs'), vm = require('vm'), path = require('path'), K = path.join(__dirname, '..'); let zle = 0;
const ok = (n, w, o) => { if (!w) zle++; console.log(`  ${w ? 'ok ' : 'ŹLE'} ${n}${o !== undefined ? ' (' + o + ')' : ''}`); };
const wez = (f, g) => vm.runInContext(fs.readFileSync(path.join(K, f), 'utf8'), g, f), DANE = {}, okno = vm.createContext({ console, setTimeout, clearInterval, setInterval, atob, GRA_DANE: (n, d) => (DANE[n] = d) }); okno.window = okno;
okno.GRA = { zasoby: { dane: DANE }, clamp: (v, a, b) => Math.max(a, Math.min(b, v)) }; for (const f of ['js/dzwiek.js', 'js/glosy.js', 'dane/muzyka.js']) wez(f, okno);
// udawany zestaw głośników: zapamiętuje tylko, jaka moc jest ustawiona i co jest z czym połączone
const wezel = () => { const w = { do: [], connect(x) { this.do.push(x); }, gain: { value: 1, cancelScheduledValues() {}, setTargetAtTime(v) { this.value = v; } }, start() { this.gra = true; }, stop() { this.gra = false; } }; return w; };
const D = okno.GRA.dzwiek; D.c = { currentTime: 0, state: 'running', createGain: wezel, createBufferSource: wezel, decodeAudioData: (b, dalej) => dalej({ numberOfChannels: 2, length: 1, sampleRate: 32000 }) }; D.wyj = wezel(); D.ogr = wezel();
(async () => {
  ok('nagranie w grze jest takie samo jak muzyka/menu.mp3', fs.readFileSync(path.join(K, 'muzyka/menu.mp3')).toString('base64') === DANE.muzyka.mp3, Math.round(DANE.muzyka.mp3.length / 1366) + ' KB'); ok('nagranie nie jest cięższe niż 640 KB', DANE.muzyka.mp3.length * 0.75 < 640 * 1024);
  D.glosnosc(0.7); D.muzGl = 1; await D.muzyka(true); const g = D.muz.g.gain; ok('muzyka gra i ma własną drogę do głośników', D.muz.s.gra && D.muz.g.do[0] === D.ogr); ok('suwak na maksimum daje pełną moc przy zwykłej głośności gry', g.value > 0.9 && g.value <= 1, g.value);
  D.glosnoscMuzyki(0.5); ok('połowa suwaka to połowa mocy', Math.abs(g.value - 0.475) < 0.001, g.value); D.glosnosc(1); ok('głośniejsza gra nie przesterowuje muzyki', g.value <= 0.5); D.glosnosc(0.35); ok('cicha gra przycisza muzykę, ale nie o połowę', g.value > 0.3 && g.value < 0.4, g.value.toFixed(2)); D.glosnosc(0); ok('głośność gry na zero wycisza też muzykę', g.value === 0);
  D.glosnosc(0.7); D.glosnoscMuzyki(1); await D.muzyka(false); ok('w meczu cisza', g.value === 0 && !D.muz.s); D.glosnosc(0.8); ok('suwak gry w meczu nie włącza muzyki', g.value === 0 && !D.muz.s); await D.muzyka(true); ok('po powrocie do menu znowu pełna moc', g.value > 0.9 && D.muz.s.gra); D.glosnoscMuzyki(0); ok('suwak muzyki na zero wyłącza ją', g.value === 0 && !D.muz.s);
  console.log(zle ? `Błędy: ${zle}` : 'Wszystko w porządku'); process.exit(zle ? 1 : 0);
})();
