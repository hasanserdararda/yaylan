// Halat ve vinç: iki uç arasında yalnızca çeken esnek bağ. Uçlar araç üstündeki kanca ya da sabit nokta.
// Uç: { v: araç, h: kanca } ya da { p: [x, y, z] }. Halatın serbest boyu L, gerilimi T (N).
'use strict';
{
const S_ = typeof Sim !== 'undefined' ? Sim : require('./physics.js').Sim, V_ = typeof Vehicle !== 'undefined' ? Vehicle : require('./physics.js').Vehicle;
const cl = (x, a, b) => x < a ? a : x > b ? b : x, MIN = 1.2;
const HOOKS = ['Ön', 'Arka', 'Sol', 'Sağ'];
V_.prototype.hookAt = function (h) { const B = this.body, y = Math.min(B.belly + 0.2, B.hood - 0.15), w = B.w / 2; return h === 0 ? [0, y, this.zf + 0.04] : h === 1 ? [0, y, this.zr - 0.04] : [h === 2 ? w : -w, B.belly + 0.1, 0]; };
const endAt = e => e.v ? e.v.pt(e.v.hookAt(e.h)) : e.p;
const velOf = (e, p) => { if (!e.v) return [0, 0, 0]; const u = e.v.velAt(p); return u; };
function pushV(v, F, p, dt) { // itkiyi gövdeye uygula
  const r = [p[0] - v.p[0], p[1] - v.p[1], p[2] - v.p[2]], J = [F[0] * dt, F[1] * dt, F[2] * dt], t = v.inv([r[1] * J[2] - r[2] * J[1], r[2] * J[0] - r[0] * J[2], r[0] * J[1] - r[1] * J[0]]), w = v.dir([t[0] / v.I[0], t[1] / v.I[1], t[2] / v.I[2]]);
  for (let i = 0; i < 3; i++) { v.v[i] += J[i] / v.M; v.w[i] += w[i]; }
}
// o: { brk: kopma yükü N, win: vinç çekişi N, spd: sarma hızı m/s, str: kopma anındaki uzama oranı, max: en uzun boy }
S_.prototype.tie = function (a, b, o = {}) {
  const r = { a, b, brk: 9e4, win: 45e3, spd: 0.5, str: 0.03, max: 40, u: 0, T: 0, Ts: 0, own: true, cut: '', ...o }, A = endAt(a), B = endAt(b);
  r.d = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); r.L ??= Math.max(MIN, r.d + 0.05); (this.ropes ||= []).push(r); return r;
};
S_.prototype.untie = function (r) { this.ropes = (this.ropes || []).filter(q => q !== r); };
S_.prototype.pull = function (dt) {
  if (!this.ropes?.length) return;
  for (const r of this.ropes) {
    if (r.cut) continue; const a = r.a, b = r.b, ga = a.v?.ghost, gb = b.v?.ghost; if (ga && (gb || !b.v)) { r.T = r.Ts = 0; continue; } // iki ucu da uzakta: yalnızca çizilir
    const A = endAt(a), B = endAt(b), D = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], d = Math.hypot(D[0], D[1], D[2]) || 1e-6, n = [D[0] / d, D[1] / d, D[2] / d];
    if (r.d !== null && Math.abs(d - r.d) > (ga || gb ? 3 : 1)) { if (r.own) { r.cut = 'isinlandi'; continue; } } r.d = d; // araç başka yere kondu
    if (r.own) {
      if (r.u < 0) r.L = Math.max(MIN, r.L > d + 0.02 ? Math.max(d, r.L - r.spd * 5 * dt) : r.L - r.spd * cl(1 - Math.max(r.T, r.Ts) / r.win, -1, 1) * dt); else if (r.u > 0) r.L = Math.min(r.max, r.L + r.spd * 1.5 * dt);
    } else if (r.Lt !== undefined) r.L += cl(r.Lt - r.L, -3 * dt, 3 * dt);
    const x = d - r.L; let T = 0;
    if (x > 0) {
      const ma = a.v ? a.v.M : Infinity, mb = b.v ? b.v.M : Infinity, m = 1 / (1 / ma + 1 / mb), net = ga || gb, k = Math.min(r.brk / (r.str * Math.max(r.L, 3)), m * (net ? 40 : 1500)), va = velOf(a, A), vb = velOf(b, B), rel = (vb[0] - va[0]) * n[0] + (vb[1] - va[1]) * n[1] + (vb[2] - va[2]) * n[2];
      T = Math.max(0, k * x + 2 * (net ? 0.45 : 0.12) * Math.sqrt(k * m) * rel * Math.min(1, x / 0.02));
      if (T > r.brk) { if (r.own) { r.cut = 'koptu'; r.T = r.Ts = 0; continue; } T = r.brk; }
      if (a.v && !ga) pushV(a.v, [n[0] * T, n[1] * T, n[2] * T], A, dt); if (b.v && !gb) pushV(b.v, [-n[0] * T, -n[1] * T, -n[2] * T], B, dt);
    }
    // Yan kancalar devirme kayışıdır: kayış gövdenin altından dolanır, yere saplanan kenar yatay çekişi karşılar, araç sürüklenmek yerine düzelir.
    for (const [e, p, g] of [[a, A, 1], [b, B, -1]]) if (T && e.v && !e.v.ghost && e.h > 1 && e.v.up()[1] < 0.8) {
      const v = e.v, U = v.up(), f = -0.8 * T * g; for (let i = 0; i < 3; i += 2) v.v[i] += n[i] * f / v.M * dt; let q = [-U[2], 0, U[0]], l = Math.hypot(...q); if (l < 0.15) { q = v.dir([0, 0, 1]); l = 1; } q = q.map(x => x / l);
      if (v.w[0] * q[0] + v.w[1] * q[1] + v.w[2] * q[2] < 1.6) { const t = v.inv(q.map(x => x * T * 1.5 * dt)), w = v.dir([t[0] / v.I[0], t[1] / v.I[1], t[2] / v.I[2]]); for (let i = 0; i < 3; i++) v.w[i] += w[i]; }
    }
    r.T = T; r.Ts += (T - r.Ts) * Math.min(1, dt * 12);
  }
};
if (typeof module !== 'undefined') module.exports = { HOOKS, endAt }; else window.ROPE = { HOOKS, endAt };
}
