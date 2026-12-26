// Çifte zirve: 400 m'lik arazi, iki tepe. Vadideki çamur ve dereden sonra batı tepesine zikzakla çıkılır, tepenin çevresi
// dönülür, bıçak sırtından doğu tepesine geçilir ve karlı zirveye tırmanılır. Hiçbir engel hız istemez; doğru çizgi ister.
'use strict';
(function () {
  const W = typeof require !== 'undefined' && typeof COURSES === 'undefined' ? require('./world.js') : { COURSES, Terrain, fillTerrain, noise2, smooth, rng, ova };
  const PI = Math.PI, mix = (a, b, t) => a + (b - a) * t, sm = W.smooth, cl = (v, a, b) => v < a ? a : v > b ? b : v, BATI = [-72, 15], DOGU = [62, 5];
  // Yol noktası: [x, z, yükseklik, bölüm]. Bölüm 3.4 = üçüncü ayağın yüzde 40'ı; engeller bu adrese yazılır.
  function route() {
    const K = [], pol = (c, a, r, h, s) => K.push([c[0] + Math.sin(a) * r, c[1] - Math.cos(a) * r, h, s]);
    const leg = (c, s, a0, a1, r0, r1, h0, h1) => { const n = Math.ceil(Math.abs(a1 - a0) * (r0 + r1) / 6); for (let i = 0; i <= n; i++) { const t = i / n; pol(c, mix(a0, a1, t), mix(r0, r1, t), mix(h0, h1, t), s + t * 0.9); } };
    const pin = (c, s, a, dir, r0, r1, h0, h1) => { const m = (r0 + r1) / 2, q = (r0 - r1) / 2; for (let i = 1; i < 12; i++) { const t = i / 12; pol(c, a + dir * Math.sin(t * PI) * q * 1.2 / m, m + Math.cos(t * PI) * q, mix(h0, h1, t), s + 0.9 + t * 0.1); } };
    const spline = (s, Q, h0, h1) => { for (let i = 0; i < Q.length - 1; i++) for (let k = 0; k < 10; k++) { const t = k / 10, q = j => Q[cl(i + j, 0, Q.length - 1)], f = c => 0.5 * (2 * q(0)[c] + (q(1)[c] - q(-1)[c]) * t + (2 * q(-1)[c] - 5 * q(0)[c] + 4 * q(1)[c] - q(2)[c]) * t * t + (3 * q(0)[c] - q(-1)[c] - 3 * q(1)[c] + q(2)[c]) * t * t * t), u = (i + t) / (Q.length - 1); K.push([f(0), f(1), h0 === null ? W.ova(f(0), f(1)) : mix(h0, h1, u), s + u * 0.999]); } };
    spline(0, [[168, -128], [138, -158], [92, -150], [52, -166], [12, -148], [-12, -118], [-33, -98]], null);
    leg(BATI, 1, 0.33, -1.08, 120, 119, 1, 11.5); pin(BATI, 1, -1.08, -1, 119, 104, 11.5, 13.5);
    leg(BATI, 2, -1.08, 0.33, 104, 104, 13.5, 23); pin(BATI, 2, 0.33, 1, 104, 89, 23, 25.5);
    leg(BATI, 3, 0.33, -1.06, 89, 89, 25.5, 34.5); pin(BATI, 3, -1.06, -1, 89, 74, 34.5, 36.5);
    leg(BATI, 4, -1.06, 0.35, 74, 74, 36.5, 45); pin(BATI, 4, 0.35, 1, 74, 59, 45, 47.5);
    leg(BATI, 5, 0.35, -3.7, 59, 32, 47.5, 76); spline(6, [[-54, 41], [-37, 33], [-19, 29], [-5, 31], [5, 38]], 76, 79);
    leg(DOGU, 7, -2.12, -5.9, 65, 50, 79, 110); pin(DOGU, 7, -5.9, -1, 50, 35.5, 110, 112.5);
    leg(DOGU, 8, -5.9, -3.3, 35.5, 34, 112.5, 125); pin(DOGU, 8, -3.3, 1, 34, 20, 125, 127.5); leg(DOGU, 9, -3.3, -6.7, 20, 6, 127.5, 137.5);
    const even = Q => { const o = [Q[0]]; let c = 0; for (let i = 1; i < Q.length; i++) { const A = Q[i - 1], B = Q[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]); let t = 1 - c; while (t <= l) { o.push(A.map((e, k) => mix(e, B[k], t / l))); t += 1; } c = l - (t - 1); } return o; };
    const wn = W.noise2(143), blur = (P, n) => { for (; n--;) P = P.map((p, i) => i && i < P.length - 1 ? p.map((e, k) => k > 2 ? e : (P[i - 1][k] + 2 * e + P[i + 1][k]) / 4) : p); return P; };
    let P = even(K); { const L = P.length; P = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(L - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, fr = p[3] % 1, e = sm(0, 25, i) * sm(0, 30, L - 1 - i), big = p[3] > 5.1 && p[3] < 5.9 || p[3] > 7.1 && p[3] < 7.85 ? sm(0.1, 0.25, fr) * sm(0.88, 0.7, fr) : 0, o = ((wn(i / 24, 3) - 0.5) * (3.5 + 11 * big) + (wn(i / 9, 8) - 0.5) * 2.6) * e; return [p[0] - dz / l * o, p[1] + dx / l * o, p[2] + (p[3] > 1 ? ((wn(i / 29, 14) - 0.5) * 2.4 + (wn(i / 8, 20) - 0.5) * 0.6) * e : 0), p[3]]; }); }
    return even(blur(P, 14));
  }
  // [bölüm, uzunluk (m), tür, ayar]. duvar: kısa ve dik kaya rampası, dağ tarafı gevşek kum (kilit ister); capraz: karşılıklı çukurlar; yan: boşluğa yatık yol;
  // basamak: kaya setler (boşluk tarafı daha yumuşak); suyolu: yol boyunca akan derin oyuk; yarik: yolu eğik kesen hendek
  const ENGEL = [
    [0.16, 11, 'camur', 0.1], [0.6, 12, 'dere', 1.1],
    [1.18, 24, 'capraz', 0.34], [1.45, 28, 'yan', 13], [1.72, 9, 'duvar', 3.6],
    [2.14, 30, 'suyolu', 0.7], [2.4, 23, 'basamak', 0.46], [2.68, 26, 'yarik', 0.6],
    [3.12, 10, 'duvar', 4.4], [3.34, 18, 'camur', 0.18], [3.6, 24, 'slalom', 1],
    [4.1, 28, 'yan', 16], [4.38, 28, 'capraz', 0.46], [4.68, 23, 'basamak', 0.56],
    [5.06, 10, 'duvar', 4.4], [5.37, 30, 'yarik', 0.7], [5.55, 24, 'yan', 18], [5.67, 28, 'suyolu', 0.85], [5.81, 18, 'basamak', 0.6],
    [6.22, 28, 'capraz', 0.24],
    [7.06, 11, 'duvar', 5], [7.24, 30, 'yan', 19], [7.39, 28, 'capraz', 0.5], [7.54, 23, 'basamak', 0.64], [7.68, 28, 'suyolu', 0.85], [7.81, 20, 'yarik', 0.7],
    [8.05, 66, 'kar', 0], [8.4, 18, 'capraz', 0.28], [9.2, 14, 'basamak', 0.46]];
  const YIGIN = [[0.86, 0.24, 9], [3.86, 0.24, 7], [5.19, 0.26, 7], [7.16, 0.28, 8]]; // dağ tarafını kapatan taş yığınları
  W.COURSES.cifte = { name: 'Çifte zirve (çok zor)', build(w) {
    const nz = W.noise2(203), t = w.terrain = new W.Terrain(400, 1), N = t.n + 1, H = t.half, P = w.path = route(), n = P.length, line = w.line = new Float32Array(n);
    const at0 = s => { let i = 0; while (i < n - 1 && P[i][3] < s) i++; return i; }, E = ENGEL.map(([s, l, ty, a]) => ({ i: at0(s), l, ty, a, s }));
    for (const e of E) if (e.ty === 'duvar') { const back = 34; for (let k = 0; k < e.l + back && e.i + k < n; k++) P[e.i + k][2] += e.a * (k < e.l ? sm(-1, e.l + 1, k) : 1 - (k - e.l) / back); }
    const f = (pr, r) => { let i = 1; while (r > pr[i][0]) i++; const [a, b] = pr[i - 1], [c, d] = pr[i]; return mix(b, d, (r - a) / (c - a)); };
    const pB = [[0, 86], [14, 84], [25, 79], [32, 74], [46, 60], [59, 48], [74, 38], [89, 28], [104, 17], [120, 5], [132, 0], [1e4, 0]], pD = [[0, 138.5], [7, 137.5], [20, 128], [35, 115], [50, 102], [65, 84], [85, 48], [105, 18], [122, 0], [1e4, 0]];
    const B0 = (x, z) => { const a = f(pB, Math.hypot(x - BATI[0], z - BATI[1])), b = f(pD, Math.hypot(x - DOGU[0], z - DOGU[1])); return Math.max(a, b) + 14 * Math.exp(-Math.abs(a - b) / 14) * sm(15, 45, Math.min(a, b)); };
    const mid = at0(5.3), gap = i => Math.abs(i - mid) < 6; { const h = P[mid][2]; for (let k = -36; k <= 36; k++) P[mid + k][2] = mix(h, P[mid + k][2], sm(9, 36, Math.abs(k))); } // köprünün iki ucu aynı yükseklikte
    const vadi = i => P[i][3] < 1, sirt = i => P[i][3] >= 6 && P[i][3] < 6.96;
    // yol çerçevesi: teğet ve dağa bakan yön
    const F = P.map((p, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, up = B0(p[0] + tz * 3, p[1] - tx * 3) - B0(p[0] - tz * 3, p[1] + tx * 3) >= 0 ? 1 : -1; return [tx, tz, tz * up, -tx * up]; });
    const cs = new Float32Array(N * N), cw = new Float32Array(N * N), ridge = (x, z) => Math.max(0, 1 - Math.abs(nz(x, z) - 0.5) * 3.2);
    for (let i = at0(1); i < n; i += 4) { const [px, pz, ph] = P[i], u = ph - B0(px, pz); for (let j = Math.max(0, Math.ceil(pz + H - 42)); j <= Math.min(t.n, pz + H + 42); j++) for (let k = Math.max(0, Math.ceil(px + H - 42)); k <= Math.min(t.n, px + H + 42); k++) { const g = Math.exp(-((k - H - px) ** 2 + (j - H - pz) ** 2) / 330); cs[k + j * N] += g * u; cw[k + j * N] += g; } }
    const raw = (x, z, m) => { // eğri büğrü iki tepe, üstünde sırtlar, oluklar ve yer yer kaya katları
      const wx = x + (nz(x / 47 + 3, z / 47) - 0.5) * 34 + (nz(x / 17, z / 17 + 6) - 0.5) * 11, wz = z + (nz(x / 47, z / 47 + 21) - 0.5) * 34 + (nz(x / 17 + 11, z / 17) - 0.5) * 11;
      let h = B0(wx, wz); const rock = sm(3, 26, h), k = cw[m]; if (k > 0) h += cs[m] / k * k / (k + 0.08);
      h += rock * ((ridge(wx / 27, wz / 27) - 0.45) * 13 + (ridge(wx / 11 + 5, wz / 11) - 0.45) * 5.5 + (nz(x / 3.6, z / 3.6) - 0.5) * 3);
      const tilt = h - x * 0.13 + z * 0.15 + nz(x / 21, z / 21) * 9, s = 5.8, q = tilt / s, e = q - Math.floor(q), led = sm(0.5, 0.66, nz(x / 25 + 60, z / 25)) * 0.55 * rock; h += ((Math.floor(q) + sm(0.2, 0.8, e)) * s - tilt) * led;
      const base = W.ova(x, z), u = h - base; return base + (u > 6 ? u : u < -6 ? 0 : (u + 6) ** 2 / 24); };
    const wdn = W.noise2(29), wd = P.map((_, i) => { const a = P[Math.max(0, i - 6)], b = P[i], c = P[Math.min(n - 1, i + 6)], u = Math.atan2(b[0] - a[0], b[1] - a[1]), v = Math.atan2(c[0] - b[0], c[1] - b[1]), k = Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))); return 2.35 + 1 * wdn(i / 17, 5) + 2.2 * sm(0.18, 0.7, k) + (vadi(i) ? 0.8 : 0) - (sirt(i) ? 0.5 * sm(6, 6.15, b[3]) : 0) + (i > n - 9 ? 3 : 0); });
    for (const e of E) { const m = { slalom: 3.7, suyolu: 3.2, yan: 3, basamak: 3.1, capraz: 3 }[e.ty]; if (m) for (let k = -4; k < e.l + 4; k++) wd[e.i + k] = Math.max(wd[e.i + k], m); } for (const [s, , l] of YIGIN) for (let k = -Math.ceil(l / 2) - 3; k <= l / 2 + 3; k++) wd[at0(s) + k] = Math.max(wd[at0(s) + k], 3.3);
    // yol üstündeki engel biçimi: k boyuna, v dağa doğru enine uzaklık
    const env = (k, l) => sm(-1.5, 2, k) * sm(l + 1.5, l - 2, k), oyuk = (k, l) => 0.55 * Math.sin(k / l * PI * 2 - 0.6), by = new Map(); E.forEach(e => { for (let k = -3; k <= e.l + 3; k++) { const i = e.i + k; if (!by.has(i)) by.set(i, []); by.get(i).push(e); } });
    const shape = (s, v) => { let h = 0; for (const e of by.get(Math.round(s)) || []) { const k = s - e.i, q = env(k, e.l), a = e.a;
      if (e.ty === 'capraz') h += q * a * Math.sin(k * 2 * PI / 5.4) * cl(v / 0.9, -1, 1);
      else if (e.ty === 'yan') h += q * v * Math.tan(a / 57.3);
      else if (e.ty === 'suyolu') h -= q * a * Math.exp(-(((v - oyuk(k, e.l)) / 0.42) ** 2));
      else if (e.ty === 'yarik') for (let c = 5; c < e.l; c += 8) h -= a * Math.exp(-(((k - c + v * (c % 16 < 8 ? 0.75 : -0.75)) / 0.85) ** 2));
      else if (e.ty === 'basamak') { const p = 4.6, c = cl(k, 0, Math.floor(e.l / p) * p) / p, o = c - Math.floor(c), en = mix(0.3, 0.13, sm(-1.6, 0.6, v)); h += a * (Math.floor(c) + sm(0.5 - en, 0.5 + en, o) - c) * 0.95; }
      else if (e.ty === 'dere') h -= a * Math.exp(-(((k - e.l / 2) / 2.6) ** 2));
      else if (e.ty === 'camur') h += q * (-a + 0.08 * Math.sin(k * 1.35 + (v > 0 ? 1.6 : 0))); } return h; };
    for (const e of E) for (let k = 0; k <= e.l; k++) line[e.i + k] = e.ty === 'suyolu' ? oyuk(k, e.l) : e.ty === 'basamak' ? -0.35 : e.ty === 'slalom' ? (Math.floor(k / 8) % 2 ? 1.35 : -1.35) : e.ty === 'yan' ? 0.4 : e.ty === 'kar' ? 0.5 : 0;
    for (const [s, , l] of YIGIN) { const i = at0(s); for (let k = -Math.ceil(l / 2) - 2; k <= l / 2 + 2; k++) line[i + k] = -0.85; } { const c = line.slice(); for (let i = 3; i < n - 3; i++) line[i] = (c[i - 3] + c[i - 2] + c[i - 1] + c[i] + c[i + 1] + c[i + 2] + c[i + 3]) / 7; }
    w.lineX = line.map((v, i) => v * F[i][2]); w.lineZ = line.map((v, i) => v * F[i][3]); // denemelerin izlediği temiz çizgi

    const lo = new Float32Array(N * N).fill(-1e9), hi = new Float32Array(N * N).fill(1e9), nd = new Float32Array(N * N).fill(1e9), nh = new Float32Array(N * N), ni = new Int32Array(N * N), R = 30;
    for (const pass of [0, 1]) for (let i = 0; i < n; i++) { if (gap(i)) continue; const [px, pz, ph] = P[i], hw = wd[i], [tx, tz, ux, uz] = F[i], g = (P[Math.min(n - 1, i + 1)][2] - P[Math.max(0, i - 1)][2]) / 2;
      for (let j = Math.max(0, Math.ceil(pz + H - R)); j <= Math.min(t.n, Math.floor(pz + H + R)); j++) for (let k = Math.max(0, Math.ceil(px + H - R)); k <= Math.min(t.n, Math.floor(px + H + R)); k++) { const x = k - H - px, z = j - H - pz, d = Math.hypot(x, z), m = k + j * N; if (d > R) continue; const e = Math.max(0, d - hw);
        if (!pass) { if (d - hw < nd[m]) { const s = cl(x * tx + z * tz, -0.5, 0.5); nd[m] = d - hw; ni[m] = i; nh[m] = ph + g * s + shape(i + s, x * ux + z * uz); } continue; }
        if (vadi(i)) { lo[m] = Math.max(lo[m], ph - 0.15 - 0.35 * e - 0.2 * e * e); hi[m] = Math.min(hi[m], ph + 0.15 + 0.3 * e + 0.15 * e * e); continue; }
        const sl = 1.25 + 2.1 * nz((k - H) / 13 + 31, (j - H) / 13), sh = 1.5 * sm(0.62, 0.78, nz((k - H) / 15 + 80, (j - H) / 15)), ez = e * e / (e + 1.6), dn = Math.min(ez, 5) * sl + 4.2 * Math.max(0, ez - 5), rise = (0.7 + sl) * e;
        if (Math.abs(ni[m] - i) >= 14) { lo[m] = Math.max(lo[m], ph - dn); hi[m] = Math.min(hi[m], ph + rise); continue; }
        const q = ni[m], up = sirt(q) ? 0 : sm(-0.4, 0.4, ((k - H - P[q][0]) * F[q][2] + (j - H - P[q][1]) * F[q][3]) / (nd[m] + wd[q]));
        lo[m] = Math.max(lo[m], ph - mix(dn, (0.1 + 0.25 * nz((k - H) / 9, (j - H) / 9)) * Math.min(e, 9) + 3 * Math.max(0, e - 9) - 0.25 * Math.min(e, 1), up));
        hi[m] = Math.min(hi[m], ph + mix(0.12 + sh * Math.min(1, e) - (0.8 + sl * 0.45) * Math.max(0, Math.min(ez, 21) - sh) + 2.5 * Math.max(0, e - 21), rise, up)); } }
    const cell = (x, z) => Math.round(x + H) + Math.round(z + H) * N;
    W.fillTerrain(t, (x, z) => { const m = cell(x, z); if (nd[m] <= 0) return nh[m] + (nz(x / 2.4, z / 2.4) - 0.5) * 0.24 + (nz(x / 7, z / 7) - 0.5) * 0.35; const h = raw(x, z, m); return mix(W.ova(x, z), lo[m] > hi[m] ? (lo[m] + hi[m]) / 2 : Math.min(hi[m], Math.max(lo[m], h)), sm(198.5, 186, Math.max(Math.abs(x), Math.abs(z)))); }, () => 0);
    for (let it = 0; it < 7; it++) { const c = t.h.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const m = i + j * N; if (nd[m] < (it < 2 ? 0.7 : 1.3) || it > 1 && nd[m] > 14) continue; // uçurum kenarındaki basamak izlerini törpüler
      const a = (c[m - 1] + c[m + 1] + c[m - N] + c[m + N]) / 4; t.h[m] += (a - c[m]) * Math.min(0.75, 0.15 + Math.abs(a - c[m]) * 0.25); } }
    { const B = P[mid], [ux, uz] = F[mid]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - H - B[0], z = j - H - B[1], v = x * uz - z * ux, s = Math.abs(x * ux + z * uz + (nz(v / 5, 2) - 0.5) * 3 * Math.min(1, Math.abs(v) / 4)); if (Math.abs(v) > 26 || s > 5.4) continue; const m = i + j * N; t.h[m] = Math.min(t.h[m], Math.max(W.ova(i - H, j - H), mix(B[2] - 1 - 5.5 * (5.4 - s), t.h[m], sm(9, 24, Math.abs(v))))); } }
    const gr = (x, z) => Math.hypot(t.height(x + 0.7, z) - t.height(x - 0.7, z), t.height(x, z + 0.7) - t.height(x, z - 0.7)) / 1.4;
    for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) { const x = i + 0.5 - H, z = j + 0.5 - H, m = i + j * N, d = Math.min(nd[m], nd[m + 1], nd[m + N], nd[m + N + 1]), h = t.height(x, z), s = nz(x / 13 + 40, z / 13), g = gr(x, z); let q;
      if (d < 0.3) { const o = ni[m], v = (x - P[o][0]) * F[o][2] + (z - P[o][1]) * F[o][3], on = ty => (by.get(o) || []).some(e => e.ty === ty && o >= e.i && o <= e.i + e.l); q = on('camur') || on('dere') ? (nz(x / 3 + 9, z / 3) > 0.6 ? 0 : 3) : on('kar') ? (Math.abs(v - 0.5 - 0.5 * Math.sin(o / 9)) < 1.25 + s * 0.5 ? 6 : 4) : on('duvar') && v > 0.15 && P[o][3] > 2 ? 2 : on('duvar') || on('basamak') || s > 0.62 ? 6 : 0; }
      else q = g > 0.75 ? 6 : h > 108 + 16 * nz(x / 8, z / 8) ? 4 : d < 1.6 + s ? 0 : g > 0.55 || h > 50 + 45 * nz(x / 18, z / 18 + 9) ? 6 : 1;
      t.s[i + j * t.n] = q; }
    const yaw = i => Math.atan2(F[i][0], F[i][1]), at = (i, ty, o, off = 0) => w.add(ty, P[i][0] + F[i][2] * off, P[i][1] + F[i][3] * off, yaw(i), o);
    w.start = { x: P[4][0], z: P[4][1], yaw: yaw(4) };
    for (const s of [0.1, 0.72, 1.12, 1.64, 2.08, 2.61, 3.07, 3.52, 4.06, 4.62, 5.02, 5.49, 5.78, 6.1, 7.015, 7.215, 7.5, 7.64, 7.79, 8.02, 9.05]) { const i = at0(s); at(i, 'kapi', { w: Math.max(4.4, 2 * wd[i] - 0.2) }); } at(n - 4, 'kapi', { w: 5.6 });
    { const b = P[mid], a = yaw(mid), c = Math.cos(a), q = Math.sin(a), g = (P[mid + 7][2] + P[mid - 7][2]) / 2; w.add('blok', b[0], b[1], a, { w: 3.3, h: 0.25, l: 15.6, dy: g - 0.2 - t.height(b[0], b[1]) }); for (const s of [-1, 1]) for (let k = -2; k <= 2; k++) { const x = b[0] + c * s * 1.55 + q * k * 2.9, z = b[1] - q * s * 1.55 + c * k * 2.9; w.add('blok', x, z, a, { w: 0.18, h: 0.26, l: 0.5, dy: g - t.height(x, z) }); } }
    at(at0(0.38), 'tomruklar', { w: 4.6, h: 0.24, l: 10 });
    for (const [s, h, l] of YIGIN) at(at0(s), 'kayalik', { w: 1.7, h, l, seed: Math.round(s * 100) }, 2.2);
    for (const e of E) if (e.ty === 'slalom') for (let k = 0; k < 3; k++) at(e.i + 4 + k * 8, 'kaya', { w: 2.3, h: 1.05, l: 2.3, seed: 60 + k }, k % 2 ? -1.75 : 1.75);
    const Q = W.rng(67); for (let k = 0, c = 0; k < 6000 && c < 210; k++) { const x = (Q() - 0.5) * 384, z = (Q() - 0.5) * 384, m = cell(x, z); if (nd[m] < 3 || gr(x, z) > 0.5 || t.height(x, z) > 74) continue; w.add('agac', x, z, Q() * 6, { h: 4.5 + Q() * 4, w: 2 + Q() * 1.3 }); c++; }
    for (let k = 0, c = 0; k < 5000 && c < 80; k++) { const x = (Q() - 0.5) * 380, z = (Q() - 0.5) * 380, m = cell(x, z), h = 0.5 + Q() ** 2 * 2.2; if (nd[m] < 1.5 + h || gr(x, z) > 0.8) continue; w.add('kaya', x, z, Q() * 6, { w: h * 2, h, seed: k }); c++; }
  } };
  if (typeof module !== 'undefined') module.exports = W.COURSES.cifte;
})();
