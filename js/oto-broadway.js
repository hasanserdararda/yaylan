'use strict';

(globalThis.OTO ||= {}).broadway = k => {
  const { M, S, X, base, hood, roof, zf, zr, ax, ar, mix, sm, cl,
    raw, quad, grid, tube, rbox, cyl, loft, seam, cabin, exhaust } = k;
  const { abs, min, max, sin, cos, PI } = Math;
  const b = hood, t = roof - 0.05, g0 = -1.495, g1 = 0.81, t0 = -1.052, t1 = 0.318;
  const ic = { z0: g0 + 0.01, z1: g1, zs: -ax + ar + 0.025,
    fl: base + 0.055, fh: ar + 0.045, F: z => z < ic.zs ? ic.fh : ic.fl };
  const front = zf - 0.134, back = zr + 0.123;
  const top = z => b + 0.022 * sm((-z - 0.55) / 1.1) - 0.115 * max(0, z - g1);
  const arch = S.map(s => ({ z: s * ax, r: ar, cy: s < 0 ? -0.036 : 0, p: s < 0 ? 2.85 : 2.38 }));
  const R = loft({
    ic, z0: back, z1: front, top, sill: z => base + 0.018 + 0.117 * sm((abs(z) - 1.48) / 0.14),
    half: z => X - 0.029 * sm((abs(z) - 1) / 0.93),
    arch,
    cr: 0.024, crown: 0.016, tuck: 0.055, lean: 0.033, flare: 0.009,
    er0: 0, er1: 0, face: 0, nose: y => 0.29 * max(0, y - 0.255),
    tail: y => 0.065 * (y - 0.28),
    extra: [ic.z0, ic.z1, ic.zs, g0, -0.55]
  });
  const glassWidth = 0.762, rearIn = 0.062;
  const windows = [[0.125, 0.547, 0.024], [0.579, 0.959, 0.023]];
  const C = cabin({ ic, b, t, g0, g1, t0, t1, w: glassWidth, tum: 0.145, rows: 2,
    win: windows,
    rearIn, bow: 0.047, crown: 0.01 });
  for (const s of S) {
    const side = y => s * (C.sx(y) - 0.006);
    tube([0.032, 0.16, 0.31, t - b - 0.053].map(h => [side(b + h), b + h, -0.909]), 0.012, M.dark);
    tube([[s * C.wt, t, t0], [s * C.wt, t, t1]], 0.009, M.dark);
    tube([[s * (C.wt + 0.008), t, t0], [s * (C.wt + 0.008), t, t1]], 0.003, M.metal);
  }

  // Her satır bir kesit noktası: yükseklik, alın girintisi, yan genişlik, üstteki yüz.
  const profile = [
    [-0.052, 0.167, 0.727, M.body], [-0.054, 0.060, 0.758, M.body],
    [-0.048, 0.035, 0.768, M.body], [-0.035, 0.028, 0.773, M.body],
    [-0.016, 0.029, 0.776, M.body], [0.025, 0.056, 0.791, M.body],
    [0.058, 0.055, 0.799, M.body], [0.136, 0.022, 0.814, M.body],
    [0.145, 0.019, 0.815, M.dark], [0.151, 0.012, 0.819, M.two],
    [0.166, 0.004, 0.824, M.two], [0.198, 0.001, 0.826, M.dark],
    [0.203, 0.004, 0.823, M.body], [0.211, 0.004, 0.823, M.dark],
    [0.216, 0, 0.827, M.two], [0.234, 0, 0.827, M.two],
    [0.244, 0.006, 0.824, M.two], [0.249, 0.017, 0.817, M.two],
    [0.249, 0.155, 0.786]
  ];
  const sweep = x => 0.027 * (x / 0.703) ** 2;
  for (const d of S) {
    k.kap(d > 0 ? 'on' : 'arka', true);
    const end = d > 0 ? zf : -zr;
    const pt = (i, j) => {
      const [h, inset, width] = profile[j];
      const y = h + (d < 0 ? 0.025 : 0);
      const z = end - inset;
      if (i <= 12) {
        const x = 0.703 * i / 12;
        return [x, y, z - sweep(x)];
      }
      const a = min(1, (i - 12) / 8) * PI / 2;
      const corner = end - 0.195;
      if (i <= 20) return [0.703 + (width - 0.703) * sin(a), y,
        corner + (z - 0.027 - corner) * cos(a)];
      const u = (i - 20) / 8;
      const { cy, p } = arch[d > 0 ? 1 : 0];
      const limit = ax + ar * (1 - (max(0, y - cy) / ar) ** p) ** (1 / p);
      const l = mix(corner, limit + 0.003, u);
      return [width + u * mix(0.011, 0.003, sm((width - 0.799) / 0.016)), y, l];
    };
    for (const s of S) {
      const at = (i, j) => { const [x, y, z] = pt(i, j); return [s * x, y, d * z]; };
      const strips = new Map();
      for (let j = 0; j < profile.length - 1; j++) {
        const m = profile[j][3];
        if (!strips.has(m)) strips.set(m, []);
        for (let i = 0; i < 28; i++)
          quad(strips.get(m), at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), s !== d);
      }
      // Kenarı davlumbaza doğru katla.
      for (let j = 0; j < profile.length - 1; j++) {
        const p = at(28, j), q = at(28, j + 1);
        const fold = ([x, y, z]) => [x - s * 0.062, y, z + d * 0.011];
        quad(strips.get(profile[j][3]), p, fold(p), fold(q), q, s !== d);
      }
      for (const [m, a] of strips) raw(a, m, 0.83);
    }
    k.kap();
  }

  // Far ve stopların açınımı. Dış uç çeyrek yayla yan saca döner.
  const face = (d, x, y, off) => {
    const s = Math.sign(x), e = d > 0 ? front : back;
    const w = R.side(e, y) + 0.008, r = 0.044, l = w - r;
    const u = abs(x), a = cl((u - l) / r, 0, PI / 2);
    const z = R.zz(e, y) + d * (0.033 + 0.018 * (1 - min(u / l, 1) ** 2));
    return [s * (min(u, l) + sin(a) * (r + off)), y,
      z + d * (cos(a) * (r + off) - r - max(0, u - l - r * PI / 2))];
  };
  const panel = (d, m, x0, x1, y0, y1, off, tilt = 0, n = 24) => {
    grid(n, y1 - y0 < 0.015 ? 1 : 3, (u, v) => {
      const x = mix(x0, x1, u) + v * tilt;
      return face(d, x, mix(y0, y1, v), off);
    }, m, (x1 < x0) !== (d < 0));
  };
  // Alın sacının üst ve alt kıvrımı
  for (const d of S) {
    const e = d > 0 ? front : back;
    const bottom = d > 0 ? 0.249 : 0.274, hi = d > 0 ? 0.425 : 0.559;
    for (const s of S) {
      panel(d, M.body, 0, s * 0.842, bottom, hi, 0, 0, 48);
      grid(1, 6, (u, v) => {
        const [x, y, z] = face(d, s * 0.842, mix(bottom, hi, v), 0);
        return [x - s * 0.028 * u, y, z - d * 0.004 * u];
      }, M.body, s !== d);
      grid(44, 4, (u, v) => {
        const [x, , z] = face(d, s * u * 0.842, hi, 0);
        const xx = x * (1 - v * 0.048);
        return [xx, mix(hi, R.topY(xx, e) - 0.001, 1 - (1 - v) ** 2),
          mix(z, R.zz(e, R.topY(xx, e)) - d * 0.009, v ** 1.6)];
      }, M.body, s !== d);
    }
  }
  panel(1, M.inner, -0.79, 0.79, 0.265, 0.424, 0.002, 0, 76);
  grid(20, 3, (u, v) => face(1, (u * 2 - 1) * (0.407 + 0.026 * v),
    mix(0.317, 0.417, v), 0.009), M.body);
  for (const s of S) {
    const lamp = (m, l, r, y0, y1, h, tilt = 0.03) =>
      panel(1, m, s * l, s * r, y0, y1, h, s * tilt);
    lamp(M.dark, 0.402, 0.83, 0.262, 0.425, 0.004, 0.012);
    lamp(M.chrome, 0.411, 0.693, 0.269, 0.418, 0.007);
    // Parabolik reflektör, difüzör ve dikey cam prizması
    grid(18, 10, (u, v) => {
      const a = u * 2 - 1, b = v * 2 - 1;
      return face(1, s * (0.42 + 0.265 * u + 0.03 * v), 0.276 + 0.134 * v,
        0.009 + 0.01 * (a * a + b * b) / 2);
    }, M.white, s < 0);
    // Reflektörün üst ve alt fasetleri
    for (const dir of S) {
      grid(16, 4, (u, v) => {
        const c = (u - 0.5) * 2;
        const y = 0.341 + dir * mix(0.016 + 0.035 * c * c, 0.055, v);
        return face(1, s * (0.569 + 0.12 * c + (y - 0.341) * 0.21), y, 0.015 + 0.005 * v * v);
      }, dir > 0 ? M.chrome : M.white, dir !== s);
    }
    grid(16, 3, (u, v) => face(1, s * (0.569 + 0.042 * v * cos(2 * PI * u)),
      0.342 + 0.026 * v * sin(2 * PI * u), 0.018 - 0.004 * v), M.chrome, s > 0);
    grid(14, 1, (u, v) => face(1, s * (0.569 + 0.052 * v * cos(2 * PI * u)),
      0.342 + 0.034 * v * sin(2 * PI * u), 0.0205), M.lamp, s > 0);
    for (let i = 0; i < 14; i++) {
      const x = 0.427 + i * 0.0188;
      grid(2, 6, (u, v) => face(1, s * (x + 0.0025 * u + 0.03 * v), 0.277 + 0.132 * v,
        0.02 + 0.002 * sin(PI * u)), M.chrome, s < 0);
    }
    for (const y of [0.292, 0.393])
      panel(1, M.metal, s * (0.425 + (y - 0.28) * 0.205), s * (0.684 + (y - 0.28) * 0.205), y, y + 0.003, 0.019);
    lamp(M.white, 0.702, 0.82, 0.27, 0.416, 0.009, 0.024);
    for (let i = 0; i < 7; i++) {
      const x = 0.708 + i * 0.016;
      panel(1, M.metal, s * x, s * (x + 0.003), 0.272, 0.414, 0.011, s * 0.022, 2);
    }
    grid(22, 6, (u, v) => face(1, s * (0.411 + 0.282 * u + 0.03 * v), 0.269 + 0.149 * v,
      0.023 + 0.005 * sin(PI * u) * sin(PI * v)), M.lens, s < 0);
    lamp(M.lens, 0.701, 0.82, 0.269, 0.418, 0.015, 0.024);
    const tail = (m, l, r, y0, y1, h) => panel(-1, m, s * l, s * r, y0, y1, h);
    tail(M.dark, 0.375, 0.847, 0.295, 0.493, 0.004);
    tail(M.red, 0.385, 0.836, 0.305, 0.412, 0.009);
    tail(M.two, 0.385, 0.836, 0.416, 0.484, 0.009);
    for (const x of [0.524, 0.66])
      panel(-1, M.dark, s * x, s * (x + 0.004), 0.305, 0.483, 0.011, 0, 2);
    for (const y of [0.428, 0.442, 0.456, 0.47])
      tail(M.metal, 0.387, 0.834, y, y + 0.0025, 0.011);
    for (const y of [0.315, 0.401])
      tail(M.two, 0.387, 0.834, y, y + 0.002, 0.011);
  }
  panel(-1, M.two, -0.375, 0.375, 0.298, 0.493, 0.003);
  cyl(M.dark, 0.025, 0.019, 0, 0.528, face(-1, 0, 0.528, 0.005)[2]);
  cyl(M.metal, 0.011, 0.006, 0, 0.528, face(-1, 0, 0.528, 0.015)[2]);
  const plate = (z, y, d) => {
    rbox(M.dark, 0.508, 0.124, 0.052, 0, y, z - d * 0.0165, 0.008);
    rbox(M.white, 0.486, 0.104, 0.005, 0, y, z + 0.011 * d, 0.002);
  };
  k.kap('on'); plate(zf + 0.006, 0.143, 1); k.kap();
  plate(back - 0.061, 0.395, -1);
  // Alt hava girişi ve sisler
  k.kap('on');
  const inlet = (m, l, r, lo, hi, h) => grid(18, 1, (u, v) => {
    const x = mix(l, r, u), y = mix(lo, hi, v);
    return [x, y, zf - 0.055 + (y - 0.058) * 0.423 - sweep(x) + h];
  }, m, r < l);
  inlet(M.inner, -0.644, 0.644, 0.037, 0.124, 0.013);
  // Izgaranın dört kenarını etek sacına geri döndür.
  for (const s of S) {
    grid(20, 1, (u, v) => {
      const x = mix(-0.644, 0.644, u), y = s > 0 ? 0.124 : 0.037;
      return [x, y, zf - 0.055 + (y - 0.058) * 0.423 - sweep(x) + 0.013 - 0.018 * v];
    }, M.dark, s < 0);
    grid(1, 1, (u, v) => {
      const x = s * 0.644, y = mix(0.037, 0.124, u);
      return [x, y, zf - 0.055 + (y - 0.058) * 0.423 - sweep(x) + 0.013 - 0.018 * v];
    }, M.dark, s > 0);
  }
  for (const s of S) {
    inlet(M.amber, s * 0.501, s * 0.628, 0.047, 0.114, 0.017);
    for (let i = 0; i < 9; i++) {
      const x = s * (0.509 + i * 0.0135);
      grid(1, 1, (u, v) => {
        const y = mix(0.054, 0.107, v);
        return [x + s * 0.0025 * u, y, zf - 0.036 + (y - 0.058) * 0.423 - sweep(x)];
      }, M.lamp, s < 0);
    }
    inlet(M.lens, s * 0.501, s * 0.628, 0.047, 0.114, 0.021);
  }
  for (const x of [-0.445, -0.33, -0.218, -0.1, 0, 0.1, 0.218, 0.33, 0.445])
    grid(1, 1, (u, v) => [x + 0.009 * u, 0.038 + 0.082 * v, zf - 0.048 + 0.035 * v - sweep(x)], M.two);
  for (const y of [0.062, 0.09]) inlet(M.two, -0.49, 0.49, y, y + 0.007, 0.018);
  k.kap();

  // Kapı aralıkları, omuz ve koruma çıtası
  const mid = mix(g0, g1, 0.563), door = -1.205;
  const belt = z => 0.208 - 0.009 * z;
  const shoulder = z => top(z) - 0.092;
  for (const s of S) {
    seam(R, s, [[0.764, b - 0.022], [0.793, 0.29], [0.792, 0.096],
      [0.761, -0.016], [0.719, -0.035], [-0.749, -0.035],
      [-0.79, 0.045], [-0.814, 0.126], [-0.826, 0.218]], 0.0028);
    seam(R, s, [[mid, b - 0.022], [mid + 0.025, 0.13], [mid + 0.048, 0.018],
      [mid + 0.082, -0.035]], 0.0027);
    seam(R, s, [[door, top(door) - 0.024], [door + 0.014, 0.37],
      ...[-1.14, -1.06, -1, -0.94, -0.906, -0.875, -0.85, -0.84].map(z =>
        [z, max(0.218, R.edge(z - 0.041) + 0.034)]), [-0.826, 0.218]], 0.0025);
    const strip = (a, e, y, h, m, off, n = 32) => grid(n, 1, (u, v) => {
      const z = mix(a, e, u);
      return R.at(s, z, y(z) + h * v, off);
    }, m, s > 0);
    strip(back + 0.018, front - 0.04, shoulder, 0.006, M.two, 0.002, 72);
    strip(back + 0.035, front - 0.065, z => shoulder(z) + 0.012, 0.003, M.body, 0.003, 72);
    strip(-0.844, 0.844, () => base + 0.032, 0.015, M.two, 0.002);
    const band = [[-0.035, -0.004], [-0.034, 0.01], [-0.024, 0.015], [0.008, 0.016],
      [0.012, 0.014], [0.018, 0.014], [0.024, 0.016], [0.033, 0.012], [0.034, -0.004]];
    for (const [a, e] of [[-0.9, mid + 0.015], [mid + 0.021, 0.79], [0.796, 0.89]]) {
      const A = [];
      const at = (u, j) => {
        const [h, off] = band[j];
        const z = mix(a, e, u);
        return R.at(s, z, belt(z) + h, off);
      };
      for (let j = 0; j < band.length - 1; j++) for (let i = 0; i < 14; i++)
        quad(A, at(i / 14, j), at((i + 1) / 14, j), at((i + 1) / 14, j + 1), at(i / 14, j + 1), s > 0);
      for (const u of [0, 1]) {
        const fold = ([x, y, z]) => [x - s * 0.023, y, z];
        for (let j = 1; j < band.length - 2; j++) {
          const p = at(u, j), q = at(u, j + 1);
          quad(A, p, q, fold(q), fold(p), (s > 0) !== (u > 0));
        }
      }
      raw(A, M.two, 0.84);
      strip(a, e, z => belt(z) + 0.012, 0.005, M.metal, 0.016);
    }
    // Kapı kolu yuvası ve anahtar deliği
    for (const z of [mid + 0.113, door + 0.144]) {
      const y = shoulder(z) - 0.042;
      rbox(M.dark, 0.018, 0.062, 0.122, ...R.at(s, z, y - 0.01, 0.003), 0.009);
      rbox(M.two, 0.026, 0.039, 0.171, ...R.at(s, z, y + 0.012, 0.01), 0.01);
    }
    cyl(M.dark, 0.014, 0.008, ...R.at(s, mid + 0.08, 0.343, 0.002), 'x');
    cyl(M.chrome, 0.009, 0.01, ...R.at(s, mid + 0.08, 0.343, 0.003), 'x');
    // Kısa ayaklı dikdörtgen ayna
    rbox(M.dark, 0.069, 0.105, 0.082, s * 0.772, b + 0.015, 0.682, 0.019,
      (x, y, z) => [x - y * s * 0.32, y, z - y * 0.34]);
    rbox(M.dark, 0.197, 0.124, 0.09, s * 0.878, b + 0.075, 0.66, 0.026,
      (x, y, z) => [x, y + 0.046 * s * x, z - 0.21 * s * x]);
    rbox(M.chrome, 0.168, 0.097, 0.008, s * 0.878, b + 0.075, 0.616, 0.004,
      (x, y, z) => [x, y + 0.046 * s * x, z - 0.21 * s * x]);
    for (const z of [-ax, ax]) rbox(M.dark, 0.212, 0.184, 0.017, s * 0.684, -0.064, z - ar - 0.01,
      0.008, (x, y, d) => [x, y, d + 0.15 * y]);
  }
  // Hafif kalkık bagaj dudağı
  rbox(M.body, 1.49, 0.028, 0.116, 0, 0.604, back + 0.01, 0.013,
    (x, y, z) => [x, y - 0.21 * z - 0.026 * x * x, z + 0.042 * x * x]);
  exhaust(0.485, zr + 0.127);

  // Kaput, bagaj kapağı, cam altı ızgarası
  const lid = (x, z, dy = 0.001) => {
    const y = R.topY(x, z);
    return [x, y + dy, R.zz(z, y)];
  };
  const samples = (n, f) => Array.from({length: n + 1}, (_, i) => f(i / n));
  for (const [a, e, w0, w1] of [[g1 + 0.097, front, 0.699, 0.711], [g0 - 0.059, back + 0.07, 0.669, 0.701]]) {
    tube(samples(12, u => lid((2 * u - 1) * w0, a)), 0.0028, M.dark, 5);
    for (const s of S)
      tube(samples(8, u => lid(s * mix(w0, w1, u), mix(a, e, u))), 0.0028, M.dark, 5);
  }
  for (const s of S) {
    for (let i = 0; i < 11; i++) {
      const x = s * (0.154 + i * 0.031);
      grid(1, 1, (u, v) => lid(x + 0.019 * u, 0.921 + 0.052 * v, 0.0016), M.inner, true);
    }
    const x = s * 0.31;
    tube([C.fm(x - 0.169, 0.019, -0.003), C.fm(x - 0.169, 0.021, 0.012), C.fm(x + 0.065, 0.076, 0.013)], 0.007, M.dark, 6);
    tube(samples(6, u => C.fm(x - 0.263 + 0.515 * u, 0.067 + 0.018 * u, 0.005)), 0.009, M.dark, 6);
    // Kapı çerçevesi, B direği ve cam sıyırıcı
    const post = (p, y, dx) => [s * (C.sx(y) + dx), y, mix(C.zR(y), C.zF(y), p)];
    for (const [p, foot] of [[0.106, door], [0.563, mid], [0.98, 0.764]]) {
      const v = samples(6, u => post(p, mix(b, t - 0.014, u), 0.001));
      tube(v, 0.003, M.dark, 5);
      const z = v[0][2];
      tube([v[0], [s * 0.773, top(z) + 0.001, z], R.at(s, foot, top(foot) - 0.024, 0.001)], 0.003, M.dark, 5);
    }
    for (const [p, q] of windows) {
      tube([post(p, b + 0.022, 0.001), post(q, b + 0.022, 0.001)], 0.006, M.dark, 6);
      tube([post(p, t - 0.042, 0.001), post(q, t - 0.042, 0.001)], 0.005, M.dark, 6);
    }
    // İnce kıvrılmış çamurluk ağzı
    for (const {z, r} of arch) {
      const rim = samples(22, u => {
        const a = z + r * 0.9999 * cos(PI * u);
        return R.at(s, a, R.edge(a) + 0.002);
      });
      tube(rim, 0.0055, M.body, 6);
    }
  }
  // Arka cam altı
  grid(16, 2, (u, v) => {
    const x = 2 * u - 1;
    return [x * 0.704, b + 0.022 + 0.015 * (1 - x * x), mix(g0 - 0.01 - 0.034 * (1 - x * x), -1.08, v)];
  }, M.dash, true);
  cyl(M.dark, 0.019, 0.021, 0, C.roofY - 0.002, t1 - 0.09, 'y');
  tube([[0, C.roofY - 0.002, t1 - 0.09], [0, C.roofY + 0.24, t1 - 0.663]], 0.0026, M.dark, 5);

  // İç fitili camın dış dudağına bağla.
  function seal(corners, r, map) {
    const points = [];
    for (let i = 0; i < 4; i++) {
      const a = corners[(i + 3) % 4], p = corners[i], q = corners[(i + 1) % 4];
      const near = other => {
        const f = r / Math.hypot(other[0] - p[0], other[1] - p[1]);
        return p.map((x, j) => mix(x, other[j], f));
      };
      const start = near(a), end = near(q);
      for (let j = 0; j <= 6; j++) {
        const u = j / 6;
        points.push(p.map((x, k) => mix(mix(start[k], x, u), mix(x, end[k], u), u)));
      }
    }
    const A = [];
    const n = points.length;
    const edge = points.map(([x, y], i) => {
      const a = points[(i + n - 1) % n], q = points[(i + 1) % n];
      const dx = q[0] - a[0], dy = q[1] - a[1], l = Math.hypot(dx, dy);
      return [x, y, -dy / l, dx / l];
    });
    for (let i = 0; i < n; i++) {
      const a = edge[i], q = edge[(i + 1) % n];
      const count = Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 0.065);
      const at = (u, h) => {
        const [x, y, nx, ny] = a.map((v, k) => mix(v, q[k], u));
        const off = mix(0.011, 0.004, h);
        return map(x + off * nx, y + off * ny, mix(-0.011, -0.03, h));
      };
      for (let j = 0; j < count; j++) for (const flip of [false, true])
        quad(A, at(j / count, 0), at((j + 1) / count, 0), at((j + 1) / count, 1), at(j / count, 1), flip);
    }
    raw(A, M.dark);
  }
  for (const s of S) {
    const w = glassWidth - 0.024 - (s > 0 ? 0.055 : rearIn);
    const h = t - b - 0.06;
    seal([[-w, 0.05], [w, 0.05], [w, h], [-w, h]], 0.05, s > 0 ? C.fm : C.rm);
    const at = (p, y) => [mix(C.zR(y), C.zF(y), p), y];
    for (const [p, q, r] of windows)
      seal([at(p, b + 0.035), at(q, b + 0.035), at(q, t - 0.055), at(p, t - 0.055)], r,
        (z, y, off) => [s * (C.sx(y) + off), y, z]);
  }
};
