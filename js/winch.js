// Halatın arayüzü: hedef seçme, vinç düğmeleri, çizim, çekilen aracın fren ve vites davranışı.
'use strict';
{
const G = window.oyun, { $, el, toast, O, sim, view, world, keys, btn } = G, { HOOKS, endAt } = window.ROPE, V3 = THREE.Vector3;
let mine = null, aim = false, hk = -1, ptr = null, hov = null, press = 0, tick = 0, ask = null, wait = null; // ask: bana gelen davet, wait: yanıt beklediğim davet
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), opts = () => ({ brk: O.hBrk * 1000, win: O.hWin * 1000 * (G.car.body.mod?.vinc ? 1.6 : 1), spd: O.hSpd, str: O.hStr / 100, max: O.hMax });
const others = () => view.cars.map(c => c.v).filter(v => v !== G.car && v.p[1] > -100), nameV = v => window.NET?.nameOf?.(v) || Object.values(CARS).find(c => c.body === v.body)?.name || 'Araç';
const nameT = t => t.v ? nameV(t.v) : t.what || 'Sabit nokta';
const near = (v, p, L = [0, 1]) => L.reduce((a, h) => far(v.pt(v.hookAt(h)), p) < far(v.pt(v.hookAt(a)), p) ? h : a, L[0]);
const mineHook = t => { const m = G.car, p = t.v ? t.v.p : t.p; return hk >= 0 ? hk : near(m, p); };

/* ---------- hedef ---------- */
function objTarget(o, p) {
  if (['kapi', 'cali', 'koni', 'ok', 'bayrak'].includes(o.type)) return null; if (['tahterevalli', 'doner', 'sarsici'].includes(o.type)) return { bad: 'Hareket eden engele bağlanmaz' };
  if (o.type === 'agac') return { p: [o.x, o.y + 0.75, o.z], what: 'Ağaç', tree: true }; return { p, what: PIECES[o.type].name };
}
function at(x, y) { // ekrandaki noktanın altında ne var
  const h = view.pick(x, y), ray = view.ray.ray; let best = null, bd = 1.5;
  for (const v of others()) { const c = new V3(...v.pt([0, v.body.hood * 0.5, 0])), d = ray.distanceToPoint(c); if (d < bd && c.distanceTo(ray.origin) < 90) { bd = d; const my = G.car.p; best = { v, h: [0, 1, 2, 3].reduce((a, k) => { const q = v.pt(v.hookAt(k)), s = ray.distanceToPoint(new V3(...q)) + far(q, my) * 0.12; return s < a[1] ? [k, s] : a; }, [0, 1e9])[0] }; } }
  if (best) return best; if (!h) return null; const t = h.ob && objTarget(h.ob, h.hp.toArray()); return t || { p: [h.p.x, h.p.y + 0.12, h.p.z], what: 'Yer kancası', stake: true };
}
function nearest() { // en uygun hedef: önce araç, sonra ağaç ve kaya, hiçbiri yoksa öne yer kancası
  const c = G.car, L = []; for (const v of others()) L.push([far(v.p, c.p) * 0.5, { v, h: near(v, c.p) }, far(v.p, c.p)]);
  for (const o of world.objs) if (['agac', 'kaya', 'blok'].includes(o.type)) { const p = o.type === 'agac' ? [o.x, o.y + 0.75, o.z] : [o.x, o.y + o.h * 0.6, o.z], d = far(p, c.p); if (d > 3.2 && d < O.hMax) L.push([d * (c.inv([p[0] - c.p[0], p[1] - c.p[1], p[2] - c.p[2]])[2] > 0 ? 1 : 1.35), { p, what: PIECES[o.type].name, tree: o.type === 'agac' }, d]); }
  const B = L.filter(q => q[2] < O.hMax).sort((a, b) => a[0] - b[0])[0]; if (B) return B[1]; const q = c.pt([0, 0, 12]); return { p: [q[0], world.terrain.height(q[0], q[2]) + 0.12, q[2]], what: 'Yer kancası', stake: true };
}

/* ---------- takma, çözme ---------- */
function attach(t, token) {
  if (!t || ask) return; if (t.bad) return toast(t.bad); if (wait) unask(); const a = { v: G.car, h: mineHook(t) }, d = far(endAt(a), endAt(t)); if (d > O.hMax) return toast(`Halat yetmiyor: ${d.toFixed(0)} m, en çok ${O.hMax} m`);
  if (t.v && !token && window.NET?.on && mine?.b.v !== t.v) { // başka oyuncunun aracı: önce izin istenir
    const id = NET.askRope(t.v); if (!id) return; wait = { t, id, at: performance.now() }; aim = false; hov = null; ui(); return toast(nameV(t.v) + ' davet edildi, yanıtı bekleniyor'); }
  token ||= mine?.b.v === t.v ? mine?.token : null; if (mine) sim.untie(mine); if (t.v && t.v === G.mate && !O.matePark) G.setPark(true); mine = sim.tie(a, { v: t.v, h: t.h, p: t.p, what: t.what, tree: t.tree, stake: t.stake }, { ...opts(), token }); aim = false; hov = null; toast('Halat takıldı: ' + nameT(t)); ui();
}
function release(msg = 'Halat çözüldü') { if (mine) { sim.untie(mine); mine = null; if (msg) toast(msg); } ui(); }
const onMe = () => (sim.ropes || []).find(r => !r.own && r.b.v === G.car);
function unask(msg) { if (!wait) return; const { t, id } = wait; wait = null; window.NET?.unaskRope(t.v, id); if (msg) toast(msg); ui(); }
function answered(v, ok, id) {
  if (wait?.id !== id || wait.t.v !== v) return;
  if (performance.now() - wait.at >= 20000) return unask('Davet süresi doldu');
  const t = wait.t; wait = null;
  if (ok) { attach(t, id); if (mine?.token !== id) window.NET?.unaskRope(v, id); } else toast(nameV(v) + ' halatı kabul etmedi'); ui();
}
function invite(v, id, priority) {
  if (ask || G.editing || mine?.b.v === v || onMe()) return false;
  if (wait) { if (wait.t.v !== v || !priority) return false; unask(); }
  aim = false; hov = null; ask = { v, id, at: performance.now() }; ui(); return true;
}
function uninvite(v, id) { if (ask?.v === v && ask.id === id) { ask = null; ui(); } }
function answer(ok) { if (!ask) return false; const { v, id, at } = ask; ask = null; window.NET?.answerRope(v, ok && performance.now() - at < 20000, id); ui(); return true; }
function toggle() { if (G.editing || ask) return; if (wait) return unask('Davet geri alındı'); if (mine) return release(); if (aim) return attach(nearest()); aim = true; ptr = null; ui(); }
function cancel() { if (answer(false)) return; if (wait) return unask('Davet geri alındı'); if (aim) { aim = false; hov = null; ui(); } }

/* ---------- çizim ---------- */
const N = 26, M = 6, draws = new Map(); let ghost;
function mk(prev) {
  const g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; I.push(a, a + M, b, b, a + M, b + M); }
  g.setIndex(I); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * M * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((N + 1) * M * 3), 3));
  const mat = prev ? new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.75, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: 0xe0b04a, roughness: 0.7, side: THREE.DoubleSide }), m = new THREE.Mesh(g, mat), G_ = new THREE.Group(); m.frustumCulled = false; m.castShadow = !prev; G_.add(m);
  const iron = new THREE.MeshStandardMaterial({ color: 0x4a4e50, roughness: 0.45, metalness: 0.8 }), e = [0, 1].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(prev ? 0.09 : 0.045, 10, 8), prev ? mat : iron); G_.add(s); return s; }), ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 6, 18), mat), pin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.015, 0.5, 8), iron); ring.rotation.x = Math.PI / 2; G_.add(ring, pin); view.sc.add(G_); return { G: G_, m, mat, e, ring, pin };
}
const HOT = new THREE.Color(0xff3b2f), BASE = new THREE.Color(0xe0b04a);
function draw(D, A, B, L, t, rad) {
  const d = far(A, B), s = L > d ? Math.min(6, Math.sqrt(3 * d * (L - d) / 8)) : 0, P = D.m.geometry.attributes.position.array, Q = D.m.geometry.attributes.normal.array, pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N, p = [0, 1, 2].map(k => A[k] + (B[k] - A[k]) * u); p[1] -= 4 * s * u * (1 - u); if (i && i < N) p[1] = Math.max(p[1], world.terrain.height(p[0], p[2]) + rad); pts.push(p); }
  for (let i = 0; i <= N; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], t0 = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), n = new V3(0, 1, 0).cross(t0); if (n.lengthSq() < 1e-4) n.set(1, 0, 0); n.normalize(); const c = t0.clone().cross(n); for (let j = 0; j < M; j++) { const w = j / M * 6.2832, x = Math.cos(w), y = Math.sin(w), k = (i * M + j) * 3, X = n.x * x + c.x * y, Y = n.y * x + c.y * y, Z = n.z * x + c.z * y; Q[k] = X; Q[k + 1] = Y; Q[k + 2] = Z; P[k] = pts[i][0] + X * rad; P[k + 1] = pts[i][1] + Y * rad; P[k + 2] = pts[i][2] + Z * rad; } }
  D.m.geometry.attributes.position.needsUpdate = D.m.geometry.attributes.normal.needsUpdate = true; D.e[0].position.set(...A); D.e[1].position.set(...B); D.ring.visible = !!t.tree; D.pin.visible = !!t.stake; D.ring.position.set(...B); D.pin.position.set(B[0], B[1] - 0.12, B[2]);
}
function kill(D) { view.sc.remove(D.G); D.G.traverse(o => o.isMesh && (o.geometry.dispose(), o.material.dispose())); }
function render() {
  const R = sim.ropes || []; for (const [r, D] of draws) if (!R.includes(r)) { kill(D); draws.delete(r); }
  for (const r of R) { let D = draws.get(r); if (!D) draws.set(r, D = mk()); draw(D, endAt(r.a), endAt(r.b), r.L, r.b, 0.017); D.mat.color.copy(BASE).lerp(HOT, clamp((r.Ts / r.brk - 0.4) / 0.5, 0, 1)); }
  if (aim && ptr && !G.editing) { hov = at(ptr[0], ptr[1]); } const t = aim ? hov || nearest() : null; if (t && !t.bad) { ghost ||= mk(true); ghost.G.visible = true; const A = endAt({ v: G.car, h: mineHook(t) }), B = endAt(t), d = far(A, B); draw(ghost, A, B, 0, {}, 0.025); ghost.mat.color.set(d > O.hMax ? 0xff5a4d : 0xa8d86a); lab(`${nameT(t)}, ${d.toFixed(1)} m` + (d > O.hMax ? ' (halat yetmez)' : '')); } else { if (ghost) ghost.G.visible = false; if (t?.bad) lab(t.bad); }
}

/* ---------- gösterge ---------- */
const box = $('rope'); let info, bar, kn; const lab = s => { if (info && info.textContent !== s) info.textContent = s; };
const holdBtn = (t, k, title) => { const b = btn(t, false, () => { }, title); b.onpointerdown = e => { press = k; try { b.setPointerCapture(e.pointerId); } catch { } }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { press = 0; }; b.classList.add('hold'); return b; };
function ui() {
  const by = onMe(); box.hidden = !(aim || mine || by || ask || wait); $('bRope').className = aim || mine || wait ? 'on' : ''; document.body.classList.toggle('aiming', aim); press = 0; if (box.hidden) return; info = el('span'); bar = el('u'); kn = el('output'); const out = [];
  const hooks = () => el('div', { className: 'row' }, ...[-1, 0, 1, 2, 3].map(h => btn(h < 0 ? 'Oto' : HOOKS[h], mine ? mine.a.h === h : hk === h, () => { hk = h; if (mine) { const b = mine.b; attach(b); } else ui(); }, h > 1 ? 'Yan kanca: yan yatan ya da ters dönen aracı doğrultur' : 'Aracının hangi kancası')));
  if (ask) out.push(el('b', { textContent: nameV(ask.v) + ' sana halat takmak istiyor' }), info, el('div', { className: 'row' }, btn('Kabul et', true, () => answer(true), 'Enter'), btn('Reddet', false, () => answer(false), 'Esc')));
  else if (wait) out.push(el('b', { textContent: nameV(wait.t.v) + ' yanıtlasın diye bekleniyor' }), info, btn('Vazgeç', false, () => unask('Davet geri alındı'), 'Esc'));
  else if (aim) out.push(el('b', { textContent: 'Halatı nereye bağlayayım?' }), info, el('small', { textContent: 'Araca, ağaca, kayaya ya da yere dokun.' }), hooks(), el('div', { className: 'row' }, btn('En yakına', true, () => attach(nearest()), 'Z'), btn('Vazgeç', false, cancel, 'Esc')));
  else if (mine) out.push(el('b', { textContent: nameT(mine.b) }), el('div', { className: 'ten' }, bar, kn), info, hooks(), el('div', { className: 'row' }, holdBtn('Sar', -1, 'U: basılı tut, halatı sar'), holdBtn('Bırak', 1, 'I: basılı tut, halatı sal'), btn('Çöz', false, () => release(), 'Z')));
  else out.push(el('b', { textContent: nameV(by.a.v) + ' sana halat taktı' }), el('div', { className: 'ten' }, bar, kn), info, el('div', { className: 'row' }, btn('Halatı çöz', false, () => window.NET?.cutRope(by))));
  if (G.mate && !window.NET?.on) out.push(btn('Diğer araca geç', false, () => G.swapCars(), '. (nokta)')); box.replaceChildren(...out);
}

/* ---------- her kare ---------- */
function step() {
  if (mine) {
    Object.assign(mine, opts()); mine.u = press || (keys.has('u') ? -1 : keys.has('i') || keys.has('ı') ? 1 : 0); if (window.NET?.wait || G.editing) mine.u = 0;
    if (mine.cut) { const c = mine.cut; if (c === 'koptu') window.SES?.hit(1); release(c === 'koptu' ? 'Halat koptu!' : 'Halat çözüldü'); }
  }
  const q = ask || wait; if (q) { const s = 20 - (performance.now() - q.at) / 1000; if (s <= 0) ask ? answer(false) : unask('Yanıt gelmedi, halat takılmadı'); else lab(`${Math.ceil(s)} sn` + (ask ? ' içinde yanıtlamazsan takılmaz' : '')); return; }
  const r = mine || onMe(); if (!!r !== !!(info && !box.hidden) && !aim) ui(); if (r && bar && tick++ % 5 === 0) { const f = r.Ts / r.brk; bar.style.width = clamp(f * 100, 0, 100) + '%'; bar.style.background = f > 0.7 ? 'var(--bad)' : f > 0.4 ? 'var(--uyar)' : 'var(--ok)'; kn.textContent = (r.Ts / 1000).toFixed(1) + ' kN'; lab(`${(r.d ?? 0).toFixed(1)} m` + (r.L > r.d + 0.1 ? `, ${(r.L - r.d).toFixed(1)} m boş` : r.u < 0 && r.Ts > r.win * 0.93 ? ', vinç zorlanıyor' : ', gergin')); }
}
// Çekilen araç boşa alınır ve freni bırakılır; başka aracı çeken araç kendini frenler.
function ctl(v, I) {
  const park = v === G.mate && O.matePark, R = sim.ropes || [], own = R.find(r => r.a.v === v && r.own), tow = R.find(r => r.b.v === v); v.free = false; if (park) { v.in.thr = 0; v.in.brk = v.in.hb = 1; v.in.steer = 0; }
  if (!park && (I.w || I.s || I.hb || v.in.thr > 0)) return;
  if (tow) { v.in.brk = v.in.hb = 0; v.free = true; if (park && tow.T > 300 && tow.b.h === 0) { const a = endAt(tow.a), l = v.inv([0, 1, 2].map(i => a[i] - v.p[i])); if (l[2] > 0) v.in.steer = clamp(Math.atan2(l[0], l[2]) / (v.P.steerMax / 57.3), -1, 1); } }
  else if (own && !own.b.v) { if (own.u < 0) { v.in.brk = 0; v.free = true; } else v.in.brk = 1; } else if (own) v.in.brk = v.in.hb = 1;
}

/* ---------- oda ---------- */
const clear = () => { unask(); answer(false); window.NET?.resetRopes(); sim.ropes = []; mine = null; aim = false; hov = null; ask = wait = null; ui(); };
function swap(a, b, changed = false) { if (changed) { if (b === G.car || ask?.v === a) answer(false); if (b === G.car || wait?.t.v === a) unask(); } if (ask?.v === a) ask.v = b; if (wait?.t.v === a) wait.t.v = b; for (const r of sim.ropes || []) for (const e of [r.a, r.b]) if (e.v === a) { e.v = b; r.d = null; } ui(); }
function gone(v) { if (ask?.v === v) ask = null; if (wait?.t.v === v) wait = null; if (mine && (mine.a.v === v || mine.b.v === v)) release('Halat çözüldü'); sim.ropes = (sim.ropes || []).filter(r => r.a.v !== v && r.b.v !== v); ui(); }
window.HALAT = { invite, uninvite, answer, answered, get ask() { return ask; }, get wait() { return wait; }, step, ctl, render, ui, clear, swap, gone, toggle, cancel, release, attach: t => attach(t), nearest, at, get mine() { return mine; }, get aim() { return aim; }, hover(x, y) { if (aim) ptr = [x, y]; }, click(x, y) { if (!aim) return; ptr = [x, y]; attach(at(x, y)); } };
$('bRope').onclick = toggle; ui();
}
