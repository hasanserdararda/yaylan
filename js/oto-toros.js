'use strict';

(globalThis.OTO ||= {}).toros = k => {
  const { M, S, X, base, hood, roof, zf, zr, ax, ar, cl, sm, mix, raw, quad,
    grid, tube, rbox, cyl, cabin, mirror, exhaust } = k;
  const { abs, min, max, sin, cos, sqrt, PI } = Math;
  const steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const b = hood - 0.012, t = roof - 0.07, w = 0.718;
  const g0 = -1.47, g1 = 0.765, t0 = -0.988, t1 = 0.305;
  const ic = { z0: g0 + 0.04, z1: g1 - 0.04, fl: base + 0.055, fh: 0.383,
    zs: -ax + ar + 0.035, F: z => z < ic.zs ? ic.fh : ic.fl, xw: () => 0.705 };

  // Boyuna kesitler. Bel katı, kaput ve bagaj birbirinden bağımsız eğilir.
  const front = z => cl((z - g1) / (zf - g1), 0, 1);
  const rear = z => cl((g0 - z) / (g0 - zr), 0, 1);
  const fold = z => 0.411 - 0.012 * z - 0.074 * front(z) ** 2 - 0.037 * rear(z) ** 4;
  const deck = z => b - 0.145 * front(z) ** 1.3 - 0.149 * rear(z);
  const shoulder = z => deck(z) + 0.029 * rear(z) * (1 - 0.65 * sm((rear(z) - 0.86) / 0.14));
  const end = z => z > 0 ? zf : zr;
  const width = z => {
    const r = z > 0 ? 0.068 : 0.046, q = max(0, r - abs(z - end(z)));
    return X - 0.036 * sm((abs(z) - 1.24) / 0.85) - r + sqrt(max(0, r*r - q*q));
  };
  const face = (d, x, y) => (d > 0 ? zf : zr) - d *
    ((d > 0 ? 0.052 : 0.031) * (x / 0.72) ** 2 + (d > 0 ? 0.096 : 0.24) * (y - 0.2));
  const pt = (x, y, z) => [x, y, z + (face(Math.sign(z), x, y) - end(z)) * sm(1 - abs(z - end(z)) / 0.31)];
  const dist = z => abs(abs(z) - ax);
  const floor = z => base + 0.115 * sm((abs(z) - ax - ar + 0.005) / 0.19);
  const archHeight = d => d > 0 ? 0.365 : 0.339;
  const edge = z => dist(z) >= ar ? floor(z) :
    archHeight(z) * (1 - (dist(z) / ar) ** 2.2) ** 0.48;
  const side = (z, y) => {
    const f = fold(z), q = cl((f - y) / (f - base), 0, 1);
    const lip = 0.013 * (1 - sm((y - edge(z)) / 0.047)) * (1 - sm((dist(z) - ar) / 0.04));
    return width(z) - 0.016 * q - 0.056 * q ** 4 + lip - 0.01 * sm((abs(z) - ax - ar) / 0.25);
  };
  const topY = (x, z) => deck(z) + 0.016 * (1 - (x / 0.66) ** 2)
    + 0.007 * sm((0.44 - abs(x))/0.09) * sm((z - 0.95)/0.17) * sm((zf - z)/0.24);
  const shoulderX = z => 0.72 - 0.106 * front(z) ** 4 - 0.052 * rear(z) ** 2;
  const section = z => {
    const f = fold(z), h = shoulder(z), e = edge(z), a = side(z, f);
    const u = shoulderX(z);
    const p = [0, 0.014, 0.035, 0.065, 0.14, 0.27, 0.4, 0.6, 0.8, 0.96, 1].map(q => {
      const y = mix(e, f, q);
      return pt(side(z, y), y, z);
    });
    const r = sm((z - zf + 0.155)/0.155);
    p.push(pt(a - 0.003, f + 0.009, z),
      pt(u + 0.024 + 0.042*r, h - 0.023 - 0.017*r, z),
      pt(u + 0.015 + 0.022*r, h - 0.01, z),
      pt(u, h, z), pt(u - 0.018, h + 0.002, z));
    const v = u - 0.035;
    for (let i = 0; i <= 10; i++) {
      const x = v * (1 - i / 10);
      p.push(pt(x, topY(x, z), z));
    }
    return p;
  };
  const Z = [...steps(52, q => mix(zr, zf, q)), ic.z0, ic.z1, ic.zs, g0, g1];
  for (const d of S) {
    for (const q of [0.001, 0.004, 0.009, 0.016, 0.026, 0.04, 0.055, 0.07, 0.1, 0.14])
      Z.push((d > 0 ? zf : zr) - d * q);
    Z.push(...steps(34, q => d * ax + (ar - 0.00001) * cos(PI * q)));
    for (const s of S) for (const r of [0, 0.015, 0.04]) Z.push(d * ax + s * (ar + r));
  }
  const stations = Z.sort((a, b) => a - b).filter((z, i) => !i || z - Z[i-1] > 1e-6);
  const sections = stations.map(section);
  const metal = [], lining = [], inside = [], carpet = [];
  const panel = (A, a, b, c, d) => { quad(A, a, b, c, d); quad(A, a, b, c, d, true); };
  for (const s of S) {
    const reflect = p => [s * p[0], p[1], p[2]];
    for (let j = 1; j < stations.length; j++) {
      const z = stations[j-1], zz = stations[j], mid = (z + zz) / 2;
      const a = sections[j-1].map(reflect), c = sections[j].map(reflect);
      const open = mid > ic.z0 && mid < ic.z1;
      for (let i = 0; i < (open ? 15 : a.length - 1); i++)
        quad(metal, a[i], a[i+1], c[i+1], c[i], s < 0);
      // Davlumbazı ve alt tabanı kapat.
      const inner = p => [s * 0.462, p[1], p[2]];
      panel(lining, a[0], c[0], inner(c[0]), inner(a[0]));
      if (abs(mid) <= ax + ar)
        panel(lining, inner(a[0]), inner(c[0]), [s*0.462, base, zz], [s*0.462, base, z]);
      else panel(lining, inner(a[0]), inner(c[0]), [0, c[0][1], c[0][2]], [0, a[0][1], a[0][2]]);
      if (open) {
        const y = ic.F(mid), x = s * ic.xw();
        panel(inside, a[15], c[15], [x, y, zz], [x, y, z]);
        panel(carpet, [x, y, z], [x, y, zz], [0, y, zz], [0, y, z]);
      }
    }
    // Uç kesitleri aynı eğimde yüzlere bağla.
    for (const d of S) {
      const a = (d > 0 ? sections.at(-1) : sections[0]).map(reflect);
      const at = (x, y) => [x, y, face(d, x, y)];
      const rim = a.slice(10);
      // İç sıraları üst kenardaki her düğümle eşleştir.
      const rows = a.slice(0, 11).map(p => rim.map(q => at(p[0] * q[0] / rim[0][0], p[1])));
      for (let i = 0; i < rim.length - 1; i++) {
        const foot = p => [p[0], p[1], a[0][2]];
        panel(lining, foot(rows[0][i]), foot(rows[0][i+1]), rows[0][i+1], rows[0][i]);
        for (let j = 0; j < 10; j++) quad(metal, rows[j][i+1], rows[j][i],
          rows[j+1][i], rows[j+1][i+1], s !== d);
        quad(metal, rows[10][i+1], rows[10][i], rim[i], rim[i+1], s !== d);
      }
    }
  }
  for (const [z, lo, hi] of [[ic.z0, ic.fh, b+0.01], [ic.z1, ic.fl, b+0.01], [ic.zs, ic.fl, ic.fh]])
    panel(inside, [-0.705, lo, z], [0.705, lo, z], [0.705, hi, z], [-0.705, hi, z]);
  const span = ax+ar;
  panel(lining, [-0.462, base, -span], [0.462, base, -span], [0.462, base, span], [-0.462, base, span]);
  raw(metal, M.body, 0.96);
  raw(lining, M.inner);
  raw(inside, M.trim);
  raw(carpet, M.carpet);

  const C = cabin({ ic, b, t, g0, g1, t0, t1, w, tum: 0.133, rows: 2,
    win: [[0.128, 0.536, 0.085], [0.569, 0.962, 0.095]],
    crown: 0.03, bow: 0.058, rearIn: 0.05 });
  for (const x of [-0.42, 0.115]) {
    const pivot = C.fm(x, 0.023, 0.015);
    tube([C.fm(x, 0.023, -0.006), pivot], 0.012, M.dark, 8);
    tube([pivot, C.fm(x+0.156, 0.078, 0.012)], 0.006, M.dark, 6);
    tube(steps(6, q => C.fm(x-0.058+0.43*q, 0.065+0.026*q, 0.004)), 0.006, M.dark, 6);
  }
  for (const s of S) mirror(s, C.sx(b + 0.07), b + 0.07, g1 - 0.112);

  // Tampon: boydan boya aynı profil, köşede elips, yanlarda kemere dönüş.
  M.two.roughness = 0.79;
  M.two.clearcoat = 0;
  const bumperZ = (d, x) => (d > 0 ? zf + 0.095 : zr - 0.083) - d * 0.055 * x*x;
  function bumper(d) {
    const front = d > 0, h = front ? 0.197 : 0.18;
    const path = [], x0 = 0.642, z0 = bumperZ(d, x0), dz = front ? 0.258 : 0.223;
    const last = ax + ar - 0.003;
    const profile = [[0.145, 0.002], [0.029, 0.002], [0.012, 0], [0.003, -0.008],
      [0, -0.021], [0.001, -0.051], [0.005, -0.06], [0.012, -0.064], [0.013, -0.071],
      [0.007, -0.078], [0.011, -0.154], [0.02, -0.204], [0.033, -0.236],
      [0.048, -0.247], [0.14, -0.247], [0.145, 0.002]];
    // x, z, dış normal, yan eteğe geçiş ve uç pahı
    for (let i = 0; i <= 16; i++) {
      const x = x0*i/16;
      path.push([x, bumperZ(d, x), 0.11*x, d, 0, 0]);
    }
    for (let i = 1; i <= 14; i++) {
      const a = PI*i/28;
      path.push([x0 + 0.165*sin(a), z0 - d*dz*(1-cos(a)), sin(a), d*cos(a), sin(a)**2, 0]);
    }
    for (const q of [0.24, 0.5, 0.74, 0.9, 0.97, 1]) {
      const z = mix(z0 - d*dz, d*last, q);
      path.push([0.807 + 0.023*q, z, 1, 0, 1, sm((q-0.9)/0.1)]);
    }
    for (const s of S) {
      const rows = path.map(([x, z, nx, nz, side, tip]) => profile.map(([depth, y]) => {
        const inset = depth * (1 - 0.39*side) + 0.005*tip + 0.019*sm((-y-0.145)/0.1);
        const v = depth >= 0.14 ? mix(inset, 0.093, tip) : inset;
        const height = h + y*((front ? 0.94 : 0.908) + side*0.032) + tip*(-0.009-0.067*y);
        const arc = cl(height / archHeight(d), 0, 1);
        const wrap = ar * (1 - (1 - arc**(1/0.48))**(1/2.2));
        const endWeight = sm(1 - abs(z - d*last)/0.135);
        return [s * (x - nx*v), height, z - nz*v - d*wrap*endWeight];
      }));
      const A = [];
      for (let i = 1; i < rows.length; i++) for (let j = 1; j < profile.length; j++)
        quad(A, rows[i-1][j-1], rows[i][j-1], rows[i][j], rows[i-1][j], s === d);
      const cap = rows.at(-1);
      // Uç kapağı da kemer eğrisinde tut.
      const back = ([, y, z]) => [s*0.737, y, z];
      for (let i = 2; i <= 13; i++)
        quad(A, back(cap[i-1]), cap[i-1], cap[i], back(cap[i]), s !== d);
      raw(A, M.two, 0.7);
    }
  }
  for (const d of S) { k.kap(d > 0 ? 'on' : 'arka', true); bumper(d); k.kap(); }

  // Burun ve arka yüzdeki parçalar sacın yatıklığını izler.
  function inset(d, mat, x0, x1, lo, hi, r, off, map = face) {
    const n = max(4, Math.ceil((x1 - x0) / 0.045));
    const rows = [[lo, r], [lo+0.134*r, 0.5*r], [lo+0.5*r, 0.134*r], [lo+r, 0],
      [hi-r, 0], [hi-0.5*r, 0.134*r], [hi-0.134*r, 0.5*r], [hi, r]];
    const at = (u, v, depth) => {
      const [y, a] = rows[Math.round(v*7)], x = mix(x0+a, x1-a, u);
      return [x, y, map(d, x, y) + d*depth];
    };
    grid(n, 7, (u, v) => at(u, v, off), mat, d < 0);
    if (mat === M.lens) return;
    const back = mat === M.inner || mat === M.dark ? -0.001 : off - (d > 0 ? 0.004 : 0.007);
    for (const side of S) {
      const q = side < 0 ? 0 : 1;
      grid(n, 1, (u, v) => at(u, q, mix(back, off, v)), mat, side === d);
      grid(7, 1, (u, v) => at(q, u, mix(back, off, v)), mat, side !== d);
    }
  }
  inset(1, M.dark, -0.694, 0.694, 0.205, 0.416, 0.088, 0.004);
  inset(1, M.inner, -0.371, 0.371, 0.217, 0.409, 0.012, 0.006);
  for (let i = 0; i < 8; i++) {
    const y = 0.23 + 0.024*i;
    grid(18, 3, (u, v) => {
      const x = (2*u-1)*0.369;
      return [x, y + 0.012*v, face(1, x, y) + (v === 1 || v === 0 ? 0.005 : 0.016)];
    }, M.two);
  }

  // Reflektör, çerçeve ve bombeli far camı.
  function headlight(x, r) {
    const y = 0.308;
    const at = (dx, dy, depth) => [x+dx, y+dy, face(1, x+dx, y+dy) + depth];
    function lathe(m, profile) {
      const n = profile.length-1;
      grid(32, n, (u, v) => {
        const [a, h] = profile[Math.round(v*n)], angle = 2*PI*u;
        return at(r*a*cos(angle), r*a*sin(angle), h);
      }, m, true, 0.52);
    }
    lathe(M.inner, [[0.9, 0.019], [1, 0.022], [1.078, 0.014], [1.1, 0.002]]);
    lathe(M.chrome, [[0.18, 0.007], [0.43, 0.008], [0.78, 0.013], [0.9, 0.018],
      [0.92, 0.023], [0.97, 0.024], [0.99, 0.02]]);
    lathe(M.metal, [[0, 0.019], [0.15, 0.018], [0.27, 0.009]]);
    lathe(M.lamp, [[0, 0.021], [0.095, 0.02], [0.14, 0.017]]);
    for (let i = -4; i <= 4; i++) {
      const dx = i*r*0.18, dy = sqrt((r*0.87)**2 - dx*dx);
      grid(1, 6, (u, v) => {
        const a = dx + (u-0.5)*0.0013, b = dy*(2*v-1);
        return at(a, b, 0.031 - 0.011*(a*a+b*b)/(r*r));
      }, M.metal);
    }
    lathe(M.lens, [[0, 0.034], [0.35, 0.033], [0.66, 0.03], [0.91, 0.022]]);
  }
  for (const s of S) {
    headlight(s*0.449, 0.071);
    headlight(s*0.608, 0.073);
    const x = s*0.553;
    const indicator = (d, x, y) => bumperZ(d, x) - 0.009 + 0.06*(y-0.077);
    k.kap('on');
    inset(1, M.inner, x-0.09, x+0.09, 0.042, 0.119, 0.012, 0.002, indicator);
    inset(1, M.amber, x-0.08, x+0.08, 0.051, 0.11, 0.008, 0.005, indicator);
    const park = x - s*0.062;
    inset(1, M.white, park-0.016, park+0.016, 0.052, 0.109, 0.004, 0.006, indicator);
    for (let i = -2; i <= 3; i++) {
      const p = x + s*i*0.019;
      inset(1, M.lens, p-0.001, p+0.001, 0.056, 0.104, 0.0008, 0.007, indicator);
    }
    k.kap();
  }
  const plate = (d, y, z) => {
    const tilt = (a, h, q) => [a, h, q + (d < 0 ? h*0.24 : 0)];
    rbox(M.dark, 0.477, 0.119, 0.024, 0, y, z, 0.009, tilt);
    rbox(M.white, 0.457, 0.098, 0.005, 0, y, z+d*0.013, 0.002, tilt);
  };
  k.kap('on'); plate(1, 0.079, bumperZ(1, 0)); k.kap();

  // Stoplar üstte iki renk, altta boydan boya kırmızı.
  inset(-1, M.dark, -0.704, 0.704, 0.179, 0.413, 0.003, 0.004);
  for (const s of S) {
    grid(14, 6, (u, v) => {
      const y = mix(0.179, 0.413 - 0.014*u, v);
      if (!u) return [s*0.704, y, face(-1, 0.704, y) - 0.004];
      const z = zr + (u-1/14)**2 * mix(0.098, 0.042, v);
      const [x, , l] = pt(side(z, y), y, z);
      return [s*(x+0.005*sm(u*4)), y, l-0.004*(1-sm(u*4))];
    }, M.dark, s>0);
  }
  for (const s of S) {
    const lamp = (m, a, b, y0, y1, off) => inset(-1, m, s>0?a:-b, s>0?b:-a, y0, y1, 0.007, off);
    lamp(M.inner, 0.321, 0.707, 0.187, 0.345, 0.008);
    lamp(M.red, 0.331, 0.696, 0.195, 0.265, 0.014);
    lamp(M.white, 0.331, 0.448, 0.269, 0.334, 0.014);
    lamp(M.amber, 0.452, 0.696, 0.269, 0.334, 0.014);
  }
  inset(-1, M.inner, -0.318, 0.318, 0.18, 0.342, 0.014, 0.008);
  for (const s of S) {
    const x = 0.275*s;
    rbox(M.two, 0.054, 0.026, 0.034, x, 0.305, face(-1, x, 0.305)-0.011, 0.009);
    // Kenar contası ve stop camlarının prizmatik yatay hatları.
    for (const [y, m] of [[0.19, M.dark], [0.267, M.metal], [0.34, M.dark]]) {
      tube(steps(6, q => {
        const x = s*mix(0.326, 0.7, q);
        return [x, y, face(-1, x, y)-0.015];
      }), 0.003, m, 5);
    }
    for (const y of [0.21, 0.23, 0.25, 0.284, 0.308]) {
      grid(9, 2, (u, v) => {
        const x = s*mix(0.334, 0.693, u);
        return [x, y+v*0.002, face(-1, x, y)-(v===0.5?0.017:0.014)];
      }, M.lens, s>0);
    }
  }
  plate(-1, 0.255, face(-1, 0, 0.255) - 0.015);
  cyl(M.metal, 0.014, 0.018, 0, 0.379, face(-1, 0, 0.379)-0.006);
  cyl(M.dark, 0.009, 0.021, 0, 0.379, face(-1, 0, 0.379)-0.006);
  exhaust(0.42, zr + 0.015);

  // Kaput ve bagaj çevresinde kesitler arasından geçen sac aralığı.
  for (const d of S) {
    const start = d > 0 ? g1 + 0.171 : g0 - 0.073;
    const z = d > 0 ? zf : zr;
    const outer = l => shoulderX(l) - (d > 0 ? 0.058 : 0.035);
    const point = (x, l) => pt(x, topY(x, l)+0.001, l);
    tube(steps(16, q => point((2*q-1)*outer(start), start)), 0.0025, M.dark, 5);
    for (const s of S)
      tube(steps(17, q => {
        const l = mix(start, z, q);
        if (d > 0) return point(s*outer(l), l);
        const x = outer(l), v = sm(q/0.085);
        return pt(s*(x + v*0.016), mix(topY(x, l), shoulder(l)+0.002, v)+0.001, l);
      }), 0.0022, M.dark, 5);
  }
  for (const s of S) {
    // Cam önü hava girişleri
    for (let j = 0; j < 19; j++) {
      const x = s*(0.171 + 0.014*j);
      grid(1, 2, (u, v) => {
        const a = x+0.006*u, z = g1+0.104+v*0.04;
        return [a, topY(a, z)+0.001, z];
      }, M.dark, true);
    }
    tube(steps(9, q => [s*(C.wt+0.003), t-0.007, mix(t0+0.008, t1-0.008, q)]), 0.005, M.two, 6);
    tube(steps(10, q => [s*(w+0.001), b+0.019, mix(g0+0.071, g1-0.065, q)]), 0.0045, M.dark, 6);
  }

  // Kapı üstü ve altı için doğrudan sac kesitini izle.
  const upper = (s, z, y, off = 0) => {
    const p = section(z);
    let j = 10;
    while (j < 13 && p[j+1][1] < y) j++;
    const a = p[j], c = p[j+1];
    return [s*(mix(a[0], c[0], (y-a[1])/(c[1]-a[1]))+off), y, z];
  };
  const belt = (s, z, y, off = 0) => [s*(side(z, y)+off), y, z];
  const wheel = ax-ar;
  for (const s of S) {
    // Eşik ve alçak kapı çıtası
    function strip(a, c, profile, mat) {
      const n = profile.length-1;
      grid(24, n, (u, v) => {
        const [y, off] = profile[Math.round(n*v)];
        return belt(s, mix(a, c, u), y, off);
      }, mat, s>0, 0.75);
    }
    strip(-wheel, wheel, [[base, 0], [base+0.009, 0.006], [-0.028, 0.008], [0.004, 0.006], [0.008, -0.002]], M.two);
    for (const [a, c] of [[-0.824, -0.242], [-0.237, 0.644], [0.649, 0.828]])
      strip(a, c, [[0.121, -0.001], [0.125, 0.008], [0.133, 0.012], [0.152, 0.012], [0.159, 0.008], [0.161, -0.002]], M.dark);
    for (const [a, c, e] of [[-1.157, -1.105, -0.811], [-0.236, -0.242, -0.24], [0.677, 0.648, 0.651]]) {
      const p = section(a).slice(12, 15).reverse().map(([x, y, z]) => [s*(x+0.001), y, z]);
      p.push(...steps(5, q => {
        const z = mix(a, c, q);
        return upper(s, z, mix(b-0.03, fold(z), q), 0.001);
      }));
      for (const q of [0.09, 0.18, 0.27, 0.35, 0.44, 0.55, 0.67, 0.79, 0.9, 1]) {
        const z = mix(c, e, a < -1 ? sin(q*PI/2)**0.7 : q);
        p.push(belt(s, z, mix(fold(c), 0.008, q), 0.001));
      }
      tube(p, 0.0026, M.dark, 5);
    }
    // Kapı üst çerçevelerinin birleşimleri
    for (const [start, end] of [[-1.157, -0.849], [-0.236, -0.272]]) {
      tube(steps(10, q => {
        const y = mix(b+0.002, t-0.011, q);
        return [s*(C.sx(y)+0.0005), y, mix(start, end, q) - (start < -1 ? 0.046*sm(q/0.1) : 0)];
      }), 0.0019, M.dark, 5);
    }
    // Ön çamurluk çıtası
    rbox(M.dark, 0.009, 0.026, 0.094, ...belt(s, 0.755, 0.244, 0.003), 0.003);
    for (const z of [-1.002, -0.106]) {
      const y = b-0.081;
      for (const q of [-0.057, 0.057])
        rbox(M.dark, 0.025, 0.027, 0.03, ...upper(s, z+q, y, 0.004), 0.005);
      rbox(M.dark, 0.021, 0.022, 0.146, ...upper(s, z, y, 0.019), 0.009);
      cyl(M.metal, 0.008, 0.023, ...upper(s, z-0.058, y, 0.02), 'x');
    }
    // C direği havalandırması ve sabit kelebek camı.
    function vent(m, lo, hi, off) {
      grid(3, 3, (u, v) => {
        const y = b + mix(lo, hi, v);
        return [s*(C.sx(y)+off), y, C.zR(y)+0.062+u*0.144];
      }, m, s>0);
    }
    vent(M.dark, 0.047, 0.127, 0.003);
    for (let j = 0; j < 4; j++) vent(M.two, 0.06+0.017*j, 0.066+0.017*j, 0.005);
    tube(steps(6, q => {
      const y = mix(b+0.035, t-0.055, q);
      return [s*(C.sx(y)-0.01), y, -0.818 + 0.031*q];
    }), 0.011, M.dark, 6);
  }
};
