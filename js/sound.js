// Ses: motor (silindir atışlarından üretilir), egzoz patlamaları, turbo, lastik, rüzgâr, çarpma, vinç. Hazır ses dosyası yoktur.
'use strict';
{
const G = window.oyun, { O, sim, view, store, el, btn, toast } = G;
const CYL = [2, 3, 4, 5, 6, 8, 10, 12];
// [anahtar, ad, alt, üst, adım, birim, açıklama]
const ITEMS = [
  ['Motor', [['cyl', 'Silindir', 'sel', CYL.map(String), 'Az silindir tek tek vurur, çok silindir pürüzsüz bağırır.'], ['eng', 'Motor sesi', 0, 100, 1, '%', ''], ['pitch', 'Ton', 0.5, 2, 0.01, '×', 'Düşük değer kalın ve ağır, yüksek değer ince ve çığırtkan.'], ['bass', 'Bas', 0, 100, 1, '%', 'Egzozun göğse vuran tarafı.'], ['rough', 'Düzensizlik', 0, 100, 1, '%', 'Atışlar arasındaki fark. Yüksek değer eski, bozuk rölantili motor gibi.'], ['open', 'Egzoz açıklığı', 0, 100, 1, '%', '0 fabrika susturucusu, 100 düz boru.'], ['dist', 'Sertlik', 0, 100, 1, '%', 'Sesi doyurur, hırçınlaştırır.'], ['intake', 'Emme sesi', 0, 100, 1, '%', 'Gaza basınca duyulan hava emişi.'], ['load', 'Gaz tepkisi', 0, 100, 1, '%', 'Gazdayken gür, gaz kesilince boğuk. Yüksek değerde vites araları daha belirgin duyulur.'], ['box', 'Vites sesi', 0, 100, 1, '%', 'Elle viteste dişlinin geçme tıkırtısı ve şanzıman uğultusu.']]],
  ['Motora uyum', [['link', 'Motor gücüne uysun', 'sw', null, 'Açıkken Motor sekmesinde torku artırınca ses de kalınlaşır, azaltınca incelir.']]],
  ['Çatarapatara', [['pop', 'Sıklık', 0, 100, 1, '%', 'Gazdan çekince, vites atınca ve devir kesicide egzozdan çıkan patlamalar.'], ['popV', 'Şiddet', 0, 100, 1, '%', ''], ['popB', 'Tokluk', 0, 100, 1, '%', 'Düşük değer çıtırtı, yüksek değer top gibi gümleme.'], ['popT', 'Süre', 0.2, 4, 0.1, 's', 'Gazı bıraktıktan sonra ne kadar sürsün.'], ['flame', 'Egzoz alevi', 'sw', null, 'Patlamalarda egzozdan alev çıksın.']]],
  ['Turbo', [['turbo', 'Islık', 0, 100, 1, '%', 'Gaz verdikçe yükselen turbo ıslığı. Motor sekmesindeki turbo büyüdükçe artar.'], ['bov', 'Boşaltma', 0, 100, 1, '%', 'Gazdan çekince duyulan hava boşalması.']]],
  ['Çevre', [['tyre', 'Lastik', 0, 100, 1, '%', ''], ['wind', 'Rüzgâr', 0, 100, 1, '%', ''], ['hit', 'Çarpma', 0, 100, 1, '%', ''], ['winch', 'Vinç', 0, 100, 1, '%', '']]],
  ['Korna ve sinyal', [['horn', 'Korna', 0, 100, 1, '%', ''], ['hornT', 'Korna tonu', 0.5, 2, 0.01, '×', 'Düşük değer kamyon gibi kalın, yüksek değer ince.'], ['tick', 'Sinyal tıkırtısı', 0, 100, 1, '%', '']]]];
const BASE = { cyl: 4, eng: 70, pitch: 1, bass: 50, rough: 30, open: 35, dist: 20, intake: 35, load: 65, box: 40, pop: 0, popV: 60, popB: 40, popT: 1.2, flame: true, link: true, turbo: 45, bov: 45, tyre: 55, wind: 40, hit: 65, winch: 50, horn: 70, hornT: 1, tick: 45 };
const CAR = { klasik: { rough: 40, bass: 55 }, crawler: { cyl: 8, bass: 70, open: 55, rough: 45 }, trophy: { hornT: 0.85, cyl: 8, open: 85, dist: 40, pop: 35, pitch: 1.1 }, kasa: { cyl: 4, pitch: 0.8, rough: 65, bass: 65, dist: 45, turbo: 35, bov: 30 }, kutu: { open: 42, pitch: 1.05 }, tofas: { open: 72, bass: 62, dist: 35, pop: 65, popV: 70 }, broadway: { open: 26, rough: 22 }, toros: { open: 34, rough: 48, bass: 42, pitch: 0.94 }, buggy: { hornT: 1.3, open: 80, rough: 55, dist: 40, pop: 40, popB: 25 }, canavar: { hornT: 0.6, cyl: 8, open: 100, bass: 88, dist: 55, pitch: 0.85, rough: 50, pop: 50, popV: 85, popB: 75 }, konfor: { hornT: 0.9, cyl: 8, open: 16, bass: 60, rough: 18 } };
const TQ = Object.fromEntries(Object.keys(CARS).map(id => [id, makeSetup(id).tq]));
const PRE = [['Normal', null], ['Çatarapatara', { open: 92, dist: 45, bass: 60, pop: 95, popV: 90, popB: 50, popT: 2.4, flame: true }], ['V8', { cyl: 8, open: 70, bass: 80, rough: 42, pitch: 0.9, dist: 30 }], ['Dizel turbo', { cyl: 4, pitch: 0.78, rough: 70, bass: 70, open: 40, dist: 50, turbo: 60, bov: 60, pop: 0 }], ['Yarış', { cyl: 6, pitch: 1.35, open: 100, bass: 35, rough: 10, dist: 45, intake: 70, pop: 60, popV: 75, popB: 25, popT: 0.8 }], ['Sessiz', { open: 5, dist: 0, intake: 10, pop: 0, turbo: 0, bov: 0, eng: 45 }]];
const LIM = {}; for (const [, L] of ITEMS) for (const i of L) LIM[i[0]] = i;
const fac = id => ({ ...BASE, ...CAR[id] });
function clean(s, id) { const f = fac(id); for (const k in f) { const v = s?.[k], l = LIM[k]; if (typeof v !== typeof f[k]) continue; if (typeof v === 'boolean') f[k] = v; else if (k === 'cyl') { if (CYL.includes(v)) f[k] = v; } else if (isFinite(v)) f[k] = clamp(v, l[2], l[3]); } return f; }
// Spor egzoz parçası ses ayarının kendisini değiştirir, böylece kaydırıcılar duyulan sesi gösterir. Kayıttaki eg: bu değerler hangi egzozla yazıldı
const egz = (s, id, a, b) => { if (a === b) return s; const n = b ? 1 : -1, f = fac(id); for (const [k, d] of [['open', 32], ['bass', 12], ['dist', 10]]) s[k] = !b && s[k] === Math.min(100, f[k] + d) ? f[k] : clamp(s[k] + n * d, 0, 100); if (b) s.pop = Math.max(s.pop, 28); else if (s.pop === 28) s.pop = f.pop; return s; };
const takili = id => store.get('look.' + id, null)?.m?.egzoz ? 1 : 0, facP = id => egz(fac(id), id, 0, takili(id));
const load = id => { const k = store.get('ses.' + id, null); return egz(clean(k, id), id, k?.eg ? 1 : 0, takili(id)); };
function parca(m0, m1) { const a = m0.egzoz ? 1 : 0, b = m1.egzoz ? 1 : 0; if (a !== b && G.car.ses) { egz(G.car.ses, O.car, a, b); store.set('ses.' + O.car, { ...G.car.ses, eg: b }); } }
const S = () => G.car.ses;

/* ---------- ses üretimi ---------- */
let ac = null, out, noise, pops, amb, wn, vis = true; const voices = new Map();
// iPhone: ses yalnızca parmak kalkınca (touchend, click) açılabilir ve arama gibi kesintiden sonra yeniden açılması gerekir.
// Sessize alma anahtarı da web sesini kısar; oturum türü 'playback' olunca oyun sesi yine duyulur. Eski iOS'ta aynı işi sessiz bir ses öğesi yapar.
let sus = null, acildi = false;
function uyan() {
  if (!ac || !O.ses || !vis) return; if (!acildi) { acildi = true; const b = ac.createBufferSource(); b.buffer = ac.createBuffer(1, 1, 22050); b.connect(ac.destination); b.start(0); }
  if (ac.state !== 'running') { acildi = false; ac.resume().catch(() => { }); } if (sus?.paused) sus.play().catch(() => { });
}
function oturum() {
  try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch { }
  if (!/iPhone|iPad|iPod/.test(navigator.userAgent) && !(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) return;
  const n = 4000, d = new Uint8Array(44 + n).fill(128), v = new DataView(d.buffer), y = (p, s) => { for (let i = 0; i < s.length; i++) d[p + i] = s.charCodeAt(i); }; y(0, 'RIFF'); v.setUint32(4, 36 + n, true); y(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); y(36, 'data'); v.setUint32(40, n, true);
  sus = new Audio(URL.createObjectURL(new Blob([d], { type: 'audio/wav' }))); sus.loop = true; sus.setAttribute('playsinline', '');
}
function boot() {
  if (ac || !O.ses) { uyan(); return; } oturum(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A({ latencyHint: window.MOB?.on ? 'balanced' : 'interactive' }); } catch { return; }
  out = ac.createGain(); out.gain.value = 0; const c = ac.createDynamicsCompressor(); c.threshold.value = -10; c.knee.value = 20; c.ratio.value = 3; c.attack.value = 0.008; c.release.value = 0.12; const L = ac.createDynamicsCompressor(); L.threshold.value = -2; L.knee.value = 0; L.ratio.value = 20; L.attack.value = 0.001; L.release.value = 0.06; out.connect(c); c.connect(L); L.connect(ac.destination); // önce hafif toplar, sonra yalnız tepeyi tutar: patlama motoru bastırmaz
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  pops = [0, 1, 2, 3, 4, 5].map(k => { const n = Math.round(ac.sampleRate * 0.16), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), f = 95 + k * 22; let lp = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate, w = Math.random() * 2 - 1; lp += (w - lp) * 0.35; d[i] = Math.min(1, t * 2500) * (lp * 1.5 * Math.exp(-t * (70 + k * 9)) + w * 0.5 * Math.exp(-t * 330) + Math.sin(6.283 * f * t * (1 - t * 1.8)) * 0.9 * Math.exp(-t * 34)); } return b; });
  const N = (type, f, q) => { const s = ac.createBufferSource(), F = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F); F.connect(g); g.connect(out); s.start(0, Math.random()); return { F, g, s }; };
  amb = { roll: N('lowpass', 260, 0.5), skid: N('bandpass', 950, 2.2), wind: N('bandpass', 600, 0.6) }; { const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(out); o.start(); o2.start(); wn = { o, o2, g }; } uyan();
}
const RPM0 = 3000, CYC = 8;
function pulses(s) { // 3000 devirde sekiz motor çevrimi: her silindir atışı bir basınç darbesi
  const n = Math.round(ac.sampleRate * 0.04), N = n * CYC, b = ac.createBuffer(1, N, ac.sampleRate), d = b.getChannelData(0), c = s.cyl, r = s.rough / 100, V = c === 8 ? [1, 0.62, 0.95, 0.8, 0.55, 1, 0.7, 0.88] : c === 2 ? [1, 0.9] : null, at = c === 2 ? [0, 0.375] : null, tau = 0.0022 + 0.004 / c; let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const own = Array.from({ length: c }, () => 1 - r * 0.45 * R());
  for (let y = 0; y < CYC; y++) for (let k = 0; k < c; k++) { const p = Math.round((y + (at ? at[k] : k / c) + (R() - 0.5) * r * 0.05) * n), a = own[k] * (V ? 1 - (1 - V[k]) * (0.45 + r) : 1) * (1 - r * 0.35 * R()), L = Math.min(n, Math.round(ac.sampleRate * tau * 7)); for (let i = 0; i < L; i++) { const t = i / ac.sampleRate, e = Math.exp(-t / tau) * Math.min(1, t * 6000), j = ((p + i) % N + N) % N; d[j] += a * (e * Math.cos(6.283 * 170 * t) + e * e * (R() - 0.5) * (0.35 + r * 0.5)); } }
  let m = 0, pk = 0; for (const x of d) m += x; m /= N; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(d[i] -= m)); for (let i = 0; i < N; i++) d[i] /= pk; return b;
}
const curve = k => { const a = new Float32Array(513), g = 1 + k * 9; for (let i = 0; i < 513; i++) { const x = i / 256 - 1; a[i] = Math.tanh(x * g) / Math.tanh(g); } return a; };
class Voice {
  constructor(v) {
    this.v = v; const g = () => ac.createGain(), f = (t, h, q = 0.7) => { const x = ac.createBiquadFilter(); x.type = t; x.frequency.value = h; x.Q.value = q; return x; }; this.ws = ac.createWaveShaper(); this.lo = f('lowshelf', 160); this.lp = f('lowpass', 900, 0.9); this.res = f('peaking', 420, 1.2); this.eg = g(); this.bp = f('bandpass', 700, 1.1); this.ig = g(); this.bus = g(); this.far = f('lowpass', 18000); this.pan = ac.createStereoPanner ? ac.createStereoPanner() : g(); this.eg.gain.value = this.ig.gain.value = this.bus.gain.value = 0;
    this.ws.connect(this.lo); this.lo.connect(this.res); this.res.connect(this.lp); this.lp.connect(this.eg); this.gate = g(); this.eg.connect(this.gate); this.gate.connect(this.bus); this.bp.connect(this.ig); this.ig.connect(this.gate); this.bus.connect(this.far); this.far.connect(this.pan); this.son = g(); this.pan.connect(this.son); this.son.connect(out); this.tu = ac.createOscillator(); this.tu.type = 'sine'; this.tg = g(); this.tg.gain.value = 0; this.tu.connect(this.tg); this.tg.connect(this.bus); this.tu.start(); this.ld = this.pl = 0; this.pe = 0; this.rpm = 850; this.nx = 0; this.gear = 1; this.n = 0; this.cut = 0; this.tw = ac.createOscillator(); this.tw.type = 'triangle'; this.wg = g(); this.wg.gain.value = 0; this.tw.connect(this.wg); this.wg.connect(this.bus); this.tw.start();
  }
  build(s) { const old = this.src; this.src = ac.createBufferSource(); this.src.buffer = pulses(s); this.src.loop = true; this.src.playbackRate.value = this.rpm / RPM0; this.src.connect(this.ws); this.src.connect(this.bp); this.src.start(); if (old) { old.stop(); old.disconnect(); } this.ws.curve = curve(s.dist / 100); this.key = s.cyl + '|' + s.rough + '|' + s.dist; }
  stop() { this.korna(false); const t = ac.currentTime; this.son.gain.setTargetAtTime(0, t, 0.05); setTimeout(() => this.son.disconnect(), 500); try { for (const x of [this.src, this.tu, this.tw]) x?.stop(t + 0.4); } catch { } }
  est(v) { // uzak aracın devri pakette yok: teker hızından ve gazdan bulunur
    const P = v.P, w = v.wh.reduce((a, x) => a + Math.abs(x.om), 0) / 4, Q = [P.g1, P.g2, P.g3, P.g4, P.g5].map(g => w * g * P.final * (P.lowOn ? P.low : 1) * 9.549), up = P.rpmMax * (0.45 + 0.42 * v.in.thr); let g = Q.findIndex(q => q < up); if (g < 0) g = 4; if (g + 1 !== this.gear && this.n++ > 14) { this.gear = g + 1; this.n = 0; this.cut = 0.25; } return clamp(Math.max(900 + v.in.thr * 1300, Q[this.gear - 1]), 850, P.rpmMax * 1.02);
  }
  step(dt, mine) {
    const v = this.v, s = v.ses || (v.ses = fac(v.id)), t = ac.currentTime, P = v.P, thr = v.in.thr, set = (p, x, k = 0.04) => p.setTargetAtTime(x, t, k); if (this.key !== s.cyl + '|' + s.rough + '|' + s.dist) this.build(s);
    const tw = P.turbo > 0.01 ? Math.min(1, 0.35 + P.turbo) : 0, gk = s.link && v.id ? clamp(Math.log2(P.tq / (TQ[v.id] || 300)), -2, 3) : 0; // motor sekmesinden gelen: turbo ve güç
    const raw = v.stall ? 120 : v.rpm || (v.ghost ? this.est(v) : 850); this.rpm += (raw - this.rpm) * (1 - Math.exp(-dt * (v.ghost ? 9 : 40))); const x = this.rpm / P.rpmMax, was = this.ld; this.cut = Math.max(0, this.cut - dt);
    // motorun gerçekten aldığı gaz: vites arasında ve kesicide düşer, küçültürken ara gazla yükselir
    const real = v.ghost ? (this.cut > 0 ? thr * 0.15 : thr) : v.load ?? thr; this.ld += (real - this.ld) * (1 - Math.exp(-dt * (real < this.ld ? 28 : 18))); this.pd = (this.pd ?? 0) + (thr - (this.pd ?? 0)) * (1 - Math.exp(-dt * 9)); const drag = v.ghost ? 0 : v.drag || 0, R = s.load / 100;
    const pr = view.cam.position, d = Math.hypot(v.p[0] - pr.x, v.p[1] - pr.y, v.p[2] - pr.z), pit = mine && view.C.mode === 'kokpit', vol = (mine ? 0.55 + 0.45 / (1 + (d / 16) ** 2) : 1 / (1 + (d / 9) ** 2)) * (pit ? 0.8 : 1), op = s.open / 100;
    this.near = vol; set(this.bus.gain, vol * s.eng / 70 * (v.p[1] < -100 || v.stall ? 0 : 1)); set(this.far.frequency, pit ? 1700 : clamp(20000 / (1 + d / 40), 1500, 18000)); // kendi aracın hep ortada: kamera dönünce ses hoparlörler arasında gezmesin. Öteki araçlar yavaşça ve ölçülü kayar.
    if (this.pan.pan) { const q = mine || !O.stereo ? 0 : new THREE.Vector3(...v.p).applyMatrix4(view.cam.matrixWorldInverse).x / Math.max(12, d); set(this.pan.pan, clamp(q, -0.8, 0.8) * (O.stereo || 0) / 100, 0.25); }
    set(this.src.playbackRate, clamp(this.rpm / RPM0 * s.pitch * 2 ** (-0.14 * gk), 0.1, 6), 0.015); const base = 0.72 - 0.56 * R, L = base + (1 - base) * Math.sqrt(this.ld) + drag * 0.12; set(this.lo.gain, -4 + s.bass * 0.2 + gk * 2.2); set(this.res.frequency, 260 + 260 * op + 180 * x); this.res.gain.value = 3 + op * 5; set(this.lp.frequency, 260 + 420 * x + op * (700 + 5200 * L * (0.35 + x)) + 900 * R * this.ld * (0.4 + x)); set(this.eg.gain, (0.16 + 0.3 * op + 0.16 * x) * L * (0.75 + 0.35 * x)); set(this.bp.frequency, 380 + 900 * x); set(this.ig.gain, s.intake / 100 * 0.55 * this.ld * (0.3 + x));
    const b = v.ghost ? this.ld * x : v.boost || 0; set(this.tu.frequency, 2600 + b * 6500); set(this.tg.gain, tw * s.turbo / 100 * 0.05 * b * b);
    // Fizik vuruşunu ses saatinde kısa bir boşluğa çevir.
    if (P.lim && this.lastBeat != null && v.beats > this.lastBeat && thr > 0) {
      const gain = this.gate.gain, count = Math.min(3, v.beats - this.lastBeat), period = 1 / P.beat;
      for (let i = 0; i < count; i++) { const at = Math.max(t, this.nextBeat || 0);
        gain.setTargetAtTime(0.72 - 0.7 * P.hard, at, 0.002); gain.setTargetAtTime(1, at + 0.38 * period, 0.003);
        if (s.pop) this.pop(s, at - t, 0.35 + s.pop * 0.006);
        this.nextBeat = Math.min(t + 0.1, at + 0.95 * period);
      }
    }
    this.lastBeat = v.beats;
    if (this.pd > 0.45 && thr < 0.12 && x > 0.36) { if (this.pe <= 0) { this.pe = s.popT * (0.5 + x * 0.6); if (tw && s.bov && b > 0.35) this.blow(tw * s.bov / 100 * b); } this.pd = 0; } if (thr > 0.25) this.pe = 0;
    if ((v.shiftT || 0) > this.pl && thr > 0.5 && s.pop && Math.random() < 0.35 + s.pop / 140) for (let i = 0; i < 1 + s.pop / 34; i++) this.pop(s, i * 0.045 + Math.random() * 0.03, 0.8); if ((v.shiftT || 0) > this.pl && !P.autoG && s.box) { this.clunk(s, 0.02, 0.5); this.clunk(s, (v.shT || 0.3) * 0.45, 1); } this.pl = v.shiftT || 0;
    { const u = Math.abs(v.speed()), g = v.gear, whine = P.autoG || !g ? 0 : g < 0 ? 1 : 0.3 / g; set(this.tw.frequency, 60 + u * (g < 0 ? 95 : 60)); set(this.wg.gain, s.box / 100 * 0.05 * whine * Math.min(1, u / 4) * (0.4 + 0.6 * Math.max(this.ld, drag))); }
    this.korna(!!v.isik?.korna && s.horn > 0 && v.p[1] > -100, s);
    let rate = 0; if (s.pop) { if (this.pe > 0) { this.pe -= dt; rate = s.pop / 100 * 26 * (0.35 + 0.65 * Math.min(1, this.pe * 1.5)) * clamp((x - 0.2) * 3, 0, 1); } } this.nx -= rate * dt; if (rate) while (this.nx < 0) { this.nx += -Math.log(1 - Math.random() * 0.98); this.pop(s, Math.random() * dt, 0.45 + Math.random() * 0.55); }
  }
  pop(s, dl, a) {
    const big = Math.random() < 0.1 + s.popB / 400, B = s.popB / 100, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = pops[Math.floor(Math.random() * 6)]; n.playbackRate.value = (1.9 - B * 1.15) * (0.75 + Math.random() * 0.5) * (big ? 0.7 : 1); f.type = 'lowpass'; f.frequency.value = 900 + 7000 * (1 - B * 0.75); g.gain.value = s.popV / 100 * a * (big ? 1.5 : 0.75) * this.near * s.eng / 70; n.connect(f); f.connect(g); g.connect(this.far); n.start(ac.currentTime + dl); npop++;
    if (s.flame && (big || Math.random() < 0.3)) setTimeout(() => flame(this.v, (big ? 1.25 : 0.7) * (0.5 + s.popV / 140)), dl * 1000);
  }
  clunk(s, dl, a) { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + dl; n.buffer = pops[3 + Math.floor(Math.random() * 3)]; n.playbackRate.value = 1.5 + Math.random() * 0.4; f.type = 'bandpass'; f.frequency.value = 520 + a * 380; f.Q.value = 1.1; g.gain.value = s.box / 100 * a * 0.55 * this.near; n.connect(f); f.connect(g); g.connect(this.far); n.start(t); }
  // havalı korna: bir dokunuş ezgiyi baştan sona çalar, basılı tutunca tekrarlar, çalarken yeni dokunuş susturur
  ezgi(bas, s, [, bpm, N]) {
    const t = ac.currentTime, yeni = bas && !this.kb; this.kb = bas; let M = this.mel;
    if (M && (yeni || (t > M.son && !bas) || !s.horn)) { M.g.gain.cancelScheduledValues(t); M.g.gain.setTargetAtTime(0, t, 0.02); for (const x of M.o) try { x.stop(t + 0.15); } catch { } setTimeout(() => M.g.disconnect(), 400); this.mel = null; return; }
    if (!M && !yeni) return; if (!M) { const g = ac.createGain(), f = ac.createBiquadFilter(), h = ac.createBiquadFilter(); f.type = 'peaking'; f.frequency.value = 1700; f.Q.value = 0.8; f.gain.value = 8; h.type = 'lowpass'; h.frequency.value = 5600; f.connect(h); h.connect(g); g.gain.value = 0; g.connect(this.far); M = this.mel = { g, f, o: [], son: t + 0.03 }; }
    M.g.gain.setTargetAtTime(s.horn / 100 * 0.24 * this.near, t, 0.02); if (t < M.son - 0.08) return; if (M.son > t + 0.05 && M.o.length) return; if (M.o.length && !bas) return;
    let z = Math.max(t + 0.02, M.son); const A = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; M.o = M.o.slice(-6); for (const q of N.split(' ')) { const [n, v] = q.split(':'), l = +v * 60 / bpm; if (n !== '-') { const p = A[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) + 12 * (+n.at(-1) - 4), fr = 261.63 * 2 ** (p / 12) * s.hornT, e = ac.createGain(), b = z + Math.max(0.05, l - 0.035); e.gain.setValueAtTime(0, z); e.gain.linearRampToValueAtTime(1, z + 0.018); e.gain.setValueAtTime(1, b - 0.02); e.gain.linearRampToValueAtTime(0, b); e.connect(M.f); for (const [k, d, a] of [[1, -4, 1], [1, 5, 1], [2, 0, 0.35]]) { const x = ac.createOscillator(), y = ac.createGain(); x.type = 'sawtooth'; x.detune.value = d; y.gain.value = a * 0.7; x.frequency.setValueAtTime(fr * k * 0.95, z); x.frequency.exponentialRampToValueAtTime(fr * k, z + 0.03); x.connect(y); y.connect(e); x.start(z); x.stop(b + 0.01); M.o.push(x); } } z += l; }
    M.son = z + 0.12;
  }
  korna(ac_, s) { const kt = this.v.body.mod?.korna || 0; if (kt > 1 || this.mel) { if (this.kn) this.korna0(false, s); if (s) this.ezgi(ac_ && kt > 1, s, KORNA[Math.max(0, kt - 2)]); else if (this.mel) { this.mel.g.disconnect(); this.mel = null; } return; } this.korna0(ac_, s && kt === 1 ? { ...s, hornT: s.hornT * 0.42, horn: Math.min(100, s.horn * 1.25) } : s); }
  korna0(ac_, s) { // iki tonlu elektrikli korna: diyafram tiz harmonikleri öne çıkarır
    const t = ac.currentTime; if (ac_ && !this.kn) { const g = ac.createGain(), f = ac.createBiquadFilter(), h = ac.createBiquadFilter(), k = s.hornT; f.type = 'peaking'; f.frequency.value = 2100 * k; f.Q.value = 0.9; f.gain.value = 9; h.type = 'lowpass'; h.frequency.value = 5200; g.gain.value = 0; const o = [415, 520].map(q => { const x = ac.createOscillator(); x.type = 'sawtooth'; x.frequency.setValueAtTime(q * k * 0.94, t); x.frequency.exponentialRampToValueAtTime(q * k, t + 0.05); x.connect(f); x.start(); return x; }); f.connect(h); h.connect(g); g.connect(this.far); this.kn = { o, g }; }
    if (!this.kn) return; const K = this.kn; if (ac_) K.g.gain.setTargetAtTime(s.horn / 100 * 0.2 * this.near, t, 0.012); else { K.g.gain.setTargetAtTime(0, t, 0.02); for (const x of K.o) x.stop(t + 0.15); setTimeout(() => K.g.disconnect(), 400); this.kn = null; }
  }
  blow(a) { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; n.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(1100, t + 0.38); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a * 0.5 * this.near, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.42); n.connect(f); f.connect(g); g.connect(this.far); n.start(t, Math.random()); n.stop(t + 0.45); }
}
let npop = 0;
function hit(a) { if (!ac || !O.ses) return; const s = S(), k = clamp(a, 0, 1), n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; n.buffer = pops[Math.floor(Math.random() * 3)]; n.playbackRate.value = 0.4 + Math.random() * 0.25; f.type = 'lowpass'; f.frequency.value = 700 + 3500 * k; g.gain.value = s.hit / 100 * (0.35 + k * 1.3); n.connect(f); f.connect(g); g.connect(out); n.start(t); const c = ac.createBufferSource(), h = ac.createBiquadFilter(), q = ac.createGain(); c.buffer = noise; h.type = 'bandpass'; h.frequency.value = 1500 + Math.random() * 1400; h.Q.value = 3; q.gain.setValueAtTime(s.hit / 100 * k * 0.5, t); q.gain.exponentialRampToValueAtTime(0.0005, t + 0.12 + k * 0.3); c.connect(h); h.connect(q); q.connect(out); c.start(t, Math.random()); c.stop(t + 0.5); }

function tik(a) { if (!ac || !O.ses) return; const s = S(), n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = pops[a ? 5 : 4]; n.playbackRate.value = a ? 3.2 : 2.5; f.type = 'bandpass'; f.frequency.value = a ? 2600 : 1900; f.Q.value = 2; g.gain.value = s.tick / 100 * 0.5; n.connect(f); f.connect(g); g.connect(out); n.start(); }

/* ---------- egzoz alevi ---------- */
const FL = []; let fi = 0, isik = null, isikK = 0, gordu = false; // isik: alevin gece çevreye vurduğu ışık
function flame(v, a) {
  if (!view.cars.some(c => c.v === v)) return; if (!FL.length) { const g = new THREE.ConeGeometry(0.5, 1, 9, 1, true); g.translate(0, 0.5, 0); g.rotateX(-Math.PI / 2); for (let i = 0; i < 6; i++) { const G_ = new THREE.Group(), m = [[0xff7a1a, 0.6, 1], [0xffe9a8, 0.9, 0.55]].map(([c, o, k]) => { const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); q.scale.set(k, k, k); G_.add(q); return q; }); G_.visible = false; view.sc.add(G_); FL.push({ G: G_, m, l: 0 }); } }
  isikKur(); const E = view.cars.find(c => c.v === v).body.userData.exh || [[0.4, v.body.belly + 0.05, v.zr - 0.02]]; for (const e of E) { const f = FL[fi++ % FL.length]; Object.assign(f, { l: 0.09, v, e, a: a * (0.8 + Math.random() * 0.4), r: Math.random() * 6 }); }
  const y = e => e.length > 3 ? e.slice(3) : [0, 0, -1], o = [0, 1, 2].map(i => E.reduce((t, e) => t + e[i] + y(e)[i] * 0.28, 0) / E.length); gordu = true; if (a >= isikK) { isikK = a * (0.85 + Math.random() * 0.3); isik.v = v; isik.o = [o[0], o[1] + 0.06, o[2]]; }
}
function isikKur() { if (!isik) { isik = new THREE.PointLight(0xff8a3c, 0, 11, 1.7); isik.visible = false; view.sc.add(isik); } }
// Işık gece boyunca sahnede kalır, yalnız parlaklığı değişir: sayısı değişseydi her patlamada gölgelendiriciler yeniden derlenirdi
function alevIsik(dt) { const gece = O.gece || 0, s = G.car.ses, ac_ = gece > 0.15 && (gordu || !!(s && s.flame && s.pop > 0)); if (ac_) isikKur(); if (!isik) return; if (isik.visible !== ac_) isik.visible = ac_; isikK = isikK < 0.02 ? 0 : isikK * Math.exp(-dt / 0.07); isik.intensity = ac_ ? isikK * 9 * Math.min(1, gece * 1.6) : 0; if (isikK && isik.v) isik.position.set(...isik.v.pt(isik.o)); }
function flames(dt) { for (const f of FL) { f.l -= dt; const on = f.l > 0; f.G.visible = on; if (!on) continue; const k = f.l / 0.09, p = f.v.pt(f.e.slice(0, 3)), q = new THREE.Quaternion(...f.v.q); if (f.e.length > 3) q.multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(...f.e.slice(3)).normalize())); f.G.position.set(...p); f.G.quaternion.copy(q); const w = f.a * 0.16 * (0.6 + k * 0.5), l = f.a * (0.25 + 0.5 * k); f.G.scale.set(w, w, l); } }

/* ---------- her kare ---------- */
let dv = 0, dc = null, gv = 0;
function step(dt, paused) {
  flames(paused ? 0 : dt); alevIsik(paused ? 0 : dt); if (!ac) return; const t = ac.currentTime, on = O.ses && !paused && vis; out.gain.setTargetAtTime(on ? (O.sesV / 100) ** 1.5 * 1.5 * (window.KONUS?.kis() ?? 1) : 0, t, 0.06); if (!on) return;
  const L = [...sim.cars, ...(sim.ghosts || [])]; for (const [v, o] of voices) if (!L.includes(v)) { o.stop(); voices.delete(v); } for (const v of L) { let o = voices.get(v); if (!o) { voices.set(v, o = new Voice(v)); } o.step(dt, v === G.car); }
  const c = G.car, s = c.ses, sp = Math.hypot(...c.v); let sk = 0, hard = 0, on_ = 0; for (const w of c.wh) if (w.on) { on_ += 0.25; sk += Math.max(0, w.sv - 0.9) / 4; hard += [0.3, 0.15, 0.1, 0.15, 0.1, 0.25, 0.7, 1][w.surf] / 4; }
  const T = s.tyre / 100, set = (p, x) => p.setTargetAtTime(x, t, 0.06); set(amb.roll.g.gain, T * on_ * Math.min(0.5, sp * 0.02 + sk * 0.05)); set(amb.roll.F.frequency, 160 + sp * 22 + hard * 260); set(amb.skid.g.gain, T * Math.min(0.32, sk * 0.09) * (0.3 + hard)); set(amb.skid.F.frequency, 480 + hard * 560 + Math.min(sk, 6) * 30); set(amb.wind.g.gain, s.wind / 100 * Math.min(0.4, (sp / 42) ** 2)); set(amb.wind.F.frequency, 350 + sp * 18);
  const r = window.HALAT?.mine, u = r && r.u ? 1 : 0, ld = r ? clamp(r.Ts / r.win, 0, 1) : 0; set(wn.g.gain, u * s.winch / 100 * (0.05 + ld * 0.05)); set(wn.o.frequency, u ? (r.u < 0 ? 250 - ld * 120 : 280) : 120); set(wn.o2.frequency, u ? (r.u < 0 ? 503 - ld * 240 : 565) : 240);
  if (c !== dc) { dc = c; dv = c.dmgV || 0; } else if ((c.dmgV || 0) !== dv) { dv = c.dmgV; const e = (c.dents || []).reduce((m, q) => Math.max(m, q.d), 0), now = performance.now(); if (now - gv > 70 && c.dents?.length) { gv = now; hit(clamp(e * 3 + sp / 25, 0.15, 1)); } }
}
function toggle() { O.ses = !O.ses; if (O.ses) boot(); toast('Ses ' + (O.ses ? 'açık' : 'kapalı')); G.panel(); G.save(); }

/* ---------- Ses sekmesi ---------- */
const keep = () => { store.set('ses.' + O.car, { ...S(), eg: takili(O.car) }); G.save(); };
const wide = e => { e.classList.add('w'); return e; };
function rows(row) {
  const s = S(), o = [], h = t => el('h3', { textContent: t }); o.push(row(['ses', 'Ses', 'sw', null, 'M tuşu da açıp kapatır.'], () => O.ses, v => { O.ses = v; if (v) boot(); G.save(); }), row(['sesV', 'Genel ses', 0, 100, 1, '%', 'Bütün araçlarda geçerlidir. Aşağıdaki ayarlar yalnızca bu araç için saklanır.'], () => O.sesV, v => { O.sesV = v; G.save(); }), row(['vses', 'Arkadaşların sesi', 0, 100, 1, '%', 'Odadaki sesli sohbet. iPhone’da yalnızca kapatılabilir, düzeyini telefonun ses tuşu belirler.'], () => O.vses, v => { O.vses = v; window.KONUS?.sesle(); G.save(); }));
  o.push(row(['stereo', 'Sağ sol ayrımı', 0, 100, 5, '%', 'Yalnızca öteki araçlar için: hangi yandaysa ses o hoparlörden gelir. 0 iken iki hoparlör hep aynı sesi verir. Kendi aracın her zaman ortadadır.'], () => O.stereo, v => { O.stereo = v; G.save(); }), h('Hazır sesler'), el('div', { className: 'row' }, ...PRE.map(([n, p]) => btn(n, false, () => { G.car.ses = p ? { ...s, ...p } : facP(O.car); keep(); G.panel(); toast('Ses: ' + n); }))));
  const P = G.car.P; o.push(el('p', { style: 'margin:10px 0 0;color:var(--dim)', textContent: `Motor sekmesi aracın gidişini, burası yalnızca duyulanı belirler. Devir, gaz, vites ve turbo motordan gelir: ${P.tq} Nm, ${P.rpmMax} d/d, turbo ${P.turbo ? '%' + Math.round(P.turbo * 100) : 'yok'}, kesici ${P.lim ? Math.min(P.rpmMax, P.cutRPM) + ' d/d' : 'kapalı'}.` }), el('div', { className: 'row', style: 'margin-top:6px' }, btn('Motor ayarlarına git', false, () => { O.tab = 'motor'; G.panel(); G.save(); })));
  for (const [n, L] of ITEMS) { o.push(h(n)); if (n === 'Motor') o.push(G.parcaSat('egzoz')); if (n === 'Korna ve sinyal') o.push(G.parcaSat('korna', 'Korna türü')); if (n === 'Turbo' && !P.turbo) { o.push(el('p', { style: 'margin:0 0 6px;color:var(--dim)', textContent: 'Bu motorda turbo yok, o yüzden sesi de yok.' }), el('div', { className: 'row' }, btn('Motora turbo tak', false, () => { G.parcaSec('motor', 2); toast('Turbo takıldı. Güç artık gecikerek gelir'); }))); continue; } for (const it of L) o.push(it[0] === 'cyl' ? wide(row(it, () => CYL.indexOf(S().cyl), i => { S().cyl = CYL[i]; keep(); })) : row(it, () => S()[it[0]], v => { S()[it[0]] = v; keep(); })); if (n === 'Çatarapatara') o.push(el('div', { className: 'row', style: 'margin:6px 0' }, btn('Patlatıp dinle', false, () => { boot(); const V = voices.get(G.car); if (V) for (let i = 0; i < 9; i++) V.pop(S(), 0.05 + i * 0.09 + Math.random() * 0.06, 0.6 + Math.random() * 0.4); }, 'Sürmeden patlama sesini dene'))); }
  return o;
}
function reset() { G.car.ses = facP(O.car); O.ses = true; O.sesV = 70; O.vses = 100; O.stereo = window.MOB?.on ? 0 : 40; window.KONUS?.sesle(); keep(); }
document.addEventListener('visibilitychange', () => { vis = !document.hidden; if (!ac) return; if (vis && O.ses) uyan(); else { ac.suspend(); sus?.pause(); } }); for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, boot, { passive: true, capture: true });
window.SES = { step, hit, tik, rows, reset, toggle, load, parca, clean, fac, boot, flame, voices, get ac() { return ac; }, get out() { return out; }, get npop() { return npop; } }; for (const v of sim.cars) v.ses = load(v.id);
}
