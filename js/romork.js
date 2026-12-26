// Römork ve üstündeki serbest yük: iki ayrı katı cisim. Römork çeki topuzuna mafsalla bağlıdır, palet kasada yalnızca sürtünme ve kapaklarla durur.
// Römork ekseni: x sol, y yukarı, z ileri; başlangıç noktası dingilin ortası (yüklü duruşta teker göbeği yüksekliği).
'use strict';
{
const N_ = typeof module !== 'undefined', S_ = N_ ? require('./physics.js').Sim : Sim, HZ_ = 600;
const cl = (x, a, b) => x < a ? a : x > b ? b : x, dt3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mulq = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];

class Kati { // com: ağırlık merkezinin yerel konumu
  constructor(M, I, com) { Object.assign(this, { M, I, com, p: [0, 0, 0], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0] }); this.mat(); }
  mat() { const [x, y, z, w] = this.q; this.R = [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]; }
  dir(a) { const R = this.R; return [R[0] * a[0] + R[1] * a[1] + R[2] * a[2], R[3] * a[0] + R[4] * a[1] + R[5] * a[2], R[6] * a[0] + R[7] * a[1] + R[8] * a[2]]; }
  inv(a) { const R = this.R; return [R[0] * a[0] + R[3] * a[1] + R[6] * a[2], R[1] * a[0] + R[4] * a[1] + R[7] * a[2], R[2] * a[0] + R[5] * a[1] + R[8] * a[2]]; }
  pt(a) { const g = this.dir([a[0] - this.com[0], a[1] - this.com[1], a[2] - this.com[2]]); return [g[0] + this.p[0], g[1] + this.p[1], g[2] + this.p[2]]; }
  loc(p) { const g = this.inv([p[0] - this.p[0], p[1] - this.p[1], p[2] - this.p[2]]); return [g[0] + this.com[0], g[1] + this.com[1], g[2] + this.com[2]]; }
  velAt(p) { const a = p[0] - this.p[0], b = p[1] - this.p[1], c = p[2] - this.p[2], w = this.w, v = this.v; return [v[0] + w[1] * c - w[2] * b, v[1] + w[2] * a - w[0] * c, v[2] + w[0] * b - w[1] * a]; }
  koy(o, q) { this.q = q; this.mat(); const c = this.dir(this.com); this.p = [o[0] + c[0], o[1] + c[1], o[2] + c[2]]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; }
  yuru(dt) {
    for (let i = 0; i < 3; i++) this.p[i] += this.v[i] * dt; const wl = Math.hypot(...this.w); if (wl > 20) this.w = this.w.map(c => c * 20 / wl);
    const [x, y, z, s] = this.q, [a, b, c] = this.w, h = dt / 2, q = [x + h * (a * s + b * z - c * y), y + h * (b * s + c * x - a * z), z + h * (c * s + a * y - b * x), s + h * (-a * x - b * y - c * z)], l = Math.hypot(...q); this.q = q.map(e => e / l); this.mat();
  }
}
// J itkisini p noktasında uygula; v araç da olabilir
const itki = (v, J, p, k = 1) => { const r = [p[0] - v.p[0], p[1] - v.p[1], p[2] - v.p[2]], t = v.inv(cr3(r, J)), w = v.dir([t[0] / v.I[0], t[1] / v.I[1], t[2] / v.I[2]]); for (let i = 0; i < 3; i++) { v.v[i] += k * J[i] / v.M; v.w[i] += k * w[i]; } };
const burk = (v, T, k) => { const t = v.inv(T), w = v.dir([t[0] / v.I[0], t[1] / v.I[1], t[2] / v.I[2]]); for (let i = 0; i < 3; i++) v.w[i] += k * w[i]; };
// cismin adım başındaki hızı: aynı adımdaki temaslar birbirinin itkisini görmesin, yoksa karşılıklı itip duran cismi sürükler
const an = c => ({ p: c.p, v: [...c.v], w: [...c.w], velAt: c.velAt });
const kutuI = (m, x, y, z) => [m * (y * y + z * z) / 3, m * (x * x + z * z) / 3, m * (x * x + y * y) / 3]; // yarı boylardan

// dışbükey engelin (x, z) noktasındaki üst yüzü: [yükseklik, düzlem sırası]
const ust = (pl, x, z) => { let u = 1e9, a = -1e9, j = 0; for (let i = 0; i < pl.length; i += 4) { const b = pl[i + 1], r = pl[i + 3] - pl[i] * x - pl[i + 2] * z; if (b > 1e-6) { const h = r / b; if (h < u) { u = h; j = i; } } else if (b < -1e-6) { const h = r / b; if (h > a) a = h; } else if (r < 0) return [-1e9, 0]; } return u > a ? [u, j] : [-1e9, 0]; };

class Romork {
  constructor(sim, v, o = {}) { // o: { bos: yüksüz, kg: yük ağırlığı }
    const P = v.P, k = this.k = cl(P.R / 0.36, 0.92, 1.5), y0 = Romork.oto(P), y = o.kg || y0; this.bos = !!o.bos; this.sim = sim; this.cek = v;
    const D = this.D = { R: 0.31 * k, W: 0.185 * k, bw: 0.68 * k, z0: -1.12 * k, z1: 1.12 * k, dy: 0.19 * k, kh: 0.3 * k, L: 2.2 * k, cy: 0.1 * k, bel: 0.02 * k }; D.iz = 2 * D.bw + D.W + 0.13 * k;
    const m = 110 + P.mass * 0.06; this.g = new Kati(m, kutuI(m, D.bw, 0.3 * k, D.z1 * 1.25), [0, 0.06 * k, 0.12 * k]);
    const b = this.b = [0.4 * k, 0.6 * k, 0.5 * k]; this.y = new Kati(y, kutuI(y, ...b), [0, -0.07 * k, 0]); // yarı boylar; ağır kasalar altta
    this.top = [0, D.R + D.cy - (P.R + P.r.lift / 1000), v.zr - 0.15]; // topuz, aracın kendi ekseninde
    this.w = [1, -1].map(side => ({ side, s: 0, om: 0, ang: 0, dy: 0, N: 0, on: false, hub: [0, 0, 0] })); this.kw = (m + Math.max(y, y0)) * 9.81 / 2 / (0.055 * k); this.cw = 0.75 * Math.sqrt(this.kw * (m + (o.bos ? y0 * 0.3 : y)) / 2);
    this.yn = []; for (const x of [-1, 1]) for (const e of [-1, 0, 1]) for (const z of [-1, 0, 1]) this.yn.push({ a: [x * b[0], e * b[1], z * b[2]], d: [0, 0], z: [0, 0] });
    this.rim = []; for (let i = 0; i <= 6; i++) { const z = D.z0 + (D.z1 - D.z0) * i / 6; this.rim.push([D.bw, D.dy + D.kh, z], [-D.bw, D.dy + D.kh, z]); } for (const x of [-0.5, 0, 0.5]) this.rim.push([x * D.bw, D.dy + D.kh, D.z0], [x * D.bw, D.dy + D.kh, D.z1]);
    this.gn = []; for (const x of [-1, 1]) for (const z of [D.z0, 0, D.z1]) this.gn.push([x * D.bw, D.bel, z], [x * D.bw, D.dy + D.kh, z]); for (const x of [-1, 1]) this.gn.push([x * (D.iz + D.W) / 2, D.R * 0.9, 0]); this.gn.push([0, D.cy - 0.12 * k, D.L - 0.35 * k]); this.on = []; for (const x of [-1, 1]) for (const z of [-1, 1]) this.on.push([x * D.iz / 2, D.R * 0.3, z * D.R * 0.88]); // teker yanakları: yalnız dik engele çarpar
    this.kir = Math.PI / 2 - Math.atan2(D.bw, D.L - D.z1) + 0.02; this.F = 0; this.dustu = false; this.near = []; this.ynear = []; this.koy();
  }
  // römorku aracın arkasına, zemine oturmuş ve yükü ortada koy
  koy() {
    const v = this.cek, D = this.D, T = this.sim.world.terrain, h = v.dir([0, 0, 1]), yaw = Math.atan2(h[0], h[2]), B = v.pt(this.top), s = Math.sin(yaw), c = Math.cos(yaw), X = B[0] - s * D.L, Z = B[2] - c * D.L, e = D.iz / 2;
    const l = T.height(X + c * e, Z - s * e), r = T.height(X - c * e, Z + s * e), y = (l + r) / 2 + D.R, pit = Math.asin(cl((B[1] - y - D.cy) / D.L, -0.5, 0.5)), rol = Math.atan((l - r) / D.iz);
    const q = mulq(mulq([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], [Math.sin(-pit / 2), 0, 0, Math.cos(pit / 2)]), [0, 0, Math.sin(rol / 2), Math.cos(rol / 2)]);
    this.g.koy([0, 0, 0], q); const a = this.g.pt([0, D.cy, D.L]); this.g.koy([B[0] - a[0], B[1] - a[1], B[2] - a[2]], q); this.y.koy(this.g.pt([0, D.dy + this.b[1] + 0.002, 0]), q);
    for (const w of this.w) w.s = w.om = w.dy = 0; for (const n of this.yn) n.d = [0, 0]; this.dustu = false; this.F = 0; this.t = 0; this.yerlesti = true;
  }
  static oto(P) { return Math.max(80, Math.round(P.mass * 0.15 / 10) * 10); }
  // nokta-zemin ve nokta-engel teması
  deg(c, p, near, k, sn, mu, dt) {
    const W = this.sim.world, T = W.terrain, n = this._n || (this._n = [0, 0, 0]); let part = null, d = p[1] - T.height(p[0], p[2]), m = -1; if (d < 0) { T.normal(p[0], p[2], n); m = -d * n[1]; }
    for (const q of near) { const x = q.cx - p[0], y = q.cy - p[1], z = q.cz - p[2]; if (x * x + y * y + z * z > q.rad * q.rad) continue; const pl = q.pl; let b = -1e9, j = 0; for (let i = 0; i < pl.length; i += 4) { const e = pl[i] * p[0] + pl[i + 1] * p[1] + pl[i + 2] * p[2] - pl[i + 3]; if (e > b) { b = e; j = i; if (e > 0) break; } } if (b < 0 && -b > m) { m = -b; n[0] = pl[j]; n[1] = pl[j + 1]; n[2] = pl[j + 2]; part = q; } }
    if (m <= 0) return false; const u = c.velAt(p); if (part) { const h = W.surfVel(part, ...p, this._h ||= [0, 0, 0]); for (let i = 0; i < 3; i++) u[i] -= h[i]; } const vn = dt3(u, n), N = cl(c.M * (k * Math.min(m, 0.25) - sn * vn), 0, c.M * 60), t = [u[0] - n[0] * vn, u[1] - n[1] * vn, u[2] - n[2] * vn], g = mu * N / Math.max(0.12, Math.hypot(...t)); const F = [0, 1, 2].map(i => n[i] * N - t[i] * g); if (part) W.push(part, -F[0], -F[1], -F[2], ...p); itki(c, F.map(x => x * dt), p); return true;
  }
  teker(w, dt) {
    const c = this.g, D = this.D, W = this.sim.world, T = W.terrain, up = c.dir([0, 1, 0]), f = c.dir([0, 0, 1]), a = c.pt([w.side * D.iz / 2, 0, 0]), uy = Math.max(0.2, up[1]); let y = -1e9, tx = 0, part = null, pk = 0; const yk = []; for (const q of this.near) { const x = q.cx - a[0], v = q.cy - a[1], z = q.cz - a[2], r = q.rad + D.R + 0.2; if (x * x + v * v + z * z < r * r) yk.push(q); }
    if (up[1] > 0.2) for (let i = -4; i <= 4; i++) { const t = i / 4.6 * D.R, X = a[0] + f[0] * t, Z = a[2] + f[2] * t, e = Math.sqrt(D.R * D.R - t * t) - f[1] * t, h = T.height(X, Z) + e; if (h > y) { y = h; tx = t; part = null; } for (const q of yk) { const [u, j] = ust(q.pl, X, Z); if (u < a[1] + D.R * 0.3 && u + e > y) { y = u + e; tx = t; part = q; pk = j; } } }
    const s = (y - a[1]) / uy, dr = -0.07 * this.k, st = 0.1 * this.k; w.on = s > dr; const g = Math.max(dr, Math.min(s, st)); w.s += (g - w.s) * Math.min(1, dt * 90); w.hub = c.pt([w.side * D.iz / 2, w.s, 0]); if (!w.on) { w.N = 0; w.dy *= 0.98; w.om *= 1 - 0.3 * dt; w.ang += w.om * dt; return; }
    const p = [a[0] + f[0] * tx, y - D.R * 0.98, a[2] + f[2] * tx], n = [0, 0, 0]; let S = this.sim.S[w.surf = T.surf(p[0], p[2])]; const u = this.g0.velAt(p); if (part) { const pl = part.pl; for (let i = 0; i < 3; i++) n[i] = pl[pk + i]; p[1] = ust(pl, p[0], p[2])[0]; S = part.mat; const h = W.surfVel(part, ...p, this._h ||= [0, 0, 0]); for (let i = 0; i < 3; i++) u[i] -= h[i]; } else { T.normal(p[0], p[2], n); p[1] = T.height(p[0], p[2]); } w.eng = !!part; const vn = dt3(u, n);
    const N = w.N = cl(this.kw * (s + 0.055 * this.k) + (s > st ? this.kw * 14 * (s - st) : 0) - this.cw * vn, 0, (c.M + this.y.M) * 45); if (!N) return;
    const yan = c.dir([1, 0, 0]), o = cr3(yan, n), ol = Math.hypot(...o) || 1, lo = o.map(e => e / ol), la = cr3(n, lo), vx = dt3(u, lo), vy = dt3(u, la), sig = 0.4, kt = 11 * N / sig, mu = S.mu * this.sim.grip * 0.95, Fm = mu * N;
    w.dy += vy * dt - w.dy * Math.min(0.9, Math.abs(vx) / sig * dt); w.dy = cl(w.dy, -2.5 * Fm / kt, 2.5 * Fm / kt); let e = kt * w.dy + 0.4 * Math.sqrt(kt * c.M) * vy; const q = Math.abs(e) / Fm; e = Math.sign(e) * Fm * (q >= 3 ? 1 : q - q * q / 3 + q * q * q / 27);
    const frn = vx > 0.1 ? cl((-this.F - 80) * 0.75, 0, Fm * 0.8) : 0; let x = (S.rr * N * 1.1 + 6 + frn) * cl(vx / 0.06, -1, 1); const h = Math.hypot(e, x); if (h > Fm) { e *= Fm / h; x *= Fm / h; } // itilince kendi freni tutar
    const F = [0, 1, 2].map(i => n[i] * N - la[i] * e - lo[i] * x); if (part) W.push(part, -F[0], -F[1], -F[2], ...p); itki(c, F.map(q => q * dt), p); w.om = vx / D.R; w.ang += w.om * dt; w.sv = Math.abs(vy);
  }
  palet(dt) {
    const C0 = an(this.g), Y0 = an(this.y), c = this.g, y = this.y, D = this.D, b = this.b, m = y.M, k = 700, sn = 13, up = c.dir([0, 1, 0]), L = c.dir([1, 0, 0]), Z = c.dir([0, 0, 1]), et = (F, p) => { const J = [F[0] * dt, F[1] * dt, F[2] * dt]; itki(y, J, p); itki(c, J, p, -1); };
    const e = c.loc(y.p); this.yer = e; const d = [e[0] - c.com[0], 0, 0]; if (Math.hypot(e[0], e[1], e[2]) < 3 * this.k) {
      for (const n of this.yn) { // paletin köşe ve kenarları, kasa tabanına ve kapaklara
        const p = y.pt(n.a), q = c.loc(p), h = D.dy - q[1], ic = Math.abs(q[0]) < D.bw + 0.02 && q[2] > D.z0 - 0.02 && q[2] < D.z1 + 0.02; let u = null; const hiz = () => { if (!u) { const A = Y0.velAt(p), B = C0.velAt(p); u = [A[0] - B[0], A[1] - B[1], A[2] - B[2]]; } return u; };
        if (h > 0 && h < 0.2 && ic) { const r = hiz(), vn = dt3(r, up), N = cl(m * (k * h - sn * vn), 0, m * 60); if (N) { const vx = dt3(r, L), vz = dt3(r, Z), kt = m * 260, ct = m * 7, G = 0.42 * N; n.d[0] += vx * dt; n.d[1] += vz * dt; const kd = kt * Math.hypot(...n.d); if (kd > G) { n.d[0] *= G / kd; n.d[1] *= G / kd; } let fx = kt * n.d[0] + ct * vx, fz = kt * n.d[1] + ct * vz; const l = Math.hypot(fx, fz); if (l > G) { fx *= G / l; fz *= G / l; } et([0, 1, 2].map(i => up[i] * N - L[i] * fx - Z[i] * fz), p); } } else n.d[0] = n.d[1] = 0;
        if (q[1] > D.dy - 0.15 && q[1] < D.dy + D.kh) for (const [j, s, w] of [[0, 1, D.bw], [0, -1, D.bw], [2, 1, D.z1], [2, -1, -D.z0]]) { const g = q[j] * s - w; if (g <= 0 || g > 0.16) continue; const N3 = j ? Z : L, r = hiz(), vn = -s * dt3(r, N3), N = cl(m * (k * g - sn * vn), 0, m * 60); if (N) et(N3.map(i => -s * i * N), p); }
      }
      for (const a of this.rim) { // kapak üst kenarı paletin yan yüzüne
        const p = c.pt(a), q = y.loc(p); let j = -1, g = 1e9; for (let i = 0; i < 3; i++) { const h = b[i] - Math.abs(q[i]); if (h <= 0) { j = -1; break; } if (h < g) { g = h; j = i; } } if (j < 0 || g > 0.2) continue;
        const s = Math.sign(q[j]), n = y.dir([0, 1, 2].map(i => i === j ? -s : 0)), A = Y0.velAt(p), B = C0.velAt(p), vn = dt3([A[0] - B[0], A[1] - B[1], A[2] - B[2]], n), N = cl(m * (k * g - sn * vn), 0, m * 60) * 0.5; if (N) et(n.map(i => i * N), p);
      }
    }
    let yerde = false; if (this.sim.world.terrain.height(y.p[0], y.p[2]) > y.p[1] - Math.hypot(...b) - 0.6 || this.ynear.length) for (const n of this.yn) if (this.deg(y, y.pt(n.a), this.ynear, 500, 11, 0.6, dt)) yerde = true;
    if (yerde || Math.abs(e[0]) > D.bw + 0.1 || e[1] < D.dy || e[2] > D.z1 + 0.15 || e[2] < D.z0 - 0.15 || y.dir([0, 1, 0])[1] < 0.35) this.dustu = true;
  }
  // öteki araçların gövdesine değen noktalar; yük yere düştüyse çeken aracın önüne de çıkar
  arac(dt) {
    const S = this.sim; if (S.bump === false) return; for (const v of [...S.cars, ...(S.ghosts || [])]) {
      if (v.ghost && !v.solid) continue; const B = v.body, uz = c => Math.hypot(v.p[0] - c.p[0], v.p[1] - c.p[1], v.p[2] - c.p[2]) < v.reach + 3 * this.k, h = [B.w / 2, (B.hood - B.belly) / 2, (v.zf - v.zr) / 2], o = [0, (B.hood + B.belly) / 2, (v.zf + v.zr) / 2];
      const vur = (c, p) => { const l = v.inv([p[0] - v.p[0], p[1] - v.p[1], p[2] - v.p[2]]).map((x, i) => x + v.com[i] - o[i]); let j = -1, g = 1e9; for (let i = 0; i < 3; i++) { const e = h[i] - Math.abs(l[i]); if (e <= 0) return; if (e < g) { g = e; j = i; } } const n = v.dir([0, 1, 2].map(i => i === j ? Math.sign(l[j]) || 1 : 0)), a = c.velAt(p), b = v.velAt(p), r = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], m = c.M * v.M / (c.M + v.M), N = cl(m * (260 * Math.min(g, 0.2) - 9 * dt3(r, n)), 0, m * 250); if (!N) return; const J = n.map((x, i) => (x * N - (r[i] - x * dt3(r, n)) * 0.3 * N / Math.max(0.3, Math.hypot(...r))) * dt); itki(c, J, p); if (v.ghost) for (let i = 0; i < 3; i++) v.dv[i] -= J[i] / v.M; else itki(v, J, p, -1); };
      if (v !== this.cek && uz(this.g)) { for (const a of this.gn) vur(this.g, this.g.pt(a)); for (const x of [-1, 1]) for (const e of [0.25, 0.75]) for (const z of [-0.5, 0.5]) vur(this.g, this.g.pt([x * this.D.bw, this.D.dy + this.D.kh * e, z * this.D.z1])); } if (!this.bos && uz(this.y)) for (const n of this.yn) vur(this.y, this.y.pt(n.a));
    }
  }
  // suyun kaldırması ve direnci; koliler hafif olduğundan yük yüzer
  su(dt) {
    const W = this.sim.world, f = (c, L, k) => { for (const a of L) { const p = c.pt(a), y = W.su(p[0], p[2]); if (y === null || y <= p[1]) continue; const d = Math.min(1, (y - p[1]) / 0.4), m = c.M / L.length, u = c.velAt(p); itki(c, [-u[0] * m * 1.6 * d * dt, (9.81 * k * d - u[1] * 2.5 * d) * m * dt, -u[2] * m * 1.6 * d * dt], p); } }; f(this.g, this.gn, 0.45); if (!this.bos) f(this.y, this.yn.map(n => n.a), 1.7);
  }
  mafsal(dt) {
    const v = this.cek, c = this.g, D = this.D, A = v.pt(this.top), B = c.pt([0, D.cy, D.L]), e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]]; if (Math.hypot(...e) > 0.6) { this.kopuk = true; return; } this.top3 = A;
    const col = [0, 1, 2].map(j => { const J = [0, 0, 0]; J[j] = 1; const g = o => { const r = [A[0] - o.p[0], A[1] - o.p[1], A[2] - o.p[2]], t = o.inv(cr3(r, J)), w = o.dir([t[0] / o.I[0], t[1] / o.I[1], t[2] / o.I[2]]), x = cr3(w, r); return [x[0] + J[0] / o.M, x[1] + J[1] / o.M, x[2] + J[2] / o.M]; }, a = g(v), b = g(c); return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; });
    const u = v.velAt(A), w = c.velAt(A), r = [0, 1, 2].map(i => u[i] - w[i] - e[i] * 0.12 / dt), det = dt3(col[0], cr3(col[1], col[2])); if (!(Math.abs(det) > 1e-18)) return;
    const J = [dt3(r, cr3(col[1], col[2])) / det, dt3(col[0], cr3(r, col[2])) / det, dt3(col[0], cr3(col[1], r)) / det]; itki(c, J, A); itki(v, J, A, -1);
    const f = c.dir([0, 0, 1]); this.F += (dt3(J, f) / dt - this.F) * Math.min(1, dt * 8); // artı: araç çekiyor
    const q = v.inv(f), a = this.aci = Math.atan2(q[0], q[2]), U = v.up(), oran = dt3([c.w[0] - v.w[0], c.w[1] - v.w[1], c.w[2] - v.w[2]], U), I = 1 / (1 / v.I[1] + 1 / (c.I[1] + c.M * D.L * D.L)), as = Math.abs(a) - this.kir; let t = -I * 0.25 * oran;
    if (as > 0) t -= Math.sign(a) * Math.max(0, I * (500 * Math.min(as, 0.3) + 22 * oran * Math.sign(a))); const T = U.map(x => x * t * dt); burk(c, T, 1); burk(v, T, -1);
  }
  step(dt) {
    const c = this.g, y = this.y, g = this.sim.g; if (this.kopuk) { this.kopuk = false; this.koy(); } this.t += dt;
    c.v[1] -= g * dt; if (!this.bos) y.v[1] -= g * dt; if (this.sim.world.sular.length) this.su(dt); this.arac(dt); this.g0 = an(c); for (const w of this.w) this.teker(w, dt); for (const a of this.gn) this.deg(c, c.pt(a), this.near, 90, 3.2, 0.5, dt); if (this.near.length) for (const a of this.on) this.deg(c, c.pt(a), this.near, 60, 3.2, 0.5, dt); if (!this.bos) this.palet(dt); this.mafsal(dt); c.yuru(dt); if (this.bos) y.koy(c.pt([0, this.D.dy + this.b[1], 0]), c.q); else y.yuru(dt);
  }
  // yükün devrilmeye yakınlığı: 0 rahat, 1 sınırda
  risk() { if (this.bos) return 0; const u = this.g.inv(this.y.dir([0, 1, 0])), r = this.g.dir([1, 0, 0]), e = Math.abs(r[1]); return Math.max(Math.hypot(u[0], u[2]) / 0.5, e / 0.55, Math.abs(this.yalpa || 0) / 0.66); }
  olc(dt) { const s = this.g.inv(this.y.v), a = this.sv ? [(this.y.v[0] - this.sv[0]) / dt, (this.y.v[1] - this.sv[1]) / dt + 9.81, (this.y.v[2] - this.sv[2]) / dt] : [0, 9.81, 0]; this.sv = [...this.y.v]; const x = dt3(a, this.g.dir([1, 0, 0])) / 9.81; this.yalpa = (this.yalpa || 0) + (cl(x, -1.5, 1.5) - (this.yalpa || 0)) * Math.min(1, dt * 7); }
  yakin() { const W = this.sim.world, f = (c, r) => W.near(c.p[0], c.p[2], c.p[1], r + Math.hypot(...c.v) * 0.05); this.near = f(this.g, 3 * this.k); this.ynear = f(this.y, 1.4 * this.k); }
  bozuk() { return !isFinite(this.g.p[0] + this.y.p[0] + this.g.q[0] + this.y.q[0]); }
  iz() { const T = this.sim.world.terrain, D = this.D, f = this.g.dir([0, 0, 1]), S = this.sim.S; for (const w of this.w) { const h = w.hub, L = w.son; w.son = null; if (!w.on || w.eng || w.surf === undefined) continue; w.son = [...h]; if (!L || !T.carve) continue; const d = Math.hypot(h[0] - L[0], h[2] - L[2]); if (d > 2) continue; if (d < 0.02) { w.son = L; continue; } const n = Math.ceil(d / (D.R * 0.35)); for (let i = 1; i <= n; i++) { const m = j => L[j] + (h[j] - L[j]) * i / n; T.carve(m(0), m(1), m(2), f[0], f[2], D.R, D.W, Math.min(0.02, S[w.surf].soft * 0.4), S[w.surf].soft > 0.003, 110); } } }
}
S_.prototype.tow = function (dt) { this.romork?.step(dt); };
if (N_) module.exports = { Romork }; else window.Romork = Romork;
}
