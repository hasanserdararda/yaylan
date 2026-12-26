// Telefonda parkur yapımı: tek parmak haritayı kaydırır ya da seçili aracı kullanır, iki parmak yakınlaştırır ve döndürür.
// Çalışan kısımlar js/app.js içindeki oyun.ed üzerinden gelir; masaüstü düzenleyicisi aynen durur.
(() => {
  if (!window.MOB?.on) return;
  const G = window.oyun, E = G.ed, V = G.view, C = V.C, W = document.body, D = document, { mk, b, sim, ib, kb } = UI, cl = (v, a, c) => v < a ? a : v > c ? c : v, sm = (a, c, x) => { const t = cl((x - a) / (c - a), 0, 1); return t * t * (3 - 2 * t); }, T = () => G.world.terrain;
  Object.assign(UI.SIM, { geriAl: 'M9 6L4 11l5 5M4 11h10a6 6 0 0 1 0 12', ileriAl: 'M15 6l5 5-5 5M20 11H10a6 6 0 0 0 0 12', bakis: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9', yol: 'M8 21c0-5 8-5 8-9s-7-4-7-9M13 21c0-3 7-4 7-9s-7-5-7-9', arazi: 'M2 19c4 0 4-10 8-10s3 5 6 5 3 5 6 5M10 5V2M8.500 3.500L10 2l1.500 1.500', boya: 'M12 3s6 6.700 6 11a6 6 0 0 1-12 0c0-4.300 6-11 6-11z', sol: 'M5 12a7 7 0 1 0 2.500-5.400M4 4v4.500h4.500', sag: 'M19 12a7 7 0 1 1-2.500-5.400M20 4v4.500h-4.500', eksil: 'M5 12h14', ekle: 'M5 12h14M12 5v14', olcu: 'M3 8h18v8H3zM7 8v3.500M11 8v3.500M15 8v3.500M19 8v3.500', kopya: 'M9 9h11v11H9zM5 15H4V4h11v1', sil: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', tamam: 'M4 12.500l5.500 5.500L20 7', kalem: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', bayrak: 'M6 21V4h12l-3 4 3 4H6' });
  let mod = 'engel', olcu = false, firca = 'up', yer = 0, cap = 5, guc = 1, gen = 5, yolS = 0, sonYol = null, egik = 0.85, hedef = null, kayan = 0;

  /* ---------- parmaklar ---------- */
  const P = new Map(); let is = null, iki = null;
  const zemin = (x, y) => { const r = V.ray; r.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), V.cam); const o = r.ray.origin, d = r.ray.direction, t = (C.focus[1] - o.y) / d.y; return t > 0 && t < 400 ? [o.x + d.x * t, o.z + d.z * t] : null; };
  const kaydir = (x0, y0, x1, y1) => { const p = zemin(x0, y0), q = zemin(x1, y1); if (!p || !q) return; const h = T().half, k = cl(60 / (Math.hypot(p[0] - q[0], p[1] - q[1]) + 1e-6), 0, 1); C.focus[0] = cl(C.focus[0] + (p[0] - q[0]) * k, -h, h); C.focus[2] = cl(C.focus[2] + (p[1] - q[1]) * k, -h, h); };
  const ekran = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(V.cam); return v.z > 1 ? null : [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
  // parmak kalın: tam üstüne denk gelmese de yakındaki engeli bulur
  const uzak = (o, x, y) => { let e = 1e9; const c = Math.cos(o.yaw), s = Math.sin(o.yaw), L = Math.max(0, o.l / 2 - 0.3), G2 = Math.max(0, o.w / 2 - 0.3), h = T().height(o.x, o.z) + o.dy + Math.min(o.h, 3) / 2; for (const a of [-1, 0, 1]) for (const k of [-1, 0, 1]) { const q = ekran(o.x + c * a * G2 + s * k * L, h, o.z - s * a * G2 + c * k * L); if (q) e = Math.min(e, Math.hypot(q[0] - x, q[1] - y)); } return e; };
  const bul = (x, y) => { const h = V.pick(x, y); if (h?.ob) return h.ob; let e = 34, r = null; for (const o of G.world.objs) { if (Math.hypot(o.x - C.focus[0], o.z - C.focus[2]) > C.dist * 3) continue; const d = uzak(o, x, y); if (d < e) { e = d; r = o; } } return r; };
  const sec = o => { E.sel = o; V.select(o); olcu = false; ciz(); };
  const birak = () => { // yarım kalan işi bitirir
    if (!is) return; const q = is; is = null; V.ring.visible = false;
    if (q.tur === 'tasi' && q.ob) { G.world.objs.splice(q.sira, 0, q.ob); V.setGhost(null, 0, 0, 0); E.sel = q.ob; E.reObj(); ciz(); } else if (q.tur === 'firca' && q.basladi) { E.stroke = false; E.reObj(); ciz(); } else if (q.tur === 'yol') { serit(null); if (q.N.length > 2 && !q.iptal) yolYap(q.N); }
  };
  function down(e) {
    e.preventDefault(); try { V.r.domElement.setPointerCapture(e.pointerId); } catch { } P.set(e.pointerId, [e.clientX, e.clientY]); document.activeElement?.blur?.();
    if (P.size === 2) { if (is) { if (is.tur === 'yol') is.iptal = true; birak(); } const [a, c] = [...P.values()]; iki = { d: Math.hypot(a[0] - c[0], a[1] - c[1]), a: Math.atan2(c[1] - a[1], c[0] - a[0]), m: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], don: 0, serbest: false }; return; } if (P.size > 2) return;
    const x = e.clientX, y = e.clientY; is = { id: e.pointerId, x, y, x0: x, y0: y, t: performance.now(), m: 0, tur: 'gez' };
    if (mod === 'arazi' || mod === 'zemin') is.tur = 'firca'; else if (mod === 'yol') { is.tur = 'yol'; is.N = []; } else if (mod === 'engel' && E.sel) { const h = V.pick(x, y); if (h?.ob === E.sel || uzak(E.sel, x, y) < 44) is.tur = 'tasi'; }
  }
  function move(e) {
    const o = P.get(e.pointerId); if (!o) return; const x = e.clientX, y = e.clientY; P.set(e.pointerId, [x, y]);
    if (P.size >= 2) { if (!iki) return; const [a, c] = [...P.values()], d = Math.hypot(a[0] - c[0], a[1] - c[1]), g = Math.atan2(c[1] - a[1], c[0] - a[0]), m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; kaydir(...iki.m, ...m); C.dist = cl(C.dist * iki.d / Math.max(20, d), 5, 140); let k = g - iki.a; k = Math.atan2(Math.sin(k), Math.cos(k)); iki.don += k; if (Math.abs(iki.don) > 0.14) iki.serbest = true; if (iki.serbest) C.yaw += k; iki.d = Math.max(20, d); iki.a = g; iki.m = m; return; }
    if (!is || is.id !== e.pointerId) return; const q = is; q.m = Math.max(q.m, Math.hypot(x - q.x0, y - q.y0));
    if (q.tur === 'gez') { if (q.m > 8) kaydir(q.x, q.y, x, y); q.x = x; q.y = y; }
    else if (q.tur === 'tasi') {
      q.x = x; q.y = y; if (!q.ob) { if (q.m < 8) return; const s = E.sel, g = zemin(q.x0, q.y0); if (!g) return; E.snap(); q.ob = s; q.sira = G.world.objs.indexOf(s); q.off = [s.x - g[0], s.z - g[1]]; G.world.objs.splice(q.sira, 1); E.sel = null; E.reObj(); } tasi();
    } else { q.x = x; q.y = y; if (q.tur === 'yol') yolNokta(q); else if (q.m > 8) boya(q, 0); }
  }
  const tasi = () => { const q = is, s = q.ob, g = zemin(q.x, q.y); if (!g) return; const h = T().half; s.x = cl(g[0] + q.off[0], -h, h); s.z = cl(g[1] + q.off[1], -h, h); V.setGhost(s.type, s.x, s.z, s.yaw, [s.w, s.h, s.l]); };
  function up(e) {
    if (!P.delete(e.pointerId)) return; if (iki) { if (!P.size) iki = null; return; } if (!is || is.id !== e.pointerId) return; const q = is;
    if (e.type !== 'pointercancel' && q.m <= 8) { // dokunuş
      if (mod === 'engel') { is = null; const o = bul(q.x, q.y); if (o !== E.sel) sec(o); return; }
      if (mod === 'bas') { is = null; const h = V.pick(q.x, q.y); if (h) basYap(h.p.x, h.p.z, G.world.start.yaw); return; }
      if (q.tur === 'firca' && !q.basladi) boya(q, 0.1);
      if (q.tur === 'yol') G.toast('Yolu parmağını sürükleyerek çiz');
    } if (e.type === 'pointercancel' && q.tur === 'yol') q.iptal = true; birak();
  }
  const boya = (q, dt) => { const h = V.pick(q.x, q.y); if (!h) return; q.basladi = true; E.paint(h.p, mod === 'zemin' ? { k: 'fir', m: 'paint', s: yer } : { k: 'fir', m: firca }, { r: cap, a: guc }, dt); V.ring.visible = true; V.ring.position.set(h.p.x, h.p.y + 0.15, h.p.z); V.ring.scale.setScalar(Math.max(0.3, cap)); };
  function step(dt) {
    if (hedef !== null) { C.pitch += (hedef - C.pitch) * Math.min(1, dt * 9); if (Math.abs(hedef - C.pitch) < 0.004) { C.pitch = hedef; hedef = null; } }
    if (!is) return; if (is.tur === 'firca' && (is.basladi || is.m > 6 || performance.now() - is.t > 140)) boya(is, dt);
    if ((is.tur === 'tasi' && is.ob) || (is.tur === 'yol' && is.N.length > 1)) { // kenara yaklaşınca harita kayar
      const k = 46, L = 84, dx = is.x < L + k ? is.x - L - k : is.x > innerWidth - k ? is.x - innerWidth + k : 0, dy = is.y < k ? is.y - k : is.y > innerHeight - 96 - k ? is.y - innerHeight + 96 + k : 0; if (dx || dy) { const f = Math.min(1, dt * 60) * 0.16; kaydir(is.x, is.y, is.x - cl(dx, -k, k) * f, is.y - cl(dy, -k, k) * f); is.tur === 'tasi' ? tasi() : yolNokta(is); } }
  }

  /* ---------- yol çizme ---------- */
  let ser = null; const serit = N => { if (ser) { V.sc.remove(ser); ser.geometry.dispose(); ser.material.dispose(); ser = null; } if (!N || N.length < 2) return; const p = [], f = []; N.forEach((q, i) => { const a = N[Math.max(0, i - 1)], c = N[Math.min(N.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = (c[1] - a[1]) / l * gen / 2, nz = -(c[0] - a[0]) / l * gen / 2; for (const s of [1, -1]) { const x = q[0] + nx * s, z = q[1] + nz * s; p.push(x, T().height(x, z) + 0.12, z); } if (i) { const k = i * 2; f.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(f); ser = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x1d5fd6, transparent: true, opacity: 0.5, depthTest: false, side: THREE.DoubleSide })); ser.frustumCulled = false; V.sc.add(ser); };
  const yolNokta = q => { const h = V.pick(q.x, q.y); if (!h) return; const n = q.N[q.N.length - 1], x = h.p.x, z = h.p.z; if (n) { const d = Math.hypot(n[0] - x, n[1] - z); if (d < 1 || d > 40) return; } q.N.push([x, z]); serit(duz(q.N)); };
  const esit = N => { const o = [N[0]]; let c = 0; for (let i = 1; i < N.length; i++) { const a = N[i - 1], e = N[i], l = Math.hypot(e[0] - a[0], e[1] - a[1]); let t = 1 - c; while (t <= l) { o.push([a[0] + (e[0] - a[0]) * t / l, a[1] + (e[1] - a[1]) * t / l]); t++; } c = l - t + 1; } return o; };
  const duz = N => { let q = esit(N); for (let k = 0; k < 14; k++) q = q.map((p, i) => i && i < q.length - 1 ? [(q[i - 1][0] + 2 * p[0] + q[i + 1][0]) / 4, (q[i - 1][1] + 2 * p[1] + q[i + 1][1]) / 4] : p); return q; }; // titrek parmak çizgisi yumuşar
  function yolYap(N) {
    const q = duz(N), n = q.length; if (n < 4) return; E.snap(); E.araziDegisti(); E.incelt(); const t = T(); let H = q.map(p => t.height(...p)); for (let k = 0; k < 40; k++) H = H.map((h, i) => (H[Math.max(0, i - 1)] + 2 * h + H[Math.min(n - 1, i + 1)]) / 4);
    const c = t.cell, B = t.half, M = t.n + 1, w = gen / 2, ke = 3.2, R = w + ke, near = new Map(); let x0 = 1e9, z0 = 1e9, x1 = 0, z1 = 0;
    for (let i = 0; i < n - 1; i++) { const [ax, az] = q[i], dx = q[i + 1][0] - ax, dz = q[i + 1][1] - az, L = dx * dx + dz * dz || 1, i0 = Math.max(0, Math.floor((ax - R + B) / c)), i1 = Math.min(t.n, Math.ceil((ax + R + B) / c)), j0 = Math.max(0, Math.floor((az - R + B) / c)), j1 = Math.min(t.n, Math.ceil((az + R + B) / c)); x0 = Math.min(x0, i0); z0 = Math.min(z0, j0); x1 = Math.max(x1, i1); z1 = Math.max(z1, j1);
      for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = k * c - B - ax, z = j * c - B - az, u = cl((x * dx + z * dz) / L, 0, 1), d = Math.hypot(x - dx * u, z - dz * u), m = k + j * M, e = near.get(m); if (d < R && (!e || d < e[0])) near.set(m, [d, H[i] + (H[i + 1] - H[i]) * u]); } t.serit(ax, az, q[i + 1][0], q[i + 1][1], w, yolS); }
    for (const [m, [d, h]] of near) t.h[m] += (h - t.h[m]) * (1 - sm(w, R, d)); t.izSil(x0 * c - B, z0 * c - B, x1 * c - B, z1 * c - B); V.updTerrain(x0 - 1, z0 - 1, x1 + 1, z1 + 1); E.reObj(); sonYol = { q, w }; ciz();
  }
  const yon = (q, i) => { const a = q[Math.max(0, i - 2)], c = q[Math.min(q.length - 1, i + 2)]; return Math.atan2(c[0] - a[0], c[1] - a[1]); };
  const koniDiz = () => { const { q, w } = sonYol, n = q.length, s = Math.max(1, Math.round(n / 25)); E.snap(); for (let k = 1; k <= s; k++) { const i = Math.min(n - 2, Math.round(k * (n - 2) / s)); G.world.add('kapi', q[i][0], q[i][1], yon(q, i), { w: 2 * w + 0.8 }); } E.reObj(); ciz(); G.toast(s + ' kontrol noktası kondu'); };
  const basYap = (x, z, y) => { E.snap(); G.world.start = { x, z, yaw: y }; G.car.place(x, z, y); ciz(); };

  /* ---------- engel resimleri ---------- */
  const SIRA = PGRUP.flatMap(g => g[1]); let tur = 0, resim = null;
  function resimler() {
    resim = {}; let R; try { R = new THREE.WebGLRenderer({ alpha: true, antialias: true }); } catch { return; } R.setSize(168, 108, false); R.setClearColor(0, 0); const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 168 / 108, 0.1, 300), g0 = new THREE.DirectionalLight(0xffffff, 2.4), mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); g0.position.set(3, 5, -2); S.add(new THREE.HemisphereLight(0xffffff, 0xa8b0b8, 2), g0);
    for (const k of SIRA) { const p = PIECES[k], O = { P: [], C: [], N: [] }, X = new THREE.Group(), ek = (g, c, x, y) => { const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, 0); X.add(m); };
      if (k === 'kapi') for (const s of [-1, 1]) { ek(new THREE.ConeGeometry(0.42, 1.2, 24), 0xff5a14, s, 0.6); ek(new THREE.CylinderGeometry(0.17, 0.27, 0.28, 24), 0xffffff, s, 0.66); } else if (k === 'agac') { ek(new THREE.CylinderGeometry(0.15, 0.2, 1.4, 10), 0x6d4a2f, 0, 0.7); [[1.3, 1.9], [1, 2.8], [0.7, 3.7]].forEach(([r, y]) => ek(new THREE.ConeGeometry(r, 1.7, 14), 0x3f7a45, 0, y)); }
      else if (k === 'gol') { const m = new THREE.Mesh(new THREE.CircleGeometry(1.3, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x4f87a8 })); m.scale.z = 0.72; X.add(m); } else if (k === 'cali') { const m = new THREE.Mesh(V.tg[3], new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.scale.set(1.4, 1, 1.4); m.userData.k = 1; X.add(m); }
      else { const d = [...p.d]; if (k === 'koni') d[2] = 0.8; d[2] = Math.min(d[2], d[0] * 2.2, 9); for (const q of p.build(d[0], d[1], d[2], 1)) V.partGeo(convexPolys(q.p), q.c, O, q.dyn === 'seesaw' ? new THREE.Matrix4().makeRotationX(0.14).setPosition(0, d[1], 0) : null); X.add(new THREE.Mesh(V.geo(O), mat)); }
      S.add(X); const s = new THREE.Box3().setFromObject(X); s.min.y = Math.max(s.min.y, -0.05); const c = s.getCenter(new THREE.Vector3()), r = s.getSize(new THREE.Vector3()).length() / 2; cam.position.set(c.x + r * 2.7, c.y + r * 2.3, c.z - r * 3.3); cam.lookAt(c); R.render(S, cam); resim[k] = R.domElement.toDataURL(); S.remove(X); X.traverse(m => { if (!m.userData.k) m.geometry?.dispose(); }); }
    R.dispose(); R.forceContextLoss();
  }

  /* ---------- ekran ---------- */
  const tekrar = (e, f) => { let z; const dur = () => { clearTimeout(z); clearInterval(z); }; e.onclick = null; e.addEventListener('pointerdown', v => { v.preventDefault(); try { e.setPointerCapture(v.pointerId); } catch { } dur(); E.snap(); f(); z = setTimeout(() => { z = setInterval(f, 170); }, 380); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(t, dur); return e; }; // basılı tutunca sürer
  const dg = (k, t, f, on) => { const e = kb(k, t, f); if (on) e.classList.add('on'); return e; }, cip = (t, on, f) => { const e = b(t, f); e.className = 'cip' + (on ? ' on' : ''); return e; }, kume = (t, ...L) => mk('div', { className: 'kume' }, ...(t ? [mk('small', { textContent: t })] : []), mk('div', {}, ...L));
  const ray = mk('nav', { id: 'yray' }), tep = mk('div', { id: 'ytep' }), turs = mk('div', { id: 'ytur' }), ust = mk('div', { id: 'yust' }), kutu = mk('section', { id: 'yap', hidden: true }, ray, ust, tep, turs); W.append(kutu);
  const bG = ib('geriAl', 'Geri al', () => { birak(); E.doUndo(); }), bI = ib('ileriAl', 'Yinele', () => { birak(); E.doRedo(); }), bB = ib('bakis', 'Bakışı değiştir', () => { hedef = C.pitch > 1.2 ? 0.7 : 1.45; }); ust.append(bG, bI, bB, mk('button', { className: 'on', textContent: 'Dene', onclick: () => { G.setEdit(false); } }));
  const MOD = [['engel', 'parkur', 'Engel'], ['yol', 'yol', 'Yol'], ['arazi', 'arazi', 'Arazi'], ['zemin', 'boya', 'Zemin'], ['sakla', 'kayit', 'Kaydet']], modSec = m => { if (m === 'sakla') return sakla(); birak(); if (mod !== m) yerS.tep = 0; mod = m; if (E.sel) { E.sel = null; V.select(null); } olcu = false; ciz(); }, yerS = { tep: 0 };
  tep.addEventListener('scroll', () => { if (tep.dataset.n === mod) yerS.tep = tep.scrollLeft; }, { passive: true });
  const koy = t => { const d = PIECES[t].d; let x = C.focus[0], z = C.focus[2]; for (let i = 0; i < 12 && (Math.hypot(G.car.p[0] - x, G.car.p[2] - z) < 2.5 + Math.min(d[2], 8) / 2 || G.world.objs.some(o => Math.hypot(o.x - x, o.z - z) < 1.5)); i++) { x += Math.sin(C.yaw + Math.PI) * 2.5; z += Math.cos(C.yaw + Math.PI) * 2.5; } E.snap(); const o = G.world.add(t, x, z, Math.round((C.yaw + Math.PI) / (Math.PI / 12)) * Math.PI / 12, { w: d[0], h: d[1], l: d[2] }); E.sel = o; E.reObj(); ciz(); };
  const don = a => tekrar(ib(a > 0 ? 'sol' : 'sag', a > 0 ? 'Sola döndür' : 'Sağa döndür', null), () => { if (mod === 'bas') { const s = G.world.start; s.yaw += a; G.car.place(s.x, s.z, s.yaw); } else if (E.sel) { E.sel.yaw += a; E.reObj(); } }), SIN = { w: [0.3, 14], h: [0.05, 6], l: [0.3, 50], dy: [-2, 6] }, D15 = Math.PI / 12;
  const boy = (k, t) => { const y = mk('output'), yaz = () => { y.textContent = E.sel[k].toLocaleString('tr', { maximumFractionDigits: 2 }) + ' m'; }, f = s => () => { const o = E.sel, a = k === 'dy' || k === 'h' ? 0.05 : Math.max(0.1, Math.round(o[k]) * 0.1); o[k] = +cl(o[k] + s * a, ...SIN[k]).toFixed(2); yaz(); E.reObj(); }; yaz(); return kume(t, tekrar(ib('eksil', t + ' azalt', null), f(-1)), y, tekrar(ib('ekle', t + ' artır', null), f(1))); };
  const buyu = s => tekrar(ib(s > 1 ? 'ekle' : 'eksil', s > 1 ? 'Büyüt' : 'Küçült', null), () => { const o = E.sel; if (!o) return; for (const k of o.type === 'kapi' ? ['w'] : ['w', 'h', 'l']) o[k] = +cl(o[k] * s, ...SIN[k]).toFixed(2); E.reObj(); });
  const boyut = () => kume('Boyut', ...[['Çok ince', 0.25], ['İnce', 0.75], ['Küçük', 2], ['Orta', 5], ['Büyük', 10]].map(([t, v]) => cip(t, cap === v, () => { cap = v; ciz(); })));
  function tepsi() {
    const o = E.sel;
    if (mod === 'engel' && o) return olcu ? [ib('geri', 'Geri', () => { olcu = false; ciz(); }), boy('w', 'En'), ...(o.type === 'kapi' ? [] : [boy('l', 'Boy'), boy('h', 'Yükseklik')]), boy('dy', 'Yerden')]
      : [mk('b', { textContent: PIECES[o.type].name }), kume('Döndür', don(D15), don(-D15)), kume('Büyüklük', buyu(1 / 1.1), buyu(1.1)), dg('olcu', 'Ölçüler', () => { olcu = true; ciz(); }), dg('kopya', 'Çoğalt', () => { E.snap(); E.sel = G.world.add(o.type, o.x + Math.sin(o.yaw) * (o.l + 1.5), o.z + Math.cos(o.yaw) * (o.l + 1.5), o.yaw, { ...o, seed: undefined }); E.reObj(); ciz(); }), dg('sil', 'Sil', () => { E.delSel(); ciz(); }), dg('tamam', 'Tamam', () => sec(null), true)];
    if (mod === 'engel') { if (!resim) resimler(); return [dg('bayrak', 'Başlangıç', () => modSec('bas')), ...PGRUP[tur][1].map(k => { const e = mk('button', { className: 'parca', onclick: () => koy(k) }); if (resim[k]) e.append(mk('img', { src: resim[k], alt: '', draggable: false })); e.append(mk('span', { textContent: PIECES[k].name })); return e; })]; }
    if (mod === 'bas') return [mk('p', { textContent: 'Arabanın başlayacağı yere dokun.' }), kume('Döndür', don(D15), don(-D15)), dg('tamam', 'Tamam', () => modSec('engel'), true)];
    if (mod === 'yol') return [...(sonYol ? [dg('bayrak', 'Başlangıç yap', () => { const { q } = sonYol; basYap(...q[Math.min(3, q.length - 1)], yon(q, 3)); G.toast('Araba yolun başından başlar'); }), dg('basa', 'Koni diz', koniDiz)] : [mk('p', { textContent: 'Yolu parmağınla çiz.' })]), kume('Genişlik', ...[['İnce', 2.2], ['Dar', 3.6], ['Orta', 5], ['Geniş', 8]].map(([t, v]) => cip(t, gen === v, () => { gen = v; ciz(); }))), kume('Zemin', ...[0, 7, 2, 3, 6].map(i => renk(i, yolS === i, () => { yolS = i; ciz(); })))];
    if (mod === 'arazi') return [kume('Araç', ...[['up', 'Yükselt'], ['down', 'Alçalt'], ['flat', 'Düzle'], ['smooth', 'Yumuşat']].map(([m, t]) => cip(t, firca === m, () => { firca = m; ciz(); }))), boyut(), kume('Güç', ...[['Hafif', 0.4], ['Orta', 1], ['Güçlü', 2]].map(([t, v]) => cip(t, guc === v, () => { guc = v; ciz(); })))];
    return [kume('Zemin', ...SURF.map((s, i) => renk(i, yer === i, () => { yer = i; ciz(); }))), boyut()];
  }
  const renk = (i, on, f) => { const e = cip('', on, f); e.append(mk('i', { className: 'sw', style: 'background:#' + SURF[i].col.toString(16).padStart(6, '0') }), SURF[i].name); return e; };
  function ciz() { if (!G.editing) return; ray.replaceChildren(...MOD.map(([k, s, t]) => { const e = dg(s, t, () => modSec(k), k === mod || k === 'engel' && mod === 'bas'); return e; })); turs.hidden = mod !== 'engel' || !!E.sel; turs.replaceChildren(...PGRUP.map(([t], i) => cip(t, i === tur, () => { tur = i; yerS.tep = 0; ciz(); }))); const x = yerS.tep; tep.dataset.n = ''; tep.replaceChildren(...tepsi()); const L = !E.sel && mod !== 'bas'; tep.scrollLeft = L ? x : 0; if (L) requestAnimationFrame(() => { tep.dataset.n = mod; }); bG.disabled = !E.geri; bI.disabled = !E.ileri; }

  /* ---------- kaydetme ---------- */
  const ad = mk('input', { type: 'text', maxLength: 40, placeholder: 'Parkurun adı', autocomplete: 'off' }), metin = mk('textarea', { rows: 2, placeholder: 'Parkur metnini buraya yapıştır' }), emin = (t, f) => { const e = b(t, () => { if (e.dataset.e || !e.sor()) { e.dataset.e = ''; e.textContent = t; f(); } else { e.dataset.e = 1; e.textContent = 'Emin misin?'; setTimeout(() => { e.dataset.e = ''; e.textContent = t; }, 3000); } }); e.sor = () => true; return e; };
  const yeni = emin('Boş parkur aç', () => { d.close(); G.loadC('bos'); odak(); sonYol = null; ciz(); }), silB = emin('Bu parkuru sil', () => { const n = E.ad(); if (n && E.sil(n)) { d.close(); odak(); sonYol = null; ciz(); } }); yeni.sor = () => E.yeni;
  const d = mk('dialog', { id: 'ysak' }, mk('h2', { textContent: 'Parkuru kaydet' }), mk('div', { className: 'row tek' }, ad, mk('button', { className: 'on', textContent: 'Kaydet', onclick: () => { ad.blur(); if (E.kaydet(ad.value)) d.close(); } })), mk('div', { className: 'row' }, yeni, b('Engelleri kaldır', () => { E.snap(); G.world.objs = []; E.sel = null; E.reObj(); d.close(); ciz(); G.toast('Engeller kaldırıldı. Geri al ile dönebilirsin'); }), silB),
    mk('div', { className: 'row' }, b('Linki paylaş', () => window.PAYLAS.paylas(ad.value.trim()))), mk('details', {}, mk('summary', { textContent: 'Metin olarak paylaş' }), metin, mk('div', { className: 'row' }, b('Metni kopyala', () => { metin.value = JSON.stringify(G.world.serialize()); navigator.clipboard?.writeText(metin.value).then(() => G.toast('Panoya kopyalandı'), () => { metin.select(); }); }), b('Metinden yükle', () => { if (E.metinden(metin.value)) { d.close(); odak(); ciz(); } }))), b('Düzenlemeye dön', () => d.close())); W.append(d);
  function sakla() { birak(); ad.value = E.ad(); silB.hidden = !E.ad(); d.showModal(); ad.blur(); }

  /* ---------- açma ve kapama ---------- */
  const odak = () => { const s = G.world.start; C.focus = [s.x, 0, s.z]; C.yaw = s.yaw + Math.PI; C.dist = 26; }; let son = null;
  const geri = ib('kalem', 'Düzenlemeye dön', () => { const s = son; G.setEdit(true); if (s && s.k === G.world.terrain) Object.assign(C, { focus: [...s.focus], yaw: s.yaw, pitch: s.pitch, dist: s.dist }); }); geri.id = 'ydon'; geri.hidden = true; W.append(geri);
  window.YAPIM = {
    down, move, up, step, off: () => [-38, 44], panel() { kutu.hidden = !G.editing; geri.hidden = true; ciz(); },
    ac() { mod = 'engel'; olcu = false; sonYol = null; hedef = null; P.clear(); is = iki = null; if (!G.store.get('yapim', false)) { G.store.set('yapim', true); setTimeout(() => G.toast('Haritayı parmağınla kaydır, iki parmakla yakınlaş ve döndür')); } },
    kapat() { birak(); P.clear(); iki = null; serit(null); son = { k: G.world.terrain, focus: [...C.focus], yaw: C.yaw, pitch: C.pitch, dist: C.dist }; kutu.hidden = true; geri.hidden = false; if (d.open) d.close(); }
  };
})();
