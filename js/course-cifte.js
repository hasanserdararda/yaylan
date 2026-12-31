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
  // [bölüm, uzunluk (m), tür, ayar]. tas: gömülü kaya bahçesi; cukur: şaşırtmalı çukurlar; iz: derin çift teker izi; olta: iki tekerin arasına
  // alınan su oyuğu; basamak: eğri kaya setler (çizgide çentik var); yan: boşluğa yatık yol; duvar: kısa dik kaya; yarik: eğik çatlaklar
  const ENGEL = [
    [0.08, 26, 'tas', 0.31], [0.28, 24, 'cukur', 0.31], [0.45, 26, 'iz', 0.24], [0.62, 20, 'tas', 0.42], [0.8, 24, 'cukur', 0.38],
    [1.06, 26, 'tas', 0.42], [1.27, 22, 'olta', 0.46], [1.45, 26, 'yan', 9.2], [1.65, 12, 'duvar', 2.73], [1.79, 16, 'cukur', 0.41],
    [2.1, 28, 'tas', 0.49], [2.35, 20, 'basamak', 0.4], [2.55, 26, 'iz', 0.29], [2.75, 18, 'yarik', 0.38],
    [3.08, 12, 'duvar', 3.36], [3.24, 28, 'cukur', 0.48], [3.48, 26, 'tas', 0.55], [3.72, 20, 'olta', 0.57],
    [4.08, 26, 'yan', 12.65], [4.34, 28, 'tas', 0.6], [4.66, 20, 'basamak', 0.48],
    [5.06, 12, 'duvar', 3.57], [5.17, 14, 'cukur', 0.46], [5.4, 21, 'yarik', 0.44], [5.52, 26, 'tas', 0.62], [5.67, 24, 'olta', 0.63], [5.8, 20, 'cukur', 0.53],
    [6.2, 34, 'tas', 0.29],
    [7.05, 13, 'duvar', 4.2], [7.16, 24, 'tas', 0.65], [7.28, 26, 'yan', 14.95], [7.4, 26, 'cukur', 0.55], [7.53, 20, 'basamak', 0.55], [7.64, 26, 'tas', 0.7], [7.77, 22, 'olta', 0.67],
    [8.08, 60, 'kar', 0], [8.12, 26, 'tas', 0.42], [8.5, 22, 'yarik', 0.41], [9.12, 20, 'tas', 0.55]];
  W.COURSES.cifte = { name: 'Çifte zirve (çok zor)', build(w) {
    const nz = W.noise2(203), G = 400, N = G + 1, H = G / 2, t = w.terrain = new W.Terrain(G * 2, 0.5), P = w.path = route(), n = P.length, line = w.line = new Float32Array(n), h1 = new Float32Array(N * N);
    const at0 = s => { let i = 0; while (i < n - 1 && P[i][3] < s) i++; return i; }, E = ENGEL.map(([s, l, ty, a]) => ({ i: at0(s), l, ty, a, s }));
    for (const e of E) if (e.ty === 'duvar') { const back = 34; for (let k = 0; k < e.l + back && e.i + k < n; k++) P[e.i + k][2] += e.a * (k < e.l ? sm(-1, e.l + 1, k) : 1 - (k - e.l) / back); }
    const f = (pr, r) => { let i = 1; while (r > pr[i][0]) i++; const [a, b] = pr[i - 1], [c, d] = pr[i]; return mix(b, d, (r - a) / (c - a)); };
    const pB = [[0, 86], [14, 84], [25, 79], [32, 74], [46, 60], [59, 48], [74, 38], [89, 28], [104, 17], [120, 5], [132, 0], [1e4, 0]], pD = [[0, 138.5], [7, 137.5], [20, 128], [35, 115], [50, 102], [65, 84], [85, 48], [105, 18], [122, 0], [1e4, 0]];
    const B0 = (x, z) => { const a = f(pB, Math.hypot(x - BATI[0], z - BATI[1])), b = f(pD, Math.hypot(x - DOGU[0], z - DOGU[1])); return Math.max(a, b) + 14 * Math.exp(-Math.abs(a - b) / 14) * sm(15, 45, Math.min(a, b)); };
    const mid = at0(5.3), gap = i => Math.abs(i - mid) < 5; { const h = P[mid][2]; for (let k = -36; k <= 36; k++) P[mid + k][2] = mix(h, P[mid + k][2], sm(9, 36, Math.abs(k))); } // köprünün iki ucu aynı yükseklikte
    const vadi = i => P[i][3] < 1, sirt = i => P[i][3] >= 6 && P[i][3] < 6.96;
    const F = P.map((p, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, up = B0(p[0] + tz * 3, p[1] - tx * 3) - B0(p[0] - tz * 3, p[1] + tx * 3) >= 0 ? 1 : -1; return [tx, tz, tz * up, -tx * up]; });
    const wdn = W.noise2(29), wd = P.map((_, i) => { const a = P[Math.max(0, i - 6)], b = P[i], c = P[Math.min(n - 1, i + 6)], u = Math.atan2(b[0] - a[0], b[1] - a[1]), v = Math.atan2(c[0] - b[0], c[1] - b[1]), k = Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))); return 1.62 + 0.6 * wdn(i / 11, 5) + 1.9 * sm(0.2, 0.75, k) + (i > n - 9 ? 3 : 0); });
    for (const e of E) { const m = { tas: 2, cukur: 2.05, yan: 2.15, olta: 2, yarik: 2.25, basamak: 2.15, duvar: 2 }[e.ty]; if (m) for (let k = -3; k < e.l + 3 && e.i + k < n; k++) wd[e.i + k] = Math.max(wd[e.i + k], m); }
    for (const s of [2.63, 5.66, 7.61]) { const i = at0(s); for (let k = -9; k <= 9; k++) wd[i + k] = Math.max(wd[i + k], mix(2.35, wd[i + k], sm(4, 9, Math.abs(k)))); } // geniş araçlara küçük cepler
    // temiz çizgi: iki tekerin bastığı yer yol içinde usul usul sağa sola kayar
    const ln = W.noise2(88); for (let i = 0; i < n; i++) line[i] = cl((ln(i / 9, 2) - 0.5) * 2.6, -0.45, 0.45) * sm(0, 14, i) * sm(0, 14, n - i) * (Math.abs(i - mid) < 14 ? sm(8, 14, Math.abs(i - mid)) : 1);
    for (const e of E) if (e.ty === 'yan') for (let k = 0; k < e.l; k++) line[e.i + k] = Math.max(line[e.i + k], 0.15); { const c = line.slice(); for (let i = 2; i < n - 2; i++) line[i] = (c[i - 2] + c[i - 1] + c[i] + c[i + 1] + c[i + 2]) / 5; }
    w.lineX = line.map((v, i) => v * F[i][2]); w.lineZ = line.map((v, i) => v * F[i][3]); // denemelerin izlediği temiz çizgi

    /* 1) kaba dağ: bir metrelik ızgarada kurulur, sonra pürüzsüz eğriyle ince araziye aktarılır */
    const cs = new Float32Array(N * N), cw = new Float32Array(N * N), ridge = (x, z) => Math.max(0, 1 - Math.abs(nz(x, z) - 0.5) * 3.2);
    for (let i = at0(1); i < n; i += 4) { const [px, pz, ph] = P[i], u = ph - B0(px, pz); for (let j = Math.max(0, Math.ceil(pz + H - 42)); j <= Math.min(G, pz + H + 42); j++) for (let k = Math.max(0, Math.ceil(px + H - 42)); k <= Math.min(G, px + H + 42); k++) { const g = Math.exp(-((k - H - px) ** 2 + (j - H - pz) ** 2) / 330); cs[k + j * N] += g * u; cw[k + j * N] += g; } }
    const raw = (x, z, m) => { const wx = x + (nz(x / 47 + 3, z / 47) - 0.5) * 34 + (nz(x / 17, z / 17 + 6) - 0.5) * 11, wz = z + (nz(x / 47, z / 47 + 21) - 0.5) * 34 + (nz(x / 17 + 11, z / 17) - 0.5) * 11;
      let h = B0(wx, wz); const rock = sm(3, 26, h), k = cw[m]; if (k > 0) h += cs[m] / k * k / (k + 0.08);
      h += rock * ((ridge(wx / 27, wz / 27) - 0.45) * 13 + (ridge(wx / 11 + 5, wz / 11) - 0.45) * 5.5 + (nz(x / 3.6, z / 3.6) - 0.5) * 3);
      const tilt = h - x * 0.13 + z * 0.15 + nz(x / 21, z / 21) * 9, s = 5.8, q = tilt / s, e = q - Math.floor(q), led = sm(0.5, 0.66, nz(x / 25 + 60, z / 25)) * 0.55 * rock; h += ((Math.floor(q) + sm(0.2, 0.8, e)) * s - tilt) * led;
      const base = W.ova(x, z), u = h - base; return base + (u > 6 ? u : u < -6 ? 0 : (u + 6) ** 2 / 24); };
    const lo = new Float32Array(N * N).fill(-1e9), hi = new Float32Array(N * N).fill(1e9), nd = new Float32Array(N * N).fill(1e9), nh = new Float32Array(N * N), ni = new Int32Array(N * N), R = 30;
    for (const pass of [0, 1]) for (let i = 0; i < n; i++) { if (gap(i)) continue; const [px, pz, ph] = P[i], hw = wd[i], [tx, tz] = F[i], g = (P[Math.min(n - 1, i + 1)][2] - P[Math.max(0, i - 1)][2]) / 2;
      for (let j = Math.max(0, Math.ceil(pz + H - R)); j <= Math.min(G, Math.floor(pz + H + R)); j++) for (let k = Math.max(0, Math.ceil(px + H - R)); k <= Math.min(G, Math.floor(px + H + R)); k++) { const x = k - H - px, z = j - H - pz, d = Math.hypot(x, z), m = k + j * N; if (d > R) continue; const e = Math.max(0, d - hw);
        if (!pass) { if (d - hw < nd[m]) { nd[m] = d - hw; ni[m] = i; nh[m] = ph + g * cl(x * tx + z * tz, -0.5, 0.5); } continue; }
        if (vadi(i)) { lo[m] = Math.max(lo[m], ph - 0.1 - 0.35 * e - 0.2 * e * e); hi[m] = Math.min(hi[m], ph + 0.2 + 0.3 * e + 0.15 * e * e); continue; }
        const sl = 1.25 + 2.1 * nz((k - H) / 13 + 31, (j - H) / 13), sh = 1.5 * sm(0.62, 0.78, nz((k - H) / 15 + 80, (j - H) / 15)), ez = e * e / (e + 1.6), dn = Math.min(ez, 5) * sl + 4.2 * Math.max(0, ez - 5), rise = (0.7 + sl) * e;
        if (Math.abs(ni[m] - i) >= 14) { lo[m] = Math.max(lo[m], ph - dn); hi[m] = Math.min(hi[m], ph + rise); continue; }
        const q = ni[m], up = sirt(q) ? 0 : sm(-0.4, 0.4, ((k - H - P[q][0]) * F[q][2] + (j - H - P[q][1]) * F[q][3]) / (nd[m] + wd[q]));
        lo[m] = Math.max(lo[m], ph - mix(dn, (0.1 + 0.25 * nz((k - H) / 9, (j - H) / 9)) * Math.min(e, 9) + 3 * Math.max(0, e - 9) - 0.25 * Math.min(e, 1), up));
        hi[m] = Math.min(hi[m], ph + mix(0.12 + sh * Math.min(1, e) - (0.8 + sl * 0.45) * Math.max(0, Math.min(ez, 21) - sh) + 2.5 * Math.max(0, e - 21), rise, up)); } }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const m = i + j * N, x = i - H, z = j - H; h1[m] = nd[m] <= 0 ? nh[m] : mix(W.ova(x, z), lo[m] > hi[m] ? (lo[m] + hi[m]) / 2 : Math.min(hi[m], Math.max(lo[m], raw(x, z, m))), sm(198.5, 186, Math.max(Math.abs(x), Math.abs(z)))); }
    for (let it = 0; it < 6; it++) { const c = h1.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const m = i + j * N; if (nd[m] < 0.7 || it > 1 && nd[m] > 14) continue; const a = (c[m - 1] + c[m + 1] + c[m - N] + c[m + N]) / 4; h1[m] += (a - c[m]) * Math.min(0.75, 0.15 + Math.abs(a - c[m]) * 0.25); } }
    { const B = P[mid], [ux, uz] = F[mid]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - H - B[0], z = j - H - B[1], v = x * uz - z * ux, s = Math.abs(x * ux + z * uz + (nz(v / 5, 2) - 0.5) * 3 * Math.min(1, Math.abs(v) / 4)); if (Math.abs(v) > 26 || s > 4.4) continue; const m = i + j * N; h1[m] = Math.min(h1[m], Math.max(W.ova(i - H, j - H), mix(B[2] - 1 - 5.5 * (4.4 - s), h1[m], sm(9, 24, Math.abs(v))))); } }

    /* 2) yol: yarım metrelik arazide en yakın yol parçasına göre sürekli (boyuna s, enine v) adresi bulunur */
    const M = t.n + 1, dS = new Float32Array(M * M).fill(1e9), sS = new Float32Array(M * M), vS = new Float32Array(M * M);
    for (let i = 0; i < n - 1; i++) { if (gap(i) || gap(i + 1)) continue; const A = P[i], C = P[i + 1], dx = C[0] - A[0], dz = C[1] - A[1], L = dx * dx + dz * dz || 1, q = 6.5;
      for (let j = Math.max(0, Math.ceil((A[1] - q + H) * 2)); j <= Math.min(t.n, (A[1] + q + H) * 2); j++) for (let k = Math.max(0, Math.ceil((A[0] - q + H) * 2)); k <= Math.min(t.n, (A[0] + q + H) * 2); k++) { const x = k / 2 - H - A[0], z = j / 2 - H - A[1], u = cl((x * dx + z * dz) / L, 0, 1), d = Math.hypot(x - dx * u, z - dz * u), m = k + j * M; if (d < dS[m]) { dS[m] = d; sS[m] = i + u; vS[m] = (x - dx * u) * F[i][2] + (z - dz * u) * F[i][3]; } } }
    const lerp = (A, s) => { const i = Math.min(n - 2, Math.floor(s)); return mix(A[i], A[i + 1], s - i); }, PH = P.map(p => p[2]);
    // kaya ve çukurlar: her biri kendi yönünde basık, kenarı eğri bir yumru
    const Q = W.rng(67), bl = new Map(), put = (i, v, r, h) => { i = cl(Math.round(i), 0, n - 1); const a = Q() * PI, b = { x: P[i][0] + F[i][2] * v + F[i][0] * (Q() - 0.5), z: P[i][1] + F[i][3] * v + F[i][1] * (Q() - 0.5), r, h, c: Math.cos(a), s: Math.sin(a), e: 0.72 + Q() * 0.28, f: Q() * 6.28 }; for (let k = i - 2; k <= i + 2; k++) { if (!bl.has(k)) bl.set(k, []); bl.get(k).push(b); } };
    const IZ = 0.79, rocks = (i0, l, a, dens) => { for (let k = 0; k < l * dens; k++) { const i = i0 + Q() * l, j = cl(Math.round(i), 0, n - 1), w0 = wd[j] + 0.35, v = (Q() * 2 - 1) * w0, r = 0.38 + Q() ** 1.6 * 0.6, c = line[j], teker = Math.min(Math.abs(v - c - IZ), Math.abs(v - c + IZ)), orta = Math.abs(v - c); let h = a * (0.45 + r * 0.75); if (teker < r * 0.75 + 0.1) h = Math.min(h, a * 0.42); else if (orta < 0.55) h = Math.min(h, 0.2); else h *= 1.15; put(i, v, r, h); } };
    rocks(4, n - 8, 0.13, 0.55); // bütün yola serpilmiş ufak taşlar
    for (const e of E) { if (e.ty === 'tas') rocks(e.i, e.l, e.a, 2.3);
      if (e.ty === 'cukur') for (let k = 1, y = 1; k < e.l - 1; k += 1.75 + Q() * 0.5, y = -y) { const j = Math.round(e.i + k), c = line[j], r = 0.62 + Q() * 0.28; put(j, c + y * (IZ + r * 0.72), r, -e.a); if (Q() < 0.55) put(j + 1, c, 0.5, -e.a * 0.8); if (Q() < 0.45) put(j + 1, c - y * IZ, 0.6, -e.a * 0.45); } }
    const by = new Map(); E.forEach(e => { for (let k = -3; k <= e.l + 3; k++) { const i = e.i + k; if (!by.has(i)) by.set(i, []); by.get(i).push(e); } });
    const env = (k, l) => sm(-1.5, 2, k) * sm(l + 1.5, l - 2, k), gs = (x, s) => Math.exp(-((x / s) ** 2));
    const shape = (s, v, x, z) => { let h = 0, up = 0, dn = 0; const c = lerp(line, s);
      for (const e of by.get(Math.round(s)) || []) { const k = s - e.i, q = env(k, e.l), a = e.a;
        if (e.ty === 'yan') h += q * v * Math.tan(a / 57.3);
        else if (e.ty === 'iz') h -= q * a * (gs(v - c - IZ, 0.42) + gs(v - c + IZ, 0.42)) * (0.75 + 0.5 * nz(s / 3, 7));
        else if (e.ty === 'olta') h -= q * a * gs(v - c, 0.42) * (0.8 + 0.4 * nz(s / 2.5, 3));
        else if (e.ty === 'yarik') for (let g = 4; g < e.l; g += 6.5) h -= a * gs(k - g + v * (g % 13 < 6.5 ? 0.8 : -0.8) + (nz(v * 0.9, g) - 0.5) * 1.2, 0.55);
        else if (e.ty === 'basamak') { const p = 4.4, y = cl(k + (nz(v / 1.3, e.i) - 0.5) * 1.6, 0, Math.floor(e.l / p) * p) / p, o = y - Math.floor(y), en = mix(0.2, 0.09, sm(0.95, 1.5, Math.abs(v - c))); h += a * (Math.floor(y) + sm(0.5 - en, 0.5 + en, o) - cl(k, 0, Math.floor(e.l / p) * p) / p); }
        else if (e.ty === 'duvar') h += q * (0.16 * Math.sin(k * 2.3 + 1.4 * Math.sin(v * 1.7)) + (nz(x / 0.9, z / 0.9) - 0.5) * 0.22); }
      for (const b of bl.get(Math.round(s)) || []) { const dx = x - b.x, dz = z - b.z, u = dx * b.c + dz * b.s, y = (dz * b.c - dx * b.s) / b.e, d = Math.hypot(u, y) / (b.r * (1 + 0.13 * Math.sin(3 * Math.atan2(y, u) + b.f))); if (d >= 1) continue; const g = (1 - d * d) ** (b.h > 0 ? 1.25 : 1.6) * b.h; if (g > up) up = g; if (g < dn) dn = g; }
      return [h + up + dn, up, dn]; };
    const h3 = (u, v) => { const i = cl(Math.floor(u + 0.5), 1, G - 1), j = cl(Math.floor(v + 0.5), 1, G - 1), s = u - i, q = v - j, a = [0.5 * (0.5 - s) ** 2, 0.75 - s * s, 0.5 * (0.5 + s) ** 2], b = [0.5 * (0.5 - q) ** 2, 0.75 - q * q, 0.5 * (0.5 + q) ** 2]; let o = 0; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) o += a[x] * b[y] * h1[i + x - 1 + (j + y - 1) * N]; return o; };
    const ed = new Float32Array(M * M).fill(9), rk = new Float32Array(M * M);
    for (let j = 0; j < M; j++) for (let k = 0; k < M; k++) { const m = k + j * M, x = k / 2 - H, z = j / 2 - H; let h = h3(k / 2, j / 2);
      if (dS[m] < 6) { const s = sS[m], i = Math.round(s), e = ed[m] = dS[m] - lerp(wd, s) + (nz(x / 1.9, z / 1.9) - 0.5) * 0.8, kv = vadi(i);
        if (e < 1.5) { const [q, up] = shape(s, vS[m], x, z); rk[m] = up; let y = lerp(PH, s) + q + (nz(x / 2.6, z / 2.6) - 0.5) * 0.16 + (nz(x / 1.1, z / 1.1) - 0.5) * 0.09; h = mix(y, h, sm(-0.15, 1.5, e)); }
        if (kv && e > -0.4) h += (0.45 + 0.75 * nz(x / 5, z / 5)) * sm(-0.4, 1, e) * sm(4.2, 1.6, e); } // vadide yol, iki yanı kabarık bir oyuk patikadır
      t.h[m] = h; }
    t.kenarYumusat(44, m => ed[m] > 0.1 && Math.hypot((m % M) / 2 - H - P[mid][0], (m / M | 0) / 2 - H - P[mid][1]) > 15);
    const gr = (x, z, d = 0.7) => Math.hypot(t.height(x + d, z) - t.height(x - d, z), t.height(x, z + d) - t.height(x, z - d)) / (2 * d), on = (o, ty) => (by.get(o) || []).some(e => e.ty === ty && o >= e.i && o <= e.i + e.l);
    for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) { const x = (i + 0.5) / 2 - H, z = (j + 0.5) / 2 - H, m = i + j * M, e = Math.min(ed[m], ed[m + 1], ed[m + M], ed[m + M + 1]), s = nz(x / 13 + 40, z / 13); let q;
      if (e < 0.15) { const o = Math.round(sS[m]), v = vS[m]; q = (rk[m] + rk[m + 1] + rk[m + M] + rk[m + M + 1]) / 4 > 0.07 ? 6 : on(o, 'kar') ? (Math.abs(v - line[o]) < 1.25 + s * 0.4 ? 6 : 4) : on(o, 'duvar') ? (v > line[o] + 0.2 && P[o][3] > 2 ? 2 : 6) : on(o, 'basamak') || s > 0.74 ? 6 : 0; }
      else { const g = gr(x, z), h = t.height(x, z); q = g > 0.75 ? 6 : h > 108 + 16 * nz(x / 8, z / 8) ? 4 : g > 0.55 || h > 50 + 45 * nz(x / 18, z / 18 + 9) ? 6 : 1; }
      t.s[i + j * t.n] = q; }
    const yaw = i => Math.atan2(F[i][0], F[i][1]), at = (i, ty, o, off = 0) => w.add(ty, P[i][0] + F[i][2] * off, P[i][1] + F[i][3] * off, yaw(i), o);
    w.start = { x: P[4][0], z: P[4][1], yaw: yaw(4) };
    for (const s of [0.24, 0.58, 1.02, 1.42, 1.76, 2.06, 2.52, 3.04, 3.44, 4.04, 4.62, 5.02, 5.49, 5.78, 6.12, 7.02, 7.265, 7.51, 7.75, 8.04, 9.05]) { const i = at0(s); at(i, 'kapi', { w: 2 * wd[i] + 0.3 }); } at(n - 4, 'kapi', { w: 5.2 });
    { const b = P[mid], a = yaw(mid), c = Math.cos(a), q = Math.sin(a), g = (P[mid + 6][2] + P[mid - 6][2]) / 2; for (const s of [-1, 1]) { const x = b[0] + c * s * 0.87, z = b[1] - q * s * 0.87; w.add('tahta', x, z, a, { w: 1.14, h: 0.24, l: 13.4, dy: g + 0.02 - 0.24 - t.height(x, z) }); } for (const k of [-6.2, -3.1, 0, 3.1, 6.2]) { const x = b[0] + q * k, z = b[1] + c * k; w.add('tahta', x, z, a, { w: 2.9, h: 0.16, l: 0.2, dy: g - 0.4 - t.height(x, z) }); } } // iki kalaslı köprü
    const cell = (x, z) => Math.round((x + H) * 2) + Math.round((z + H) * 2) * M;
    for (let k = 0, c = 0; k < 6000 && c < 230; k++) { const x = (Q() - 0.5) * 384, z = (Q() - 0.5) * 384, m = cell(x, z); if (ed[m] < 2.2 || gr(x, z) > 0.5 || t.height(x, z) > 74) continue; w.add('agac', x, z, Q() * 6, { h: 4.5 + Q() * 4, w: 2 + Q() * 1.3 }); c++; }
    for (let i = 14, c = 0; i < at0(0.97); i += 5 + Math.floor(Q() * 4), c++) { const s = c % 2 ? 1 : -1, x = P[i][0] + F[i][2] * s * (wd[i] + 2.6 + Q() * 2), z = P[i][1] + F[i][3] * s * (wd[i] + 2.6 + Q() * 2); w.add('agac', x, z, Q() * 6, { h: 5 + Q() * 4, w: 2.2 + Q() }); }
    for (let k = 0, c = 0; k < 5000 && c < 80; k++) { const x = (Q() - 0.5) * 380, z = (Q() - 0.5) * 380, m = cell(x, z), h = 0.5 + Q() ** 2 * 2.2; if (ed[m] < 0.8 + h || gr(x, z) > 0.8) continue; w.add('kaya', x, z, Q() * 6, { w: h * 2, h, seed: k }); c++; }
  } };
  if (typeof module !== 'undefined') module.exports = W.COURSES.cifte;
})();
