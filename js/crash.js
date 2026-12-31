// Araç araca çarpışma ve gövde hasarı.
// Her araç iki kutu (alt gövde, kabin) ve dört yuvarlak tekerdir. Kutu-kutu ayırma ekseniyle, teker-kutu en yakın noktayla çözülür.
// Hasar: v.dents = [{p, n, r, d}] (gövde ekseninde yer, itilme yönü, yarıçap, derinlik). Görüntü bu listeden ezilir.
'use strict';
{
const V_ = typeof Vehicle !== 'undefined' ? Vehicle : require('./physics.js').Vehicle, S_ = typeof Sim !== 'undefined' ? Sim : require('./physics.js').Sim;
const dt3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], cl = (x, a, b) => x < a ? a : x > b ? b : x;
const MAXD = 0.3, MAXN = 28;
const GRID = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, -0.5, 0, 0.5, 1]) if (Math.abs(x) === 1 || Math.abs(y) === 1 || Math.abs(z) === 1) GRID.push([x, y, z]);

/* ---------- hasar ---------- */
V_.prototype.dent = function (p, n, vn, k = 1) { // p, n: gövde ekseninde; vn: çarpma hızı m/s
  const m = this.env.dmg ?? 1, Z = this.body.mod; const TK = [1, 0.6, 0.35, 1, 1, 1.35]; if (p[1] < this.body.hood) { if (Z?.tampon && p[2] > this.zf - 0.5) k *= TK[Z.tampon]; if (Z?.arkat && p[2] < this.zr + 0.5) k *= TK[Z.arkat]; } if (Z?.yan && Math.abs(p[0]) > this.body.w * 0.38 && Math.abs(p[2]) < this.P.wb / 2) k *= 0.5; // koruma demirleri
  const d = Math.min(MAXD, 0.028 * (vn - 1.5) * k * m); if (!(d > 0.006) || this.ghost) return;
  const L = this.dents || (this.dents = []), t = this.t; let b = null, bd = 0.3; for (const e of L) { const q = Math.hypot(e.p[0] - p[0], e.p[1] - p[1], e.p[2] - p[2]); if (q < bd && dt3(e.n, n) > 0.5) { bd = q; b = e; } }
  if (!b && L.length >= MAXN) { bd = 1e9; for (const e of L) { const q = Math.hypot(e.p[0] - p[0], e.p[1] - p[1], e.p[2] - p[2]); if (q < bd) { bd = q; b = e; } } }
  if (!b) { L.push({ p: [...p], n: [...n], r: 0.42 + Math.min(0.3, d * 1.3), d, hit: d, was: 0, t }); this.dmgV = (this.dmgV || 0) + 1; return; }
  if (t - b.t > 0.4) { b.was = b.d * 0.7; b.hit = 0; } b.t = t; if (d > b.hit) { b.hit = d; const nd = Math.min(MAXD, Math.max(b.d, b.was + d)); if (nd - b.d > 0.003) { b.d = nd; this.dmgV = (this.dmgV || 0) + 1; } }
};
V_.prototype.repair = function () { this.dents = []; this.dmgG = (this.dmgG || 0) + 1; this.dmgV = (this.dmgV || 0) + 1; };

/* ---------- şekiller ---------- */
const boxOf = (v, w, y0, y1, z0, z1) => ({ v, c: v.pt([0, (y0 + y1) / 2, (z0 + z1) / 2]), h: [w / 2, (y1 - y0) / 2, (z1 - z0) / 2], A: [v.dir([1, 0, 0]), v.dir([0, 1, 0]), v.dir([0, 0, 1])] });
const shapes = v => { const B = v.body; return [boxOf(v, B.w, B.belly, B.hood, v.zr, v.zf), boxOf(v, B.w * 0.84, B.hood, Math.max(B.hood + 0.1, B.roof), v.cz[0], v.cz[1])]; };
const ext = (b, n) => b.h[0] * Math.abs(dt3(b.A[0], n)) + b.h[1] * Math.abs(dt3(b.A[1], n)) + b.h[2] * Math.abs(dt3(b.A[2], n));
const inBox = (b, p, e) => { const d = [p[0] - b.c[0], p[1] - b.c[1], p[2] - b.c[2]]; return Math.abs(dt3(d, b.A[0])) < b.h[0] + e && Math.abs(dt3(d, b.A[1])) < b.h[1] + e && Math.abs(dt3(d, b.A[2])) < b.h[2] + e; };

function boxBox(a, b) { // -> {n: b'den a'ya, pts: [[nokta, derinlik]]} ya da null
  const D = [a.c[0] - b.c[0], a.c[1] - b.c[1], a.c[2] - b.c[2]]; let best = 1e9, N = null;
  const ax = (n, k) => { const s = dt3(D, n), o = ext(a, n) + ext(b, n) - Math.abs(s); if (o <= 0) return false; if (o * k < best) { best = o * k; N = s < 0 ? [-n[0], -n[1], -n[2]] : n; } return true; };
  for (const n of a.A) if (!ax(n, 1)) return null; for (const n of b.A) if (!ax(n, 1)) return null;
  for (const p of a.A) for (const q of b.A) { const n = cr3(p, q), l = Math.hypot(n[0], n[1], n[2]); if (l < 0.05) continue; if (!ax([n[0] / l, n[1] / l, n[2] / l], 1.15)) return null; }
  const pts = [], top = dt3(b.c, N) + ext(b, N), bot = dt3(a.c, N) - ext(a, N), add = (s, o, f) => { for (const g of GRID) { const x = g[0] * s.h[0], y = g[1] * s.h[1], z = g[2] * s.h[2], p = [0, 1, 2].map(i => s.c[i] + s.A[0][i] * x + s.A[1][i] * y + s.A[2][i] * z); if (!inBox(o, p, 0.01)) continue; const d = f(dt3(p, N)); if (d > 0) pts.push([p, d]); } };
  add(a, b, s => top - s); add(b, a, s => s - bot);
  if (!pts.length) { const ra = ext(a, N), rb = ext(b, N); pts.push([[0, 1, 2].map(i => (a.c[i] - N[i] * ra + b.c[i] + N[i] * rb) / 2), top - bot]); } return { n: N, pts };
}
function wheelBox(w, R, W, b) { // yuvarlak teker, kutuya: köşeye tırmanabilir
  const h = w.hub, d = [h[0] - b.c[0], h[1] - b.c[1], h[2] - b.c[2]], l = [0, 1, 2].map(i => cl(dt3(d, b.A[i]), -b.h[i], b.h[i])), q = [0, 1, 2].map(i => b.c[i] + b.A[0][i] * l[0] + b.A[1][i] * l[1] + b.A[2][i] * l[2]);
  return disc([h[0] - q[0], h[1] - q[1], h[2] - q[2]], w.a, R, W / 2, q);
}
function disc(d, a, R, hw, q) { const s = dt3(d, a), r = [d[0] - a[0] * s, d[1] - a[1] * s, d[2] - a[2] * s], rl = Math.hypot(r[0], r[1], r[2]), dr = R - rl, ds = hw - Math.abs(s); if (dr <= 0 || ds <= 0 || rl + Math.abs(s) < 1e-4) return null; if (dr < ds + 0.12 && rl > 0.02) return { n: [r[0] / rl, r[1] / rl, r[2] / rl], pts: [[q, Math.min(dr, 0.3)]] }; const g = Math.sign(s) || 1; return { n: [a[0] * g, a[1] * g, a[2] * g], pts: [[q, ds]] }; }

/* ---------- itkiler ---------- */
function push(v, F, p, dt) {
  const J = [F[0] * dt, F[1] * dt, F[2] * dt]; if (v.ghost) { for (let i = 0; i < 3; i++) v.dv[i] += J[i] / v.M; return; }
  for (let i = 0; i < 3; i++) v.v[i] += J[i] / v.M; const T = v.inv(cr3([p[0] - v.p[0], p[1] - v.p[1], p[2] - v.p[2]], J)), w = v.dir([T[0] / v.I[0], T[1] / v.I[1], T[2] / v.I[2]]); for (let i = 0; i < 3; i++) v.w[i] += w[i];
}
const vel = (v, p, w) => { const u = v.velAt(p); if (v.ghost) for (let i = 0; i < 3; i++) u[i] += v.dv[i]; if (w) { const s = cr3(w.a, [p[0] - w.hub[0], p[1] - w.hub[1], p[2] - w.hub[2]]), U = v.up(); for (let i = 0; i < 3; i++) u[i] += s[i] * w.om + U[i] * w.vs; } return u; };
function solve(a, b, C, dt, wa, wb) { // penaltı + sönüm + sürtünme; etki = tepki
  const m = a.M * b.M / (a.M + b.M), soft = wa || wb, k = m * (soft ? 420 : 900), c = m * (soft ? 9 : 24), cnt = C.pts.length, n = C.n;
  for (const [p, d] of C.pts) {
    const va = vel(a, p, wa), vb = vel(b, p, wb), r = [va[0] - vb[0], va[1] - vb[1], va[2] - vb[2]], vn = dt3(r, n), N = cl(k * Math.min(d, 0.9) * (1 + 2 * d) - c * vn, 0, m * 2500) / cnt; if (!N) continue;
    const t = [r[0] - n[0] * vn, r[1] - n[1] * vn, r[2] - n[2] * vn], g = (soft ? 0.7 : 0.32) * N / Math.max(0.25, Math.hypot(t[0], t[1], t[2])), F = [n[0] * N - t[0] * g, n[1] * N - t[1] * g, n[2] * N - t[2] * g], G = [-F[0], -F[1], -F[2]];
    push(a, F, p, dt); push(b, G, p, dt);
    for (const [v, w, f] of [[a, wa, F], [b, wb, G]]) if (w && !v.ghost) { w.Qc = (w.Qc || 0) + dt3(f, v.up()); w.om += dt3(cr3([p[0] - w.hub[0], p[1] - w.hub[1], p[2] - w.hub[2]], f), w.a) / v.ax[w.front ? 0 : 1].Iw * dt; }
    if (vn < -1.6) for (const [v, o, w, s] of [[a, b, wa, 1], [b, a, wb, -1]]) if (!w && !v.ghost) { const l = v.inv([p[0] - v.p[0], p[1] - v.p[1], p[2] - v.p[2]]); v.dent([l[0] + v.com[0], l[1] + v.com[1], l[2] + v.com[2]], v.inv([n[0] * s, n[1] * s, n[2] * s]), -vn, cl(Math.sqrt(2 * o.M / (a.M + b.M)), 0.6, 1.4) * (soft ? 0.6 : 1)); }
  }
}
S_.prototype.collide = function (dt) {
  if (this.cars.some(v => !v.ready)) { for (const v of this.cars) v.ready = true; return; } // ilk adımda teker yerleri henüz hesaplanmadı
  const A = this.cars, G = this.ghosts || []; for (const g of G) for (let i = 0; i < 3; i++) { const d = (g.v[i] + g.dv[i]) * dt; g.p[i] += d; for (const w of g.wh) w.hub[i] += d; } const all = G.length ? A.concat(G) : A; if (all.length < 2) return; if (this.bump === false) { for (const v of all) v.fresh = false; return; }
  for (let i = 0; i < A.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = A[i], b = all[j]; if (b.ghost && !b.solid) continue; const dx = a.p[0] - b.p[0], dy = a.p[1] - b.p[1], dz = a.p[2] - b.p[2], R = a.reach + b.reach; if (dx * dx + dy * dy + dz * dz > R * R) { a.skip?.delete(b); continue; }
    const sa = shapes(a), sb = shapes(b), H = [];
    for (const p of sa) for (const q of sb) { const c = boxBox(p, q); if (c) H.push([c]); }
    for (const w of a.wh) for (const q of sb) { const c = wheelBox(w, a.P.R, a.P.W, q); if (c) H.push([c, w, null]); }
    for (const w of b.wh) for (const q of sa) { const c = wheelBox(w, b.P.R, b.P.W, q); if (c) { c.n = [-c.n[0], -c.n[1], -c.n[2]]; H.push([c, null, w]); } }
    for (const w of a.wh) for (const u of b.wh) { const d = [w.hub[0] - u.hub[0], w.hub[1] - u.hub[1], w.hub[2] - u.hub[2]]; if (dt3(d, d) > 4) continue; const c = disc(d, w.a, a.P.R + b.P.R, (a.P.W + b.P.W) / 2, [0, 1, 2].map(i => u.hub[i] + d[i] * b.P.R / (a.P.R + b.P.R))); if (c) H.push([c, w, u]); }
    // üst üste doğan araçlar ayrılana kadar birbirine dokunmaz
    if (a.fresh || b.fresh) { if (H.length) (a.skip ||= new Set()).add(b); } if (a.skip?.has(b)) { if (H.length) continue; a.skip.delete(b); }
    for (const [c, wa, wb] of H) solve(a, b, c, dt, wa, wb);
  }
  for (const v of all) v.fresh = false;
};
if (typeof module !== 'undefined') module.exports = {};
}
