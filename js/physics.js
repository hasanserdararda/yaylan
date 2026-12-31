// Araç fiziği. 600 Hz sabit adım: 6 serbestlik dereceli gövde + 4 dikey teker + 4 dönen teker + motor.
// Eksenler: x sol, y yukarı, z ileri. Birimler SI.
'use strict';
const HZ = 600, DT = 1 / HZ, NR = 48, NS = 4; // NR: teker çevresindeki ışın, NS: genişlikteki dilim
const RC = new Float64Array(NR), RS = new Float64Array(NR);
for (let i = 0; i < NR; i++) { RC[i] = Math.cos(i / NR * 2 * Math.PI); RS[i] = Math.sin(i / NR * 2 * Math.PI); }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const PSI = 6.895;
const brush = e => e >= 3 ? 1 : e - e * e / 3 + e * e * e / 27;

class Vehicle {
  constructor(setup, bodyDef, env) {
    this.env = env; this.body = bodyDef; this.P = setup;
    this.p = [0, 1, 0]; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0]; this.w = [0, 0, 0];
    this.in = { thr: 0, brk: 0, hb: 0, steer: 0 }; this.steer = 0; this.gear = 1; this.limPhase = -1; this.beats = 0; this.we = 90; this.shiftT = 0; this.shT = 0.3; this.gOld = 1; this.lock = 0; this.boost = 0;
    this.wh = [0, 1, 2, 3].map(i => ({ i, front: i < 2, side: i % 2 ? -1 : 1, s: 0, vs: 0, om: 0, ang: 0, dx: 0, dy: 0, sink: 0, N: 0, Fs: 0, Fd: 0, defl: 0, slip: 0, slipA: 0, on: false, mu: 0, surf: 0, bot: 0, prev: new Float32Array(NR * NS), tT: 20, bT: 20, dT: 20, kp: 1, sc: 0, F: [0, 0, 0], c: [0, 0, 0], hub: [0, 0, 0], a: [1, 0, 0], T: 0 }));
    this.near = []; this.hits = 0; this.t = 0; this.acc = [0, 0, 0]; this.gf = [0, 0, 0]; this.refresh();
  }
  // parametre değişince türetilmiş değerleri hesapla; gövdeyi yerinde tut
  refresh() {
    const P = this.P, B = this.body, old = this.com;
    const M = P.mass + P.cargo, m = (a, b) => (a * P.mass + b * P.cargo) / M;
    this.com = [m(P.comX, 0), m(P.comY, P.cargoY), m(P.comZ, P.cargoZ)]; this.ms = M; this.M = M + 4 * P.mUns;
    if (old && this.R) { const d = this.com.map((c, i) => c - old[i]); const g = this.dir(d); this.p = this.p.map((c, i) => c + g[i]); const wv = cross(this.w, g); this.v = this.v.map((c, i) => c + wv[i]); }
    const L = P.wb + (B.fo + B.ro) * 0.8, W = P.track * 0.9, H = 1.1, mk = P.mass / 12 * P.inertia, u = P.mUns, c = P.cargo * (1 - P.cargo / M);
    const dz = P.cargoZ - P.comZ, dy = P.cargoY - P.comY;
    this.I = [mk * (L * L * 0.8 + H * H) + u * 0.15 * P.wb * P.wb + c * (dz * dz + dy * dy + 0.2), mk * (L * L * 0.8 + W * W) + u * (P.wb ** 2 + P.track ** 2) + c * (dz * dz + 0.2), mk * (W * W + H * H) + u * 0.15 * P.track ** 2 + c * (dy * dy + 0.2)];
    const ff = clamp(0.5 + P.comZ / P.wb, 0.05, 0.95); // yüksüz statik dağılım; yük eklenince araç gerçekten çöker
    this.ax = [P.f, P.r].map((a, i) => {
      const W0 = P.mass * 9.81 * (i ? 1 - ff : ff) / 2, side = P.R * (1 - P.rim);
      const kz = (14 + 5.8 * a.psi) * 1000 * clamp(P.W / 0.28, 0.6, 2.2) * Math.pow(P.R / 0.42, 0.5);
      const ref = clamp((W0 + P.mUns * 9.81) / kz, 0.004, side * 0.8);
      let S = 0; for (let r = 0; r < NR; r++) for (let q = 0; q < 4; q++) { const s = -Math.sin((r + q / 4) / NR * 2 * Math.PI); if (s <= 0) continue; const d = P.R - (P.R - ref) / s; if (d > 0) S += d * s / 4; }
      const Iw = 0.55 * P.mUns * 0.7 * P.R * P.R;
      return { W0, kz, ref, side, K: kz * ref / S / NS, ct: 2 * P.tdamp * Math.sqrt(kz * P.mUns), Iw, k: a.k * 1000, bump: a.bump / 1000, droop: a.droop / 1000, lift: a.lift / 1000, pre: a.pre / 1000, bs: a.bs * 1000, arb: a.arb * 1000, r: a.type ? a.inset : 1,
        kt: clamp(kz * 0.62, 25000, 420000) * P.lat, sig: 0.25 + P.R * 0.5 };
    });
    // tekerlek kemeri ve burun/kuyruk: kemerin önünde her zaman gövde kalsın
    const shut = B.style !== 'crawler' && B.style !== 'buggy', near = B.w / 2 > P.track / 2 - P.W / 2 - 0.02; this.arch = clamp(P.R + (B.style === 'hatch' ? 0.07 : near ? 0.1 : 0.03), 0.2, Math.max(0.2, Math.min(B.hood - 0.17, P.wb / 2 - 0.1)));
    this.lifts = this.lifts || [0, 1].map(i => this.ax[i].lift); this.zf = P.wb / 2 + (shut ? Math.max(B.fo, this.arch + 0.12) : B.fo); this.zr = -P.wb / 2 - (shut ? Math.max(B.ro, this.arch + 0.12) : B.ro);
    // gövde temas noktaları (referans çerçevesinde)
    const zf = this.zf, zr = this.zr, w = B.w / 2, pts = [], ar = P.R + 0.08;
    for (let i = 0; i <= 12; i++) { const z = zr + (zf - zr) * i / 12, end = Math.min(Math.abs(z - zf), Math.abs(z - zr)); const y = B.belly + (end < 0.3 ? 0.14 : 0); for (let j = 0; j <= 4; j++) { const x = (j / 2 - 1) * w; if (Math.abs(x) > 0.5 && (Math.abs(z - P.wb / 2) < ar || Math.abs(z + P.wb / 2) < ar)) continue; pts.push([x, y, z]); } }
    const cz0 = B.style === 'pickup' || B.style === 'truck' ? -0.35 : B.style === 'crawler' ? -0.9 : -P.wb * 0.5, cz1 = 0.55;
    for (const x of [-w, w]) { for (const z of [zr, zr / 2, 0, zf / 2, zf]) pts.push([x, B.hood, z]); for (const z of [cz0, (cz0 + cz1) / 2, cz1 - 0.2]) { pts.push([x * 0.8, B.roof, z]); pts.push([x * 0.9, (B.roof + B.hood) / 2, z]); } }
    for (const z of [cz0, 0, cz1 - 0.2]) pts.push([0, B.roof, z]); for (const z of [zf, zr]) pts.push([0, B.hood, z], [0, 0.4, z]);
    this.pts = pts; this.cz = [cz0, cz1]; this.reach = Math.hypot(zf, w, B.roof) + 1; this.mat();
  }
  mat() { const [x, y, z, w] = this.q; this.R = [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]; }
  dir(a) { const R = this.R; return [R[0] * a[0] + R[1] * a[1] + R[2] * a[2], R[3] * a[0] + R[4] * a[1] + R[5] * a[2], R[6] * a[0] + R[7] * a[1] + R[8] * a[2]]; }
  inv(a) { const R = this.R; return [R[0] * a[0] + R[3] * a[1] + R[6] * a[2], R[1] * a[0] + R[4] * a[1] + R[7] * a[2], R[2] * a[0] + R[5] * a[1] + R[8] * a[2]]; }
  pt(a) { const g = this.dir([a[0] - this.com[0], a[1] - this.com[1], a[2] - this.com[2]]); return [g[0] + this.p[0], g[1] + this.p[1], g[2] + this.p[2]]; }
  place(x, z, yaw) { // dört tekerin bastığı yüzeye paralel yerleştir
    const P = this.P, W = this.env.world, T = W.terrain, s = Math.sin(yaw), c = Math.cos(yaw);
    this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.steer = this.yr = this.ds = this.sz = this.smu = 0; this.broken = false; this.fresh = true; this.ready = false;
    const at = (a, b) => { const lx = a * P.track / 2, lz = b * P.wb / 2, X = x + lx * c + lz * s, Z = z - lx * s + lz * c; let h = T.height(X, Z); for (const o of W.near(X, Z, h, 0.5)) { if (o.ob.type === 'agac') continue; let lo = h, hi = h + 6; const inside = y => { for (let i = 0; i < o.pl.length; i += 4) if (o.pl[i] * X + o.pl[i + 1] * y + o.pl[i + 2] * Z > o.pl[i + 3]) return false; return true; }; for (let y = hi; y > lo; y -= 0.05) if (inside(y)) { h = y; break; } } return h; };
    const H = [at(1, 1), at(-1, 1), at(1, -1), at(-1, -1)], pit = Math.atan((H[0] + H[1] - H[2] - H[3]) / 2 / P.wb), rol = Math.atan((H[0] + H[2] - H[1] - H[3]) / 2 / P.track);
    const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    this.q = mul(mul([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], [Math.sin(-pit / 2), 0, 0, Math.cos(pit / 2)]), [0, 0, Math.sin(rol / 2), Math.cos(rol / 2)]); this.mat();
    const m = (H[0] + H[1] + H[2] + H[3]) / 4; let e = 0; H.forEach((h, i) => e = Math.max(e, h - m - (i < 2 ? 1 : -1) * Math.tan(pit) * P.wb / 2 - (i % 2 ? -1 : 1) * Math.tan(rol) * P.track / 2));
    this.p = [0, 0, 0]; const u = this.up(), d = P.R + Math.max(P.f.lift, P.r.lift) / 1000 + 0.02, r = this.pt([0, 0, 0]); this.p = [x + u[0] * d - r[0], m + e + u[1] * d - r[1], z + u[2] * d - r[2]];
    this.stall = false; this.dolu = this.suT = 0; this.lifts = this.ax.map(a => a.lift); for (const w of this.wh) { w.su = 0; w.s = -(w.front ? P.f : P.r).lift / 1000; w.vs = w.om = w.dx = w.dy = w.sink = w.N = w.sc = 0; w.kp = 1; w.tT = w.bT = w.dT = 20; w.prev.fill(0); } this.limPhase = -1; this.beats = 0; this.we = 90; this.boost = 0; this.gear = this.gOld = 1; this.shiftT = this.lock = this.hold = 0;
  }
  carve() { // kare başına bir kez: tekerlerin geçtiği yeri zemine işle
    const T = this.env.world.terrain, P = this.P;
    for (const w of this.wh) {
      const h = w.hub, f = this.dir([Math.sin(w.st || 0), 0, Math.cos(w.st || 0)]), last = w.lastC; w.lastC = null; if (!w.on || h[1] - T.height(h[0], h[2]) > P.R + 0.02) continue; w.lastC = [...h, w.sink];
      const S = this.env.S[w.surf], L = last && Math.hypot(h[0] - last[0], h[2] - last[2]) < 2 ? last : w.lastC, d = Math.hypot(h[0] - L[0], h[2] - L[2]), n = Math.max(1, Math.ceil(d / (P.R * 0.35))); if (last && d < 0.004 && Math.abs(w.sink - last[3]) < 0.001) { w.lastC = last; continue; }
      const mark = Math.min(255, (w.surf === 6 || w.surf === 5 ? 0 : w.surf === 7 ? (w.sv > 2 ? 170 : 0) : 120 + Math.min(100, w.sv * 25)));
      for (let i = 1; i <= n; i++) { const t = i / n, m = k => L[k] + (w.lastC[k] - L[k]) * t; T.carve(m(0), m(1), m(2), f[0], f[2], P.R, P.W, m(3), S.soft > 0.003, mark); }
    }
  }
  // o hızda tekerin dönebileceği en büyük açı (radyan)
  steerLim() { const P = this.P; return P.steerMax * Math.PI / 180 * (1 - P.steerSp * clamp((Math.abs(this.speed()) - 4) / 28, 0, 1)); }
  // Tuşa basılmıyorken sürücünün düzeltmesi: tekeri aracın gerçekten gittiği yöne çevirir, savrulmayı hafifçe söndürür.
  // Açı radyan hesaplanır, yoksa azami direksiyon açısı büyüdükçe düzeltme sertleşir ve araç sağa sola sallanır.
  steady() {
    const u = this.speed(); if (Math.abs(u) < 2) return 0; const f = this.inv(this.v), slip = u > 0 ? Math.atan2(f[0], f[2]) : 0;
    return clamp((slip - 0.5 * dot(this.w, this.up()) * Math.sign(u)) * clamp((Math.abs(u) - 2) / 4, 0, 1), -0.6, 0.6) / Math.max(0.05, this.steerLim());
  }
  // Asfalt direksiyon desteği: tuşu sürücü eli gibi direksiyona çevirir. Gaza, frene ve araca gelen kuvvetlere karışmaz.
  // Yalnız asfalt ve kayada çalışır; toprak, çim, kum, çamur ve karda direksiyon hamdır, kaydırmak ve toplamak sürücüye kalır.
  // Kısa dokunuş küçük düzeltmedir. Basılı tutuldukça ön lastik en çok tuttuğu kayma açısına (yaklaşık 11°) gider, onu aşıp boşa kaymaz.
  // s: istenen direksiyon (-1..1). el: direksiyonu oyuncu tutuyor (kendi düzeltmesi değil)
  suz(s, dt = 1 / 60, el = true) {
    const P = this.P, u = this.speed(); let n = 0, sert = 0, mu = 0;
    for (const w of this.wh) if (w.on) { n++; if (w.surf === 7 || w.surf === 6) { sert++; mu += this.env.S[w.surf].mu * (1 - 0.75 * (w.aqua || 0)); } }
    // zemin değişince pay yavaşça geçer, tutunma son ölçülen değerde kalır. Havada ikisi de korunur
    if (n) this.sz = (this.sz || 0) + (sert / n - (this.sz || 0)) * (1 - Math.exp(-dt / 0.15)); if (sert) this.smu = mu / sert;
    const k = clamp((u - 5) / 6, 0, 1) * (this.sz || 0); if (k < 0.01 || !this.smu || this.in.hb > 0.05) { this.yr = this.ds = 0; return s; }
    s = clamp(s, -1, 1); if (el) s = clamp(s + (Math.tanh(2.2 * s) / 0.9757 - s) * k, -1, 1);
    const f = this.inv(this.v), r = dot(this.w, this.up()), lim = Math.max(0.05, this.steerLim()), G = this.env.g * clamp(this.smu * P.mu * (this.env.grip ?? 1) * Math.pow(this.M * this.env.g / 20000, -P.lsens) * (1.09 - 0.15 * P.tread), 0.05, 1.2);
    const on = Math.atan2(f[0] + r * (P.wb / 2 - this.com[2]), u), arka = Math.atan2(f[0] - r * (P.wb / 2 + this.com[2]), u) - this.steer * P.steerR; // aksların gittiği yön
    this.ds = el && Math.abs(s) > 0.05 && s * (this.ds || 0) >= 0 ? Math.sign(s) * Math.min(2, Math.abs(this.ds || 0) + dt) : 0;
    // çek: ön teker çekiyorsa gazla burun dışarı kayar, uzun basışta daha çok açı ve arka kayması verilir. Arkadan itişte arkayı gaz açar, gerekmez
    const t = Math.abs(this.ds), cek = P.steerR ? 0 : clamp(2 * P.split, 0, 1);
    const B = clamp((t - 0.25) / 0.45, 0, 1) * (1 - clamp((-Math.sign(s) * arka - 0.07 - 0.15 * cek * clamp((t - 0.8) / 0.6, 0, 1)) / 0.08, 0, 1)); // arka açıldıkça fazlası geri alınır
    const hed = s * Math.min((0.78 + (0.27 + 0.3 * cek) * B) * G / u, u * Math.tan(lim) / P.wb); this.yr = (this.yr || 0) + (hed - (this.yr || 0)) * (1 - Math.exp(-dt / (P.steerR ? 0.11 : 0.1)));
    const d = on + (0.11 + (0.08 + 0.06 * cek) * B) * clamp(this.yr * u / G + 1.1 * (this.yr - r) * Math.min(1, u / 15), -1, 1);
    return clamp(s + (d / lim - s) * k, -1, 1);
  }
  // el freni kolu (0-1) çekilirken zaman alır, bırakınca hemen iner
  hbKol(dt) { const h = clamp(this.in.hb, 0, 1), k = this.hbL ?? h; return this.hbL = h > k ? Math.min(h, k + dt / Math.max(0.05, this.P.hbS)) : Math.max(h, k - dt / 0.1); }
  // teker başına tork, 1× güçte ağırlığın yaklaşık yarısı kadar tutma kuvveti: kuru zeminde yaklaşık %50 eğim
  hbGuc() { const k = clamp(((this.hbL || 0) - 0.12) / 0.88, 0, 1); return k * (0.35 + 0.65 * k) * this.P.hbG * this.M * 9.81 * 0.5 * this.P.R / 2; }
  speed() { const f = this.dir([0, 0, 1]); return dot(this.v, f); }
  up() { return this.dir([0, 1, 0]); }

  tyre(w, dt) { // teker-zemin teması; kuvveti w.F içine yazar
    const P = this.P, A = this.ax[w.front ? 0 : 1], W = this.env.world, T = W.terrain, up = this.up();
    const ax = w.a, h = w.hub, f = norm(cross(ax, up)), u = cross(f, ax); // f ileri, u teker düzleminde yukarı
    let near = this.near; const parts = w.parts || (w.parts = []); parts.length = 0;
    const rr = Math.hypot(P.R, P.W / 2) + 0.02;
    for (const q of near) { const dx = q.cx - h[0], dy = q.cy - h[1], dz = q.cz - h[2], r = q.rad + rr; if (dx * dx + dy * dy + dz * dz < r * r) parts.push(q); }
    const S = this.env.S[T.surf(h[0], h[2])]; w.surf = T.surf(h[0], h[2]);
    // batma: temas basıncı + yük + patinaj
    if (S.soft) {
      const kPa = (this.wh[w.i].front ? P.f.psi : P.r.psi) * PSI + 25, load = Math.sqrt(clamp(w.N / 5000, 0, 3)), width = Math.sqrt(0.28 / P.W);
      let tgt = Math.min(P.R * 0.55, S.soft * Math.pow(kPa / 100, 1.15) * load * width * (1 + 0.9 * Math.min(1, Math.abs(w.slip) / 6)));
      const old = Math.min(T.rutAt(h[0], h[2]), P.R * 0.55); if (old > tgt) tgt = old; // eski izin içindeyse iz kadar alçakta
      w.sink += (tgt - w.sink) * Math.min(1, dt * (0.8 + Math.hypot(this.v[0], this.v[2]) * 2));
    } else w.sink *= 1 - Math.min(1, dt * 8);
    const hv = w.hv, spd = Math.hypot(hv[0], hv[1], hv[2]), rate = (2.2 * spd + 1.2) * dt;
    let sc = 0, ss = 0, sd = 0, off = 0, nlN = 0, nlD = 0, mu = 0, rrS = 0, dTer = 0, maxD = 0, best = null, bestD = 0; const tn = this._tn || (this._tn = [0, 0, 0]);
    let hm = -1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) hm = Math.max(hm, T.height(h[0] + i * P.R, h[2] + j * P.R));
    const ter = h[1] - rr < hm;
    if (ter || parts.length) for (let s = 0; s < NS; s++) {
      const o = ((s + 0.5) / NS - 0.5) * P.W, ox = h[0] + ax[0] * o, oy = h[1] + ax[1] * o, oz = h[2] + ax[2] * o;
      const R = P.R * (s === 0 || s === NS - 1 ? 0.992 : 1);
      const g0 = ter ? oy - T.height(ox, oz) + w.sink : 1;
      // engellerin dilime göre ön hesapları
      const pre = []; for (const q of parts) { const pl = q.pl, n = pl.length / 4, D = q._d || (q._d = new Float64Array(n * 3)); let inside = true; for (let k = 0; k < n; k++) { const a = pl[k * 4], b = pl[k * 4 + 1], c = pl[k * 4 + 2], d0 = a * ox + b * oy + c * oz - pl[k * 4 + 3]; if (d0 > 0) inside = false; D[k * 3] = d0; D[k * 3 + 1] = a * f[0] + b * f[1] + c * f[2]; D[k * 3 + 2] = a * u[0] + b * u[1] + c * u[2]; } if (!inside) pre.push(q); }
      let sTer = 0, tx = 0, tz = 0, tb = 0;
      for (let r = 0; r < NR; r++) {
        const c = RC[r], sn = RS[r]; let t = R, hit = null, hk = 0;
        if (ter) {
          const dx = c * f[0] + sn * u[0], dy = c * f[1] + sn * u[1], dz = c * f[2] + sn * u[2];
          if (dy < 0.35) {
            const g1 = oy + dy * R - T.height(ox + dx * R, oz + dz * R) + w.sink;
            if (g1 < 0) { if (g0 <= 0.02) t = Math.min(t, 0.3 * R); else { let a = R * g0 / (g0 - g1); const g = oy + dy * a - T.height(ox + dx * a, oz + dz * a) + w.sink; a = g > 0 ? a + (R - a) * g / (g - g1) : a * g0 / (g0 - g); t = a; } if (R - t > tb) { tb = R - t; tx = ox + dx * t; tz = oz + dz * t; } }
          }
        }
        for (const q of pre) {
          const D = q._d, n = D.length / 3; let t0 = 0, t1 = t, k0 = -1, ok = true;
          for (let k = 0; k < n; k++) { const d0 = D[k * 3], dn = c * D[k * 3 + 1] + sn * D[k * 3 + 2]; if (dn < -1e-9) { const tt = -d0 / dn; if (tt > t0) { t0 = tt; k0 = k; } } else if (dn > 1e-9) { const tt = -d0 / dn; if (tt < t1) t1 = tt; } else if (d0 > 0) { ok = false; break; } if (t0 >= t1) { ok = false; break; } }
          if (ok && k0 >= 0 && t0 < t) { t = t0; hit = q; hk = k0; }
        }
        const id = s * NR + r; let d = R - t; if (d > w.prev[id] + rate) d = w.prev[id] + rate; w.prev[id] = d;
        if (d <= 0) continue;
        sc += d * c; ss += d * sn; sd += d; off += d * o; if (d > maxD) maxD = d;
        if (hit) { const a = hit.pl[hk * 4], b = hit.pl[hk * 4 + 1], cc = hit.pl[hk * 4 + 2], la = a * ax[0] + b * ax[1] + cc * ax[2]; nlN += d * la; nlD += d * Math.sqrt(Math.max(0.05, 1 - la * la)); mu += d * hit.mat.mu; rrS += d * hit.mat.rr; if (d > bestD) { bestD = d; best = hit; } }
        else { sTer += d; mu += d * S.mu; rrS += d * S.rr; dTer += d; if (d > bestD) { bestD = d; best = null; } }
      }
      if (sTer > 0) { T.normal(tx, tz, tn); const la = tn[0] * ax[0] + tn[1] * ax[1] + tn[2] * ax[2]; nlN += sTer * la; nlD += sTer * Math.sqrt(Math.max(0.05, 1 - la * la)); }
    }
    else w.prev.fill(0);
    const F = w.F; F[0] = F[1] = F[2] = 0; w.N = 0; w.on = false; w.defl = maxD; w.Fl = [0, 0, 0];
    const mg = Math.hypot(sc, ss);
    if (mg > 1e-6) {
      const rx = -sc / mg, ry = -ss / mg, nl = clamp(nlN / nlD, -1.2, 1.2), il = 1 / Math.sqrt(1 + nl * nl); off /= sd; mu /= sd; rrS /= sd;
      const e = [0, 1, 2].map(i => rx * f[i] + ry * u[i]), n = [0, 1, 2].map(i => (e[i] + ax[i] * nl) * il);
      const Re = P.R - Math.min(maxD, P.R * 0.5) * 0.8, c = [0, 1, 2].map(i => h[i] + ax[i] * off - e[i] * Re);
      const sv = W.surfVel(best, c[0], c[1], c[2], this._sv || (this._sv = [0, 0, 0]));
      const lv = this.velAt(c), vn = dot(hv, n) - dot(sv, n); // teker merkezinin temas normali boyunca hızı
      let N = A.K * w.kp * mg; if (maxD > A.side * 0.9) N += 700000 * (maxD - A.side * 0.9);
      w.bot = maxD > A.side * 0.9 ? 1 : w.bot * 0.99;
      N = clamp(N - A.ct * vn * Math.min(1, N / 800), 0, Math.max(60000, this.M * 40)); w.N = N; w.on = N > 1;
      if (N > 1) {
        const lon = norm(cross(ax, n)), lat = cross(n, lon), vr = up; // vr: süspansiyon hızı
        const vc = [0, 1, 2].map(i => lv[i] + vr[i] * w.vs - sv[i]);
        const vx = dot(vc, lon), vy = dot(vc, lat), roll = w.om * Re, sx = vx - roll; w.slip = -sx;
        const slipV = Math.hypot(sx, vy), psi = w.front ? P.f.psi : P.r.psi;
        const hard = 1 - Math.min(1, S.soft * 40), low = clamp((26 - psi) / 22, -0.8, 1);
        mu *= P.mu * this.env.grip * Math.pow(Math.max(N, 300) / 5000, -P.lsens) * (1 + (P.tread - 0.6) * (0.45 - 0.6 * hard)) * this.heatMu(w) * (1 + low * (0.1 + 0.1 * (1 - hard) + (best ? 0.08 : 0)));
        // su yastığı: ıslak sert zeminde hız, basıncın taşıyabildiğini geçince lastik suyun üstüne çıkar
        if (this.env.wet > 0 && hard > 0.7 && !best) { const vh = 4.64 * Math.sqrt(psi) * (0.8 + 0.35 * P.tread), a = clamp((Math.abs(vx - sx) - vh * 0.8) / (vh * 0.5), 0, 1); mu *= 1 - 0.75 * this.env.wet * a; w.aqua = a * this.env.wet; } else w.aqua = 0;
        const mk = mu * (0.8 + 0.2 * Math.exp(-slipV / 3.5)), Fm = mk * N; w.mu = mu;
        // fırça modeli: temas izinin elastik kayması. Dururken yay gibi tutar, araç yokuşta kaymaz.
        const rel = Math.min(0.9, Math.abs(roll) / A.sig * dt); w.dx += sx * dt - w.dx * rel; w.dy += vy * dt - w.dy * rel;
        const rolling = Math.min(1, Math.abs(roll) / 2), cd = 0.5 * Math.sqrt(A.kt * P.mUns) + (1 - rolling) * Math.min(0.35 * Math.sqrt(A.kt * this.M), 140 * P.mUns), // dönmeyen lastikte gövdeyi yanak ve takoz sürtünmesi durdurur
           gam = clamp(nl * il, -0.35, 0.35); // kamber itişi: yatık teker yattığı yana çeker
        let ex = A.kt * w.dx + cd * sx, ey = A.kt * w.dy + cd * vy + 0.9 * N * gam * rolling, el = Math.hypot(ex, ey) || 1e-9;
        const lim = (1 + 2 * rolling) * Fm, kk = A.kt * Math.hypot(w.dx, w.dy); if (kk > lim) { w.dx *= lim / kk; w.dy *= lim / kk; }
        // kilitli teker kayarken yalnızca tutabildiği kadar esner; fazlası durunca aracı geri fırlatırdı
        const g = (rolling * Fm * brush(el / Fm) + (1 - rolling) * Math.min(el, Fm)) / el; const Fx = -ex * g, Fy = -ey * g; w.Fx = Fx; w.Fy = Fy; w.use = Math.hypot(Fx, Fy) / Fm;
        // yumuşak zeminde önündeki toprağı itme direnci
        const sr = 0.95 * Math.sqrt(w.sink * dTer / sd / (2 * P.R)), vh = Math.hypot(vx, 0.25), Fr = -sr * N * vx / vh;
        for (let i = 0; i < 3; i++) F[i] = n[i] * N + lon[i] * (Fx + Fr) + lat[i] * Fy;
        w.rr = N * P.R * rrS * Math.pow(28 / psi, 0.5) + 1; w.Fr = Fr; w.lat = lat; w.n = n; w.lon = lon; w.c = c; w.Mc = -Fx * Re; w.Lat = Fy; w.Lon = Fx + Fr;
        // kendini doğrultma momenti: yan kuvvet temas izinin arkasında doğar, tutunma bitince kaybolur
        const tr = Math.sqrt(2 * Re * maxD) / 3 * Math.max(0, 1 - w.use) * rolling * Math.sign(roll), Mz = -tr * Fy; for (let i = 0; i < 3; i++) this.To[i] += n[i] * Mz;
        w.Mk = Mz - Fy * Re * Math.tan(P.caster * Math.PI / 180) * rolling - w.side * P.scrub * w.Lon;
        w.hot = Math.max(0, -Fx * sx - Fy * vy) * 0.5 + w.rr * Math.abs(w.om) * 0.6;
        w.sv = slipV; W.push(best, -F[0], -F[1], -F[2], c[0], c[1], c[2]);
      }
    } else { w.dx *= 0.98; w.dy *= 0.98; w.rr = 1; w.Mc = 0; w.slip = 0; w.sv = 0; w.use = 0; w.Lat = w.Lon = 0; }
    if (!w.on) { w.Mk = w.hot = w.aqua = 0; w.rr = 1; w.Mc = 0; w.Lat = w.Lon = 0; w.sv = 0; w.use = 0; }
    // yanaktan çarpma (duvar, kaya kenarı)
    for (const q of parts) for (const sd2 of [-1, 1]) for (let r = 0; r < 8; r++) {
      const cr = Math.cos(r * Math.PI / 4) * P.R * 0.72, sr = Math.sin(r * Math.PI / 4) * P.R * 0.72, o = sd2 * P.W / 2;
      const x = h[0] + ax[0] * o + f[0] * cr + u[0] * sr, y = h[1] + ax[1] * o + f[1] * cr + u[1] * sr, z = h[2] + ax[2] * o + f[2] * cr + u[2] * sr;
      const pl = q.pl; let m = -1e9, mk = 0; for (let k = 0; k < pl.length; k += 4) { const d = pl[k] * x + pl[k + 1] * y + pl[k + 2] * z - pl[k + 3]; if (d > m) { m = d; mk = k; if (d > 0) break; } }
      if (m >= 0) continue; const nx = pl[mk], ny = pl[mk + 1], nz = pl[mk + 2]; if (Math.abs(nx * ax[0] + ny * ax[1] + nz * ax[2]) < 0.6) continue;
      const v = this.velAt([x, y, z]), vn = v[0] * nx + v[1] * ny + v[2] * nz, N = Math.max(0, Math.min(30000, 90000 * Math.min(0.2, -m)) - 1500 * vn);
      this.addF([nx * N, ny * N, nz * N], [x, y, z]); W.push(q, -nx * N, -ny * N, -nz * N, x, y, z);
    }
  }
  heatMu(w) { return this.env.therm ? clamp(1.04 - 0.07 * ((w.tT - 75) / 55) ** 2, 0.72, 1.04) : 1; }
  heat(dt) { // lastik, fren ve amortisör sıcaklıkları (°C)
    const P = this.P, V = Math.hypot(...this.v), amb = 20; if (!this.env.therm) { for (const w of this.wh) { w.tT = w.bT = w.dT = amb; w.kp = 1; } return; }
    const Ct = 180 * P.mUns, Cb = 1.2 * P.brake * 1.0, wetC = 1 + 3 * this.env.wet;
    for (const w of this.wh) {
      w.tT += ((w.hot || 0) - (8 + 3.2 * V) * Math.sqrt(P.mUns / 42) * wetC * (w.tT - amb)) / Ct * dt; w.tT = Math.min(w.tT, 260);
      w.bT += ((w.Pb || 0) - (8 + 1.3 * V) * (P.brake / 2400) * wetC * (w.bT - amb)) / Cb * dt; w.bT = Math.min(w.bT, 900);
      w.dT += (Math.abs((w.Fd || 0) * w.vs) - (7 + 1.4 * V) * (w.dT - amb)) / 2600 * dt; w.dT = Math.min(w.dT, 220);
      const psi = w.front ? P.f.psi : P.r.psi, hot = Math.max(1, (psi + 14.7) * (w.tT + 273) / 293 - 14.7); w.kp = (14 + 5.8 * hot) / (14 + 5.8 * psi); // ısınan hava basıncı yükseltir
    }
  }
  velAt(p) { const r0 = p[0] - this.p[0], r1 = p[1] - this.p[1], r2 = p[2] - this.p[2], w = this.w, v = this.v; return [v[0] + w[1] * r2 - w[2] * r1, v[1] + w[2] * r0 - w[0] * r2, v[2] + w[0] * r1 - w[1] * r0]; }
  addF(F, p) { const f = this.Fo, t = this.To, a = p[0] - this.p[0], b = p[1] - this.p[1], c = p[2] - this.p[2]; f[0] += F[0]; f[1] += F[1]; f[2] += F[2]; t[0] += b * F[2] - c * F[1]; t[1] += c * F[0] - a * F[2]; t[2] += a * F[1] - b * F[0]; }

  hull() { // gövde ve diferansiyel çarpmaları
    const W = this.env.world, T = W.terrain, M = this.M; let hits = 0; const n = [0, 0, 0];
    const test = (p, k, at) => {
      let d = p[1] - T.height(p[0], p[2]), m = -1, part = null, mu = 0.55;
      if (d < 0) { T.normal(p[0], p[2], n); m = -d * n[1]; mu = 0.35 + SURF_[T.surf(p[0], p[2])].mu * 0.25; }
      for (const q of this.near) { const dx = q.cx - p[0], dy = q.cy - p[1], dz = q.cz - p[2]; if (dx * dx + dy * dy + dz * dz > q.rad * q.rad) continue; const pl = q.pl; let b = -1e9, bk = 0; for (let i = 0; i < pl.length; i += 4) { const e = pl[i] * p[0] + pl[i + 1] * p[1] + pl[i + 2] * p[2] - pl[i + 3]; if (e > b) { b = e; bk = i; if (e > 0) break; } } if (b < 0 && -b > m) { m = -b; n[0] = pl[bk]; n[1] = pl[bk + 1]; n[2] = pl[bk + 2]; part = q; mu = 0.45; } }
      if (m <= 0) return null;
      const v = this.velAt(p), sv = W.surfVel(part, p[0], p[1], p[2], this._sv || (this._sv = [0, 0, 0])); v[0] -= sv[0]; v[1] -= sv[1]; v[2] -= sv[2];
      const vn = dot(v, n); if (vn < -2.2 && at && this.dent) this.dent(at, this.inv(n), -vn, part ? 0.95 : 0.8 - 8 * Math.max(0, SURF_[T.surf(p[0], p[2])].soft)); const N = clamp(k * Math.min(m, 0.25) - M * 3.2 * vn, 0, M * 60); if (!N) return null; const tx = v[0] - n[0] * vn, ty = v[1] - n[1] * vn, tz = v[2] - n[2] * vn, g = mu * N / Math.max(0.12, Math.hypot(tx, ty, tz));
      const F = [n[0] * N - tx * g, n[1] * N - ty * g, n[2] * N - tz * g]; this.addF(F, p); W.push(part, -F[0], -F[1], -F[2], p[0], p[1], p[2]); hits += N; return F;
    };
    const lowTop = this.p[1] - this.reach; let tm = -1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) tm = Math.max(tm, T.height(this.p[0] + i * 2, this.p[2] + j * 2));
    if (this.near.length || lowTop < tm) for (const a of this.pts) test(this.pt(a), M * 90, a);
    for (const e of [0, 1]) if ((e ? this.P.r : this.P.f).type) {
      const L = this.wh[e * 2], Rr = this.wh[e * 2 + 1], z = (e ? -1 : 1) * this.P.wb / 2;
      for (const x of [0, 0.3, -0.3]) { const s = (L.s + Rr.s) / 2 + (L.s - Rr.s) * x / 2, F = test(this.pt([x * this.P.track, s - (x ? 0.06 : 0.15), z]), M * 90); if (F) { const u = dot(F, this.up()); L.Qx += u * (0.5 + x); Rr.Qx += u * (0.5 - x); } }
    }
    this.hits = hits;
  }

  // su: batan hacim kadar kaldırır, hızın karesiyle direnir. Kabin yavaşça su alır, hava girişi batarsa motor susar
  water(dt) {
    const W = this.env.world; let near = false; for (const q of W.sular) { const dx = this.p[0] - q.x, dz = this.p[2] - q.z, r = q.r + this.reach; if (dx * dx + dz * dz < r * r && this.p[1] - this.reach < q.y) near = true; }
    const P = this.P, B = this.body, zr = this.zr, len = this.zf - zr, uy = this.up()[1]; let wet = 0, air = true;
    if (near) {
      const A = B.w * len / 15, H = Math.max(0.2, B.hood - B.belly), kal = 9810 * A * 0.34 * (1 - 0.85 * this.dolu), f = this.dir([0, 0, 1]), l = this.dir([1, 0, 0]), top = this.M * 3;
      for (let i = -1; i <= 1; i++) for (let j = 0; j < 5; j++) {
        const x = i * B.w / 3, z = zr + len * (j + 0.5) / 5, a = this.pt([x, B.belly, z]), y = W.su(a[0], a[2]); if (y === null) continue; const b = this.pt([x, B.hood, z]), p = a[1] < b[1] ? a : b, d = clamp(y - p[1], 0, H * Math.max(0.3, Math.abs(uy))); if (d <= 0) continue;
        wet += d / H / 15; p[1] += d / 2; const v = this.velAt(p), vf = dot(v, f), vl = dot(v, l), Ff = -clamp(500 * 0.9 * B.w * d / 15 * vf * Math.abs(vf) + 60 * d * vf, -top, top), Fl = -clamp(500 * 1.1 * len * d / 15 * vl * Math.abs(vl) + 90 * d * vl, -top, top);
        this.addF([f[0] * Ff + l[0] * Fl, kal * d + f[1] * Ff + l[1] * Fl - clamp(600 * A * v[1] * Math.abs(v[1]) + 900 * A * v[1], -top, top), f[2] * Ff + l[2] * Fl], p);
      }
      for (const w of this.wh) {
        const h = w.hub, y = W.su(h[0], h[2]), k = w.su = y === null ? 0 : clamp((y - h[1] + P.R) / (2 * P.R), 0, 1); if (!k) continue; const up = 9810 * Math.PI * P.R * P.R * P.W * 0.85 * k, v = w.hv, c = 550 * P.W * 2 * P.R * k * Math.hypot(v[0], v[2]);
        const it = clamp(70 * P.W * P.R * k * w.om * Math.abs(w.om) * P.R * P.R, -1500, 1500); this.addF([-c * v[0] + f[0] * it, up, -c * v[2] + f[2] * it], h); // dönen lastik çark gibi iter
        w.Qx += up * uy; const s = Math.min(1, dt * 1.5 * k); w.tT += (20 - w.tT) * s; w.bT += (20 - w.bT) * s;
      }
      const e = this.pt([B.w * 0.4, P.snork ? B.roof : B.hood - 0.1, this.zf * 0.6]), y = W.su(e[0], e[2]); air = y === null || y < e[1];
    } else for (const w of this.wh) w.su = 0;
    this.dolu = clamp(this.dolu + (wet > 0.05 ? wet * dt / 10 : -dt / 6), 0, 1); this.suda = wet;
    if (!air) { this.suT = Math.max(0, this.suT) + dt; if (this.suT > 0.4) this.stall = true; } else { this.suT = Math.min(0, this.suT) - dt; if (this.stall && this.suT < -1.5 && this.in.thr > 0.1) { this.stall = false; this.we = 90; } }
  }

  // vites isteği; motoru azami devrin çok üstüne çıkaracak küçültmeyi ve hareket halinde ters yönü geri çevirir
  shift(d) {
    const P = this.P, g = clamp(this.gear + d, -1, 5), u = this.speed(); if (g === this.gear) return true; if (g && g * u < -1.5) return false;
    if (g > 0 && d < 0) { const w = Math.abs(this.wh.reduce((a, h) => a + h.om, 0) / 4) * [P.g1, P.g2, P.g3, P.g4, P.g5][g - 1] * P.final * (P.lowOn ? P.low : 1) * 9.549; if (w > P.rpmMax * 1.12) return false; }
    this.gear = g; return true;
  }

  drive(dt) { // motor, kavrama ya da tork konvertörü, vites, diferansiyeller, frenler: ardışık itki çözümü
    const P = this.P, I = this.in, wh = this.wh, GEARS = [P.g1, P.g2, P.g3, P.g4, P.g5], ratio = (this.free || this.stall ? 0 : this.gear > 0 ? GEARS[this.gear - 1] : this.gear < 0 ? -P.gr : 0) * P.final * (P.lowOn ? P.low : 1), Ie = 0.06 + P.tq * 0.0005;
    const rpm = this.we * 9.549, x = rpm / P.rpmMax, idle = 850; this.rpm = rpm; this.shiftT = Math.max(0, this.shiftT - dt);
    const sh = [P.split / 2, P.split / 2, (1 - P.split) / 2, (1 - P.split) / 2], inW = sh.reduce((s, c, i) => s + c * wh[i].om, 0) * ratio, auto = P.autoG;
    // vites değişimi: elle viteste debriyaj açılır, dişli geçer, debriyaj kaydırarak kavrar. Otomatikte tork tam kesilmeden yeni oran devri çeker.
    if (this.gear !== this.gOld) { this.up_ = this.gear > this.gOld; this.shiftT = this.shT = Math.max(0.04, (P.shT ?? 0.3) * (this.gear && this.gOld ? 1 : 0.5)); this.gOld = this.gear; this.lock = 0; }
    const q = this.shiftT > 0 ? 1 - this.shiftT / this.shT : 1, gap = inW - this.we;
    let thr = this.stall ? 0 : I.thr; if (q < 1 && ratio) {
      const blip = gap > 5 && !this.up_ ? clamp(gap / 40, 0, 1) * (0.45 + 0.55 * I.thr) : 0; // küçültürken ara gaz
      if (auto) thr = this.up_ ? thr * (0.25 + 0.75 * Math.abs(2 * q - 1)) : Math.max(thr, blip); else thr = q < 0.12 ? thr * (1 - q / 0.12) : Math.max(blip, thr * clamp((q - 0.7) / 0.3, 0, 1));
    }
     const limit = P.lim === false ? P.rpmMax : Math.min(P.rpmMax, P.cutRPM ?? P.rpmMax), hard = P.hard ?? 0, over = rpm / limit - 1;
    let curve = clamp(0.62 + 1.55 * x - 1.45 * x * x, 0, 1.05);
    if (P.lim !== false) {
      if (!thr || over < -0.045) this.limPhase = -1;
      else if (this.limPhase < 0) { if (over >= 0) { this.limPhase = 0; this.beats++; } }
      else if ((this.limPhase += dt * (P.beat ?? 12)) >= 1) { this.limPhase -= 1; this.beats++; }
      if (this.limPhase >= 0 && this.limPhase < 0.38) thr *= 1 - hard;
      curve *= clamp(1 - over * (limit < P.rpmMax ? 120 : 25), 0, 1);
    } else this.limPhase = -1;
    this.boost += (thr * clamp((rpm - 1200) / 1400, 0, 1) - this.boost) * Math.min(1, dt / (thr > this.boost ? 0.55 : 0.2)); let Te = thr * P.tq * curve * (1 - 0.5 * P.turbo * (1 - this.boost)) - P.tq * (!ratio || q < 0.6 && !auto ? Math.max(0.34, P.ebrake) : P.ebrake) * (0.25 + 0.75 * x) * (1 - thr) * clamp((rpm - idle) / 400, 0, 1); if (this.stall) { Te = -P.tq * 0.5; this.rpm = 0; } else if (rpm < idle) Te += (idle - rpm) * 0.5;
    const we0 = this.we; this.we = Math.max(20, this.we + Te / Ie * dt); this.load = thr * (this.limPhase >= 0 && this.limPhase < 0.38 ? 0.3 : 1); this.drag = q < 1 || !ratio ? 0 : clamp(1 - thr * 4, 0, 1) * clamp((rpm - 1200) / 2500, 0, 1);
    const Iw = wh.map(w => this.ax[w.front ? 0 : 1].Iw);
    for (const w of wh) { w.om += w.Mc / Iw[w.i] * dt; w.T = 0; }
    const imp = (i, J) => { wh[i].om += J / Iw[i]; wh[i].T += J / dt; };
    // sınırlı itkiler toplamı üzerinden (warm accumulator)
    let Jc = 0, Jf = 0, Jr = 0, Jm = 0; const Jb = [0, 0, 0, 0], Jl = [0, 0, 0, 0];
    const mean = (a, b) => (wh[a].om + wh[b].om) / 2, inG = sh.reduce((s, c, i) => s + c * wh[i].om, 0) * ratio, sr = clamp(inG / this.we, -1, 1);
    const K = P.tq * 0.75 / (240 * 240), fwd = this.we > inG, sync = Ie * (this.syn = q < 0.45 ? Math.abs(this.we - inG) : this.syn || 0) / (0.35 * this.shT); let cap = 0;
    if (ratio) if (auto) { // tork konvertörü: devir farkı kadar tork geçirir. Üst viteste sakin sürüşte kilitlenir.
      this.lock = clamp(this.lock + (q === 1 && this.gear > 2 && sr > 0.8 && I.thr < 0.85 ? dt * 1.6 : -dt * 5), 0, 1);
      cap = fwd ? K * this.we * this.we * clamp((rpm - idle - 40) / 350, 0, 1) * Math.min(1, (1 - sr) / 0.14) : P.tq * 0.9 * clamp((inG * 9.549 - idle * 0.9) / 400, 0, 1) * Math.min(1, (inG - this.we) / 12);
      cap += this.lock * P.tq * 2.5; if (q < 1) cap = (this.up_ ? sync * 1.1 + P.tq * 0.35 : cap * 0.4) * clamp(q * 5, 0, 1);
    } else if (q < 1) cap = q < 0.45 ? 0 : (sync + P.tq * 0.8) * clamp((q - 0.45) / 0.35, 0, 1);
    else { // kuru debriyaj: kalkışta kaydırır, araç yürüyünce motoru tekere kilitler
      const r = inG * 9.549; cap = P.tq * 2 * (fwd ? Math.max(clamp((rpm - idle - 80) / (1100 + 1700 * I.thr), 0, 1), clamp((r - 950) / 900, 0, 1)) : clamp((r - 750) / 350, 0, 1)); this.jaw = Math.min(1, (this.jaw ?? 1) + dt * 6);
    }
    const hbK = this.hbKol(dt); if (hbK > 0.25 && P.split < 1) { this.lock = 0; if (!auto) cap *= clamp(1 - (hbK - 0.25) * 4, 0, 1); } // arkası çeken araçta kol çekilince debriyaja da basılır
    if (q < 1) this.jaw = 0.75; if (!auto && q === 1) cap *= this.jaw; const capC = cap * dt;
    const mult = auto && fwd && q === 1 ? 1 + 0.9 * clamp(1 - sr / 0.85, 0, 1) : 1; // konvertör tork çarpımı
    const kInv = 1 / Ie + mult * ratio * ratio * sh.reduce((s, c, i) => s + c * c / Iw[i], 0);
    const lk = l => l >= 0.99 ? 1e9 : l * l * (P.tq * P.final * (P.lowOn ? P.low : 1) * 2.2 + 300) * dt;
    // El freni: kol tel ile yalnızca arka balataları sıkar. İlk %12 boşluk, sonrası telin esnemesiyle artan kuvvet; denge çubuğu iki yana eşit verir, ABS karışmaz.
    // Duran teker kayan tekerden biraz iyi tutar. Orta kilit açıksa fren, aktarma üzerinden önü de tutar.
    const hbT = this.hbGuc();
    const bT = wh.map(w => { let b = I.brk * P.brake * 2 * (w.front ? P.bias : 1 - P.bias) * (1 - 0.6 * clamp((w.bT - 350) / 350, 0, 1)); if (P.abs && w.on && I.brk > 0 && Math.abs(this.speed()) > 1.5 && w.slip * Math.sign(this.speed()) < -Math.max(0.6, 0.22 * Math.abs(this.speed()))) b *= 0.12; if (!w.front) b = Math.max(b, hbT * (1 - 0.5 * clamp((w.bT - 350) / 350, 0, 1)) * (Math.abs(w.om) < 0.3 ? 1.15 : 1)); return b * dt; });
    for (let it = 0; it < 8; it++) {
      if (capC) { const rel = this.we - sh.reduce((s, c, i) => s + c * wh[i].om, 0) * ratio; let J = rel / kInv, n = clamp(Jc + J, -capC, capC); J = n - Jc; Jc = n; this.we -= J / Ie; for (let i = 0; i < 4; i++) if (sh[i]) imp(i, J * ratio * sh[i] * mult); }
      const lock = (a, b, cap, acc) => { let J = (wh[b].om - wh[a].om) / (1 / Iw[a] + 1 / Iw[b]), n = clamp(acc + J, -cap, cap); J = n - acc; imp(a, J); imp(b, -J); return n; };
      if (P.df > 0) Jf = lock(0, 1, lk(P.df), Jf); if (P.dr > 0) Jr = lock(2, 3, lk(P.dr), Jr);
      if (P.dc > 0 && P.split > 0 && P.split < 1) { let J = (mean(2, 3) - mean(0, 1)) / (0.5 / Iw[0] + 0.5 / Iw[2]), cap = lk(P.dc), n = clamp(Jm + J, -cap, cap); J = n - Jm; Jm = n; imp(0, J / 2); imp(1, J / 2); imp(2, -J / 2); imp(3, -J / 2); }
      for (let i = 0; i < 4; i++) { // fren ve yuvarlanma direnci
        const cap = bT[i] + wh[i].rr * dt; let J = -wh[i].om * Iw[i], n = clamp(Jb[i] + J, -cap, cap); J = n - Jb[i]; Jb[i] = n; imp(i, J);
      }
    }
    for (const w of wh) { w.ang += w.om * dt; w.Td = w.T - Jb[w.i] / dt; w.Pb = Math.abs(Jb[w.i] / dt * w.om) * bT[w.i] / (bT[w.i] + w.rr * dt + 1e-9); }
    // motor bloğunun tepkisi ve kardan milinin sabit aksa bindirdiği tork
    const rx = (this.we - we0) * Ie / dt; this.rock = (this.rock || 0) + (clamp(rx, -P.tq * 2, P.tq * 2) - (this.rock || 0)) * Math.min(1, dt * 60);
    this.prop = [0, 2].map(i => Jc / dt * ratio / P.final * mult * (sh[i] + sh[i + 1]));
    // otomatik vites
    if (P.autoG && this.gear > 0 && this.shiftT <= 0) {
      const v = Math.abs(sh.reduce((s, c, i) => s + c * wh[i].om, 0)), rAt = g => v * GEARS[g - 1] * P.final * (P.lowOn ? P.low : 1) * 9.549, slipk = wh.some(w => Math.abs(w.slip) > 3);
      const upR = limit * (0.45 + 0.45 * I.thr), dn = limit * (0.22 + 0.25 * I.thr); this.hold = (this.hold || 0) - dt;
      if (this.hold <= 0) { if (this.gear < 5 && rAt(this.gear) > upR && !slipk) { this.gear++; this.hold = 0.5 + (P.shT ?? 0.3); } else if (this.gear > 1 && rAt(this.gear) < dn && rAt(this.gear - 1) < upR * 0.92) { this.gear--; this.hold = 0.3 + (P.shT ?? 0.3); } }
    }
  }

  step(dt) {
    const P = this.P, g = this.env.g; this.mat(); this.Fo = [0, 0, 0]; this.To = [0, 0, 0];
    const up = this.up(), left = this.dir([1, 0, 0]), fw = this.dir([0, 0, 1]);
    // direksiyon
    const spd = Math.abs(this.speed()), lim = this.steerLim(), tgt = clamp(this.in.steer, -1, 1) * lim, sv = P.steerV * Math.PI / 180 * dt;
    this.steer += clamp(tgt - this.steer, -sv, sv);
    for (const w of this.wh) {
      const a = w.front ? P.f : P.r, o = this.wh[w.i ^ 1], loc = [w.side * P.track / 2, w.s, (w.front ? 1 : -1) * P.wb / 2]; w.hub = this.pt(loc); w.Qx = w.Qc || 0; w.Qc = 0;
      let st = this.steer * (w.front ? 1 : P.steerR); if (Math.abs(st) > 1e-4) { const L = P.wb, cot = 1 / Math.tan(st), ac = Math.atan(1 / (cot - w.side * P.track / 2 / L * P.acker)); st = Math.sign(ac) === Math.sign(st) ? ac : st; }
      st += w.sc - w.side * a.toe * Math.PI / 180;
      const tilt = a.type ? Math.atan2((w.s - o.s) * w.side, P.track) : w.side * w.s * 0.25, cam = tilt + (-w.side * a.camber) * Math.PI / 180 - (w.front ? Math.sin(st) * Math.sin(P.caster * Math.PI / 180) : 0); w.st = st; w.cam = cam;
      const cs = Math.cos(st), sn = Math.sin(st), cc = Math.cos(cam), sc = Math.sin(cam); // aks yönü: x, camber ile yukarı, direksiyonla dönmüş
      w.a = this.dir([cc * cs, sc, -cc * sn]); const v = this.velAt(w.hub); w.hv = [v[0] + up[0] * w.vs, v[1] + up[1] * w.vs, v[2] + up[2] * w.vs];
      this.tyre(w, dt);
    }
    this.hull(); if (this.env.world.sular.length || this.stall) this.water(dt); this.drive(dt); this.heat(dt);
    { const k = this.rock, d = P.lay ? left : fw, s = P.lay ? -1 : 1; for (let i = 0; i < 3; i++) this.To[i] += d[i] * k * s; }
    for (const e of [0, 1]) if (e ? P.r.type : P.f.type) { const q = clamp(this.prop[e], -this.M * 4, this.M * 4) / P.track; this.wh[e * 2].Qx -= q; this.wh[e * 2 + 1].Qx += q; }
    // direksiyon esnemesi: teker üstündeki moment rotları ve lastik takozları büker
    { const k = P.compl / 5730; for (const w of this.wh) if (w.front) w.sc += (clamp((w.Mk || 0) * k, -0.1, 0.1) - w.sc) * Math.min(1, dt * 30); }
    // süspansiyon kuvvetleri
    for (let e = 0; e < 2; e++) {
      const A = this.ax[e], a = e ? P.r : P.f, L = this.wh[e * 2], R = this.wh[e * 2 + 1], LF = this.lifts[e] += clamp(A.lift - this.lifts[e], -0.22 * dt, 0.22 * dt), bL = Math.max(0.03, A.bump + Math.min(0, LF)), h = (L.s + R.s) / 2, d = (L.s - R.s) / 2, vh = (L.vs + R.vs) / 2, vd = (L.vs - R.vs) / 2;
      const rd = a.type ? Math.min(1, A.r + 0.25) : 1; // amortisör yaydan dışarıda durur, yatmayı daha iyi söndürür
      const one = (w, s, v, u) => {
        const x = s + LF, base = P.autoH ? A.W0 : A.k * A.pre; let Fs = Math.max(0, base + A.k * x * (1 + a.prog * Math.max(0, x) / A.bump));
        const fr = a.fric + 0.02 * A.W0, c = u > 0 ? a.cb : a.cr, av = Math.abs(u), kn = 0.4; let Fd = Math.sign(u) * c * ((av < kn ? av : kn + (av - kn) * a.knee) + 0.05 * Math.tanh(av / 0.1)) * (1 - 0.4 * clamp((w.dT - 70) / 130, 0, 1)) + fr * Math.tanh(u / Math.max(0.02, fr * dt * 2 / P.mUns)); // ısınan yağ incelir; yaprak yay sürtünür
        const bs = bL * 0.75, over = x - bs; // yükseltince yolun tamamı yukarı kayar
         let Fb = 0; if (over > 0) { const y = over / (bL * 0.25); Fb = A.bs * over * (0.4 + y * y) + 1500 * Math.max(0, v); } if (x > bL) Fb += 900000 * (x - bL) + 6000 * Math.max(0, v);
        const dr = -A.droop - x; if (dr > -0.02) Fb -= 260000 * (dr + 0.02) - 3000 * Math.min(0, v); // sarkma kayışı
        w.Fs = Fs; w.Fd = Fd; w.lim = x > bL * 0.97 ? 1 : dr > 0 ? -1 : 0; return Fs + Fb;
      };
      const fl = one(L, h + A.r * d, vh + A.r * vd, vh + rd * vd), fr = one(R, h - A.r * d, vh - A.r * vd, vh - rd * vd), arb = A.arb * d * 2 + (L.Fd - R.Fd) * rd / 2, D = (L.Fd + R.Fd) / 2;
      L.S = (fl * (1 + A.r) + fr * (1 - A.r)) / 2 + D + arb; R.S = (fr * (1 + A.r) + fl * (1 - A.r)) / 2 + D - arb;
    }
    // yerçekimi ve hava
    this.Fo[1] -= this.M * g; const rho = 0.6 * P.drag, wd = this.env.wind, va = [this.v[0] - wd[0], this.v[1], this.v[2] - wd[1]], V = Math.hypot(...va), side = dot(va, left) * 1.3; // yandan esen rüzgâr daha geniş yüzeye çarpar
    this.addF([0, 1, 2].map(i => -rho * V * (va[i] + left[i] * side)), this.pt([0, this.body.roof * 0.5, 0.1])); for (let i = 0; i < 3; i++) this.Fo[i] -= up[i] * P.down * spd * spd * 0.5;
    const muv = P.mUns;
    for (const w of this.wh) {
      const a = w.front ? P.f : P.r; w.Q = w.Qx;
      if (w.on) {
        this.addF(w.F, w.c); // temas kuvveti + teker torkunun gövde tepkisi
        w.Q += dot(w.F, up) + w.Lat * w.side * a.rc / (P.track / 2) + w.Lon * (w.front ? 1 : -1) * a.anti * 0.45;
        const m = w.Mc; for (let i = 0; i < 3; i++) this.To[i] -= w.a[i] * m;
      }
      const gy = cross(this.w, w.a), H = this.ax[w.front ? 0 : 1].Iw * w.om; for (let i = 0; i < 3; i++) this.To[i] -= w.a[i] * w.T + gy[i] * H; // dönen tekerin jiroskop etkisi
      const j = w.S - w.Q + muv * g * up[1]; // yukarı yönde teker serbest; gövdeye yalnızca süspansiyon kuvveti geçer
      this.addF([up[0] * j, up[1] * j, up[2] * j], w.hub); w.ground = w.Q;
    }
    // öteleme: gövde dikey yönde yalnızca yaylı kütleyle hızlanır
    const Fu = dot(this.Fo, up), k = Fu * (1 / this.ms - 1 / this.M), acc = [0, 1, 2].map(i => this.Fo[i] / this.M + up[i] * k); // yaylı ağırlık = ms*g
    const T = this.inv(this.To), w = this.inv(this.w), I = this.I, al = [(T[0] - (I[2] - I[1]) * w[1] * w[2]) / I[0], (T[1] - (I[0] - I[2]) * w[2] * w[0]) / I[1], (T[2] - (I[1] - I[0]) * w[0] * w[1]) / I[2]], alW = this.dir(al);
    for (const h of this.wh) {
      const r = [h.hub[0] - this.p[0], h.hub[1] - this.p[1], h.hub[2] - this.p[2]], ct = cross(alW, r), cc = cross(this.w, cross(this.w, r)), ab = dot(acc, up) + dot(ct, up) + dot(cc, up);
      const A = this.ax[h.front ? 0 : 1], c = (h.front ? P.f : P.r)[h.vs > 0 ? 'cb' : 'cr'];
      const as = (h.Q - h.S) / muv - g * up[1] - ab; h.vs += as * dt / (1 + c * dt / muv * 0.5); h.s += h.vs * dt;
      const LF = this.lifts[h.front ? 0 : 1], hi = Math.max(0.03, A.bump + Math.min(0, LF)) - LF + 0.05, lo = -A.droop - LF - 0.06; if (h.s > hi) { h.s = hi; h.vs = Math.min(0, h.vs); } if (h.s < lo) { h.s = lo; h.vs = Math.max(0, h.vs); }
    }
    for (let i = 0; i < 3; i++) { this.v[i] += acc[i] * dt; this.p[i] += this.v[i] * dt; this.w[i] += alW[i] * dt; this.acc[i] = acc[i]; }
    const s = 1 - 0.02 * dt; this.w[0] *= s; this.w[1] *= s; this.w[2] *= s;
    const wl = Math.hypot(...this.w); if (wl > 25) this.w = this.w.map(c => c * 25 / wl);
    const [x, y, z, qw] = this.q, [a, b, c] = this.w, hd = dt / 2; let q = [x + hd * (a * qw + b * z - c * y), y + hd * (b * qw + c * x - a * z), z + hd * (c * qw + a * y - b * x), qw + hd * (-a * x - b * y - c * z)]; const ql = Math.hypot(...q); this.q = q.map(e => e / ql);
    const gl = this.inv([acc[0], acc[1] + g, acc[2]]); for (let i = 0; i < 3; i++) this.gf[i] += (gl[i] / 9.81 - this.gf[i]) * dt * 8;
    if (!isFinite(this.p[0] + this.p[1] + this.q[0] + this.wh[0].s + this.wh[0].om + this.we)) this.broken = true;
  }
}

class Sim {
  constructor(world) { this.world = world; this.g = 9.81; this.grip = 1; this.acc = 0; this.cars = []; this.therm = true; this.weather(0, 0, 0); }
  weather(wet, kmh, deg) { // ıslaklık 0–1, rüzgâr hızı ve estiği yön
    this.wet = wet; const a = deg / 57.2958; this.wind = [Math.sin(a) * kmh / 3.6, Math.cos(a) * kmh / 3.6];
    const mu = [0.68, 0.62, 1.12, 0.8, 0.8, 0.6, 0.62, 0.7], soft = [0.022, 0.018, -0.016, 0.02, 0.006, 0, 0, 0]; // ıslak kum sıkışır, toprak çamurlaşır
    this.S = SURF_.map((s, i) => wet ? { ...s, mu: s.mu * (1 + (mu[i] - 1) * wet), soft: s.soft + soft[i] * wet, rr: s.rr * (1 + 0.3 * wet) } : s);
  }
  advance(sec, max = 60) { this.acc += sec; let n = 0; if (this.acc >= DT) for (const c of this.cars) c.near = this.world.near(c.p[0], c.p[2], c.p[1], c.reach + 1.5 + Math.hypot(...c.v) * 0.05); if (this.acc >= DT) this.romork?.yakin(); while (this.acc >= DT && n < max) { this.world.step(DT); this.collide?.(DT); this.pull?.(DT); if (this.romork) this.tow(DT); for (const c of this.cars) c.step(DT); this.acc -= DT; n++; } if (n >= max) this.acc = 0; return n; }
}
const SURF_ = typeof SURF !== 'undefined' ? SURF : require('./world.js').SURF;
if (typeof module !== 'undefined') module.exports = { Vehicle, Sim, HZ, DT, clamp };
