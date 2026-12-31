// Dünya: yükseklik haritası, dışbükey (convex) engeller, parkur parçaları, hazır parkurlar.
// Çarpışma geometrisi ile görünen geometri aynı düzlemlerden üretilir; gördüğün şey fiziğin gördüğü şeydir.
'use strict';

// mu: tutunma, soft: 100 kPa'da batma (m), rr: yuvarlanma direnci
const SURF = [
  { id: 'toprak', name: 'Toprak', mu: 0.82, soft: 0.004, rr: 0.018, col: 0xb98a5a },
  { id: 'cim',    name: 'Çim',    mu: 0.68, soft: 0.006, rr: 0.028, col: 0x7f9a4e },
  { id: 'kum',    name: 'Kum',    mu: 0.62, soft: 0.042, rr: 0.040, col: 0xe2c587 },
  { id: 'camur',  name: 'Çamur',  mu: 0.42, soft: 0.052, rr: 0.050, col: 0x5d4330 },
  { id: 'kar',    name: 'Kar',    mu: 0.32, soft: 0.030, rr: 0.035, col: 0xeef3f5 },
  { id: 'buz',    name: 'Buz',    mu: 0.10, soft: 0,     rr: 0.008, col: 0xa9d3e2 },
  { id: 'kaya',   name: 'Kaya',   mu: 0.98, soft: 0,     rr: 0.013, col: 0x9a938b },
  { id: 'asfalt', name: 'Asfalt', mu: 1.02, soft: 0,     rr: 0.010, col: 0x55575c },
];
const MAT = {
  ahsap: { mu: 0.78, rr: 0.012 }, kaya: { mu: 0.98, rr: 0.013 },
  metal: { mu: 0.62, rr: 0.010 }, beton: { mu: 0.95, rr: 0.011 }, toprak: { mu: 0.84, rr: 0.018 },
};

function rng(seed) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
class Terrain {
  constructor(n = 200, cell = 1) {
    this.n = n; this.cell = cell; this.half = n * cell / 2;
    this.h = new Float32Array((n + 1) * (n + 1));
    this.s = new Uint8Array(n * n);
    // tekerlek izleri: rut metre cinsinden derinlik (eksi: kenara yığılan toprak), trk iz koyuluğu
    this.rn = 2048; this.rc = 2 * this.half / this.rn; this.rut = new Float32Array(this.rn * this.rn); this.trk = new Uint8Array(this.rn * this.rn); this.dirty = [];
    // iz ömrü: harita 16'lık karolara ayrılır; yalnız izli karoların sırası tutulur, en eskisi IZ_BOY metre sonra silinir
    this.odo = 0; this.yas = new Float32Array((this.rn >> 4) ** 2).fill(-1); this.izQ = []; this.izS = [];
  }
  // Pürüzsüz yüzey: ikinci dereceden B-spline (9 nokta). Görüntüdeki gölgelendirici aynı formülü kullanır.
  height(x, z) {
    const n = this.n, h = this.h, N = n + 1; let u = (x + this.half) / this.cell, v = (z + this.half) / this.cell;
    u = u < 0 ? 0 : u > n ? n : u; v = v < 0 ? 0 : v > n ? n : v;
    let i = (u + 0.5) | 0, j = (v + 0.5) | 0; i = i < 1 ? 1 : i > n - 1 ? n - 1 : i; j = j < 1 ? 1 : j > n - 1 ? n - 1 : j;
    const s = u - i, t = v - j, a0 = 0.5 * (0.5 - s) * (0.5 - s), a1 = 0.75 - s * s, a2 = 0.5 * (0.5 + s) * (0.5 + s), k = i + j * N;
    return 0.5 * (0.5 - t) * (0.5 - t) * (a0 * h[k - N - 1] + a1 * h[k - N] + a2 * h[k - N + 1]) + (0.75 - t * t) * (a0 * h[k - 1] + a1 * h[k] + a2 * h[k + 1]) + 0.5 * (0.5 + t) * (0.5 + t) * (a0 * h[k + N - 1] + a1 * h[k + N] + a2 * h[k + N + 1]);
  }
  // Dik kenarlardaki ızgara basamaklarını giderir: yükseklik yalnız eşyükselti çizgisi boyunca yumuşatılır, eğimin dikliği ve düz yerler değişmez.
  kenarYumusat(tur = 14, izin = null, azami = 1.4) {
    const h0 = this.h.slice(), n = this.n, N = n + 1, h = this.h, e = this.cell; let L = null;
    for (let it = 0; it < tur; it++) {
      if (it % 4 === 0) { L = []; for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) { const k = i + j * N; if (izin && !izin(k)) continue; const a = Math.max(Math.abs(h[k + 1] - h[k]), Math.abs(h[k - 1] - h[k]), Math.abs(h[k + N] - h[k]), Math.abs(h[k - N] - h[k])) / e; if (a > 0.55) L.push(k); } }
      const D = new Float32Array(L.length);
      for (let q = 0; q < L.length; q++) { const k = L[q], c = h[k], gx = (2 * (h[k + 1] - h[k - 1]) + h[k + 1 + N] - h[k - 1 + N] + h[k + 1 - N] - h[k - 1 - N]) / 8, gz = (2 * (h[k + N] - h[k - N]) + h[k + N + 1] - h[k - N + 1] + h[k + N - 1] - h[k - N - 1]) / 8, g = gx * gx + gz * gz, u = Math.sqrt(g) / e; if (u < 0.5) continue; const xx = h[k + 1] - 2 * c + h[k - 1], zz = h[k + N] - 2 * c + h[k - N], xz = (h[k + N + 1] - h[k + N - 1] - h[k - N + 1] + h[k - N - 1]) / 4; D[q] = 0.3 * smooth(0.5, 1.1, u) * (xx * gz * gz - 2 * xz * gx * gz + zz * gx * gx) / g; }
      for (let q = 0; q < L.length; q++) { const k = L[q]; h[k] = Math.max(h0[k] - azami, Math.min(h0[k] + azami, h[k] + D[q])); }
    }
  }
  normal(x, z, out) {
    const e = 0.04, gx = (this.height(x + e, z) - this.height(x - e, z)) / (2 * e), gz = (this.height(x, z + e) - this.height(x, z - e)) / (2 * e), l = 1 / Math.sqrt(1 + gx * gx + gz * gz);
    out[0] = -gx * l; out[1] = l; out[2] = -gz * l; return out;
  }
  rutAt(x, z) { const n = this.rn, i = ((x + this.half) / this.rc) | 0, j = ((z + this.half) / this.rc) | 0; return i < 0 || j < 0 || i >= n || j >= n ? 0 : this.rut[i + j * n]; }
  // d: bu karede gidilen yol. Süresi dolan karolar birkaç adımda soldurulur; dönen liste ekran kartına gönderilecek karolardır
  izYasla(d, boy = 260, cok = 12) {
    this.odo += d; const Q = this.izQ, S = this.izS, n = this.rn, w = n >> 4, out = [];
    for (let k = 0; k < 40 && Q.length && S.length < 96; k++) { const q = Q[0], y = this.odo - this.yas[q]; if (y < boy) { if (Q.length < 2 || this.yas[Q[1]] >= this.yas[q]) break; Q.push(Q.shift()); continue; } Q.shift(); this.yas[q] = -1; S.push([q, 5]); }
    for (let k = Math.min(cok, S.length); k--;) { const e = S.shift(), q = e[0], a = (q % w) << 4, b = ((q / w) | 0) << 4; if (this.yas[q] >= 0) continue; const f = --e[1] ? 0.6 : 0; for (let j = b; j < b + 16; j++) for (let i = a; i < a + 16; i++) { const m = i + j * n; this.rut[m] *= f; this.trk[m] *= f; } out.push([a, b, a + 16, b + 16]); if (e[1]) S.push(e); }
    return out;
  }
  izBasla() { this.odo = 0; this.yas.fill(-1); this.izQ = []; this.izS = []; }
  clearRuts() { this.izBasla(); this.rut.fill(0); this.trk.fill(0); this.dirty = [[0, 0, this.rn, this.rn]]; }
  // Zemini tekerin gerçek biçimine göre oyar: hiçbir hücre lastiğin altından yüksekte kalmaz
  carve(cx, cy, cz, fx, fz, R, W, sink, soft, mark) {
    if (this.rc > 0.4) return; // çok büyük arazide iz gözleri tekerden geniş kalır
    const n = this.rn, c = this.rc, H = this.half, l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; const reach = Math.hypot(R, W / 2) + 0.2, hw = W / 2 + 0.03;
    const i0 = Math.max(0, Math.floor((cx - reach + H) / c)), i1 = Math.min(n - 1, Math.ceil((cx + reach + H) / c)), j0 = Math.max(0, Math.floor((cz - reach + H) / c)), j1 = Math.min(n - 1, Math.ceil((cz + reach + H) / c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = (i + 0.5) * c - H, z = (j + 0.5) * c - H, dx = x - cx, dz = z - cz, u = dx * fx + dz * fz, o = Math.abs(dx * fz - dz * fx); if (Math.abs(u) > R || o > hw + 0.16) continue; const k = i + j * n;
      const h = this.height(x, z), y = Math.max(cy - Math.sqrt(R * R - u * u), h - sink), d = h - y;
      if (o <= hw) { if (d > -0.006) { if (d > this.rut[k]) this.rut[k] = d; if (mark > this.trk[k]) this.trk[k] = mark; } }
      else if (soft && d > 0.015 && this.rut[k] <= 0) this.rut[k] = Math.min(this.rut[k], -0.28 * d * (1 - (o - hw) / 0.16));
    }
    for (let j = j0 >> 4, w = n >> 4; j <= j1 >> 4; j++) for (let i = i0 >> 4; i <= i1 >> 4; i++) { const q = i + j * w; if (this.yas[q] < 0) this.izQ.push(q); this.yas[q] = this.odo; }
    this.dirty.push([i0, j0, i1 + 1, j1 + 1]);
  }
  // yol kenarına uzaklık, düğümler arası doğrusal (yalnız t.kenar olan pistlerde)
  kenarda(x, z) { const n = this.n, N = n + 1, K = this.kenar; let u = (x + this.half) / this.cell, v = (z + this.half) / this.cell; u = u < 0 ? 0 : u > n - 1e-6 ? n - 1e-6 : u; v = v < 0 ? 0 : v > n - 1e-6 ? n - 1e-6 : v; const i = u | 0, j = v | 0, k = i + j * N, a = u - i, b = v - j; return (K[k] + (K[k + 1] - K[k]) * a) * (1 - b) + (K[k + N] + (K[k + N + 1] - K[k + N]) * a) * b; }
  surf(x, z) {
    if (this.kenar && this.kenarda(x, z) < 0) { const f = v => { const q = Math.round((v + this.half) / this.cell); return q < 0 ? 0 : q > this.n ? this.n : q; }; return this.ic[f(x) + f(z) * (this.n + 1)]; }
    if (this.sf) { const m = this.n * 2, c = this.cell / 2; let i = Math.floor((x + this.half) / c), j = Math.floor((z + this.half) / c); i = i < 0 ? 0 : i >= m ? m - 1 : i; j = j < 0 ? 0 : j >= m ? m - 1 : j; return this.sf[i + j * m]; }
    const n = this.n; let i = Math.floor((x + this.half) / this.cell), j = Math.floor((z + this.half) / this.cell);
    i = i < 0 ? 0 : i >= n ? n - 1 : i; j = j < 0 ? 0 : j >= n ? n - 1 : j; return this.s[i + j * n];
  }
  // zemin cinsini e kat sıklaştırır; kenarlar ekrandaki kıvrımla aynı kalır (view.js updTerrain ile aynı hesap)
  sik(e) {
    const n = this.n, m = n * e, o = new Uint8Array(m * m), W = new Float32Array(8), nz = noise2(64), S = this.s, k3 = v => v < 1 ? 1 : v > n - 2 ? n - 2 : v;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const ci = k3(i / e | 0), cj = k3(j / e | 0), k = ci + cj * n; let s = S[k], q = s; if (S[k - 1] === s && S[k + 1] === s && S[k - n] === s && S[k + n] === s && S[k - n - 1] === s && S[k - n + 1] === s && S[k + n - 1] === s && S[k + n + 1] === s) { o[i + j * m] = s; continue; }
      const x = (i + 0.5) / e - 0.5, z = (j + 0.5) / e - 0.5, u = Math.max(-0.5, Math.min(0.5, x - ci)), v = Math.max(-0.5, Math.min(0.5, z - cj)); W.fill(0);
      for (let b = -1; b < 2; b++) { const wb = b ? 0.5 * (0.5 + b * v) ** 2 : 0.75 - v * v; for (let a = -1; a < 2; a++) W[S[k + a + b * n]] += wb * (a ? 0.5 * (0.5 + a * u) ** 2 : 0.75 - u * u); }
      s = 0; for (let h = 1; h < 8; h++) if (W[h] > W[s]) s = h; q = s ? 0 : 1; for (let h = 0; h < 8; h++) if (h !== s && W[h] > W[q]) q = h;
      const jit = q === 7 || s === 7 ? 0 : (nz((x * 0.71 + z * 0.37) * this.cell * 1.3, (z * 0.71 - x * 0.37) * this.cell * 1.3) - 0.5) * 0.5; o[i + j * m] = W[q] && W[q] - W[s] + (s < q ? jit : -jit) > 0 ? q : s;
    }
    return o;
  }
  // iki nokta arasını w yarı genişliğinde boyar; en az bir göze her zaman boyanır
  serit(ax, az, bx, bz, w, val) {
    this.kenar = null; // elle boyanınca hazır yol kenarı geçersizdir
    const H = this.half, dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
    for (const [S, m] of [[this.s, this.n], [this.sf, this.n * 2]]) { if (!S) continue; const c = 2 * H / m, r = Math.max(w, c * 0.75), f = v => Math.floor((v + H) / c), i0 = Math.max(0, f(Math.min(ax, bx) - r)), i1 = Math.min(m - 1, f(Math.max(ax, bx) + r)), j0 = Math.max(0, f(Math.min(az, bz) - r)), j1 = Math.min(m - 1, f(Math.max(az, bz) + r));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + 0.5) * c - H - ax, z = (j + 0.5) * c - H - az, u = clamp01((x * dx + z * dz) / L); if (Math.hypot(x - dx * u, z - dz * u) < r) S[i + j * m] = val; } }
    const n = this.n, c = this.cell, g = v => Math.floor((v + H) / c); return [Math.max(0, g(Math.min(ax, bx) - w) - 1), Math.max(0, g(Math.min(az, bz) - w) - 1), Math.min(n, g(Math.max(ax, bx) + w) + 2), Math.min(n, g(Math.max(az, bz) + w) + 2)];
  }
  // yarım metrelik ızgaraya geçer: ince fırça ve dar yol için. Biçim korunur, eski arazi geri almak için olduğu gibi kalır
  incelt() {
    const a = this, t = new Terrain(a.n * 2, a.cell / 2), M = t.n + 1, H = t.half, f = new Float32Array(M * M);
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) f[i + j * M] = a.height(i * t.cell - H, j * t.cell - H);
    const s = (i, j) => f[(i < 0 ? 0 : i >= M ? M - 1 : i) + (j < 0 ? 0 : j >= M ? M - 1 : j) * M]; // eğrinin yuvarlatma payını geri ver
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) t.h[i + j * M] = 1.5 * s(i, j) - (s(i - 1, j) + s(i + 1, j) + s(i, j - 1) + s(i, j + 1)) / 8;
    const sf = t.sf = a.sik(4); for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) t.s[i + j * t.n] = sf[2 * i + 1 + (2 * j + 1) * 2 * t.n];
    t.rut.set(a.rut); t.trk.set(a.trk); t.odo = a.odo; t.yas.set(a.yas); t.izQ = a.izQ.slice(); t.dirty = [[0, 0, t.rn, t.rn]]; if (a.loop) t.loop = a.loop; return t;
  }
  // fırça: mode up/down/flat/smooth/trench/paint. Değişen alanı döndürür
  brush(mode, x, z, r, amt, val) {
    const n = this.n, c = this.cell, H = this.half, N = n + 1; if (mode === 'paint') return this.serit(x, z, x, z, r, val); r = Math.max(r, c * 0.9);
    const i0 = Math.max(0, Math.floor((x - r + H) / c)), i1 = Math.min(n, Math.ceil((x + r + H) / c));
    const j0 = Math.max(0, Math.floor((z - r + H) / c)), j1 = Math.min(n, Math.ceil((z + r + H) / c));
    const src = mode === 'smooth' ? this.h.slice() : this.h;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = i * c - H - x, dz = j * c - H - z, d = Math.hypot(dx, dz) / r;
      if (d >= 1) continue;
      const w = (1 - d * d) ** 2, k = i + j * N;
      if (mode === 'up') this.h[k] += amt * w;
      else if (mode === 'down') this.h[k] -= amt * w;
      else if (mode === 'flat') this.h[k] += (val - this.h[k]) * Math.min(1, amt * 3 * w);
      else if (mode === 'smooth') {
        let s = 0, q = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii > n || jj > n) continue; s += src[ii + jj * N]; q++; }
        this.h[k] += (s / q - this.h[k]) * Math.min(1, amt * 4 * w);
      }
      this.h[k] = Math.max(-30, Math.min(500, this.h[k]));
    }
    this.izSil(x - r, z - r, x + r, z + r);
    return [i0 - 1, j0 - 1, i1 + 1, j1 + 1];
  }
  // dikdörtgendeki tekerlek izlerini siler
  izSil(x0, z0, x1, z1) { const H = this.half, q = this.rn, f = v => clamp01((v + H) / (2 * H)) * (q - 1) | 0, a0 = f(x0), a1 = f(x1), b0 = f(z0), b1 = f(z1); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) this.rut[i + j * q] = this.trk[i + j * q] = 0; this.dirty.push([a0, b0, a1 + 1, b1 + 1]); }
}

/* ---------- Convex parçalar: düzlem listesi [nx,ny,nz,d], n·p <= d ---------- */
const nrm = (x, y, z, d) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, d / l]; };
const through = (x, y, z, px, py, pz) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, (x * px + y * py + z * pz) / l]; };
function boxP(cx, cy, cz, w, h, l) {
  return [[1, 0, 0, cx + w / 2], [-1, 0, 0, w / 2 - cx], [0, 1, 0, cy + h / 2], [0, -1, 0, h / 2 - cy], [0, 0, 1, cz + l / 2], [0, 0, -1, l / 2 - cz]];
}
function cylX(cy, cz, r, x0, x1, n, phase = 0) { // ekseni x olan çokgen silindir
  const p = [[1, 0, 0, x1], [-1, 0, 0, -x0]];
  for (let i = 0; i < n; i++) { const a = phase + (i + 0.5) / n * 2 * Math.PI, y = Math.sin(a), z = Math.cos(a); p.push([0, y, z, y * cy + z * cz + r]); }
  return p;
}
function xform(planes, ox, oy, oz, yaw, pitch = 0) { // önce x etrafında pitch, sonra y etrafında yaw, sonra öteleme
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return planes.map(([x, y, z, d]) => {
    const y1 = y * cp - z * sp, z1 = y * sp + z * cp, x2 = x * cy + z1 * sy, z2 = -x * sy + z1 * cy;
    return [x2, y1, z2, d + x2 * ox + y1 * oy + z2 * oz];
  });
}
function convexPolys(planes) { // her düzlem için büyük kare, diğer düzlemlerle kırpılır
  const out = [];
  planes.forEach((p, i) => {
    const [nx, ny, nz, d] = p, a = Math.abs(nx) > 0.8 ? [0, 1, 0] : [1, 0, 0], B = 200;
    let u = [ny * a[2] - nz * a[1], nz * a[0] - nx * a[2], nx * a[1] - ny * a[0]]; const l = Math.hypot(...u); u = u.map(q => q / l);
    const v = [ny * u[2] - nz * u[1], nz * u[0] - nx * u[2], nx * u[1] - ny * u[0]];
    let poly = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [0, 1, 2].map(k => p[k] * d + (u[k] * s + v[k] * t) * B));
    for (let j = 0; j < planes.length && poly.length; j++) {
      if (j === i) continue; const q = planes[j], nw = [];
      for (let k = 0; k < poly.length; k++) {
        const A = poly[k], C = poly[(k + 1) % poly.length];
        const da = q[0] * A[0] + q[1] * A[1] + q[2] * A[2] - q[3], dc = q[0] * C[0] + q[1] * C[1] + q[2] * C[2] - q[3];
        if (da <= 1e-9) nw.push(A);
        if ((da < -1e-9 && dc > 1e-9) || (da > 1e-9 && dc < -1e-9)) { const t = da / (da - dc); nw.push(A.map((e, m) => e + (C[m] - e) * t)); }
      }
      poly = nw;
    }
    if (poly.length > 2) out.push({ n: [nx, ny, nz], v: poly });
  });
  return out;
}
function rockP(cx, cz, r, h, R) { // rastgele kaya
  const p = [[0, -1, 0, 0.6]], n = 30;
  for (let i = 0; i < n; i++) {
    const y = 0.02 + 0.98 * (i + 0.5) / n, a = i * 2.39996 + R() * 0.7, q = Math.sqrt(1 - y * y);
    const nx = q * Math.cos(a), nz = q * Math.sin(a), ex = r * (0.8 + R() * 0.2), ey = h * (0.88 + R() * 0.12);
    const d = Math.sqrt((nx * ex) ** 2 + (y * ey) ** 2 + (nz * ex) ** 2);
    p.push([nx, y, nz, d + nx * cx + nz * cz]);
  }
  return p;
}
function humpP(cx, cz, w, h, base) { // yere gömülü geniş yay tümsek
  const r = (h * h + base * base / 4) / (2 * h), p = [[1, 0, 0, cx + w / 2], [-1, 0, 0, w / 2 - cx], [0, -1, 0, 0.5]], am = Math.asin(Math.min(1, base / 2 / r)), n = 16;
  for (let i = 0; i < n; i++) { const a = -am + (i + 0.5) / n * 2 * am, y = Math.cos(a), z = Math.sin(a); p.push([0, y, z, y * (h - r) + z * cz + r]); }
  return p;
}

/* ---------- Parça kataloğu: w genişlik, h yükseklik, l uzunluk ---------- */
const WOOD = 0xa9713f, WOOD2 = 0x8a5a31, ROCK = 0x8d8781, CONC = 0xb9b4a8, STEEL = 0x5f7f8c, DIRT = 0xa87a4d;
const PIECES = {
  tumsek: { name: 'Tümsek', d: [5, 0.3, 2.4], build: (w, h, l) => [{ p: humpP(0, 0, w, h, l), m: 'toprak', c: DIRT }] },
  tumsekler: { name: 'Tümsek dizisi', d: [5, 0.3, 24], build: (w, h, l) => { const b = Math.max(1.6, h * 8), n = Math.max(1, Math.floor(l / (b * 1.15))), o = []; for (let i = 0; i < n; i++) o.push({ p: humpP(0, (i - (n - 1) / 2) * b * 1.15, w, h, b), m: 'toprak', c: DIRT }); return o; } },
  capraz: { name: 'Çapraz tümsekler', d: [4.4, 0.4, 20], build: (w, h, l) => { const b = Math.max(1.8, h * 5.5), st = b * 0.78, n = Math.max(2, Math.floor(l / st)), o = []; for (let i = 0; i < n; i++) o.push({ p: humpP((i % 2 ? 1 : -1) * w / 4, (i - (n - 1) / 2) * st, w / 2 - 0.1, h, b), m: 'beton', c: CONC }); return o; } },
  rampa: { name: 'Atlama rampası', d: [5, 1.2, 6], build: (w, h, l) => [{ p: [[1, 0, 0, w / 2], [-1, 0, 0, w / 2], [0, -1, 0, 0.6], [0, 0, 1, l / 2], through(0, l, -h, 0, 0, -l / 2)], m: 'ahsap', c: WOOD }] },
  masa: { name: 'Masa tepe / köprü', d: [5, 1.4, 16], build: (w, h, l) => { const e = l * 0.32; return [{ p: [[1, 0, 0, w / 2], [-1, 0, 0, w / 2], [0, -1, 0, 0.6], [0, 1, 0, h], through(0, e, -h, 0, 0, -l / 2), through(0, e, h, 0, 0, l / 2)], m: 'toprak', c: DIRT }]; } },
  tomruk: { name: 'Tomruk', d: [5, 0.4, 0.4], build: (w, h) => [{ p: cylX(h / 2 - 0.03, 0, h / 2, -w / 2, w / 2, 20), m: 'ahsap', c: WOOD2 }] },
  tomruklar: { name: 'Tomruk yolu', d: [4.6, 0.32, 12], build: (w, h, l) => { const st = h * 2.6, n = Math.max(1, Math.floor(l / st)), R = rng(7), o = []; for (let i = 0; i < n; i++) { const k = h * (0.7 + R() * 0.3); o.push({ p: xform(cylX(k / 2 - 0.02, 0, k / 2, -w / 2, w / 2, 16, R()), 0, 0, (i - (n - 1) / 2) * st, (R() - 0.5) * 0.16), m: 'ahsap', c: i % 2 ? WOOD : WOOD2 }); } return o; } },
  kaya: { name: 'Kaya', d: [1.6, 0.6, 1.6], build: (w, h, l, seed) => [{ p: rockP(0, 0, w / 2, h, rng(seed + 3)), m: 'kaya', c: ROCK }] },
  kayalik: { name: 'Kaya bahçesi', d: [6, 0.5, 14], build: (w, h, l, seed) => { const R = rng(seed + 11), o = [], n = Math.min(90, Math.round(w * l * 0.62)); for (let i = 0; i < n; i++) { const k = 0.35 + R() * 0.65; o.push({ p: rockP((R() - 0.5) * w, (R() - 0.5) * l, 0.35 + h * k * 0.9, h * k, R), m: 'kaya', c: [0x8d8781, 0x7c7770, 0x9d958a][i % 3] }); } return o; } },
  basamak: { name: 'Basamaklar', d: [4.6, 0.8, 9], build: (w, h, l) => { const n = Math.max(1, Math.round(h / 0.22)), o = [], t = l * 0.42 / n; for (let i = 0; i < n; i++) { const z0 = -l / 2 + i * t, z1 = l / 2 - l * 0.38 * (i + 1) / n; o.push({ p: [[1, 0, 0, w / 2], [-1, 0, 0, w / 2], [0, -1, 0, 0.6], [0, 1, 0, h * (i + 1) / n], [0, 0, -1, -z0], through(0, l * 0.38, h, 0, 0, l / 2)], m: 'beton', c: i % 2 ? CONC : 0xa6a196 }); } return o; } },
  yanegim: { name: 'Yan eğim', d: [6, 2.2, 18], build: (w, h, l) => [{ p: [[1, 0, 0, w / 2], [0, -1, 0, 0.6], through(-h, w, 0, -w / 2, 0, 0), through(0, w, -h, -w / 2, 0, -l / 2 + w * 0.5), through(0, w, h, -w / 2, 0, l / 2 - w * 0.5)].map((q, i) => i < 3 ? q : through(0, 1, i === 3 ? -0.5 : 0.5, 0, 0, i === 3 ? -l / 2 : l / 2)), m: 'toprak', c: DIRT }] },
  kalas: { name: 'Denge kalasları', d: [1.62, 0.7, 14], build: (w, h, l) => { const o = [], e = Math.min(l * 0.25, h * 3); for (const s of [-1, 1]) o.push({ p: [[1, 0, 0, s * w / 2 + 0.24], [-1, 0, 0, 0.24 - s * w / 2], [0, -1, 0, 0.5], [0, 1, 0, h], through(0, e, -h, 0, 0, -l / 2), through(0, e, h, 0, 0, l / 2)], m: 'ahsap', c: WOOD }); return o; } },
  tahterevalli: { name: 'Tahterevalli', d: [3.4, 0.8, 9], build: (w, h, l) => [{ p: boxP(0, 0, 0, w, 0.14, l), m: 'ahsap', c: WOOD, dyn: 'seesaw' }, { p: [[1, 0, 0, w / 2 - 0.1], [-1, 0, 0, w / 2 - 0.1], [0, -1, 0, 0.5], through(0, 1, 1.6, 0, h - 0.1, 0), through(0, 1, -1.6, 0, h - 0.1, 0)], m: 'metal', c: STEEL }] },
  doner: { name: 'Döner tomruklar', d: [4.4, 0.3, 6], build: (w, h, l) => { const st = 1.5, n = Math.max(1, Math.round(l / st)), o = []; for (let i = 0; i < n; i++) o.push({ p: cylX(h / 2 - 0.05, (i - (n - 1) / 2) * st, h / 2, -w / 2, w / 2, 20), m: 'ahsap', c: i % 2 ? 0xd0a060 : WOOD2, dyn: 'roller', r: h / 2, cy: h / 2 - 0.05, cz: (i - (n - 1) / 2) * st }); return o; } },
  sarsici: { name: 'Süspansiyon sarsıcı', d: [1.6, 0.16, 2.6], build: (w, h, l) => { const o = []; let i = 0; for (const z of [1, -1]) for (const x of [1, -1]) o.push({ p: boxP(x * w / 2, -0.5, z * l / 2, Math.min(1.1, w - 0.1), 1, Math.min(1.7, l - 0.1)), m: 'metal', c: STEEL, dyn: 'shaker', amp: h, idx: i++ }); return o; } },
  blok: { name: 'Beton blok', d: [2, 0.5, 1], build: (w, h, l) => [{ p: boxP(0, h / 2 - 0.25, 0, w, h + 0.5, l), m: 'beton', c: CONC }] },
  tahta: { name: 'Kalın kalas', d: [0.9, 0.22, 6], build: (w, h, l) => [{ p: boxP(0, h / 2, 0, w, h, l), m: 'ahsap', c: WOOD }] },
  kerb: { name: 'Pist kerbi', d: [0.9, 0.06, 6], build: (w, h, l) => { const n = Math.max(1, Math.round(l / 1.4)), o = []; for (let i = 0; i < n; i++) o.push({ p: boxP(0, h / 2 - 0.1, (i + 0.5) / n * l - l / 2, w, h + 0.2, l / n), m: 'beton', c: i % 2 ? 0xe9e6df : 0xb5281f }); return o; } },
  agac: { name: 'Ağaç', d: [2.4, 5, 2.4], build: (w, h) => [{ p: cylX(0, 0, 0.17, -0.5, h * 0.5, 10).map(([x, y, z, d]) => [-y, x, z, d]), m: 'ahsap', c: 0x6d4a2f }], deco: 'agac' },
  gol: { name: 'Gölet', d: [9, 0.6, 12], build: () => [], deco: 'gol' },
  kapi: { name: 'Kontrol kapısı', d: [6, 3, 0.3], build: () => [], deco: 'kapi' },
};

class World {
  constructor() { this.terrain = new Terrain(); this.objs = []; this.parts = []; this.dyn = []; this.sular = []; this.time = 0; this.shake = { mode: 'warp', hz: 1.2 }; this.start = { x: 0, z: 0, yaw: 0 }; this.nextId = 1; }
  add(type, x, z, yaw = 0, o = {}) {
    const d = PIECES[type].d;
    const ob = { id: this.nextId++, type, x, z, yaw, dy: o.dy || 0, w: o.w || d[0], h: o.h || d[1], l: o.l || d[2], seed: o.seed ?? this.nextId };
    this.objs.push(ob); return ob;
  }
  remove(ob) { this.golDoldur(ob); this.objs = this.objs.filter(o => o !== ob); this.rebuild(); }
  rebuild() {
    this.parts = []; this.dyn = [];
    // Bitişik kerblerin ortak kesitini açıortaydan geçir.
    let prev;
    for (const o of this.objs) if (o.type === 'kerb') {
      o.bevel = [0, 0]; o.flip = false; const a = prev; prev = o; if (!a) continue;
      const k = Math.tan((o.yaw - a.yaw) / 2);
      if (Math.abs(k) * o.w < Math.min(a.l, o.l) && Math.hypot(...['x', 'z'].map((c, i) => { const f = i ? Math.cos : Math.sin; return a[c] + f(a.yaw) * a.l / 2 - o[c] + f(o.yaw) * o.l / 2; })) < 0.02) { o.flip = a.flip !== !!(Math.max(1, Math.round(a.l / 1.4)) % 2); a.bevel[1] = k; o.bevel[0] = k; }
    }
    for (const ob of this.objs) this.buildObj(ob);
    this.sular = this.objs.filter(o => o.type === 'gol').map(ob => ({ ob, x: ob.x, z: ob.z, c: Math.cos(ob.yaw), s: Math.sin(ob.yaw), a: ob.w / 2, b: ob.l / 2, r: Math.hypot(ob.w, ob.l) / 2, y: this.golKiyi(ob) - 0.05 + ob.dy }));
  }
  // su yüzeyinin o noktadaki yüksekliği; su yoksa null. Göl kenarı yuvarlatılmış dikdörtgendir
  su(x, z) { for (const q of this.sular) { const dx = x - q.x, dz = z - q.z, u = (dx * q.c - dz * q.s) / q.a, v = (dx * q.s + dz * q.c) / q.b; if (u * u * u * u + v * v * v * v < 1) return q.y; } return null; }
  golKiyi(ob) { let m = 1e9; const c = Math.cos(ob.yaw), s = Math.sin(ob.yaw); for (let i = 0; i < 64; i++) { const a = i / 32 * Math.PI, p = Math.cos(a), q = Math.sin(a), r = (p ** 4 + q ** 4) ** -0.25, u = p * r * ob.w / 2, v = q * r * ob.l / 2; m = Math.min(m, this.terrain.height(ob.x + u * c + v * s, ob.z - u * s + v * c)); } return m; }
  // yeni konan ya da taşınan gölün yatağını kazar, eski yerini geri doldurur. Değişen araziyi [x0,z0,x1,z1] olarak döndürür
  golKaz() {
    let R = null; const kat = (i, j) => { R = R ? [Math.min(R[0], i), Math.min(R[1], j), Math.max(R[2], i), Math.max(R[3], j)] : [i, j, i, j]; };
    for (const ob of this.objs) if (ob.type === 'gol') {
      const key = [ob.x, ob.z, ob.yaw, ob.w, ob.l, ob.h].join(); if (ob.gk === key) continue; this.golDoldur(ob, kat); ob.gk = key; const t = this.terrain, N = t.n + 1, y = this.golKiyi(ob), r = Math.hypot(ob.w, ob.l) / 2, f = v => Math.max(0, Math.min(t.n, Math.round((v + t.half) / t.cell))), c = Math.cos(ob.yaw), s = Math.sin(ob.yaw), E = ob.esk = { t, k: [], o: [], d: [] };
      for (let j = f(ob.z - r); j <= f(ob.z + r); j++) for (let i = f(ob.x - r); i <= f(ob.x + r); i++) { const dx = i * t.cell - t.half - ob.x, dz = j * t.cell - t.half - ob.z, u = (dx * c - dz * s) / (ob.w / 2), v = (dx * s + dz * c) / (ob.l / 2), q = (u ** 4 + v ** 4) ** 0.25; if (q > 0.92) continue; const k = i + j * N, h = y - ob.h * smooth(0.92, 0.35, q); if (h < t.h[k]) { E.k.push(k); E.o.push(t.h[k]); t.h[k] = h; E.d.push(t.h[k]); kat(i, j); } }
    }
    return R;
  }
  golDoldur(ob, kat) { const E = ob.esk; ob.esk = null; if (!E || E.t !== this.terrain) return; const h = E.t.h, N = E.t.n + 1; E.k.forEach((k, i) => { if (h[k] === E.d[i]) { h[k] = E.o[i]; kat?.(k % N, k / N | 0); } }); }
  golSabit() { for (const o of this.objs) if (o.type === 'gol') o.gk = [o.x, o.z, o.yaw, o.w, o.l, o.h].join(); } // kayıttan gelen gölün yatağı arazide zaten var
  buildObj(ob) {
    ob.y = this.terrain.height(ob.x, ob.z) + ob.dy; ob.parts = [];
    for (const q of PIECES[ob.type].build(ob.w, ob.h, ob.l, ob.seed)) {
      if (ob.bevel) { if (ob.flip) q.c = q.c === 0xb5281f ? 0xe9e6df : 0xb5281f; const p = q.p; if (Math.abs(p[4][3] - ob.l / 2) < 1e-6) p[4] = nrm(ob.bevel[1], 0, 1, ob.l / 2); if (Math.abs(p[5][3] - ob.l / 2) < 1e-6) p[5] = nrm(ob.bevel[0], 0, -1, ob.l / 2); }
      const part = { ob, mat: MAT[q.m], color: q.c, local: q.p, dyn: q.dyn || null };
      part.polys = convexPolys(q.p);
      let r = 0, c = [0, 0, 0], n = 0;
      for (const f of part.polys) for (const v of f.v) { c[0] += v[0]; c[1] += v[1]; c[2] += v[2]; n++; }
      c = c.map(e => e / (n || 1));
      for (const f of part.polys) for (const v of f.v) r = Math.max(r, Math.hypot(v[0] - c[0], v[1] - c[1], v[2] - c[2]));
      part.lc = c; part.rad = r; if (q.gor) { this.place(part); ob.parts.push(part); continue; }
      if (q.dyn === 'seesaw') { part.om = 0; part.mass = 35 * ob.w * ob.l; part.I = part.mass * ob.l * ob.l / 12; part.max = Math.asin(Math.min(0.9, Math.max(0.02, (ob.h - 0.07) / (ob.l / 2)))); part.ang = -part.max; part.T = 0; }
      if (q.dyn === 'roller') { part.ang = 0; part.om = 0; part.I = 0.5 * 600 * Math.PI * q.r * q.r * ob.w * q.r * q.r; part.T = 0; part.cyl = q; }
      if (q.dyn === 'shaker') { part.amp = q.amp; part.idx = q.idx; part.off = 0; part.vy = 0; }
      this.place(part); ob.parts.push(part); this.parts.push(part); if (q.dyn) this.dyn.push(part);
    }
  }
  place(part) {
    const o = part.ob; let y = o.y, pitch = 0;
    if (part.dyn === 'seesaw') { y += o.h; pitch = part.ang; } else if (part.dyn === 'shaker') y += part.off;
    part.py = y; part.pitch = pitch;
    const P = xform(part.local, o.x, y, o.z, o.yaw, pitch);
    if (!part.pl) part.pl = new Float64Array(P.length * 4);
    for (let i = 0; i < P.length; i++) { part.pl[i * 4] = P[i][0]; part.pl[i * 4 + 1] = P[i][1]; part.pl[i * 4 + 2] = P[i][2]; part.pl[i * 4 + 3] = P[i][3]; }
    const [lx, ly, lz] = part.lc, cp = Math.cos(pitch), sp = Math.sin(pitch), y1 = ly * cp - lz * sp, z1 = ly * sp + lz * cp, cy = Math.cos(o.yaw), sy = Math.sin(o.yaw);
    part.cx = o.x + lx * cy + z1 * sy; part.cy = y + y1; part.cz = o.z - lx * sy + z1 * cy;
  }
  // engel yüzeyinin p noktasındaki hızı
  surfVel(part, x, y, z, out) {
    out[0] = out[1] = out[2] = 0; if (!part || !part.dyn) return out;
    if (part.dyn === 'shaker') { out[1] = part.vy; return out; }
    const o = part.ob, ax = Math.cos(o.yaw), az = -Math.sin(o.yaw); let px = o.x, py = part.py, pz = o.z;
    if (part.dyn === 'roller') { px += Math.sin(o.yaw) * part.cyl.cz; pz += Math.cos(o.yaw) * part.cyl.cz; py += part.cyl.cy; }
    const rx = x - px, ry = y - py, rz = z - pz, w = part.om;
    out[0] = w * (-az * ry); out[1] = w * (az * rx - ax * rz); out[2] = w * (ax * ry); return out;
  }
  push(part, fx, fy, fz, x, y, z) {
    if (!part || part.T === undefined) return;
    const o = part.ob, ax = Math.cos(o.yaw), az = -Math.sin(o.yaw); let px = o.x, py = part.py, pz = o.z;
    if (part.dyn === 'roller') { px += Math.sin(o.yaw) * part.cyl.cz; pz += Math.cos(o.yaw) * part.cyl.cz; py += part.cyl.cy; }
    const rx = x - px, ry = y - py, rz = z - pz;
    part.T += ax * (ry * fz - rz * fy) + az * (rx * fy - ry * fx);
  }
  step(dt) {
    this.time += dt; this.phase = (this.phase || 0) + 2 * Math.PI * this.shake.hz * dt;
    for (const p of this.dyn) {
      if (p.dyn === 'seesaw') {
        p.om += dt * (p.T - p.mass * 9.81 * 0.12) / p.I; p.om *= 1 - 0.9 * dt; p.T = 0; p.ang += p.om * dt;
        if (p.ang > p.max) { p.ang = p.max; if (p.om > 0) p.om *= -0.12; } if (p.ang < -p.max) { p.ang = -p.max; if (p.om < 0) p.om *= -0.12; }
        this.place(p);
      } else if (p.dyn === 'roller') { p.om += dt * p.T / p.I; p.om /= 1 + 25 * dt; p.T = 0; p.ang += p.om * dt; const c = p.cyl; p.local = cylX(c.cy, c.cz, c.r, -p.ob.w / 2, p.ob.w / 2, 20, -p.ang); this.place(p); }
      else {
        const m = this.shake.mode, w = 2 * Math.PI * this.shake.hz, i = p.idx;
        const ph = m === 'birlikte' ? 0 : m === 'yunus' ? (i < 2 ? 0 : Math.PI) : m === 'yalpa' ? (i % 2 ? Math.PI : 0) : m === 'warp' ? ((i === 0 || i === 3) ? 0 : Math.PI) : i * Math.PI / 2;
        const t = this.phase + ph; p.off = 0.03 + p.amp * (0.5 + 0.5 * Math.sin(t)); p.vy = p.amp * 0.5 * Math.cos(t) * w; this.place(p);
      }
    }
  }
  near(x, z, y, r) { return this.parts.filter(p => { const R = r + p.rad, dx = p.cx - x, dz = p.cz - z, dy = p.cy - y; return dx * dx + dz * dz + dy * dy < R * R; }); }
  serialize() {
    const t = this.terrain, h = new Int16Array(t.h.length); let hm = 0; for (const v of t.h) hm = Math.max(hm, Math.abs(v)); const hk = hm > 160 ? 60 : 200; /* yüksek dağda çözünürlük düşer, taşma olmaz */ for (let i = 0; i < h.length; i++) h[i] = Math.round(t.h[i] * hk);
    const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
    let rle = '', c = t.s[0], k = 0; const rl = []; for (const v of t.s) { if (v === c) k++; else { rl.push(c, k); c = v; k = 1; } } rl.push(c, k);
    const sf = []; if (t.sf) { c = t.sf[0]; k = 0; for (const v of t.sf) { if (v === c) k++; else { sf.push(c, k); c = v; k = 1; } } sf.push(c, k); }
    return { v: 1, ...(hk === 200 ? {} : { hk }), ...(this.kok ? { kok: this.kok } : {}), ...(t.sf ? { sf } : {}), n: t.n, cell: t.cell, h: b64(new Uint8Array(h.buffer)), s: rl, start: { ...this.start }, objs: this.objs.map(({ type, x, z, yaw, dy, w, h, l, seed }) => ({ type, x: +x.toFixed(2), z: +z.toFixed(2), yaw: +yaw.toFixed(3), dy, w, h, l, seed })) };
  }
  load(d) {
    if (!d || d.v !== 1 || !(d.n >= 10 && d.n <= 800) || !(d.cell > 0) || !Array.isArray(d.objs)) throw new Error('Parkur verisi tanınmadı');
    const t = new Terrain(d.n, d.cell), bin = atob(d.h), u = new Uint8Array(bin.length); for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i);
    if (u.length % 2) throw new Error('Arazi verisi bozuk'); const h = new Int16Array(u.buffer); if (h.length !== t.h.length || !Array.isArray(d.s) || !d.start) throw new Error('Arazi verisi eksik');
    for (let i = 0; i < h.length; i++) t.h[i] = h[i] / (d.hk > 0 ? d.hk : 200);
    let k = 0; for (let i = 0; i < d.s.length; i += 2) { t.s.fill(Math.max(0, Math.min(SURF.length - 1, d.s[i] | 0)), k, k + d.s[i + 1]); k += d.s[i + 1]; }
    if (Array.isArray(d.sf) && t.cell < 1) { const m = 4 * d.n * d.n, S = new Uint8Array(m); let p = 0; for (let i = 0; i < d.sf.length && p < m; i += 2) { const l = Math.max(0, d.sf[i + 1] | 0); S.fill(Math.max(0, Math.min(SURF.length - 1, d.sf[i] | 0)), p, p + l); p += l; } if (p === m) t.sf = S; }
    this.terrain = t; this.path = null; this.stuck = null; this.drift = false; this.kok = typeof d.kok === 'string' && Object.hasOwn(COURSES, d.kok) ? d.kok : null; this.objs = []; this.start = { x: +d.start.x || 0, z: +d.start.z || 0, yaw: +d.start.yaw || 0 };
    for (const o of d.objs) if (PIECES[o.type]) this.add(o.type, +o.x || 0, +o.z || 0, +o.yaw || 0, { dy: +o.dy || 0, w: +o.w, h: +o.h, l: +o.l, seed: o.seed | 0 });
    this.bant = COURSES[this.kok]?.bant?.() || null; this.terrain.uzak = COURSES[this.kok]?.uzak; this.golSabit(); this.rebuild();
  }
}

/* ---------- Hazır parkurlar ---------- */
function noise2(seed) {
  const g = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + seed * 1442695; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const one = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  return (x, z) => one(x, z) * 0.6 + one(x * 2.1 + 9, z * 2.1) * 0.28 + one(x * 4.3, z * 4.3 + 5) * 0.12;
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function fillTerrain(t, fh, fs) {
  const N = t.n + 1;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) t.h[i + j * N] = fh(i * t.cell - t.half, j * t.cell - t.half);
  for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) t.s[i + j * t.n] = fs((i + 0.5) * t.cell - t.half, (j + 0.5) * t.cell - t.half);
}
const _ova = noise2(91); function ova(x, z) { return _ova(x / 62, z / 62) * 13 + _ova(x / 19 + 7, z / 19) * 2.2 - 4; } // dağ haritasının dalgalı ovası; uzak görünüm de aynı işlevi kullanır
function scatterTrees(w, n, seed, ok) { const R = rng(seed); let k = 0, g = 0; while (k < n && g++ < n * 20) { const x = (R() - 0.5) * 190, z = (R() - 0.5) * 190; if (!ok(x, z)) continue; w.add('agac', x, z, R() * 6, { h: 4 + R() * 3.5, w: 2 + R() * 1.2 }); k++; } }
const COURSES = {
  test: { name: 'Test sahası', build(w) {
    const nz = noise2(4); w.terrain = new Terrain(200, 1); w.start = { x: 0, z: -78, yaw: 0 };
    const lanes = [[-30, 2], [30, 3], [44, 4]];
    fillTerrain(w.terrain, (x, z) => { const e = smooth(56, 90, Math.max(Math.abs(x), Math.abs(z) - 34)); return e * nz(x / 26, z / 26) * 14; },
      (x, z) => { for (const [lx, s] of lanes) if (Math.abs(x - lx) < 4 && z > -45 && z < 45) return s; if (Math.abs(x) < 4 && Math.abs(z) < 84) return 0; return Math.abs(x) < 56 && Math.abs(z) < 88 && nz(x / 9, z / 9) > 0.5 ? 0 : 1; });
    // orta hat: ana süspansiyon etabı
    w.add('kapi', 0, -70); w.add('tumsekler', 0, -56, 0, { h: 0.2, l: 14 }); w.add('capraz', 0, -36, 0, { h: 0.42, l: 16 });
    w.add('sarsici', 0, -20); w.add('tomruklar', 0, -9, 0, { l: 8 }); w.add('tahterevalli', 0, 5); w.add('kayalik', 0, 20, 0, { h: 0.42, l: 12 });
    w.add('basamak', 0, 36); w.add('yanegim', 0, 53, 0, { h: 2 }); w.add('kapi', 0, 68);
    // sağ/sol hatlar
    w.add('kalas', -14, -40, 0, { h: 0.5 }); w.add('doner', -14, -20); w.add('masa', -14, 4, 0, { h: 1.8, l: 20 }); w.add('kayalik', -14, 32, 0, { h: 0.75, l: 16, w: 7 });
    w.add('rampa', 14, -46, 0, { h: 1 }); w.add('tumsekler', 14, -18, 0, { h: 0.45, l: 22 }); w.add('rampa', 14, 10, 0, { h: 1.6, l: 7 }); w.add('masa', 14, 36, 0, { h: 1.6, l: 14 });
    scatterTrees(w, 50, 5, (x, z) => Math.max(Math.abs(x), Math.abs(z) - 30) > 66);
  } },
  dag: { name: 'Dağ patikası', build(w) {
    const nz = noise2(21); w.terrain = new Terrain(200, 1); const P = []; const K = 9;
    for (let i = 0; i < K; i++) { const a = i / K * 2 * Math.PI, r = [68, 52, 74, 48, 70, 58, 76, 46, 66][i]; P.push([Math.sin(a) * r, -Math.cos(a) * r]); }
    const path = []; for (let i = 0; i < K; i++) for (let s = 0; s < 14; s++) { const t = s / 14, q = k => P[(i + k + K) % K], f = c => 0.5 * (2 * q(0)[c] + (q(1)[c] - q(-1)[c]) * t + (2 * q(-1)[c] - 5 * q(0)[c] + 4 * q(1)[c] - q(2)[c]) * t * t + (3 * q(0)[c] - q(-1)[c] - 3 * q(1)[c] + q(2)[c]) * t * t * t); path.push([f(0), f(1)]); }
    const raw = (x, z) => nz(x / 38, z / 38) * 24 - 9;
    const ph = path.map(p => raw(...p)); for (let it = 0; it < 7; it++) { const c = ph.slice(); for (let i = 0; i < c.length; i++) ph[i] = (c[(i + c.length - 1) % c.length] + 2 * c[i] + c[(i + 1) % c.length]) / 4; }
    const near = (x, z) => { let b = 1e9, h = 0; for (let i = 0; i < path.length; i++) { const A = path[i], B = path[(i + 1) % path.length], dx = B[0] - A[0], dz = B[1] - A[1]; const t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - A[0] - dx * t, z - A[1] - dz * t); if (d < b) { b = d; h = ph[i] + (ph[(i + 1) % path.length] - ph[i]) * t; } } return [b, h]; };
    fillTerrain(w.terrain, (x, z) => { const [d, h] = near(x, z), k = smooth(3.5, 11, d); return h * (1 - k) + raw(x, z) * k + (1 - k) * (nz(x / 2.7, z / 2.7) - 0.5) * 0.35; },
      (x, z) => { const [d] = near(x, z); if (d < 3.6) { const s = nz(x / 14 + 40, z / 14); return s > 0.66 ? 3 : s < 0.34 ? 6 : 0; } return raw(x, z) > 6.5 ? 6 : 1; });
    const at = (i, type, o, off = 0) => { const n = path.length, a = path[i % n], b = path[(i + 1) % n], yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); w.add(type, a[0] + Math.cos(yaw) * off, a[1] - Math.sin(yaw) * off, yaw, o); return yaw; };
    const a = path[0], b = path[1]; w.start = { x: a[0], z: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    [3, 34, 66, 98].forEach(i => at(i, 'kapi', { w: 7 })); at(12, 'tomruklar', { l: 6 }); at(22, 'capraz', { h: 0.35, l: 10 }); at(44, 'kayalik', { h: 0.4, l: 9, w: 6 }); at(56, 'tomruk'); at(58, 'tomruk', { h: 0.55 }); at(78, 'tumsekler', { h: 0.25, l: 12 }); at(90, 'kayalik', { h: 0.55, l: 8, w: 6 }); at(110, 'tomruklar', { l: 5 });
    scatterTrees(w, 130, 9, (x, z) => near(x, z)[0] > 8);
  } },
  kum: { name: 'Kumullar', build(w) {
    const nz = noise2(33); w.terrain = new Terrain(200, 1); w.start = { x: 0, z: -85, yaw: 0 };
    fillTerrain(w.terrain, (x, z) => { const u = x + z * 0.24, v = z - x * 0.24, a = (v + 5 * Math.sin(u / 16 + v / 33) + 7 * nz(u / 26, v / 40)) / 21, f = a - Math.floor(a), d = f < 0.69 ? f / 0.69 : (1 - f) / 0.31;
      return smooth(-88, -64, z) * (smooth(0, 1, d) * (2.5 + 2.7 * nz(u / 38 + 7, v / 32)) + nz(u / 53, v / 48) * 7 - 3); }, (x, z) => nz((x + z * 0.4) / 14, (z - x * 0.4) / 9) > 0.79 ? 0 : 2);
    w.add('kapi', 0, -70); w.add('kapi', 25, 0); w.add('kapi', -20, 60, 2.6); for (const [x, z, h] of [[-30, -30, 1.4], [40, 40, 2], [-50, 20, 1.6], [15, 75, 1]]) w.add('kaya', x, z, 0, { w: h * 2, h });
  } },
  drift: { name: 'Drift pisti', bant: () => { const w = new World(); COURSES.drift.build(w); const K = typeof window !== 'undefined' && window.PISTORT; return K ? K.kerbler(w.terrain.loop, 5.55, 0.42, 3, () => true, 0) : null; }, build(w) { // geniş asfalt: keskin dönüşler, S'ler, ortada daire çizme alanı
    const nz = noise2(12); w.terrain = new Terrain(200, 1); w.drift = true;
    const P = [[-70, -70], [-20, -76], [35, -70], [74, -52], [70, -18], [36, -8], [28, 14], [58, 34], [66, 64], [34, 78], [4, 60], [-6, 28], [-30, 14], [-48, 34], [-65, 68], [-85, 49], [-80, 0], [-86, -44]], K = P.length, path = [];
    for (let i = 0; i < K; i++) for (let s = 0; s < 14; s++) { const t = s / 14, q = k => P[(i + k + K) % K], f = c => 0.5 * (2 * q(0)[c] + (q(1)[c] - q(-1)[c]) * t + (2 * q(-1)[c] - 5 * q(0)[c] + 4 * q(1)[c] - q(2)[c]) * t * t + (3 * q(0)[c] - q(-1)[c] - 3 * q(1)[c] + q(2)[c]) * t * t * t); path.push([f(0), f(1)]); }
    // İç kenarın keskin virajda kendi üstüne dönmesini önle.
    for (let pass = 0; pass < 10; pass++) { const q = path.slice(), n = q.length; for (let i = 0; i < n; i++) path[i] = q[i].map((x, j) => (q[(i + n - 2) % n][j] + 2 * x + q[(i + 2) % n][j]) / 4); }
    const n = path.length, W = 6, road = w.terrain.road = new Float32Array(40000); w.terrain.loop = path;
    const join = (a, b, r) => Math.min(a, b) - Math.max(0, r - Math.abs(a - b)) ** 2 / (4 * r);
    const near = (x, z) => { let b = 1e9; for (let i = 0; i < n; i++) { const A = path[i], B = path[(i + 1) % n], dx = B[0] - A[0], dz = B[1] - A[1], t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[1]) * dz) / (dx * dx + dz * dz))); b = Math.min(b, (x - A[0] - dx * t) ** 2 + (z - A[1] - dz * t) ** 2); }
      const spur = Math.hypot(x + 12, Math.max(0, -75 - z, z + 36)) + W - 5, pad = Math.hypot(x + 12, z + 36) - 17 + W;
      return join(Math.sqrt(b), join(pad, spur, 7), 8); };
    fillTerrain(w.terrain, (x, z) => smooth(9, 26, near(x, z)) * (0.3 + nz(x / 24, z / 24) * 4), (x, z) => { const d = near(x, z); road[x + 99.5 + (z + 99.5) * 200] = d; return d < W ? 7 : d < W + 1.6 ? 0 : 1; });
    const at = i => { const a = path[(i + n - 1) % n], b = path[(i + n + 1) % n]; return [...path[(i + n) % n], Math.atan2(b[0] - a[0], b[1] - a[1])]; };
    const s = at(9); w.start = { x: s[0], z: s[1], yaw: s[2] }; for (const i of [18, 56, 92, 130, 172, 215, 250, 8]) { const g = at(i); w.add('kapi', g[0], g[1], g[2], { w: 13 }); }
    scatterTrees(w, 90, 5, (x, z) => near(x, z) > 15);
  } },
  bos: { name: 'Boş düzlük (kendin yap)', build(w) { w.terrain = new Terrain(200, 1); w.start = { x: 0, z: -20, yaw: 0 }; const nz = noise2(8); fillTerrain(w.terrain, () => 0, (x, z) => nz(x / 9, z / 9) > 0.5 ? 0 : 1); } },
};
function loadCourse(w, id) { w.objs = []; w.path = null; w.stuck = null; w.drift = false; w.kok = id; COURSES[id].build(w); w.bant = COURSES[id].bant?.() || null; w.terrain.uzak = COURSES[id].uzak; w.golSabit(); w.rebuild(); }
if (typeof module !== 'undefined') module.exports = { SURF, MAT, Terrain, World, PIECES, COURSES, fillTerrain, noise2, smooth, rng, ova, loadCourse, convexPolys };
