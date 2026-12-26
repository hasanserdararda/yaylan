// Görev parkurları: dere yolu, yük tepesi, dar geçit. Serbest sürüşte de seçilebilir.
'use strict';
(function () {
  const node = typeof COURSES === 'undefined', W0 = node ? require('./world.js') : { COURSES, Terrain, PIECES }, CALI = W0.PIECES.cali ? 'cali' : 'agac';
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const nz = (() => { const g = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + 7717; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }, one = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; }; return (x, z) => one(x, z) * 0.65 + one(x * 2.3 + 7, z * 2.3) * 0.35; })();
  const doldur = (w, H, S) => { const t = w.terrain = new W0.Terrain(200, 1), N = t.n + 1; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) t.h[i + j * N] = H(i - t.half, j - t.half); for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) t.s[i + j * t.n] = S(i + 0.5 - t.half, j + 0.5 - t.half); };

  // üç dere geçişi giderek derinleşir; yan taraftaki göl araçların yüzüp battığı derinliktedir
  W0.COURSES.dere = { name: 'Dere yolu', build(w) {
    const DERE = [[-46, 8.5, 0.36], [-4, 10, 0.55], [42, 11, 0.7]], yol = z => 11 * Math.sin((z + 86) / 19) * sm(-86, -60, z), egim = z => (yol(z + 1) - yol(z - 1)) / 2;
    const yan = (x, z) => Math.abs(x - yol(z)) / Math.hypot(1, egim(z)), duz = z => Math.min(1, ...DERE.map(d => sm(6, 17, Math.abs(z - d[0]))));
    doldur(w, (x, z) => { const y = yan(x, z), k = duz(z); return k * (nz(x / 17 + 3, z / 17) * 4.4 - 1.6) * sm(2.5, 16, y) + k * 0.5 * (nz(z / 13 + 40, 2) - 0.5) + 9 * sm(62, 98, Math.abs(x)) * nz(x / 22, z / 22 + 9) - 0.2 * k * sm(3.6, 2.4, y); },
      (x, z) => { const y = yan(x, z) + (nz(x / 3, z / 3) - 0.5) * 1.6; for (const [a, l] of DERE) if (Math.abs(z - a) < l / 2 + 1 + nz(x / 5, 4) * 1.6 && Math.abs(x) < 74) return y < 4 ? 0 : nz(x / 6, z / 6 + 20) > 0.56 ? 2 : 0; return y < 3 ? 0 : 1; });
    w.start = { x: yol(-84), z: -84, yaw: Math.atan(egim(-84)) };
    for (const [z, l, h] of DERE) w.add('gol', 0, z, 0, { w: 150, l, h });
    w.add('gol', -52, 19, 0.3, { w: 34, l: 25, h: 1.9 });
    w.golKaz(); for (const z of [-70, -36, -16, 8, 27, 53, 82]) w.add('kapi', yol(z), z, Math.atan(egim(z)), { w: 5.6 });
    let k = 0; for (const [a, l] of DERE) for (const s of [-1, 1]) for (const d of [7, 13, 22, 34]) { k++; w.add('kaya', yol(a) + s * (d + 2 * Math.sin(k * 5)), a + Math.sin(k * 3) * l * 0.42, k, { w: 0.9 + 0.5 * Math.abs(Math.sin(k)), h: 0.7, l: 1, seed: k }); }
    for (let i = 0; i < 90; i++) { const x = (nz(i * 1.7, 3) - 0.5) * 230, z = -92 + i * 2.05; if (Math.abs(x) > 92 || yan(x, z) < 7 || DERE.some(d => Math.abs(z - d[0]) < d[1] / 2 + 1.5) || Math.hypot(x + 52, z - 19) < 23) continue; w.add(i % 3 ? 'agac' : CALI, x, z, i, i % 3 ? { h: 5 + 2 * Math.sin(i), w: 2.6 } : { w: 1.4, h: 0.9 }); }
  } };

  // tepeye dolanan tek yol. Yer yer dışa yatar, tümsekler yükü sallar
  const R = u => 66 - 55 * u, TUR = 1.72 * 2 * Math.PI, HY = u => 23 * (0.15 * u + 0.85 * sm(-0.12, 1.08, u)) - 1;
  W0.COURSES.yuktepe = { name: 'Yük tepesi', build(w) {
    const Y = []; for (let i = 0; i <= 420; i++) { const u = i / 420, a = u * TUR, r = R(u) + 2.6 * Math.sin(a * 4.3) * sm(0, 0.1, u) * sm(1, 0.9, u); Y.push([Math.sin(a) * r, -Math.cos(a) * r, HY(u), u]); }
    const yakin = (x, z) => { let e = 1e9, k = 0; for (let i = 0; i < Y.length; i += 6) { const d = (Y[i][0] - x) ** 2 + (Y[i][1] - z) ** 2; if (d < e) { e = d; k = i; } } for (let i = Math.max(0, k - 6); i <= Math.min(420, k + 6); i++) { const d = (Y[i][0] - x) ** 2 + (Y[i][1] - z) ** 2; if (d < e) { e = d; k = i; } } return [Math.sqrt(e), Y[k], k]; };
    doldur(w, (x, z) => {
      const r = Math.hypot(x, z), [d, p, k] = yakin(x, z), u = Math.max(0, Math.min(1, (66 - r) / 55)), dis = Math.sign(r - Math.hypot(p[0], p[1])), s = k / 420 * 330;
      const dag = HY(u) * sm(94, 66, r) + (nz(x / 13, z / 13) - 0.5) * 3 * sm(4, 12, d) + (nz(x / 30 + 5, z / 30) - 0.3) * 4 * sm(76, 96, r);
      const yol = p[2] - dis * d * 0.07 * Math.sin(s / 17) * sm(0, 0.12, p[3]) + 0.11 * Math.sin(s / 1.15) * sm(0.16, 0.3, nz(s / 24, 8) - 0.34) * (dis > 0 ? 1 : 0.35) * sm(0.96, 0.9, p[3]);
      return dag + (yol - dag) * sm(6.2, 3.1, d);
    }, (x, z) => { const [d] = yakin(x, z), e = d + (nz(x / 3, z / 3) - 0.5) * 1.3; return e < 3.1 || Math.hypot(x, z) < 9 ? 0 : nz(x / 8, z / 8 + 4) > 0.68 ? 6 : 1; });
    const yon = i => Math.atan2(Y[i + 2][0] - Y[i][0], Y[i + 2][1] - Y[i][1]); w.start = { x: Y[12][0], z: Y[12][1], yaw: yon(12) };
    for (const i of [32, 110, 190, 270, 345, 412]) w.add('kapi', Y[i][0], Y[i][1], yon(i), { w: 5.4 });
    for (let i = 0; i < 130; i++) { const a = i * 2.4, r = 20 + 74 * Math.sqrt(i / 130), x = Math.sin(a) * r, z = Math.cos(a) * r; if (yakin(x, z)[0] < 6.5) continue; w.add(i % 4 ? 'agac' : 'kaya', x, z, i, i % 4 ? { h: 4.6 + 2 * Math.sin(i), w: 2.5 } : { w: 1.8, h: 1, l: 1.7, seed: i }); }
    w.yol = Y;
  } };

  // sıkışık koni kapıları; görevde kapı genişliği sürülen araca göre ayarlanır
  W0.COURSES.gecit = { name: 'Dar geçit', build(w) {
    const K = [[0, -58], [1.6, -50], [-1.4, -41], [-4.6, -33], [-3.2, -23], [2.2, -15], [6.4, -6.5], [5.2, 3], [-0.4, 11], [-6, 19], [-5, 29], [0, 38]], yol = z => { for (let i = 1; i < K.length; i++) if (z < K[i][1]) { const u = sm(K[i - 1][1], K[i][1], z); return K[i - 1][0] + (K[i][0] - K[i - 1][0]) * u; } return 0; };
    doldur(w, (x, z) => 7 * sm(34, 80, Math.abs(x)) * nz(x / 21, z / 21), (x, z) => Math.abs(x - yol(z) * 0.6) < 9 + 1.5 * nz(z / 7, 2) && z > -82 && z < 60 ? 7 : 1);
    w.start = { x: 0, z: -70, yaw: 0 }; K.forEach(([x, z], i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(K.length - 1, i + 1)]; w.add('kapi', x, z, i && i < K.length - 1 ? Math.atan2(b[0] - a[0], b[1] - a[1]) * 0.8 : 0, { w: 3.1 }); });
    for (const s of [-1, 1]) for (let z = -70; z < 56; z += 15) w.add('agac', s * (22 + 5 * Math.sin(z)), z, z, { h: 5.5 + Math.sin(z), w: 2.5 });
  } };
})();
