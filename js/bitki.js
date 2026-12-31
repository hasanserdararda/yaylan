'use strict';
/* Yol kenarı bitkileri: uzun ot ve küçük çalı. Yerleri işlemcide seçilir (yalnız yeşil zeminin yol, toprak ya da kayaya komşu şeridi),
   ekran kartına yalnız gerçekten görünenler gider: iki çizim. Araç geçince yatar, sonra doğrulur. Fiziği etkilemez.
   Aynı dosya zeminin gölgede kalan yerlerini de hesaplar (ortam karartması): çukur, uçurum dibi, ağaç, kaya ve engel dibi. Yüklemede bir kez, karede bedava. */
const BITKI = (() => {
  const ADIM = 0.5, sm = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
  const kar = (i, j, s) => { let h = Math.imul(i ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul(j + s * 7919, 0x165667b1); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
  const TUR = [{ ad: 'ot', N: 2200 }, { ad: 'cali', N: 420 }];
  const R = () => window.MOB?.on ? 24 : 34;

  // uzun ot: kavisli yapraklar ve birkaç başak. Birim boy
  function otGeo() {
    const Q = rng(31), P = [], N = [], X = [];
    for (let b = 0; b < 17; b++) {
      const a = b * 2.4 + Q() * 0.8, c = Math.cos(a), s = Math.sin(a), sap = b > 13, h = sap ? 0.85 + Q() * 0.15 : 0.45 + Q() * 0.4, l = sap ? 0.05 + Q() * 0.07 : 0.1 + Q() * 0.24, r = 0.02 + Q() * 0.13, w = sap ? 0.006 : 0.012 + Q() * 0.008, o = P.length / 3;
      const D = sap ? [[0, 0, 1], [0.4, 0.7, 0.8], [0.6, 0.78, 2.6], [1, 1, 0]] : [[0, 0, 0.8], [0.22, 0.5, 1], [0.6, 0.86, 0.7], [1, 1, 0]];
      for (const [u, y, k] of D) for (const m of k ? [-1, 1] : [0]) { const q = r + l * u, e = w * k * m; P.push(c * q - s * e, h * y, s * q + c * e); N.push(c * 0.5, 0.6, s * 0.5); }
      X.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4, o + 3, o + 5, o + 4, o + 4, o + 5, o + 6);
    }
    return geo(P, N, X);
  }
  // çalı: dallardan çıkan küçük yapraklar, tepesi yuvarlak
  function caliGeo() {
    const Q = rng(47), P = [], N = [], X = [];
    for (let i = 0; i < 170; i++) {
      const a = Q() * 6.283, u = Q(), q = Math.sqrt(1 - u * u * 0.85), rr = (0.6 + 0.4 * Math.sqrt(Q())) * (0.82 + 0.18 * Math.sin(a * 3 + u * 5)), x = Math.cos(a) * q * 0.55 * rr, z = Math.sin(a) * q * 0.55 * rr, y = 0.1 + u * 0.85 * rr, b = Q() * 6.283, e = 0.05 + Q() * 0.035, dx = Math.cos(b) * e, dz = Math.sin(b) * e, dy = (Q() - 0.3) * e, o = P.length / 3;
      P.push(x - dx, y - dy, z - dz, x - dz * 0.6, y + e * 0.4, z + dx * 0.6, x + dz * 0.6, y + e * 0.1, z - dx * 0.6, x + dx, y + dy, z + dz); for (let k = 0; k < 4; k++) N.push(Math.cos(a) * q * 0.7, 0.35 + u * 0.6, Math.sin(a) * q * 0.7); X.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + Q(), c = Math.cos(a), s = Math.sin(a), o = P.length / 3, w = 0.012; P.push(-s * w, 0, c * w, s * w, 0, -c * w, c * 0.3, 0.6, s * 0.3); for (let k = 0; k < 3; k++) N.push(0, 1, 0); X.push(o, o + 1, o + 2); }
    return geo(P, N, X);
  }
  const geo = (P, N, X) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(X); return g; };

  function kur(V) {
    const T = THREE, B = V.bitki = { hafiza: new Map(), M: [], son: [1e9, 1e9], egik: new Set(), oran: 1, uZ: { value: 0 }, uR: { value: R() } };
    TUR.forEach((t, k) => {
      const g = k ? caliGeo() : otGeo(), aP = new T.InstancedBufferAttribute(new Float32Array(t.N * 4), 4), aS = new T.InstancedBufferAttribute(new Float32Array(t.N * 4), 4); aS.setUsage(T.DynamicDrawUsage); g.setAttribute('aP', aP); g.setAttribute('aS', aS); g.instanceCount = 0;
      const m = hook(new T.MeshLambertMaterial({ side: T.DoubleSide }), 'bitki' + k, V.U, sh => {
        Object.assign(sh.uniforms, { uZ: B.uZ, uR: B.uR });
        sh.vertexShader = 'uniform vec2 uC; uniform vec3 uT; uniform float uZ,uR; uniform sampler2D cTex; attribute vec4 aP,aS; varying vec3 vK;\n' + sh.vertexShader;
        rep(sh, 'vertexShader', 'beginnormal_vertex', 'float ca=cos(aP.w), sa=sin(aP.w); vec3 objectNormal=normalize(vec3(normal.x*ca+normal.z*sa,normal.y,-normal.x*sa+normal.z*ca));');
        // aS: boy, ton, yatma yönü ve miktarı (x, z). Uç kökten çok eğilir; rüzgâr yalnız ucu kıpırdatır
        rep(sh, 'vertexShader', 'begin_vertex', `float k=aS.x*(1.-smoothstep(uR*.8,uR*.98,distance(aP.xz,uC))), yk=position.y; vec3 q=position*k; q.xz=vec2(q.x*ca+q.z*sa,-q.x*sa+q.z*ca);
          float bk=length(aS.zw), th=bk*1.42*(.55+.45*yk); if(bk>.001){ q.xz+=aS.zw/bk*q.y*sin(th); q.y=q.y*cos(th)+.015*bk; }
          q.xz+=vec2(sin(uZ*1.7+aP.x*.6+aP.z*.35),cos(uZ*1.3+aP.z*.7))*yk*yk*k*${k ? '.018' : '.045'}*(1.-bk);
          vec3 transformed=aP.xyz+q; vec3 zc=texture2D(cTex,(aP.xz+uT.z)/(2.*uT.z)).rgb; vK=zc*${k ? 'mix(vec3(.42,.6,.36),vec3(.74,.82,.44),aS.y)*(.22+1.*yk)*(.75+.5*fract(float(gl_VertexID/4)*.618))' : 'mix(vec3(.8,.92,.6),vec3(1.5,1.22,.78),aS.y)*(.42+.95*yk)'};`);
        sh.fragmentShader = 'varying vec3 vK;\n' + sh.fragmentShader; rep(sh, 'fragmentShader', 'emissivemap_fragment', AMB); rep(sh, 'fragmentShader', 'normal_fragment_begin', ONE_N); rep(sh, 'fragmentShader', 'color_fragment', 'diffuseColor.rgb=vK;');
      });
      const q = new T.Mesh(g, m); q.frustumCulled = false; q.receiveShadow = true; V.sc.add(q); B.M.push({ q, g, aP, aS, L: [], N: t.N });
    });
  }
  // bu gözde bitki var mı: yeşil zemin, yakınında yeşil olmayan yer
  function sec(V, i, j) {
    const t = V.world.terrain, x = (i + 0.15 + 0.7 * kar(i, j, 1)) * ADIM, z = (j + 0.15 + 0.7 * kar(i, j, 2)) * ADIM, H = t.half - 2; if (Math.abs(x) > H || Math.abs(z) > H) return null;
    const n = t.n, s = (a, b) => { const u = Math.floor((a + t.half) / t.cell), v = Math.floor((b + t.half) / t.cell); return u < 0 || v < 0 || u >= n || v >= n ? 1 : t.s[u + v * n]; }, z0 = s(x, z), kuru = z0 !== 1; if (kuru && !(t.kenar && (z0 === 0 || z0 === 6))) return null; if (V.world.bant) return null;
    let d = 9; if (t.kenar) { const u = Math.round((x + t.half) / t.cell), v = Math.round((z + t.half) / t.cell); d = t.kenar[u + v * (n + 1)]; if (d < 0.9 || d > 6.5) return null; }
    else { for (const r of [0.7, 1.7, 2.9]) { for (let k = 0; k < 8; k++) { const a = k * 0.7854 + r; if (s(x + Math.cos(a) * r, z + Math.sin(a) * r) !== 1) { d = r; break; } } if (d < 9) break; } if (d > 8) return null; }
    const o = V.world.oy, kume = V.kumeN ||= noise2(91), y = kume(x / 5.5, z / 5.5), sans = sm(0.4, 0.58, y) * (kuru ? 0.2 : 0.92) * (d < 1 ? 0.6 : 1) + 0.02; if (kar(i, j, 3) > sans) return null;
    if (V.dolu) { const M = V.aoM, u = Math.floor((x + t.half) / (2 * t.half) * M), v = Math.floor((z + t.half) / (2 * t.half) * M); if (V.dolu[u + v * M]) return null; }
    if (Math.hypot(t.height(x + 0.4, z) - t.height(x - 0.4, z), t.height(x, z + 0.4) - t.height(x, z - 0.4)) > 1.1) return null;
    const c = d > 1 && kar(i, j, 4) < (kuru ? 0.4 : 0.13) ? 1 : 0, b = c ? 0.42 + 0.5 * kar(i, j, 5) : (0.34 + 0.42 * kar(i, j, 5)) * (0.75 + 0.5 * y);
    return { x, z, y: t.height(x, z) - 0.03, a: kar(i, j, 6) * 6.283, b: kuru ? b * 0.75 : b, ton: kuru ? 0.7 + 0.3 * kar(i, j, 7) : kar(i, j, 7) ** 2, c, e: [0, 0], m: 0, i: -1 };
  }
  function topla(V, p) {
    const B = V.bitki, r = B.uR.value + 5, a0 = Math.floor((p[0] - r) / ADIM), a1 = Math.ceil((p[0] + r) / ADIM), b0 = Math.floor((p[2] - r) / ADIM), b1 = Math.ceil((p[2] + r) / ADIM); if (B.hafiza.size > 90000) { for (const [k, q] of B.hafiza) if (!q || !q.m) B.hafiza.delete(k); }
    for (const m of B.M) { for (const q of m.L) q.i = -1; m.L = []; } const L = [[], []];
    for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const u = i * ADIM - p[0], v = j * ADIM - p[2], d = u * u + v * v; if (d > r * r) continue; const k = i * 65536 + j; let q = B.hafiza.get(k); if (q === undefined) B.hafiza.set(k, q = sec(V, i, j)); if (q) { q.d = d; L[q.c].push(q); } }
    B.M.forEach((m, k) => { const n = Math.round(m.N * B.oran); let l = L[k]; if (l.length > n) l = l.sort((a, b) => a.d - b.d).slice(0, n); m.L = l; const P = m.aP.array, S = m.aS.array; l.forEach((q, i) => { q.i = i; i *= 4; P[i] = q.x; P[i + 1] = q.y; P[i + 2] = q.z; P[i + 3] = q.a; S[i] = q.b; S[i + 1] = q.ton; S[i + 2] = q.e[0]; S[i + 3] = q.e[1]; }); m.g.instanceCount = l.length; m.q.visible = l.length > 0; m.aP.needsUpdate = m.aS.needsUpdate = true; });
    B.son = [p[0], p[2]];
  }
  function ez(V, dt) {
    const B = V.bitki, deg = [false, false];
    for (const c of V.cars) {
      const v = c.v, P = v.P, f = v.dir([0, 0, 1]), h = Math.hypot(f[0], f[2]); if (h < 0.3) continue; const fx = f[0] / h, fz = f[2] / h, hiz = v.v[0] * fx + v.v[2] * fz, yon = hiz < -0.3 ? -1 : 1, en = (v.body.w || P.track) / 2 + 0.05, on = v.zf || P.wb / 2 + 0.6;
      for (let k = 0; k < 2; k++) for (const q of B.M[k].L) {
        const dx = q.x - v.p[0], dz = q.z - v.p[2]; if (dx * dx + dz * dz > 9 || Math.abs(v.p[1] - q.y) > 2.2) continue;
        const u = dx * fx + dz * fz, w = dx * fz - dz * fx; let g = 0, kal = 0; for (const t of v.wh) { const a = q.x - t.c[0], b = q.z - t.c[2]; if (Math.abs(a * fx + b * fz) < P.R * 0.75 && Math.abs(a * fz - b * fx) < P.W / 2 + 0.13 && t.c[1] - P.R - q.y < 0.25) { g = 1; kal = k ? 0.5 : 0.62; } }
        if (!g && Math.abs(w) < en && Math.abs(u) < on + 0.1) g = Math.min(0.8, Math.max(0, (q.b - Math.max(0.05, v.p[1] - P.R * 0.55 - q.y)) / q.b) * 1.5); if (!g) continue;
        const yk = w > 0 ? 1 : -1, s = g > 0.9 ? 0.25 : 0.6, X = fx * yon + fz * yk * s, Z = fz * yon - fx * yk * s, l = Math.hypot(X, Z), a = Math.min(1, dt * 16), hd = Math.max(g, Math.hypot(...q.e));
        q.e[0] += (X / l * hd - q.e[0]) * a; q.e[1] += (Z / l * hd - q.e[1]) * a; q.m = Math.max(q.m, kal, 0.001); q.t = 1; if (kal) q.y2 = V.world.terrain.rutAt(q.x, q.z); B.egik.add(q); deg[k] = true;
      }
    }
    for (const q of B.egik) { // bekle, sonra yavaşça doğrul; teker altında kalan uzun süre yatık kalır
      if (q.t) { q.t = 0; } else { q.m = Math.max(0, q.m - dt * 0.008); const l = Math.hypot(...q.e), y = q.m > 0.002 ? q.m : 0; if (l > y + 0.002) { const n = y + (l - y) * Math.exp(-dt * 0.9); q.e[0] *= n / l; q.e[1] *= n / l; if (q.i >= 0) deg[q.c] = true; } else if (!y) { q.e[0] = q.e[1] = 0; q.m = 0; B.egik.delete(q); if (q.i >= 0) deg[q.c] = true; } }
      if (q.i >= 0) { const S = B.M[q.c].aS.array, i = q.i * 4; S[i + 2] = q.e[0]; S[i + 3] = q.e[1]; if (q.y2 > 0.01) { q.y -= Math.min(q.y2, 0.12); q.y2 = 0; B.M[q.c].aP.array[i + 1] = q.y; B.M[q.c].aP.needsUpdate = true; } }
    }
    deg.forEach((d, k) => { if (d) B.M[k].aS.needsUpdate = true; });
  }
  function kare(V, p, dt) {
    const B = V.bitki; if (!B) return; if (V.aoS > 0 && (V.aoS -= dt) <= 0 || V.aoS === 0) { V.aoS = -1; karart(V); yenile(V); }
    if (!B.oran) return; B.uZ.value = (B.uZ.value + dt) % 6283; if (Math.hypot(p[0] - B.son[0], p[2] - B.son[1]) > 4) topla(V, p); if (dt) ez(V, dt);
  }
  function yenile(V) { const B = V.bitki; if (!B) return; B.hafiza.clear(); B.egik.clear(); B.son = [1e9, 1e9]; }
  function kalite(V, o) { const B = V.bitki; if (!B) return; B.oran = o ? (window.MOB?.on ? 0.55 : 1) * (0.4 + 0.6 * o) : 0; B.son = [1e9, 1e9]; if (!o) for (const m of B.M) { m.g.instanceCount = 0; m.q.visible = false; } }

  /* Ortam karartması: her göz için çevre ortalamasından ne kadar alçakta kaldığına bakılır (iki ölçek), üstüne nesne dipleri eklenir. */
  function bulanik(A, M, r) { const C = new Float32Array(M * M); for (let g = 0; g < 2; g++) { const [S, D] = g ? [C, new Float32Array(M * M)] : [A, C], a = g ? M : 1, b = g ? 1 : M; for (let j = 0; j < M; j++) { const o = j * b; let t = S[o] * (r + 1); for (let i = 1; i <= r; i++) t += S[o + Math.min(M - 1, i) * a]; for (let i = 0; i < M; i++) { D[o + i * a] = t / (2 * r + 1); t += S[o + Math.min(M - 1, i + r + 1) * a] - S[o + Math.max(0, i - r) * a]; } } if (g) return D; } }
  function karart(V) {
    const t = V.world.terrain, M = V.aoM = t.half > 100 ? 1024 : 512, c = 2 * t.half / M, n = t.n, N1 = n + 1, A = new Float32Array(M * M), D = V.aoD?.length === M * M ? V.aoD : new Uint8Array(M * M), K = V.dolu = new Uint8Array(M * M);
    for (let j = 0; j < M; j++) { const v = (j + 0.5) / M * n, b = Math.min(n - 1, v | 0), q = v - b; for (let i = 0; i < M; i++) { const u = (i + 0.5) / M * n, a = Math.min(n - 1, u | 0), s = u - a, k = a + b * N1, h = t.h; A[i + j * M] = (h[k] * (1 - s) + h[k + 1] * s) * (1 - q) + (h[k + N1] * (1 - s) + h[k + N1 + 1] * s) * q; } }
    const r1 = Math.max(1, Math.round(1.1 / c)), r2 = Math.max(2, Math.round(4.5 / c)), B1 = bulanik(bulanik(A, M, r1), M, r1), B2 = bulanik(bulanik(A, M, r2), M, r2), I = new Float32Array(M * M);
    for (let k = 0; k < I.length; k++) { const a = B1[k] - A[k], b = B2[k] - A[k]; I[k] = (1 - 0.34 * sm(0.03, 0.55, a)) * (1 - 0.36 * sm(0.25, 3.2, b)) * (1 + 0.07 * sm(0.03, 0.5, -a)); }
    for (const o of V.world.objs) { if (o.type === 'kapi' || o.type === 'kerb' || o.type === 'gol' || o.dy > 0.6) continue; const ag = o.type === 'agac', yv = ag || o.type === 'cali' || o.type === 'kaya' || o.type === 'koni', w = ag ? 0.16 : o.w / 2 * (yv ? 0.8 : 1), l = ag ? 0.16 : o.l / 2 * (yv ? 0.8 : 1), et = ag ? Math.max(1.1, o.w * 0.55) : Math.min(1.3, 0.35 + o.h * 0.6), guc = ag ? 0.5 : 0.55, R = Math.hypot(w, l) + et, cs = Math.cos(o.yaw), sn = Math.sin(o.yaw), f = x => Math.max(0, Math.min(M - 1, Math.floor((x + t.half) / c)));
      for (let j = f(o.z - R); j <= f(o.z + R); j++) for (let i = f(o.x - R); i <= f(o.x + R); i++) { const x = (i + 0.5) * c - t.half - o.x, z = (j + 0.5) * c - t.half - o.z, a = Math.max(0, Math.abs(x * cs - z * sn) - w), b = Math.max(0, Math.abs(x * sn + z * cs) - l), d = yv ? Math.max(0, Math.hypot(x, z) - w) : Math.hypot(a, b); if (d < et) { const y = 1 - d / et; I[i + j * M] *= 1 - guc * y * y; if (d < (ag ? 0.4 : 0.35)) K[i + j * M] = 1; } } }
    for (let k = 0; k < I.length; k++) D[k] = Math.max(0, Math.min(255, I[k] * 230)); V.aoD = D;
    const T = THREE; if (V.aoT?.image.width !== M) { V.aoT?.dispose(); V.aoT = new T.DataTexture(D, M, M, T.RedFormat); V.aoT.magFilter = V.aoT.minFilter = T.LinearFilter; V.aoT.unpackAlignment = 1; V.U.aTex.value = V.aoT; } V.aoT.needsUpdate = true;
  }
  return { kur, kare, yenile, kalite, karart };
})();
