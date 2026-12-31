'use strict';

(globalThis.OTO ||= {}).tofas = k => {
  const { M, S, X, base, roof, zf, zr, ax, ar, mix, sm, grid, raw, quad, tri,
    tube, bend, rbox, cyl, loft, cabin, patch, seam, exhaust } = k;
  const { abs, max, min, cos, sin, PI, sqrt } = Math;
  const seq = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const b = 0.575, t = roof - 0.05, g0 = -1.52, g1 = 0.785, t0 = -1.04, t1 = 0.398;
  const sill = base + 0.014, end = ax + ar, front = zf - 0.131, back = zr + 0.124;
  const bt = 0.242, rt = 0.248;
  const ic = {
    z0: -1.486, z1: g1, zs: -ax + ar + 0.018, fl: base + 0.055, fh: ar + 0.042,
    F: z => z < ic.zs ? ic.fh : ic.fl
  };

  // Belden yükselen arka omuz ve öne doğru alçalan kaput.
  const top = z => b - 0.006 + 0.06 * sm((-z - 1.09) / 0.25)
    - 0.068 * max(0, (z - g1) / (front - g1)) ** 1.35;
  const R = loft({
    ic, z0: back, z1: front, top,
    sill: z => abs(z) < ax ? sill : 0.015,
    half: z => X - 0.018 * sm((abs(z) - 1.26) / 0.65),
    arch: S.map(d => ({ z: ax * d, r: ar, cy: 0.014, p: 2.13 })),
    cr: 0.024, flare: 0.012, lean: 0.028, tuck: 0.044, crown: 0.018,
    er0: 0.042, er1: 0.044, face: 0.018,
    nose: y => 0.131 * (y - bt), tail: y => 0.075 * (y - rt),
    bulge: (x, z) => z < 0
      ? -0.026 * sm((0.755 - abs(x)) / 0.112) * sm((z + 1.75) / 0.19)
      : 0.019 * sm((z - g1) / 0.2) * sm((front - z) / 0.18)
      * sm((0.486 - abs(x)) / 0.073),
    extra: [ic.z0, ic.z1, ic.zs, -1.74, -1.64, -1.59, -1.54, -1.47, -1.34, -1.255, -1.185, -1.09, -end - 0.003, end + 0.003]
  });
  const C = cabin({
    ic, b, t, g0, g1, t0, t1, w: 0.765, tum: 0.161, rows: 2, bow: 0.046,
    crown: 0.01, rearIn: 0.048,
    win: [[0.127, 0.543, 0.035], [0.574, 0.958, 0.023]]
  });

  // Arka camın altına kadar uzanan pandizot.
  grid(20, 3, (u, v) => {
    const x = (2 * u - 1) * 0.734;
    return [x, b + 0.029 - v * 0.021, mix(C.rm(x, 0.04, -0.015)[2], -1.03, v)];
  }, M.dash, true);
  for (const s of S) {
    tube(seq(12, u => [s * (C.wt + 0.001), t - 0.008, mix(t0, t1, u)]), 0.006, M.dark, 6);
    rbox(M.dark, 0.175, 0.113, 0.092, s * 0.849, 0.652, 0.621, 0.026,
      (x, y, z) => [x * (1 - y * 0.74), y, z - s * x * 0.21]);
    rbox(M.dark, 0.164, 0.104, 0.024, s * 0.849, 0.652, 0.579, 0.011,
      (x, y, z) => [x * (1 - y * 0.74), y, z - s * x * 0.21]);
    rbox(M.chrome, 0.141, 0.081, 0.008, s * 0.849, 0.652, 0.567, 0.003,
      (x, y, z) => [x * (1 - y * 0.74), y, z - s * x * 0.21]);
    tube([[s * 0.743, 0.602, 0.659], [s * 0.806, 0.637, 0.618]], 0.023, M.dark);
  }

  // Tek kesiti yüz boyunca, çeyrek elips üzerinden ve çamurluğa kadar süpür.
  function bumper(d, height) {
    const far = d > 0 ? zf : -zr;
    const path = [];
    const x0 = 0.711, rad = X + 0.014 - x0, z0 = far - 0.15;
    for (const s of S) {
      const half = seq(12, u => [u * x0, far - 0.026 * u * u, 0, 1]);
      for (let i = 1; i <= 10; i++) {
        const a = PI * i / 20;
        half.push([x0 + rad * sin(a), z0 + 0.124 * cos(a), sin(a), cos(a)]);
      }
      for (const u of [0.4, 0.8, 0.95, 1]) half.push([X + 0.014, mix(z0, end, u), 1, 0]);
      if (s < 0) half.reverse();
      else half.shift();
      for (const [x, z, nx, nz] of half) path.push([s * x, z, s * nx, nz]);
    }
    // Derinlik, üst kenardan düşüş.
    const profile = [[0.15, 0.002], [0.034, 0], [0.014, 0.001], [0.004, 0.008],
      [0, 0.021], [0.003, 0.121], [0.005, 0.136], [0.016, 0.146],
      [0.017, 0.155], [0.018, 0.161], [0.03, 0.224], [0.036, 0.23], [0.049, 0.248], [0.069, 0.254], [0.15, 0.254]];
    const point = (i, j) => {
      const [x, z, nx, nz] = path[i], [q, h] = profile[j];
      const side = sm((z0 - z) / (z0 - end)), low = h / 0.254;
      const vent = d > 0 && (j === 9 || j === 10) ? 0.046 * sm((0.44 - abs(x)) / 0.044) : 0;
      const inset = 0.018 * sm((h - 0.132) / 0.125) * abs(nx) + q * (1 - abs(nx) * 0.59) + vent;
      const y = height - h * (d > 0 ? 1 : 0.92) + side * (0.001 - 0.014 * low);
      const lip = side * (ar - sqrt(max(0, ar * ar - max(0, y - 0.014) ** 2)));
      // İç kenarın dönüş merkezi sacın altında kalır.
      if (j === 0 || j === profile.length - 1) {
        const innerX = x * (0.688 / x0) + nx * (0.057 - rad * 0.688 / x0);
        const innerZ = z - 0.15 + 0.026 * min(1, (x / x0) ** 2)
          + 0.067 * (1 - nz) + 0.057 * side;
        return [innerX, y, d * (innerZ - lip)];
      }
      return [x - nx * inset + Math.sign(nx) * side * 0.006, y, d * (z - nz * inset - lip)];
    };
    const A = [], n = path.length - 1, m = profile.length - 1;
    for (let i = 0; i < n; i++) for (let j = 0; j <= m; j++) {
      const l = (j + 1) % (m + 1);
      quad(A, point(i, j), point(i, l), point(i + 1, l), point(i + 1, j), d < 0);
    }
    for (const i of [0, n]) for (let j = 1; j < m; j++)
      tri(A, point(i, 0), point(i, j), point(i, j + 1), (i === 0) !== (d < 0));
    raw(A, M.dark, 0.72);
  }
  k.kap('on', true); bumper(1, bt); k.kap();
  k.kap('arka', true); bumper(-1, rt); k.kap();

  // Ön eteğin alt dudağı ve tampon içine gömülü hava kanalının kanatları.
  k.kap('on');
  for (const h of [0.178, 0.201, 0.224]) {
    rbox(M.dark, 0.83, 0.009, 0.041, 0, bt - h, zf - 0.048 - (h - 0.18) * 0.2,
      0.003, (x, y, z) => [x, y, z - 0.026 * (x / 0.711) ** 2]);
  }
  k.kap();
  for (const d of S) {
    const z = d > 0 ? zf : zr;
    rbox(M.inner, 1.3, 0.1, 0.21, 0, -0.024, z - d * 0.2, 0.038,
      (x, y, a) => [x * (1 + y * 0.84), y + 0.013 * (x / 0.64) ** 4, a - d * 0.06 * (x / 0.64) ** 4]);
  }
  function plate(d, y, z) {
    rbox(M.inner, 0.537, 0.128, 0.022, 0, y, z, 0.009);
    rbox(M.white, 0.514, 0.107, 0.008, 0, y, z + d * 0.012, 0.003);
    for (const s of S) cyl(M.metal, 0.005, 0.003, s * 0.218, y, z + d * 0.016, 'z', 0.005, 8);
  }
  k.kap('on'); plate(1, bt - 0.091, zf + 0.004); k.kap();
  plate(-1, 0.383, R.faceZ(0, 0.383, -1) - 0.013);

  // Geçişteki enine ölçü, köşeden sonra yay boyunca ölçülür.
  function skin(d, x, y, off) {
    const z = d > 0 ? front : back, r = d > 0 ? 0.044 : 0.042;
    const w = R.side(z, y);
    if (abs(x) <= w) return [x, y, R.faceZ(x, y, d) + d * off];
    const len = abs(x) - w, angle = min(PI / 2, len / r);
    const zz = z - d * (r * (1 - cos(angle)) + max(0, len - PI * r / 2));
    return [Math.sign(x) * (R.side(zz, y) + off * sin(angle)), y, R.zz(zz, y) + d * off * cos(angle)];
  }
  function face(d, a, e, lo, hi, off, mat, n = 16, rows = 4) {
    grid(n, rows, (u, v) => skin(d, mix(a, e, u), mix(lo, hi, v), off),
      mat, (d < 0) !== (a > e), 0.35);
  }

  // Çevreyi kapatan pah. İç köşe ile dış köşe aynı izdüşümü kullanır.
  function rim(d, a, e, y0, y1, edge, depth, mat, steps = 10) {
    const sign = Math.sign(e - a);
    const outline = (u, v, k) => skin(d, mix(a + sign * k, e - sign * k, u),
      mix(y0 + k, y1 - k, v), mix(-0.002, depth, k / edge));
    const flip = (d < 0) !== (e < a);
    for (const j of [0, 1]) {
      grid(steps, 1, (u, v) => outline(u, j, v * edge), mat, j ? !flip : flip);
      grid(5, 1, (u, v) => outline(j, u, v * edge), mat, j ? flip : !flip);
    }
  }

  // İnce üst bant, arkasında siyah petek ve yatay panjurlar.
  const lo = bt + 0.018, hi = 0.459, gy = hi - 0.052;
  face(1, -0.39, 0.39, lo - 0.005, hi + 0.006, 0.006, M.inner);
  rim(1, -0.394, 0.394, gy - 0.006, hi, 0.006, 0.016, M.body);
  face(1, -0.386, 0.386, gy, hi - 0.006, 0.016, M.body);
  face(1, -0.383, 0.383, lo, lo + 0.008, 0.014, M.metal);
  for (let i = -22; i <= 22; i++) {
    const x = i * 0.0166;
    face(1, x - 0.0016, x + 0.0016, lo + 0.011, gy - 0.006, 0.008, M.two, 1, 1);
  }
  for (const y of [lo + 0.029, lo + 0.059, lo + 0.089, lo + 0.119]) {
    grid(18, 2, (u, v) => skin(1, mix(-0.377, 0.377, u), y + 0.008 * v,
      v === 1 ? 0.007 : 0.017), M.two, false, 0.8);
  }
  // Plaka havuzu ve kilit.
  face(-1, -0.293, 0.293, 0.296, 0.471, 0.006, M.inner);
  cyl(M.metal, 0.016, 0.009, 0, 0.504, R.faceZ(0, 0.504, -1) - 0.003);
  cyl(M.dark, 0.011, 0.01, 0, 0.504, R.faceZ(0, 0.504, -1) - 0.004);
  exhaust(-0.548, zr + 0.088);
  for (const s of S) {
    // Dikdörtgen reflektör, ampul siperi, yivli cam ve köşeyi saran sinyal.
    const f = (a, e, m, o, pad = 0) => face(1, s * a, s * e, lo + pad, hi - pad, o, m);
    f(0.383, 0.715, M.dark, 0.009, -0.004);
    rim(1, s * 0.383, s * 0.715, lo - 0.004, hi + 0.004, 0.009, 0.028, M.dark);
    rim(1, s * 0.392, s * 0.706, lo + 0.004, hi - 0.004, 0.011, 0.034, M.chrome);
    f(0.392, 0.706, M.chrome, 0.012, 0.004);
    const lamp = (u, v, dep) => skin(1, s * mix(0.402, 0.696, u), mix(lo + 0.013, hi - 0.013, v), dep);
    grid(16, 10, (u, v) => lamp(u, v, 0.014 + 0.009 * ((2 * u - 1) ** 2 + (2 * v - 1) ** 2)), M.chrome, s < 0);
    grid(14, 4, (u, v) => lamp(u, 0.07 + 0.21 * v, 0.023 + 0.008 * (2 * u - 1) ** 2 - v * 0.004), M.white, s < 0);
    const mid = lamp(0.5, 0.49, 0.023);
    cyl(M.metal, 0.026, 0.012, ...mid);
    cyl(M.lamp, 0.013, 0.014, ...mid);
    for (let j = 1; j <= 16; j++) {
      const u = j / 17;
      grid(2, 4, (a, v) => lamp(u + 0.008 * (a - 0.5), v, 0.032 + (a === 0.5 ? 0.002 : 0)), M.metal, s < 0);
    }
    grid(16, 6, (u, v) => lamp(u, v, 0.035 + 0.003 * sin(PI * u) * sin(PI * v)), M.lens, s < 0);
    f(0.713, 0.829, M.dark, 0.006);
    f(0.713, 0.824, M.amber, 0.01, 0.005);
    rim(1, s * 0.707, s * 0.832, lo - 0.002, hi + 0.002, 0.008, 0.013, M.amber);
    f(0.72, 0.753, M.lens, 0.014, 0.008);
    // Kırmızı üst şerit, füme geri vites bölmesi ve dışta köşe sinyali.
    const rear = (a, e, y0, y1, o, m, n = 12) => face(-1, s * a, s * e, y0, y1, o, m, n);
    rim(-1, s * 0.274, s * 0.846, 0.288, 0.479, 0.009, 0.013, M.dark, 42);
    rear(0.284, 0.837, 0.296, 0.471, 0.013, M.dark, 42);
    rear(0.297, 0.69, 0.307, 0.46, 0.017, M.red);
    rear(0.409, 0.568, 0.31, 0.411, 0.019, M.two);
    rear(0.418, 0.559, 0.317, 0.406, 0.02, M.glass);
    rear(0.696, 0.805, 0.307, 0.46, 0.017, M.dark, 20);
    rear(0.696, 0.828, 0.304, 0.462, 0.019, M.glass, 20);
    for (let i = 0; i < 9; i++) {
      const x = 0.698 + i * 0.0092;
      rear(x, x + 0.0018, 0.318, 0.449, 0.018, M.amber, 2);
    }
    for (const x of [0.404, 0.572, 0.687]) rear(x, x + 0.004, 0.306, 0.46, 0.021, M.dark, 1);
    for (const y of [0.346, 0.383, 0.421])
      rear(0.3, 0.688, y, y + 0.001, 0.022, M.dark, 10);
    rear(0.298, 0.689, 0.307, 0.46, 0.023, M.glass);

    // Kapağın yan çizgisi arka panelde stop köşesine iner.
    const edge = seq(24, u => {
      const p = 1 - (1 - u) ** 2;
      const z = mix(g0 - 0.005, back, p), x = s * mix(0.695, 0.67, p);
      const y = R.topY(x, z);
      return [x, y + 0.0018, R.zz(z, y) - 0.003 * u ** 8];
    });
    tube([...edge, ...seq(5, u => skin(-1, s * mix(0.67, 0.701, u), mix(0.583, 0.474, u), 0.001))], 0.0026, M.dark, 5);
  }

  // Silecek milleri, kollar ve cama oturan lastikler.
  for (const x of [-0.316, 0.247]) {
    const pivot = C.fm(x + 0.196, 0.023, 0.012);
    tube([C.fm(x + 0.196, 0.012, -0.003), pivot], 0.012, M.dark, 8);
    tube([pivot, C.fm(x + 0.095, 0.06, 0.017), C.fm(x, 0.067, 0.016)], 0.006, M.dark, 6);
    tube(seq(8, u => C.fm(x + 0.48 * (u - 0.5), 0.073 - 0.011 * u, 0.008)), 0.006, M.dark, 6);
  }
  for (let i = -26; i <= 26; i++) {
    if (abs(i) < 2) continue;
    grid(1, 2, (u, v) => {
      const x = i * 0.017 + 0.005 * u, z = 0.851 + v * 0.045;
      return [x, R.topY(x, z) + 0.001, z];
    }, M.inner, true);
  }
  const mast = C.roofY - 0.016;
  cyl(M.dark, 0.014, 0.032, 0, mast, t1 - 0.033, 'y', 0.008);
  tube([[0, mast, t1 - 0.033], [0, mast + 0.335, t1 - 0.157]], 0.0026, M.dark, 6);

  // Kaput ve bagajın kıvrımına oturan birleşim çizgileri.
  const bonnet = (x, z, h = 0.001) => {
    const y = R.topY(x, z);
    return [x, y + h, R.zz(z, y)];
  };
  tube(seq(20, u => bonnet(mix(-0.691, 0.691, u), 0.919)), 0.0023, M.dark, 5);
  tube(seq(20, u => bonnet(mix(-0.695, 0.695, u), g0 - 0.005 - 0.048 * sin(PI * u))), 0.0025, M.dark, 5);
  for (const s of S) {
    tube(seq(28, u => {
      const p = 1 - (1 - u) ** 2;
      return bonnet(s * mix(0.691, 0.683, p), mix(0.919, front, p));
    }), 0.0026, M.dark, 5);
    // Cam çerçevelerinden çamurluk ve eşiğe inen kapı aralıkları.
    const split = y => mix(C.zR(y), C.zF(y), 0.5585);
    const tail = y => mix(C.zR(y), C.zF(y), 0.111);
    const door = (z, upper, pts) => {
      const curve = bend(pts, 0.041).filter((p, i) => i % 2 === 0 || i === pts.length - 1);
      seam(R, s, [[z, top(z) - 0.024], ...curve], 0.0022);
      const join = seq(5, u => {
        const a = u * PI / 2, y = top(z) - 0.024;
        return [s * (R.side(z, y) - 0.024 * (1 - cos(a)) + 0.001), y + 0.024 * sin(a), z];
      });
      tube([...join, ...seq(10, u => {
        const y = mix(max(b, top(z)) + 0.002, t - 0.016, u);
        return [s * (C.sx(y) + 0.001), y, upper(y)];
      })], 0.0022, M.dark, 5);
    };
    door(0.71, y => mix(C.zF(y), C.zR(y), 0.0325), [[0.722, 0.323], [0.698, -0.019]]);
    door(split(b), split, [[-0.249, 0.356], [-0.23, -0.019]]);
    door(tail(0.629), tail, [[-1.235, 0.507], [-1.195, 0.44], [-1.085, 0.414],
      [-0.965, 0.341], [-0.885, 0.24], [-0.845, 0.114], [-0.831, -0.019]]);
    seam(R, s, [[-0.83, -0.019], [0.697, -0.019]], 0.0022);
    for (const z of [-1.09, -0.113]) {
      const y = 0.509, [x] = R.at(s, z, y, 0.004);
      const taper = (a, h, c) => [a - s * 0.15 * h, h, c * (1 + 2.7 * h)];
      rbox(M.dark, 0.022, 0.064, 0.162, x, y, z, 0.011, taper);
      rbox(M.two, 0.022, 0.032, 0.143, x + s * 0.009, y + 0.011, z, 0.009, taper);
    }
    tube(seq(8, u => {
      const y = mix(b + 0.032, t - 0.052, u);
      return [s * (C.sx(y) - 0.006), y, -0.921 + 0.029 * u];
    }), 0.014, M.dark, 8);
    // Basık yay biçimli çamurluk ağzı ve içe kıvrılan sac kenarı.
    for (const d of S) {
      const arc = seq(44, u => {
        const z = ax * d + ar * 0.9999 * cos(u * PI);
        return [z, R.edge(z)];
      });
      const fold = [[-0.01, -0.002], [0, -0.002], [0.004, 0.003],
        [0.005, 0.014], [0.003, 0.021], [-0.001, 0.032]];
      grid(44, fold.length - 1, (u, v) => {
        const [z, y] = arc[Math.round(u * 44)], [off, dr] = fold[Math.round(v * (fold.length - 1))];
        return R.at(s, z + dr * (z - ax * d) / ar, y + dr * (y - 0.014) / ar, off);
      }, M.body, s < 0);
    }
    const q = ax - ar;
    patch(R, s, -q + 0.014, q - 0.014, () => 0.124, () => 0.175, 0.011, M.dark);
    patch(R, s, -q, q, () => sill, () => sill + 0.058, 0.009, M.dark);
    for (const z of [-0.23, 0.703])
      patch(R, s, z - 0.002, z + 0.002, () => 0.124, () => 0.175, 0.012, M.inner, 2);
    tube(seq(15, u => {
      const z = mix(-1.15, 0.69, u);
      return [s * (C.sx(b + 0.017) + 0.001), b + 0.017, z];
    }), 0.004, M.metal, 5);
  }
};
