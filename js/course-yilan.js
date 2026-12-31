// Yılankavi tırmanış: 280 m'lik arazi, tek yamaç. Kısa ayaklar S çizerek ve firketelerle hep yukarı çıkar, sonda zirvenin çevresinde kıvrılır.
// Eğim ve engeller stok binek araçların (Tofaş, Broadway, hatchback) sınırına göre: toprakta en çok %17, dik kısımlar kaya zemin.
'use strict';
(function () {
  const W = typeof require !== 'undefined' && typeof COURSES === 'undefined' ? require('./world.js') : { COURSES, Terrain, noise2, smooth, rng, ova };
  const PI = Math.PI, mix = (a, b, t) => a + (b - a) * t, sm = W.smooth, cl = (v, a, b) => v < a ? a : v > b ? b : v, Z0 = -108, AYAK = 14, ARA = 12.6;
  const cx = z => 19 * Math.sin(z / 37 + 0.6) + 7 * Math.sin(z / 15); // yamaçtaki merdivenin ekseni düz değildir
  const BOY = [30, 25, 34, 24, 29, 36, 23, 31, 26, 35, 24, 30, 25, 27], ZT = Z0 + AYAK * ARA + 9, TEPE = [cx(ZT - 9), ZT];
  // Yol noktası: [x, z, yükseklik, bölüm]. Bölüm 3.4 = dördüncü ayağın yüzde 40'ı; firketeler .8 ile .99 arasındadır.
  function route() {
    let K = []; for (let i = 0; i < AYAK; i++) { const d = i % 2 ? -1 : 1, z = Z0 + i * ARA, c = cx(z), c1 = cx(z + ARA), L = BOY[i] / 2, L1 = (BOY[i + 1] || 20) / 2, xa = c - d * L, xb = d * Math.max(d * (c + d * L), d * (c1 + d * L1)) * 0.5 + (c + d * L) * 0.5;
      const x0 = i ? K[K.length - 1][0] : xa; for (let k = 1; k <= 20; k++) K.push([mix(x0, xb, k / 20), z, 0, i + k / 20 * 0.8]);
      if (i < AYAK - 1) for (let k = 1; k < 12; k++) { const a = k / 12 * PI; K.push([xb + d * Math.sin(a) * ARA / 2 * 1.05, z + ARA / 2 * (1 - Math.cos(a)), 0, i + 0.8 + k / 12 * 0.19]); } }
    { const e = K[K.length - 1], a0 = Math.atan2(e[0] - TEPE[0], -(e[1] - TEPE[1])), r0 = Math.hypot(e[0] - TEPE[0], e[1] - TEPE[1]), d = AYAK % 2 ? 1 : -1; for (let k = 1; k <= 60; k++) { const t = k / 60, a = a0 + d * t * 4.1, r = mix(r0, 7, sm(0, 1, t)); K.push([TEPE[0] + Math.sin(a) * r, TEPE[1] - Math.cos(a) * r, 0, AYAK + t * 0.99]); } }
    // kıvrım alanı: komşu ayaklar birlikte bükülür, böylece araları açık kalır ama hiçbiri düz gitmez
    K = K.map(p => { const g = sm(ZT - 4, ZT - 20, p[1]); return [p[0] + 1.6 * Math.sin(p[1] / 7 + p[0] / 19) * g, p[1] + (2.5 * Math.sin(p[0] / 4.1 + 1.6 * Math.sin(p[1] / 31)) + 1.6 * Math.sin(p[0] / 9.5 + p[1] / 40)) * g, 0, p[3]]; });
    const even = Q => { const o = [Q[0]]; let c = 0; for (let i = 1; i < Q.length; i++) { const A = Q[i - 1], B = Q[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]); let t = 1 - c; while (t <= l) { o.push(A.map((e, k) => mix(e, B[k], t / l))); t += 1; } c = l - (t - 1); } return o; };
    let P = even(K); for (let q = 0; q < 9; q++) P = P.map((p, i) => i && i < P.length - 1 ? p.map((e, k) => k > 2 ? e : (P[i - 1][k] + 2 * e + P[i + 1][k]) / 4) : p);
    // 5 metreden dar dönüşler gevşetilir
    for (let q = 0; q < 90; q++) {
      const z = P[P.length - 1]; P = even(P); const l = P[P.length - 1]; if (Math.hypot(l[0] - z[0], l[1] - z[1]) > 0.5) P.push(z); else P[P.length - 1] = z; // bitiş noktası yerinde kalır
      const L = P.length, k = P.map((p, i) => { if (i < 3 || i > L - 4) return 0; const a = P[i - 3], c = P[i + 3], d = Math.atan2(c[0] - p[0], c[1] - p[1]) - Math.atan2(p[0] - a[0], p[1] - a[1]); return sm(0.185, 0.3, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / 3); }), e = i => Math.max(k[Math.max(0, i - 3)], k[Math.max(0, i - 1)], k[i], k[Math.min(L - 1, i + 1)], k[Math.min(L - 1, i + 3)]); P = P.map((p, i) => i > 1 && i < L - 2 ? [0, 1].map(c => mix(p[c], (P[i - 2][c] + P[i + 2][c] + P[i - 1][c] + P[i + 1][c]) / 4, e(i))).concat(0, p[3]) : p); }
    P = even(P); const g = W.noise2(17), n = P.length; let h = W.ova(P[0][0], P[0][1]) + 0.2; P.forEach((p, i) => { const f = p[3] % 1; p[2] = h; h += p[3] > AYAK ? 0.13 * sm(n - 4, n - 16, i) : mix(0.075 + 0.08 * g(i / 13, 4), 0.085, sm(0.74, 0.82, f)) * sm(0, 10, i) + 0.018; }); return P;
  }
  // [bölüm, uzunluk (m), tür, ayar]; rampa kısa toprak dikliktir, öbür türler Çifte zirve ile aynıdır, ölçüleri binek aracın altına göre küçüktür
  const ENGEL = [
    [0.4, 12, 'tas', 0.16], [1.12, 14, 'tas', 0.23], [1.46, 11, 'rampa', 0.225], [2.15, 15, 'cukur', 0.20], [3.1, 14, 'iz', 0.12], [3.46, 11, 'rampa', 0.23], [4.12, 15, 'tas', 0.26], [5.1, 9, 'dik', 1.1], [5.45, 11, 'olta', 0.29], [6.1, 15, 'yan', 7],
    [7.12, 14, 'cukur', 0.24], [7.46, 11, 'rampa', 0.235], [8.15, 12, 'basamak', 0.13], [9.08, 9, 'dik', 1.4], [9.42, 13, 'tas', 0.31], [10.12, 14, 'olta', 0.34], [10.5, 11, 'rampa', 0.24], [11.08, 14, 'yan', 9], [11.5, 10, 'cukur', 0.26],
    [12.1, 12, 'yarik', 0.12], [12.5, 8, 'rampa', 0.2], [13.08, 9, 'dik', 1.5], [13.42, 11, 'tas', 0.32], [14.12, 14, 'cukur', 0.24], [14.4, 11, 'rampa', 0.24]];
  W.COURSES.yilan = { name: 'Yılankavi tırmanış (orta)', build(w) {
    const nz = W.noise2(311), G = 280, N = G + 1, H = G / 2, t = w.terrain = new W.Terrain(G * 2, 0.5), P = w.path = route(), n = P.length, line = w.line = new Float32Array(n), h1 = new Float32Array(N * N);
    const at0 = s => { let i = 0; while (i < n - 1 && P[i][3] < s) i++; return i; }, E = ENGEL.map(([s, l, ty, a]) => ({ i: at0(s), l, ty, a }));
    for (const e of E) if (e.ty === 'rampa') e.a = Math.max(0, (e.a - (P[e.i + e.l][2] - P[e.i][2]) / e.l) * (e.l + 2) / 1.5); // ayar = en dik yerin eğimi
    for (const e of E) if (e.ty === 'dik' || e.ty === 'rampa') for (let k = 0, b = 30; k < e.l + b && e.i + k < n; k++) P[e.i + k][2] += e.a * (k < e.l ? sm(-1, e.l + 1, k) : 1 - (k - e.l) / b);
    for (let i = 1; i < n - 14; i++) P[i][2] = Math.max(P[i][2], P[i - 1][2] + 0.03); // yol hiçbir yerde inmez
    const son = P[n - 1][2], ZH = []; { const s = new Map(); P.forEach(p => { const k = Math.round((p[1] - Z0) / 8), a = s.get(k) || [0, 0]; a[0] += p[2]; a[1]++; s.set(k, a); }); for (let k = -1; k < 40; k++) { const a = s.get(k), z = Z0 + k * 8; if (z < ZT + 4 && a) ZH.push([z, a[0] / a[1]]); } ZH.unshift([-1e4, 0], [Z0 - 14, 0]); ZH.push([ZT + 9, son - 2], [ZT + 26, son * 0.62], [ZT + 46, son * 0.2], [ZT + 60, 0], [1e4, 0]); }
    const f = r => { let i = 1; while (r > ZH[i][0]) i++; const [a, b] = ZH[i - 1], [c, d] = ZH[i]; return mix(b, d, (r - a) / (c - a)); };
    const B0 = (x, z) => { const u = Math.abs(x - cx(cl(z, Z0, ZT))), k = sm(78, 16, u); return f(z) * k; };
    const F = P.map((p, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, up = p[3] > AYAK ? (tz * (TEPE[0] - p[0]) - tx * (TEPE[1] - p[1]) > 0 ? 1 : -1) : -tx >= 0 ? 1 : -1; return [tx, tz, tz * up, -tx * up]; });
    const kv = P.map((_, i) => { const a = P[Math.max(0, i - 5)], b = P[i], c = P[Math.min(n - 1, i + 5)], u = Math.atan2(b[0] - a[0], b[1] - a[1]), v = Math.atan2(c[0] - b[0], c[1] - b[1]); return Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))); });
    const wn = W.noise2(29), wd = P.map((_, i) => 1.8 + 0.5 * wn(i / 11, 5) + 0.95 * sm(0.35, 0.95, kv[i]) + (i > n - 9 ? 2 : 0)); { const c = wd.slice(); for (let i = 3; i < n - 3; i++) { let s = 0; for (let k = -3; k <= 3; k++) s += c[i + k]; wd[i] = s / 7; } }
    // temiz çizgi: iki tekerin bastığı yer yol içinde usul usul kayar
    const ln = W.noise2(88); for (let i = 0; i < n; i++) line[i] = cl((ln(i / 9, 2) - 0.5) * 2.2, -0.35, 0.35) * sm(0, 14, i) * sm(0, 14, n - i);
    // yan yönü firketede değişir; çizgi dünya koordinatında yumuşatılır ki kopmasın
    { const X = line.map((v, i) => v * F[i][2]), Z = line.map((v, i) => v * F[i][3]); for (let q = 0; q < 6; q++) for (const A of [X, Z]) { const c = A.slice(); for (let i = 1; i < n - 1; i++) A[i] = (c[i - 1] + 2 * c[i] + c[i + 1]) / 4; } w.lineX = X; w.lineZ = Z; for (let i = 0; i < n; i++) line[i] = X[i] * F[i][2] + Z[i] * F[i][3]; }

    /* 1) kaba yamaç: bir metrelik ızgarada kurulur, sonra pürüzsüz eğriyle ince araziye aktarılır */
    const lo = new Float32Array(N * N).fill(-1e9), hi = new Float32Array(N * N).fill(1e9), nd = new Float32Array(N * N).fill(1e9), nh = new Float32Array(N * N), ni = new Int32Array(N * N), cs = new Float32Array(N * N), cw = new Float32Array(N * N), R = 24;
    const each = (px, pz, r, fn) => { for (let j = Math.max(0, Math.ceil(pz + H - r)); j <= Math.min(G, Math.floor(pz + H + r)); j++) for (let k = Math.max(0, Math.ceil(px + H - r)); k <= Math.min(G, Math.floor(px + H + r)); k++) fn(k - H, j - H, k + j * N); };
    for (let i = 0; i < n; i += 3) { const [px, pz, ph] = P[i], u = ph - B0(px, pz); each(px, pz, 26, (x, z, m) => { const g = Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / 70); cs[m] += g * u; cw[m] += g; }); }
    for (const pass of [0, 1]) for (let i = 0; i < n; i++) { const [px, pz, ph] = P[i], hw = wd[i], [tx, tz] = F[i], g = (P[Math.min(n - 1, i + 1)][2] - P[Math.max(0, i - 1)][2]) / 2;
      each(px, pz, R, (X, Z, m) => { const x = X - px, z = Z - pz, d = Math.hypot(x, z); if (d > R) return; const e = Math.max(0, d - hw);
        if (!pass) { if (d - hw < nd[m]) { nd[m] = d - hw; ni[m] = i; nh[m] = ph + g * cl(x * tx + z * tz, -0.5, 0.5); } return; }
        const sl = 0.75 + 1.3 * nz(X / 13 + 31, Z / 13), ez = e * e / (e + 1.8); lo[m] = Math.max(lo[m], ph - 0.05 * Math.min(e, 1) - sl * ez - 0.06 * ez * ez); hi[m] = Math.min(hi[m], ph + 0.1 + (0.35 + sl) * e); }); }
    const ridge = (x, z) => Math.max(0, 1 - Math.abs(nz(x, z) - 0.5) * 3.2);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const m = i + j * N, x = i - H, z = j - H, wx = x + (nz(x / 41 + 3, z / 41) - 0.5) * 26, wz = z + (nz(x / 41, z / 41 + 21) - 0.5) * 20, uz = sm(3, 24, nd[m]), base = W.ova(x, z); let h = mix(B0(x, z), B0(wx, wz), uz), r = sm(3, 22, h), k = cw[m];
      if (k > 0) h += cs[m] / k * k / (k + 0.1); h += r * (uz * ((ridge(wx / 27, wz / 27) - 0.4) * 10 + (ridge(wx / 11 + 5, wz / 11) - 0.45) * 3.5) + (nz(x / 4.5, z / 4.5) - 0.5) * 1.5);
      const u = h - base; h = base + (u > 6 ? u : u < -6 ? 0 : (u + 6) ** 2 / 24); h1[m] = nd[m] <= 0 ? nh[m] : mix(base, lo[m] > hi[m] ? (lo[m] + hi[m]) / 2 : cl(h, lo[m], hi[m]), sm(138.5, 126, Math.max(Math.abs(x), Math.abs(z)))); }
    for (let it = 0; it < 6; it++) { const c = h1.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const m = i + j * N; if (nd[m] < 0.7 || it > 2 && nd[m] > 14) continue; const a = (c[m - 1] + c[m + 1] + c[m - N] + c[m + N]) / 4; h1[m] += (a - c[m]) * Math.min(0.75, 0.2 + Math.abs(a - c[m]) * 0.3); } }

    /* 2) yol: yarım metrelik arazide en yakın yol parçasına göre sürekli (boyuna s, enine v) adresi bulunur */
    const M = t.n + 1, dS = new Float32Array(M * M).fill(1e9), sS = new Float32Array(M * M), vS = new Float32Array(M * M);
    for (let i = 0; i < n - 1; i++) { const A = P[i], C = P[i + 1], dx = C[0] - A[0], dz = C[1] - A[1], L = dx * dx + dz * dz || 1, q = 6;
      for (let j = Math.max(0, Math.ceil((A[1] - q + H) * 2)); j <= Math.min(t.n, (A[1] + q + H) * 2); j++) for (let k = Math.max(0, Math.ceil((A[0] - q + H) * 2)); k <= Math.min(t.n, (A[0] + q + H) * 2); k++) { const x = k / 2 - H - A[0], z = j / 2 - H - A[1], u = cl((x * dx + z * dz) / L, 0, 1), d = Math.hypot(x - dx * u, z - dz * u), m = k + j * M; if (d < dS[m]) { dS[m] = d; sS[m] = i + u; vS[m] = (x - dx * u) * F[i][2] + (z - dz * u) * F[i][3]; } } }
    const lerp = (A, s) => { const i = Math.min(n - 2, Math.floor(s)); return mix(A[i], A[i + 1], s - i); }, PH = P.map(p => p[2]), IZ = 0.69;
    const Q = W.rng(41), bl = new Map(), put = (i, v, r, h) => { i = cl(Math.round(i), 0, n - 1); const a = Q() * PI, b = { x: P[i][0] + F[i][2] * v + F[i][0] * (Q() - 0.5), z: P[i][1] + F[i][3] * v + F[i][1] * (Q() - 0.5), r, h, c: Math.cos(a), s: Math.sin(a), e: 0.72 + Q() * 0.28, f: Q() * 6.28 }; for (let k = i - 2; k <= i + 2; k++) { if (!bl.has(k)) bl.set(k, []); bl.get(k).push(b); } };
    const rocks = (i0, l, a, dens) => { for (let k = 0; k < l * dens; k++) { const i = i0 + Q() * l, j = cl(Math.round(i), 0, n - 1), v = (Q() * 2 - 1) * (wd[j] + 0.35), r = 0.4 + Q() ** 1.6 * 0.5, c = line[j], teker = Math.min(Math.abs(v - c - IZ), Math.abs(v - c + IZ)), orta = Math.abs(v - c); let h = a * (0.5 + r * 0.75); if (teker < r * 0.75 + 0.1) h *= 0.42; else if (orta < 0.6) h = Math.min(h, 0.07); else h *= 1.3; put(i, v, r, h); } };
    rocks(8, n - 14, 0.07, 0.45);
    for (const e of E) { if (e.ty === 'tas') rocks(e.i, e.l, e.a, 2.2);
      if (e.ty === 'cukur') for (let k = 1, y = 1; k < e.l - 1; k += 1.9 + Q() * 0.5, y = -y) { const j = Math.round(e.i + k), r = 0.62 + Q() * 0.25; put(j, line[j] + y * (IZ + r * 0.5), r, -e.a); if (Q() < 0.4) put(j + 1, line[j], 0.5, -e.a * 0.8); } }
    const by = new Map(); E.forEach(e => { for (let k = -3; k <= e.l + 3; k++) { const i = e.i + k; if (!by.has(i)) by.set(i, []); by.get(i).push(e); } });
    const env = (k, l) => sm(-1.5, 2, k) * sm(l + 1.5, l - 2, k), gs = (x, s) => Math.exp(-((x / s) ** 2));
    const shape = (s, v, x, z) => { let h = 0, up = 0, dn = 0; const c = lerp(line, s);
      for (const e of by.get(Math.round(s)) || []) { const k = s - e.i, q = env(k, e.l), a = e.a;
        if (e.ty === 'yan') h += q * v * Math.tan(a / 57.3);
        else if (e.ty === 'iz') h -= q * a * (gs(v - c - IZ, 0.4) + gs(v - c + IZ, 0.4)) * (0.75 + 0.5 * nz(s / 3, 7));
        else if (e.ty === 'olta') h -= q * a * gs(v - c, 0.38) * (0.8 + 0.4 * nz(s / 2.5, 3));
        else if (e.ty === 'yarik') for (let g = 3; g < e.l; g += 4.5) h -= a * gs(k - g + v * (g % 9 < 4.5 ? 0.8 : -0.8) + (nz(v * 0.9, g) - 0.5) * 1.2, 0.55);
        else if (e.ty === 'basamak') { const p = 4, L = Math.floor(e.l / p) * p, y = cl(k + (nz(v / 1.3, e.i) - 0.5) * 1.4, 0, L) / p, o = y - Math.floor(y); h += a * (Math.floor(y) + sm(0.36, 0.64, o) - cl(k, 0, L) / p); }
        else if (e.ty === 'dik') h += q * (nz(x / 0.9, z / 0.9) - 0.5) * 0.12; }
      for (const b of bl.get(Math.round(s)) || []) { const dx = x - b.x, dz = z - b.z, u = dx * b.c + dz * b.s, y = (dz * b.c - dx * b.s) / b.e, d = Math.hypot(u, y) / (b.r * (1 + 0.13 * Math.sin(3 * Math.atan2(y, u) + b.f))); if (d >= 1) continue; const g = (1 - d * d) ** (b.h > 0 ? 1.25 : 1.6) * b.h; if (g > up) up = g; if (g < dn) dn = g; }
      return [h + up + dn, up]; };
    const h3 = (u, v) => { const i = cl(Math.floor(u + 0.5), 1, G - 1), j = cl(Math.floor(v + 0.5), 1, G - 1), s = u - i, q = v - j, a = [0.5 * (0.5 - s) ** 2, 0.75 - s * s, 0.5 * (0.5 + s) ** 2], b = [0.5 * (0.5 - q) ** 2, 0.75 - q * q, 0.5 * (0.5 + q) ** 2]; let o = 0; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) o += a[x] * b[y] * h1[i + x - 1 + (j + y - 1) * N]; return o; };
    const ed = new Float32Array(M * M).fill(9), rk = new Float32Array(M * M);
    for (let j = 0; j < M; j++) for (let k = 0; k < M; k++) { const m = k + j * M, x = k / 2 - H, z = j / 2 - H; let h = h3(k / 2, j / 2);
      if (dS[m] < 5.5) { const s = sS[m], e = ed[m] = dS[m] - lerp(wd, s) + (nz(x / 1.9, z / 1.9) - 0.5) * 0.7;
        if (e < 1.4) { const [q, up] = shape(s, vS[m], x, z); rk[m] = up; h = mix(lerp(PH, s) + q + (nz(x / 2.6, z / 2.6) - 0.5) * 0.12 + (nz(x / 1.1, z / 1.1) - 0.5) * 0.05, h, sm(-0.1, 1.4, e)); } }
      t.h[m] = h; }
    t.kenarYumusat(44, m => ed[m] > 0.1);
    const gr = (x, z, d = 0.7) => Math.hypot(t.height(x + d, z) - t.height(x - d, z), t.height(x, z + d) - t.height(x, z - d)) / (2 * d), on = (o, ty) => (by.get(o) || []).some(e => e.ty === ty && o >= e.i - 1 && o <= e.i + e.l + 1);
    for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) { const x = (i + 0.5) / 2 - H, z = (j + 0.5) / 2 - H, m = i + j * M, e = Math.min(ed[m], ed[m + 1], ed[m + M], ed[m + M + 1]); let q;
      if (e < 0.15) { const o = Math.round(sS[m]); q = (rk[m] + rk[m + 1] + rk[m + M] + rk[m + M + 1]) / 4 > 0.05 || on(o, 'dik') || on(o, 'basamak') ? 6 : 0; }
      else { const g = gr(x, z), h = t.height(x, z); q = g > 0.95 || g > 0.6 && nz(x / 9, z / 9 + 4) > 0.62 || h > 60 + 30 * nz(x / 12, z / 12 + 9) ? 6 : 1; }
      t.s[i + j * t.n] = q; }
    const yaw = i => Math.atan2(F[i][0], F[i][1]);
    w.start = { x: P[4][0], z: P[4][1], yaw: yaw(4) };
    for (let k = 1; k <= AYAK; k++) { const i = at0(k + 0.02); w.add('kapi', P[i][0], P[i][1], yaw(i), { w: 2 * wd[i] + 0.3 }); } w.add('kapi', P[n - 4][0], P[n - 4][1], yaw(n - 4), { w: 5 });
    const cell = (x, z) => Math.round((x + H) * 2) + Math.round((z + H) * 2) * M;
    for (let k = 0, c = 0; k < 7000 && c < 240; k++) { const x = (Q() - 0.5) * 266, z = (Q() - 0.5) * 266, m = cell(x, z); if (ed[m] < 2.1 || gr(x, z) > 0.75 || t.height(x, z) > 66 || nz(x / 24 + 9, z / 24) < 0.38) continue; w.add('agac', x, z, Q() * 6, { h: 3.6 + Q() * 3.6, w: 1.7 + Q() * 1.1 }); c++; }
    for (let k = 0, c = 0; k < 5000 && c < 70; k++) { const x = (Q() - 0.5) * 262, z = (Q() - 0.5) * 262, m = cell(x, z), h = 0.35 + Q() ** 2 * 1.5; if (ed[m] < 0.9 + h || gr(x, z) > 0.85) continue; w.add('kaya', x, z, Q() * 6, { w: h * 2, h, seed: k }); c++; }
  } };
  if (typeof module !== 'undefined') module.exports = W.COURSES.yilan;
})();
