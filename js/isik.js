// Farlar, selektör, sinyaller, fren lambası ve korna: araç başına durum (v.isik), lambaların parlaması, karanlıkta yolu aydınlatan huzme.
'use strict';
{
const G = window.oyun, { view, keys } = G, T = THREE;
const D = { far: 0, sel: false, sol: false, sag: false, korna: false }; // kendi aracım. far: 0 kapalı, 1 kısa, 2 uzun
const bas = { sel: false, korna: false }; // ekrandaki düğmeler
const FAR = ['Farlar kapalı', 'Kısa far', 'Uzun far'];
let t = 0, yan = false, kur = null, gp0 = []; // yan: sinyal lambası şu an yanıyor mu
const bitir = () => { ui(); };
function far(k) { D.far = k ?? (D.far + 1) % 3; G.toast(FAR[D.far]); bitir(); }
function sinyal(y) { // 'sol', 'sag' ya da 'dort'
  if (y === 'dort') { const a = !(D.sol && D.sag); D.sol = D.sag = a; } else { const ayni = D[y] && !(D.sol && D.sag); D.sol = D.sag = false; D[y] = !ayni; }
  t = 0; yan = false; kur = null; bitir();
}
function tus(k, e) {
  if (k === 'f') { if (e.shiftKey) return false; far(); return true; }
  const s = k === 'ğ' || k === "'" ? 'sol' : k === 'ü' || k === '\\' ? 'sag' : ''; if (s) { const o = s === 'sol' ? ['ü', '\\'] : ['ğ', "'"]; sinyal(o.some(q => keys.has(q)) ? 'dort' : s); return true; }
  return k === 'h' || k === 'ö' || k === '/';
}

/* ---------- lambalar ---------- */
let parilti = null; const pTex = () => { if (parilti) return parilti; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,246,220,.55)'); g.addColorStop(0.5, 'rgba(255,238,200,.12)'); g.addColorStop(1, 'rgba(255,238,200,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); parilti = new T.CanvasTexture(c); parilti.colorSpace = T.SRGBColorSpace; return parilti; };
function hazirla(c) {
  const M = c.M, v = c.v, L = c.isk = { g: c.g, u: { uSg: { value: new T.Vector2() } }, p: [], y: v.body.hood - 0.15, z: v.zf };
  M.amber.emissive.set(0xff7a08); M.red.emissive.set(0xff0202); M.lamp.emissive.set(0xfff0cf);
  // sağ ve sol sinyal aynı malzemededir, yana göre ayrılır (+x sol)
  M.amber.onBeforeCompile = sh => { sh.uniforms.uSg = L.u.uSg; sh.vertexShader = 'varying float vSx;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSx=position.x;'); sh.fragmentShader = 'varying float vSx; uniform vec2 uSg;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=vSx>0.?uSg.x:uSg.y;'); }; M.amber.customProgramCacheKey = () => 'sinyal'; M.amber.needsUpdate = true;
  const A = [[0, 0, 0, 0], [0, 0, 0, 0]]; c.body.traverse(m => { if (!m.isMesh || m.material !== M.lamp) return; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); if (z < v.zf - 0.6 || Math.abs(x) < 0.15 || a.getY(i) > v.body.hood + 0.5) continue; const q = A[x > 0 ? 0 : 1]; q[0] += x; q[1] += a.getY(i); q[2] = Math.max(q[2], z); q[3]++; } });
  L.far = A.every(q => q[3]) ? A.map(q => [q[0] / q[3], q[1] / q[3], q[2]]) : null;
  for (const q of A) { if (!q[3]) continue; const s = new T.Sprite(new T.SpriteMaterial({ map: pTex(), blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.position.set(q[0] / q[3], q[1] / q[3], q[2] + 0.07); s.visible = false; c.g.add(s); L.p.push(s); L.y = q[1] / q[3]; L.z = q[2]; }
}
const K = new T.Vector3();
function ciz(c) {
  if (c.isk?.g !== c.g) hazirla(c); const L = c.isk, I = c.v.isik || D0, M = c.M, u = I.sel || I.far === 2 ? 2 : I.far;
  M.lamp.emissiveIntensity = [0.16, 2.2, 5][u]; M.red.emissiveIntensity = I.fren ? 1.5 : I.far ? 0.4 : 0.08; L.u.uSg.value.set(I.sol && yan ? 2.6 : 0.09, I.sag && yan ? 2.6 : 0.09);
  for (const s of L.p) { s.visible = u > 0; if (!u) continue; K.copy(view.cam.position); c.g.worldToLocal(K); K.sub(s.position); const d = K.length(), f = Math.max(0, K.z / d); s.material.opacity = Math.min(1, f ** 1.5 * (u === 2 ? 1 : 0.6)); s.scale.setScalar((u === 2 ? 0.62 : 0.4) * (1 + Math.min(d, 60) / 45)); }
}
const D0 = { far: 0, sel: false, sol: false, sag: false, korna: false, fren: false };

/* ---------- huzme: yalnız karanlıkta, araç başına iki far; telefonda bir, bilgisayarda en çok iki araç ---------- */
const H = Array.from({ length: window.MOB?.on ? 2 : 4 }, () => { const l = new T.SpotLight(0xffefd2, 0, 60, 0.6, 0.6, 1.25); l.visible = false; view.sc.add(l, l.target); return l; });
function huzme() {
  const gece = (G.O.gece || 0) > 0.15, L = gece ? view.cars.filter(c => { const I = c.v.isik; return I && (I.far || I.sel) && c.v.p[1] > -100; }).sort((a, b) => (b.v === G.car) - (a.v === G.car) || K.set(...a.v.p).distanceTo(view.cam.position) - K.set(...b.v.p).distanceTo(view.cam.position)) : [];
  H.forEach((l, i) => {
    const c = L[i >> 1], s = i & 1 ? -1 : 1; if (l.visible !== !!c) l.visible = !!c; if (!c) return; const v = c.v, I = v.isik, u = I.sel || I.far === 2, bar = v.body.mod?.bar, [x, y, z] = c.isk?.far?.[i & 1] || [s * v.body.w * 0.36, 0.4, v.zf];
    // huzmeler hafifçe dışa açılır: yakında iki ayrı ışık, ileride birleşir
    l.position.set(...v.pt([x, y, z + 0.06])); l.target.position.set(...v.pt([x + s * (u ? 0.15 : 0.45), y - (u ? 0.35 : 1.15), z + 12]));
    l.intensity = (u ? 62 : 30) * (bar ? 1.7 : 1); l.distance = (u ? 130 : 48) * (bar ? 1.35 : 1); l.angle = (u ? 0.36 : 0.44) * (bar ? 1.2 : 1);
  });
}

/* ---------- her kare ---------- */
function step(dt) {
  const v = G.car, d = v.in.steer || 0, g = [...(navigator.getGamepads?.() || [])].find(q => q && q.connected), b = i => !!g?.buttons[i]?.pressed; if (g) { const n = [12, 14, 15].map(b); if (n[0] && !gp0[0]) far(); if (n[1] && !gp0[1]) sinyal(n[2] ? 'dort' : 'sol'); if (n[2] && !gp0[2]) sinyal(n[1] ? 'dort' : 'sag'); gp0 = n; }
  const E = G.editing; D.korna = !E && (bas.korna || keys.has('h') || b(10)); D.sel = !E && (bas.sel || keys.has('ö') || keys.has('/') || b(13));
  // dönüş bitip direksiyon toplanınca sinyal kendiliğinden kapanır
  if (D.sol !== D.sag) { const y = D.sol ? d : -d; if (y > 0.35) kur = D.sol ? 'sol' : 'sag'; else if (y < 0.08 && kur) { kur = null; D.sol = D.sag = false; bitir(); } }
  t += dt; const y = t % 0.7 < 0.38; if (y !== yan) { yan = y; if (D.sol || D.sag) window.SES?.tik(y); $i.classList.toggle('yan', y); }
  for (const c of G.sim.cars) c.isik = c === v ? { ...D, fren: v.in.brk > 0.04 && !E } : { ...D0, fren: c.in.brk > 0.04 }; for (const c of view.cars) ciz(c); huzme();
}
const paket = () => { const I = G.car.isik || D0; return I.far | I.sel << 2 | I.sol << 3 | I.sag << 4 | I.korna << 5 | I.fren << 6; };
const coz = n => { n = Math.round(n) & 127; return { far: Math.min(2, n & 3), sel: !!(n & 4), sol: !!(n & 8), sag: !!(n & 16), korna: !!(n & 32), fren: !!(n & 64) }; };

/* ---------- gösterge ve düğmeler ---------- */
const { mk, sim, ib } = UI, $i = mk('div', { id: 'isg' }, mk('i', { className: 'sol' }, sim('sinsol')), mk('i', { className: 'far' }, sim('far')), mk('i', { className: 'sag' }, sim('sinsag'))); document.body.append($i);
const tut = (e, k) => { let id = null; const bit = v => { if (v && v.pointerId !== id) return; id = null; bas[k] = false; e.classList.remove('on'); }; e.addEventListener('pointerdown', v => { if (id !== null || window.MOB?.duzen) return; v.preventDefault(); id = v.pointerId; try { e.setPointerCapture(id); } catch { } bas[k] = true; e.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, bit); addEventListener('blur', () => bit()); return e; };
const BT = { far: ib('far', 'Farlar', () => far()), sel: tut(ib('selektor', 'Selektör, basılı tut'), 'sel'), sol: ib('sinsol', 'Sol sinyal', () => sinyal('sol')), dort: ib('dort', 'Dörtlü', () => sinyal('dort')), sag: ib('sinsag', 'Sağ sinyal', () => sinyal('sag')) }, kutu = mk('div', { id: 'misik', hidden: true }, ...Object.values(BT)); document.body.append(kutu);
function ui() { const q = D.sol && D.sag, S = (e, n, v) => e.classList.toggle(n, !!v); S($i, 'sol', D.sol); S($i, 'sag', D.sag); S($i, 'far', D.far); S($i, 'uzun', D.far === 2); S(BT.far, 'on', D.far); S(BT.far, 'uzun', D.far === 2); S(BT.sol, 'on', D.sol && !q); S(BT.sag, 'on', D.sag && !q); S(BT.dort, 'on', q); }
// kutu, onu açan düğmenin yanında durur
function ac(e) { kutu.hidden = !kutu.hidden; if (kutu.hidden) return; const r = e.getBoundingClientRect(), sag = r.left > innerWidth / 2; kutu.style.left = sag ? 'auto' : r.right + 10 + 'px'; kutu.style.right = sag ? innerWidth - r.left + 10 + 'px' : 'auto'; kutu.style.top = Math.max(10, Math.min(innerHeight - kutu.offsetHeight - 10, r.top + r.height / 2 - kutu.offsetHeight / 2)) + 'px'; }
window.ISIK = { step, tus, far, sinyal, paket, coz, ac, tut, bas, kapat: () => { kutu.hidden = true; }, D };
}
