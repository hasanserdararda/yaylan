'use strict';
(function () {
  const api = typeof require !== 'undefined' && typeof COURSES === 'undefined'
    ? require('./world.js') : { COURSES, Terrain, fillTerrain };
  // CommonJS sürümü fillTerrain'i dışa açmıyor.
  const fill = api.fillTerrain || function (t, height, surface) {
    for (const [grid, n, offset, sample] of [[t.h, t.n + 1, 0, height], [t.s, t.n, 0.5, surface]]) {
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++)
        grid[j * n + i] = sample((i + offset) * t.cell - t.half, (j + offset) * t.cell - t.half);
    }
  };

  function prepare(w, height, surface) {
    w.terrain = new api.Terrain(200, 1);
    w.start = { x: 0, z: -86, yaw: 0 };
    fill(w.terrain, height, surface);
  }

  Object.assign(api.COURSES, {
    kanyon: { name: 'Kaya kanyonu', build(w) {
      const width = z => 3.9 + 0.8 * Math.cos(z / 9) + Math.max(0, -73 - z);
      const rise = z => 0.13 * Math.max(0, Math.min(14, z + 33));
      prepare(w, (x, z) => rise(z) + 0.28 * Math.min(45, Math.max(0, Math.abs(x) - width(z))),
        (x, z) => Math.abs(x) < width(z) - 1 ? 0 : 6);
      w.add('kapi', 0, -74);
      w.add('kayalik', 0, -56, 0, { w: 4, h: 0.24, l: 10, seed: 21 });
      w.add('kapi', 0, -40);
      // Dar boğazın iki yanında dönüşümlü kaya çıkıntıları.
      for (const [x, z] of [[-3.5, -18], [3.5, -7], [-3.5, 4]])
        w.add('kaya', x, z, 0, { w: 2.6, h: 1.7, l: 2.6, seed: z + 40 });
      w.add('kapi', 0, 14, 0, { w: 4.5 });
      w.add('basamak', 0, 29, 0, { h: 0.54, l: 10 });
      w.add('kapi', 0, 44);
      w.add('kayalik', 0, 61, 0, { w: 4.5, h: 0.31, l: 13, seed: 42 });
      w.add('kapi', 0, 82);
    } },

    camur: { name: 'Çamur ve orman', build(w) {
      const path = z => 8 * Math.sin(Math.max(0, z + 74) / 18);
      const pool = (x, z) => Math.hypot((x - path(z)) / 4,
        Math.min(Math.abs(z + 55), Math.abs(z - 1), Math.abs(z - 58)) / 9);
      prepare(w, (x, z) => -0.28 * Math.max(0, 1 - pool(x, z) ** 2),
        (x, z) => pool(x, z) < 1 ? 3 : Math.abs(x - path(z)) < 3.3 ? 0 : 1);
      for (const z of [-74, -39, -15, 18, 45, 79]) {
        const yaw = z === -74 ? 0 : Math.atan((path(z + 1) - path(z - 1)) / 2);
        w.add('kapi', path(z), z, yaw);
      }
      for (const z of [-27, 32])
        w.add('tomruklar', path(z), z, Math.atan(8 / 18 * Math.cos((z + 74) / 18)),
          { w: 4.2, h: z < 0 ? 0.21 : 0.25, l: 7 });
      for (let z = -85; z <= 89; z += 8) for (const side of [-1, 1])
        for (const d of [12, 21, 31, 42]) {
          const x = path(z) + side * (d + Math.sin(z + d));
          w.add('agac', x, z, 0, { h: 5.5 + 1.4 * Math.sin(x), w: 2.4 });
        }
    } },

    // Halat ve vinç için: çamur çukuru, hendek, kum çanağı, dik set. Ağaçlar bağlama noktasıdır.
    kurtarma: { name: 'Kurtarma sahası', build(w) {
      const pit = (x, z, cx, cz, a, b) => Math.max(0, 1 - ((x - cx) / a) ** 2 - ((z - cz) / b) ** 2), up = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
      prepare(w, (x, z) => -1.25 * Math.min(1, pit(x, z, 0, -48, 8, 9) * 1.6) - 1.7 * up(5, 1.6, Math.abs(x + 34)) * up(34, 26, Math.abs(z + 20)) - 2.2 * pit(x, z, 34, -30, 13, 13) + 9 * up(26, 39, z) * up(40, 30, Math.abs(x)),
        (x, z) => pit(x, z, 0, -48, 8, 9) > 0 ? 3 : pit(x, z, 34, -30, 14, 14) > 0 ? 2 : Math.abs(x) < 4 || Math.abs(z + 68) < 4 ? 0 : 1);
      w.stuck = { x: 0, z: -48, yaw: 0.25 };
      for (const [x, z] of [[-9, -34], [9, -34], [0, -30], [-11, -58], [11, -60], [-26, -34], [-26, -14], [-42, -22], [-42, -4], [34, -10], [50, -28], [20, -42], [-12, 45], [0, 47], [12, 45], [-24, 46], [24, 46], [-6, 20], [7, 16]]) w.add('agac', x, z, 0, { h: 6 + Math.sin(x * z), w: 2.6 });
      for (const [x, z] of [[-34, 14], [24, -14], [16, 22], [-16, 23]]) w.add('kaya', x, z, 0, { w: 2.2, h: 1.3, l: 2.2, seed: x + 60 });
    } },

    denge: { name: 'Denge parkuru', build(w) {
      // Uçlarda 1.2 m'lik setler sabit 1:2 rampaları örter.
      const bank = z => Math.max(0, 1.2 - 0.24 * Math.max(0, Math.abs(Math.abs(z - 4) - 9) - 2));
      prepare(w, (x, z) => bank(z) * Math.max(0, Math.min(1, (11 - Math.abs(x)) / 7)), x => Math.abs(x) < 4 ? 7 : 1);
      w.add('kapi', 0, -74);
      w.add('tahterevalli', 0, -60, 0, { h: 0.28, l: 9 });
      w.add('kapi', 0, -47);
      w.add('kalas', 0, -32, 0, { w: 1.6, h: 0.42, l: 14 });
      w.add('kapi', 0, -18);
      w.add('yanegim', 0, 4, 0, { w: 6, h: 1.2, l: 20 });
      w.add('kapi', 0, 26);
      w.add('capraz', 0, 41, 0, { h: 0.19, l: 14 });
      w.add('kapi', 0, 56);
      w.add('sarsici', 0, 68, 0, { w: 1.6, l: 2.6, h: 0.14 });
      w.add('kapi', 0, 82);
    } },
  });
})();
