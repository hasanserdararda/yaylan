'use strict';
/* Yürüyen aksam ve kabindeki hareketli parçalar: disk, kaliper, porya, yay, amortisör, salıncak, rot, aks, kardan mili,
   direksiyon, ibreler, vites kolu. Tekerin fizikteki konumunu izler, fiziği etkilemez.
   Parçalar tek köşe renkli malzemeyi paylaşır; uzaktaki arabada hepsi gizlenir. */
const AKSAM = (() => {
  const C = { demir: 0x5d6265, acik: 0xa4aaac, koyu: 0x232628, lastik: 0x17191a, dok: 0x7b8082, altin: 0xb79a55, beyaz: 0xe4e2da }, PI = Math.PI;
  const UZAK = 24; // metre
  function kur(view, c, M) {
    const T = THREE, v = c.v, P = v.P, B = v.body, g = c.g, st = B.style, evde = st === 'hatch', acik = st === 'crawler' || st === 'buggy', d = c.ak = { hep: [] }, V = a => new T.Vector3(...a), UP = new T.Vector3(0, 1, 0);
    const mat = view.rimM ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.55 }), icM = view.icM ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
    // parça toplayıcı: silindir (iki nokta arası), kutu, küre, halka
    const yeni = () => { const O = { P: [], C: [], N: [] }, ek = (G, col) => { view.addG(O, G, col); return o; }, o = {
      O, ek, boru: (a, b, r, col, r2 = r, n = 12) => { const A = V(a), D = V(b).sub(A), l = D.length(); return ek(new T.CylinderGeometry(r2, r, l, n).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, D.normalize())).translate(...a), col); },
      yol: (p, r, col, n = 8) => ek(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(V), false, 'catmullrom', 0.3), p.length * 5, r, n), col),
      kutu: (w, h, l, x, y, z, col, rx = 0, rz = 0) => ek(new T.BoxGeometry(w, h, l).rotateX(rx).rotateZ(rz).translate(x, y, z), col), kure: (r, x, y, z, col, s = [1, 1, 1]) => ek(new T.SphereGeometry(r, 16, 12).scale(...s).translate(x, y, z), col),
      disk: (r, w, x, y, z, col, n = 32, r2 = r) => ek(new T.CylinderGeometry(r2, r, w, n).rotateZ(-PI / 2).translate(x, y, z), col),
      dis: (prof, col, n = 32) => ek(new T.LatheGeometry(prof.map(q => new T.Vector2(...q)), n).rotateZ(-PI / 2), col) }; return o; };
    const koy = (o, par = g, golge = false, m = mat) => { const q = new T.Mesh(o.isBufferGeometry ? o : birlestir(view.geo(o.O)), m); q.castShadow = golge; q.receiveShadow = true; par.add(q); d.hep.push(q); return q; };
    const ri = P.R * P.rim, W = P.W, kampana = i => i > 1 && (evde || st === 'pickup' || !!B.cls); // eski arabaların arkası kampanalı
    const rb = ri * 0.74, aks = [P.f, P.r];

    /* ---- teker başına: disk ya da kampana, kaliper, porya ---- */
    d.t = v.wh.map((w, i) => {
      const s = w.side, a = aks[w.front ? 0 : 1], o = yeni(), k = yeni(), xd = -s * W * (B.rim?.disc || B.rim?.kapak ? 0.1 : 0.3), kr = w.front ? 1 : -1, r = {};
      if (kampana(i)) { o.dis([[0, -0.05], [rb * 0.86, -0.05], [rb * 0.92, -0.035], [rb * 0.92, 0.03], [rb * 0.84, 0.045], [rb * 0.4, 0.05], [0, 0.05]].map(([q, x]) => [q, s * x + xd]).sort((p, q) => p[1] - q[1]), C.demir); for (let j = -1; j < 2; j++) o.ek(new T.TorusGeometry(rb * 0.92, 0.004, 6, 36).rotateY(PI / 2).translate(xd + j * 0.02, 0, 0), C.dok); }
      else { // havalandırmalı disk: iki yüz, arada kanatlar, ortada çan
        const t = 0.013, ic = rb * 0.56; for (const y of [-1, 1]) { const x = xd + y * t; o.dis([[ic, x - 0.0035], [rb, x - 0.0035], [rb, x + 0.0035], [ic, x + 0.0035], [ic, x - 0.0035]], C.acik, 40); }
        for (let j = 0; j < 20; j++) o.ek(new T.BoxGeometry(t * 2, rb - ic - 0.006, 0.006).translate(xd, (rb + ic) / 2, 0).rotateX(j / 20 * 2 * PI), C.koyu);
        for (let j = 0; j < 24; j++) for (const y of [-1, 1]) { const q = j / 24 * 2 * PI, R = mixS(ic, rb, [0.25, 0.5, 0.75][j % 3]); o.ek(new T.CylinderGeometry(0.0045, 0.0045, 0.0012, 8).rotateZ(PI / 2).translate(xd + y * (t + 0.0038), Math.cos(q) * R, Math.sin(q) * R), C.koyu); }
        o.dis([[ic + 0.004, xd - 0.012], [ic + 0.004, xd + 0.012]], C.demir); o.disk(ic + 0.003, 0.05, xd + s * 0.02, 0, 0, C.demir);
      }
      r.dm = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.75, emissive: 0xff3a08, emissiveIntensity: 0 }); r.disk = koy(o, c.w[i].sp, false, r.dm);
      // dönmeyen parçalar: porya taşıyıcı, kaliper ya da arka tabla, direksiyon kolu
      const xk = xd - s * 0.075; k.disk(ri * 0.3, 0.1, xk, 0, 0, C.demir, 20, ri * 0.24); k.boru([xk, -0.1, 0], [xk, 0.12, 0], 0.026, C.demir); k.kure(0.03, xk, -0.1, 0, C.koyu); k.kure(0.028, xk, 0.12, 0, C.koyu);
      if (kampana(i)) k.disk(rb * 0.9, 0.008, xd - s * 0.054, 0, 0, C.koyu, 32);
      else { const R = rb * 0.8, renk = B.kal ?? (st === 'truck' || st === 'crawler' ? 0xb8281f : st === 'buggy' ? 0xd9a62a : C.dok), h = rb * 0.5; // kaliper diski dıştan sarar
        for (const y of [-1, 1]) k.kutu(0.022, h, rb * 0.3, xd + y * 0.032, 0, -kr * R, renk); k.kutu(0.084, h * 0.8, 0.02, xd, 0, -kr * (R + rb * 0.17), renk); for (const y of [-1, 1]) k.boru([xd - s * 0.04, y * h * 0.25, -kr * R], [xd - s * 0.062, y * h * 0.25, -kr * R], rb * 0.1, C.koyu); k.boru([xk, 0, 0], [xk, 0, -kr * R], 0.014, C.demir); k.yol([[xd - s * 0.06, h * 0.4, -kr * R], [xk - s * 0.05, h * 0.7, -kr * R * 0.8], [xk - s * 0.1, 0.16, -kr * 0.05]], 0.0055, C.lastik, 6);
      }
      r.kol = [xk - s * 0.02, -0.03, -0.14]; if (w.front) { k.boru([xk, -0.03, 0], r.kol, 0.015, C.demir); k.kure(0.02, ...r.kol, C.koyu); }
      r.k = koy(k, c.w[i]); r.xk = xk; return r;
    });

    /* ---- yay ve amortisör ---- */
    c.sus = v.wh.map((w, i) => {
      const a = aks[w.front ? 0 : 1], ins = a.type ? a.inset : 0.66, x = w.side * P.track / 2, Rk = Math.min(W * 0.5, 0.2), es = !a.type && !acik, pen = Math.abs(x) - W / 2, q = { es };
      if (es) { q.bx = w.side * Math.min(pen - 0.085, Math.abs(x) * 0.86); q.tx = q.bx * 0.93; } else { q.bx = x * ins * 0.92; q.tx = q.bx * 0.8; }
      q.ty = B.sed ? B.hood - 0.17 : Math.max(P.R * 1.05, 0.5); q.z = (w.front ? 1 : -1) * P.wb / 2; q.kr = w.front ? 1 : -1;
      const alt = s => a.type ? s + 0.05 : es ? s - 0.02 : s * ins, up = a.bump / 1000, dn = a.droop / 1000, L0 = q.L0 = Math.max(0.2, q.ty - alt(-v.lifts[w.front ? 0 : 1])), Lmin = Math.max(0.14, q.ty - alt(up)), Lmax = q.ty - alt(-dn - 0.03);
      const rr = es ? 0.062 : 0.074, n = clamp(Math.round(L0 / 0.058), 6, 10), tel = clamp(0.0105 + a.k * 0.0001, 0.0115, 0.018), pts = []; // uçları kapalı sarım
      for (let j = 0; j <= n * 14; j++) { const t = j / (n * 14), y = t < 0.1 ? t * 0.35 : t > 0.9 ? 1 - (1 - t) * 0.35 : 0.035 + (t - 0.1) / 0.8 * 0.93, u = t * n * 2 * PI; pts.push(new T.Vector3(Math.cos(u) * rr, y * L0, Math.sin(u) * rr)); }
      q.sp = koy(new T.TubeGeometry(new T.CatmullRomCurve3(pts), n * 18, tel, 6), g, false, new T.MeshStandardMaterial({ color: 0xff8a3c, roughness: 0.45, metalness: 0.1 }));
      const Lb = q.Lb = Math.max(0.1, Lmin * 0.84), b = yeni(), renk = acik || st === 'truck' ? 0x2f66b0 : evde ? C.koyu : C.beyaz; // amortisör gövdesi sabit boyda kalır, mil içine girer
      b.boru([0, 0.02, 0], [0, Lb, 0], 0.033, renk, 0.033, 18).boru([0, Lb - 0.012, 0], [0, Lb + 0.006, 0], 0.036, C.koyu, 0.03, 18).kure(0.03, 0, 0, 0, C.demir).boru([0, 0, -0.035], [0, 0, 0.035], 0.017, C.lastik); if (es) b.ek(new T.CylinderGeometry(rr + 0.02, rr + 0.004, 0.014, 24).translate(0, Math.min(Lb * 0.42, 0.13), 0), C.koyu); q.yk = es ? Math.min(Lb * 0.42, 0.13) + 0.008 : 0; q.a = koy(b);
      const m = yeni(); m.boru([0, 0, 0], [0, 1, 0], 0.012, 0xd3d6d7, 0.012, 14); q.b = koy(m); return q;
    });

    /* ---- kasaya bağlı sabit parçalar: kuleler, travers, vites kutusu, egzoz ---- */
    const k = yeni(), y0 = B.belly, dort = P.split > 0.02 && P.split < 0.98, on = P.split > 0.02, ark = P.split < 0.98, cek = [on, ark], tz = evde && !ark ? null : -0.1 + (P.wb > 2.9 ? 0.15 : 0);
    c.sus.forEach((q, i) => { k.ek(new T.CylinderGeometry(0.05, 0.085, 0.03, 22).translate(q.tx, q.ty + 0.012, q.z), C.koyu); if (!q.es) k.boru([q.tx, q.ty + 0.05, q.z - q.kr * 0.16 - 0.04], [q.tx, q.ty + 0.05, q.z - q.kr * 0.16 + 0.04], 0.02, C.koyu); if (aks[i >> 1].type) k.boru([q.bx * 0.9, y0 + 0.1, q.z], [q.bx * 0.9, y0 + 0.01, q.z], 0.028, C.lastik, 0.018); });
    for (const z of [P.wb * 0.31, -P.wb * 0.22]) k.kutu(0.75, 0.045, 0.07, 0, y0 + 0.012, z, C.koyu);
    if (tz !== null) { k.boru([0, y0 + 0.02, tz + 0.55], [0, y0 + 0.02, tz + 0.12], 0.1, C.dok, 0.065, 16); k.kutu(0.2, 0.13, 0.2, dort ? -0.06 : 0, y0 + 0.01, tz + 0.02, C.dok); for (let j = 0; j < 4; j++) k.kutu(0.17, 0.006, 0.006, 0, y0 - 0.055, tz - 0.05 + j * 0.045, C.demir); }
    if (!acik) { const ex = 0.27; k.yol([[0.12, y0 + 0.02, P.wb * 0.34], [ex, y0 - 0.005, P.wb * 0.2], [ex, y0 - 0.005, 0], [ex, y0 - 0.005, -P.wb * 0.2]], 0.022, 0x6d6259); k.ek(new T.CylinderGeometry(0.07, 0.07, 0.42, 20).rotateX(PI / 2).scale(1.25, 0.7, 1).translate(ex, y0 - 0.005, -P.wb * 0.12), 0x77706a); }
    d.dif = [0, 1].map(e => aks[e].type ? null : [0, evde ? 0.02 : Math.max(0, y0 * 0.6), (e ? -1 : 1) * P.wb / 2]);
    d.dif.forEach((p, e) => { if (!p) return; if (cek[e]) { k.kure(0.105, ...p, C.dok, [1, 0.95, 1.15]); k.boru([p[0] - 0.13, p[1], p[2]], [p[0] + 0.13, p[1], p[2]], 0.05, C.demir, 0.05, 16); if (evde && !e) k.kutu(0.36, 0.2, 0.2, -0.08, p[1] + 0.05, p[2] + 0.06, C.dok); } k.kutu(0.5, 0.05, 0.1, 0, y0 + 0.02, p[2] - (e ? -1 : 1) * 0.1, C.koyu); if (!e) { k.boru([-0.3, p[1] + 0.03, p[2] - 0.17], [0.3, p[1] + 0.03, p[2] - 0.17], 0.024, C.dok, 0.024, 14); } });
    d.sabit = koy(k);

    /* ---- sabit aks: kovan, diferansiyel, yay tablası ---- */
    c.axle = aks.map((a, e) => { if (!a.type) return null; const o = yeni(), kr = e ? -1 : 1, U = P.track / 2 - W * 0.1 - 0.12, r = clamp(P.R * 0.105, 0.032, 0.075), D = clamp(P.R * 0.3, 0.095, 0.22);
      for (const s of [-1, 1]) { o.boru([s * D * 0.6, 0, 0], [s * D * 1.5, 0, 0], r * 1.7, C.koyu, r).boru([s * D * 0.6, 0, 0], [s * U, 0, 0], r, C.koyu, r * 0.92, 18).disk(r * 1.75, 0.02, s * U, 0, 0, C.demir, 20); const q = c.sus[e * 2 + (s < 0 ? 1 : 0)], ly = 0.05; o.ek(new T.CylinderGeometry(0.092, 0.092, 0.012, 24).translate(q.bx, ly - 0.008, 0), C.koyu).boru([q.bx, 0, 0], [q.bx, ly, 0], 0.04, C.koyu).kutu(0.05, 0.05, 0.18, q.bx, 0.01, -kr * 0.09, C.koyu).kutu(0.045, 0.09, 0.05, q.bx * 0.9, -r - 0.01, 0, C.koyu); }
      o.kure(D, 0, 0, 0, C.demir, [1, 1, 0.8]).ek(new T.CylinderGeometry(D * 0.86, D * 0.92, D * 0.5, 24).rotateX(PI / 2 * kr).translate(0, 0, kr * D * 0.62), C.dok); for (let j = 0; j < 10; j++) { const q = j / 10 * 2 * PI; o.ek(new T.CylinderGeometry(D * 0.055, D * 0.055, 0.012, 6).rotateX(PI / 2).translate(Math.cos(q) * D * 0.76, Math.sin(q) * D * 0.76, kr * D * 0.88), C.acik); } if (cek[e]) o.boru([0, 0, -kr * D * 0.5], [0, 0, -kr * (D + 0.09)], D * 0.42, C.demir, D * 0.28, 16);
      d.D = d.D || []; d.D[e] = D + 0.09; return koy(o, g, true); });

    /* ---- salıncaklar, itme kolları, aks milleri ---- */
    d.kol = v.wh.map((w, i) => { const e = i >> 1, a = aks[e], r = {}, kr = e ? -1 : 1, o = yeni();
      if (a.type) { r.L = P.wb * 0.3; o.boru([0, 0, 0], [0, r.L, 0], 0.024, C.koyu, 0.024, 10); for (const y of [0, r.L]) o.boru([-0.035, y, 0], [0.035, y, 0], 0.036, C.lastik, 0.036, 14); r.l1 = koy(o); }
      else { r.ix = w.side * 0.24; r.L = P.track / 2 - 0.24 - W * 0.1 - 0.075; const A = f => { const o = yeni(); for (const z of [-0.15, 0.15]) o.boru([0, 0, z], [0, r.L, 0], 0.02 * f, C.koyu, 0.017 * f, 10).boru([0, 0, z - 0.03], [0, 0, z + 0.03], 0.03 * f, C.lastik); o.boru([0, r.L * 0.42, -0.085], [0, r.L * 0.42, 0.085], 0.013 * f, C.koyu).kure(0.028 * f, 0, r.L, 0, C.demir); return o; }; r.l1 = koy(A(1.1)); if (!evde) r.l2 = koy(A(0.85));
        if (cek[e]) { r.mL = P.track / 2 - 0.13 - W * 0.1 - 0.1; const m = yeni(), k = r.mL; m.boru([0, 0.06, 0], [0, k - 0.06, 0], 0.015, C.dok, 0.015, 6); m.kutu(0.032, 0.03, 0.032, 0, k * 0.5, 0, C.demir); for (const [y, s] of [[0.02, 1], [k - 0.02, -1]]) for (let j = 0; j < 4; j++) m.ek(new T.CylinderGeometry(0.046 - j * 0.006, 0.046 - j * 0.006, 0.013, 16).translate(0, y + s * j * 0.018, 0), C.lastik); r.mil = koy(m); } }
      if (w.front && (!a.type || w.side > 0)) { const t = yeni(); t.boru([0, 0, 0], [0, 1, 0], 0.012, C.dok, 0.012, 10); r.rot = koy(t); }
      return r; });
    // kardan mili: çatallı mafsal ve kaymalı bilezik
    d.kar = [0, 1].map(e => { if (!cek[e] || tz === null || evde && !e) return null; const kr = e ? -1 : 1, a = [dort && !e ? -0.06 : 0, y0 + 0.02, tz + (e ? -0.09 : 0.16)], b = d.dif[e] ? [0, d.dif[e][1], d.dif[e][2] - kr * 0.12] : null, L = Math.abs(P.wb / 2 - (b ? 0.12 : d.D[e]) - Math.abs(a[2]) * Math.sign(a[2] * kr)), o = yeni(); o.boru([0, 0.05, 0], [0, L - 0.05, 0], 0.03, C.dok, 0.03, 16).boru([0, 0.09, 0], [0, 0.2, 0], 0.037, C.demir).kutu(0.02, 0.05, 0.012, 0.033, L * 0.6, 0, C.acik); for (const y of [0.025, L - 0.025]) o.kutu(0.075, 0.05, 0.022, 0, y, 0, C.demir).kutu(0.022, 0.05, 0.075, 0, y, 0, C.demir); return { m: koy(o), a, b, L }; });

    /* ---- kabin: direksiyon, ibreler, vites kolu ---- */
    const I = c.body.userData.ic; if (I) { const [x, y, z, R, eg] = I.wh, p = new T.Group(), o = yeni(); p.position.set(x, y, z); p.rotation.x = -eg; g.add(p);
      o.ek(new T.TorusGeometry(R, 0.0125, 10, 40), C.koyu); for (const q of evde ? [0, PI] : [0, PI, PI * 1.5]) { const u = [Math.cos(q), Math.sin(q)]; for (const e of [-1, 1]) o.yol([[u[0] * 0.03 - u[1] * e * 0.018, u[1] * 0.03 + u[0] * e * 0.018, 0.012], [u[0] * R * 0.6 - u[1] * e * 0.013, u[1] * R * 0.6 + u[0] * e * 0.013, 0.008], [u[0] * R - u[1] * e * 0.022, u[1] * R + u[0] * e * 0.022, 0]], 0.007, C.koyu, 6); }
      o.ek(new T.CylinderGeometry(0.036, 0.046, 0.035, 24).rotateX(-PI / 2).translate(0, 0, 0.004), C.koyu).ek(new T.CylinderGeometry(0.018, 0.018, 0.004, 20).rotateX(PI / 2).translate(0, 0, -0.0145), C.acik); if (evde) o.ek(new T.BoxGeometry(0.15, 0.05, 0.022).translate(0, -0.004, 0.006), C.koyu); d.dir = koy(o, p, false, icM);
      d.ib = I.g.map(([x, y, z, r]) => { const o = yeni(); o.ek(new T.BoxGeometry(0.0035, r * 0.95, 0.002).translate(0, r * 0.35, 0), 0xff4a2e).ek(new T.CylinderGeometry(0.006, 0.006, 0.004, 12).rotateX(PI / 2), C.koyu); const q = koy(o, g, false, view.ibM ||= new T.MeshBasicMaterial({ vertexColors: true })); q.position.set(x, y, z - 0.003); return q; });
      if (I.lev) { const o = yeni(); o.ek(new T.CylinderGeometry(0.018, 0.05, 0.07, 16).translate(0, 0.03, 0), C.lastik).boru([0, 0.05, 0], [0, 0.19, 0], 0.006, C.acik).kure(0.022, 0, 0.2, 0, C.koyu, [1, 1.15, 1]); d.vites = koy(o, g, false, icM); d.vites.position.set(...I.lev); d.vq = [0, 0]; } }
  }
  const mixS = (a, b, t) => a + (b - a) * t;
  function guncelle(view, c) {
    const d = c.ak; if (!d) return; const v = c.v, P = v.P, B = v.body, uz = view.cam && view.cam.position.distanceTo(c.g.position) > UZAK; if (uz !== d.uz) { d.uz = uz; for (const m of d.hep) m.visible = !uz; } if (uz) return;
    const yL = -0.1, kolS = [];
    v.wh.forEach((w, i) => {
      const e = i >> 1, a = e ? P.r : P.f, kr = e ? -1 : 1, z = kr * P.wb / 2, s = c.sus[i], ot = v.wh[i ^ 1], t = d.t[i], k = d.kol[i], x = w.side * P.track / 2, ins = a.type ? a.inset : 0.66, h = (w.s + ot.s) / 2, tl = (w.s - ot.s) / P.track * w.side;
      const by = a.type ? h + s.bx * tl + 0.05 : s.es ? w.s - 0.02 : w.s * ins, alt = [s.bx, by, z], ust = [s.tx, Math.max(by + 0.12, s.ty), z]; if (s.es) { // yay amortisörün üstünde
        view.link(s.a, alt, ust); s.a.scale.y = 1; const l = Math.hypot(ust[0] - alt[0], ust[1] - alt[1]), f = q => [mixS(alt[0], ust[0], q), mixS(alt[1], ust[1], q), z]; view.link(s.sp, f(Math.min(0.8, s.yk / l)), ust); s.sp.scale.y /= s.L0; view.link(s.b, f(Math.min(0.9, s.Lb * 0.8 / l)), ust); }
      else { view.link(s.sp, alt, ust); s.sp.scale.y /= s.L0; const zz = z - kr * 0.16, A = [s.bx, by, zz], U = [s.tx, ust[1] + 0.05, zz], l = Math.hypot(U[0] - A[0], U[1] - A[1]); view.link(s.a, A, U); s.a.scale.y = 1; const q = Math.min(0.9, s.Lb * 0.8 / l); view.link(s.b, [mixS(A[0], U[0], q), mixS(A[1], U[1], q), zz], U); }
      const u = clamp((w.s + v.lifts[e]) / (a.bump / 1000), -1, 1); s.sp.material.color.setHSL(u > 0 ? 0.07 - u * 0.07 : 0.07 - u * 0.24, 0.9, 0.56);
      t.dm.emissiveIntensity = clamp((w.bT - 260) / 380, 0, 1) * 0.5; // çok ısınan disk kızarır
      const g = c.w[i], xi = x + t.xk; if (a.type) { const bx = s.bx * 0.9; view.link(k.l1, [bx, h + bx * tl - 0.06, z], [s.bx * 0.6, B.belly + 0.03, z - kr * P.wb * 0.3]); k.l1.scale.y /= k.L; }
      else { view.link(k.l1, [k.ix, B.belly + 0.03, z], [xi, w.s + yL, z]); k.l1.scale.y /= k.L; if (k.l2) { view.link(k.l2, [k.ix, Math.max(B.belly + 0.24, 0.13), z], [xi, w.s + 0.12, z]); k.l2.scale.y /= k.L; } if (k.mil) { const p = d.dif[e]; view.link(k.mil, [w.side * 0.13, p[1], p[2]], [xi - w.side * 0.03, w.s, z]); k.mil.scale.y /= k.mL; k.mil.rotateY(-w.ang % (2 * PI)); } }
      if (w.front) { const c_ = Math.cos(w.st || 0), s_ = Math.sin(w.st || 0), [X, Y, Z] = t.kol; kolS[i] = [x + X * c_ + Z * s_, w.s + Y, z - X * s_ + Z * c_]; }
    });
    if (P.f.type) view.link(d.kol[0].rot, kolS[0], kolS[1]); else { const kay = ((v.wh[0].st || 0) + (v.wh[1].st || 0)) / 2 * -0.13; for (const i of [0, 1]) view.link(d.kol[i].rot, [v.wh[i].side * 0.3 + kay, d.dif[0][1] + 0.03, P.wb / 2 - 0.17], kolS[i]); }
    c.axle.forEach((A, e) => { if (!A) return; const l = v.wh[e * 2], r = v.wh[e * 2 + 1]; A.position.set(0, (l.s + r.s) / 2, (e ? -1 : 1) * P.wb / 2); A.rotation.z = Math.atan2(l.s - r.s, P.track); });
    d.kar.forEach((k, e) => { if (!k) return; const l = v.wh[e * 2], r = v.wh[e * 2 + 1], kr = e ? -1 : 1; view.link(k.m, k.a, k.b || [0, (l.s + r.s) / 2, kr * (P.wb / 2 - d.D[e])]); k.m.scale.y /= k.L; k.m.rotateY(-kr * (l.ang + r.ang) / 2 * P.final % (2 * PI)); });
    if (d.dir) { d.dir.rotation.z = -((v.wh[0].st || 0) + (v.wh[1].st || 0)) / 2 * 9; const ac = q => -2.3 + clamp(q, 0, 1.04) * 4.6; d.ib[0].rotation.z = ac(v.we * 9.549 / 8000); d.ib[1].rotation.z = ac(Math.abs(v.speed()) * 3.6 / 160);
      if (d.vites) { const n = v.gear, hx = n > 0 ? [0.2, 0.2, 0, 0, -0.2][n - 1] : n < 0 ? -0.2 : 0, hz = n > 0 ? (n % 2 ? 0.22 : -0.22) : n < 0 ? -0.22 : 0; d.vq[0] += (hz - d.vq[0]) * 0.2; d.vq[1] += (-hx - d.vq[1]) * 0.2; d.vites.rotation.set(d.vq[0], 0, d.vq[1]); } }
  }
  return { kur, guncelle };
})();
