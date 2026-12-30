// Arkadaşla oynama: oda kodu, tarayıcılar arası doğrudan bağlantı (PeerJS / WebRTC), uzak araçlar, yarış.
// Odayı açan (0 numara) haritayı ve dünya ayarlarını belirler, gelenlerin mesajlarını diğerlerine aktarır.
// Karşıdan gelen her şey güvenilmezdir: sayılar sınırlanır, adlar yalnızca düz metin olarak yazılır.
'use strict';
{
const G = window.oyun, { $, el, store, toast, O, world, sim, view } = G;
const VER = 9, MAX = 4, LIB = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js', PRE = 'yaylan-oda-', ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const WK = ['g', 'grip', 'wet', 'wind', 'windD', 'therm', 'bump', 'dmg'], COL = ['#ff8a3c', '#4fb8ff', '#a8d86a', '#f06bb5'];
const NF = 65, RATE = 1 / 30, DELAY = 0.1; // NF: durum paketindeki sayı adedi, DELAY: uzak araç bu kadar geriden çizilir
const now = () => performance.now() / 1000, num = (x, a, b, d) => typeof x === 'number' && isFinite(x) ? clamp(x, a, b) : d;
const T0 = now(), nameOf = s => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 16) || 'Sürücü';

let peer = null, code = '', host = false, me = 0, busy = false, myName = nameOf(store.get('name', ''));
let hc = null;                 // konukta: odayı açana giden bağlantı {k, d}
let lat0 = 0.03; sim.ghosts = [];
const links = new Map();       // odayı açanda: numara -> {k, d, seen}
const P = new Map();           // diğer oyuncular: numara -> {name, car, v, buf, prog, ...}
const NET = window.NET = { on: false, guest: false, slot: 0, wait: false, own: null, locks: WK, step, labels, changed, course: sendCourse, world: sendWorld };

/* ---------- gelen verinin temizlenmesi ---------- */
const LIM = {}; for (const s of Object.values(PARAMS)) for (const i of s.items || []) LIM[i[0]] = i; const LAX = Object.fromEntries(AXLE_PARAMS.map(i => [i[0], i]));
function clean(id, S) {
  const f = makeSetup(id), fix = (o, s, L) => { for (const k in o) { const a = o[k], b = s?.[k], l = L[k]; if (typeof b !== typeof a || k === 'car') continue; if (typeof a === 'boolean') o[k] = b; else if (typeof a === 'number' && isFinite(b)) o[k] = l && typeof l[2] === 'number' ? clamp(b, l[2], l[3]) : l && l[2] === 'sel' ? clamp(Math.round(b), 0, l[3].length - 1) : clamp(b, -1e5, 1e5); } };
  fix(f, S, LIM); if (!Number.isFinite(S?.cutRPM)) f.cutRPM = f.rpmMax; fix(f.f, S?.f, LAX); fix(f.r, S?.r, LAX); return f;
}

/* ---------- uzak araçlar ---------- */
function setPeer(id, m) {
  let p = P.get(id); if (!p) P.set(id, p = { id, buf: [], off: null, prog: { i: 0, t: 0, done: false }, tag: el('div', { className: 'tag' }) }), $('tags').append(p.tag), p.tag.style.setProperty('--c', COL[id]);
  if (typeof m.pid === 'string' && /^[\w-]{1,64}$/.test(m.pid)) p.pid = m.pid; if (m.name !== undefined) p.name = nameOf(m.name); if (m.car !== undefined && Object.hasOwn(CARS, m.car)) { const old = p.v; if (old) { view.removeCar(old); sim.ghosts = sim.ghosts.filter(g => g !== old); } const v = new Vehicle(clean(m.car, m.P), lookBody(m.car, m.G), sim); v.look = cleanLook(m.G); v.ghost = true; v.id = m.car; v.ses = SES.clean(m.S, m.car); if (old) HALAT.swap(old, v, p.car !== m.car); v.dv = [0, 0, 0]; if (old && p.car === m.car) v.dents = old.dents; view.buildCar(v); v.p = [0, -500, 0]; sim.ghosts.push(v); p.lead = DELAY; p.v = v; p.car = m.car; p.fresh = true; }
  ui(); return p;
}
function dropPeer(id, quiet) { allow.delete(id); deny.delete(id); for (const q of P.values()) if (q.rope?.t === id) q.rope = null; const p = P.get(id); if (!p) return; p.rom?.goz.sil(); p.rom = null; if (p.v) { HALAT.gone(p.v); view.removeCar(p.v); sim.ghosts = sim.ghosts.filter(g => g !== p.v); } p.tag.remove(); P.delete(id); if (!quiet) toast(p.name + ' ayrıldı'); ui(); }

function pack() {
  const v = G.car, a = new Float32Array(NF); a[0] = me; a[1] = now() - T0; a.set(v.p, 2); a.set(v.q, 5); a.set(v.v, 9); a[12] = v.lifts[0]; a[13] = v.lifts[1]; a[14] = v.in.thr; a[47] = v.rpm || 850; a[48] = v.beats % 65536;
  v.wh.forEach((w, i) => a.set([w.s, w.om, w.defl || 0, w.on ? w.surf : -1, w.sv || 0, w.sink || 0, w.st || 0, w.cam || 0], 15 + i * 8)); if (window.GOREV) a.set(GOREV.paket(), 49); a[64] = window.ISIK ? ISIK.paket() : 0; return a;
}
function gotState(id, buf) {
  if (!(buf instanceof ArrayBuffer) || buf.byteLength !== NF * 4) return false; const a = new Float32Array(buf); for (const x of a) if (!isFinite(x) || Math.abs(x) > 1e5) return false;
  const p = P.get(id); if (!p) return false; const B = p.buf, last = B[B.length - 1]; if (last && a[1] <= last[1]) return true;
  const o = now() - a[1]; p.off = p.off === null || Math.abs(o - p.off) > 2 ? o : Math.min(p.off + 0.0004, o); p.at = now(); if (last && Math.hypot(a[2] - last[2], a[3] - last[3], a[4] - last[4]) > 8) { B.length = 0; p.fresh = true; } B.push(a); if (B.length > 40) B.shift(); return true;
}
// Uzaktayken 0,1 sn geriden, yumuşak. Yakındayken karşı tarafın şu anki yeri tahmin edilir ki iki ekranda çarpışma aynı anda olsun.
function pose(p, dt) {
  const v = p.v, B = p.buf; v.solid = false; if (!B.length) return; const me_ = G.car, near = Math.hypot(v.p[0] - me_.p[0], v.p[2] - me_.p[2]) < 16 || (sim.ropes || []).some(r => r.a.v === v || r.b.v === v), want = near ? -Math.min(0.2, p.id && !host ? (p.lat || 0.03) + lat0 : host ? links.get(p.id)?.lat || 0.03 : lat0) : DELAY; p.lead = p.fresh ? want : p.lead + (want - p.lead) * (1 - Math.exp(-dt * 5));
  const t = now() - p.off - p.lead; while (B.length > 2 && B[1][1] <= t) B.shift(); const a = B[0], b = B[1] || a, T = b[1] - a[1], k = b === a ? 0 : clamp((t - a[1]) / T, 0, 1), ex = t > b[1] ? Math.min(t - b[1], 0.3) : 0, m = i => a[i] + (b[i] - a[i]) * k;
  const s = a[5] * b[5] + a[6] * b[6] + a[7] * b[7] + a[8] * b[8] < 0 ? -1 : 1, unit = q => { const l = Math.hypot(...q) || 1; return q.map(x => x / l); }; let q = unit([0, 1, 2, 3].map(i => a[5 + i] + (b[5 + i] * s - a[5 + i]) * k));
  const w = [0, 0, 0]; if (b !== a && T > 0.005 && T < 0.3) { const A = [a[5], a[6], a[7], a[8]], C = [b[5] * s, b[6] * s, b[7] * s, b[8] * s]; w[0] = 2 * (-C[3] * A[0] + C[0] * A[3] - C[1] * A[2] + C[2] * A[1]) / T; w[1] = 2 * (-C[3] * A[1] + C[0] * A[2] + C[1] * A[3] - C[2] * A[0]) / T; w[2] = 2 * (-C[3] * A[2] - C[0] * A[1] + C[1] * A[0] + C[2] * A[3]) / T; }
  if (ex) { const h = Math.min(ex, 0.15) / 2, [x, y, z, o] = q, [e, f, g] = w; q = unit([x + h * (e * o + f * z - g * y), y + h * (f * o + g * x - e * z), z + h * (g * o + e * y - f * x), o + h * (-e * x - f * y - g * z)]); }
  v.v = [m(9), m(10), m(11)]; v.w = w; const tp = [0, 1, 2].map(i => m(2 + i) + v.v[i] * ex), jump = p.fresh || Math.hypot(...tp.map((x, i) => x - v.p[i])) > 3, f = jump ? 1 : 1 - Math.exp(-dt * 12), d = v.q[0] * q[0] + v.q[1] * q[1] + v.q[2] * q[2] + v.q[3] * q[3] < 0 ? -1 : 1;
  v.p = v.p.map((x, i) => x + (tp[i] - x) * f); v.q = unit(v.q.map((x, i) => x * d + (q[i] - x * d) * (jump ? 1 : 1 - Math.exp(-dt * 20)))); for (let i = 0; i < 3; i++) v.dv[i] *= jump ? 0 : Math.exp(-dt * 5); if (jump) v.fresh = true;
  v.mat(); v.lifts = [m(12), m(13)]; v.in.thr = m(14); v.rpm = clamp(m(47), 0, 20000); v.beats = b[48]; v.solid = now() - p.at < 0.5; v.isik = window.ISIK?.coz(now() - p.at < 1 ? b[64] : 0);
  const PP = v.P, up = v.up();
  v.wh.forEach((w, i) => {
    const j = 15 + i * 8; w.s = m(j); w.om = clamp(m(j + 1), -600, 600); w.defl = clamp(m(j + 2), 0, PP.R * 0.6); w.on = b[j + 3] >= 0; w.surf = clamp(Math.round(b[j + 3]), 0, SURF.length - 1); w.sv = m(j + 4); w.slip = 0; w.sink = m(j + 5); w.st = m(j + 6); w.cam = m(j + 7); w.ang += w.om * dt;
    w.hub = v.pt([w.side * PP.track / 2, w.s, (w.front ? 1 : -1) * PP.wb / 2]); w.lon = v.dir([Math.sin(w.st), 0, Math.cos(w.st)]); w.a = v.dir([Math.cos(w.st), 0, -Math.sin(w.st)]); w.vs = 0; const r = PP.R - w.defl; w.c = w.hub.map((x, n) => x - up[n] * r);
    for (let r0 = 0; r0 < NR; r0++) { const c = -RS[r0], d = w.on && c > 0.05 ? Math.max(0, PP.R - r / c) : 0; for (let q0 = 0; q0 < NS; q0++) w.prev[q0 * NR + r0] = d; } if (p.fresh) w.lastC = null;
  });
  p.fresh = false; if (now() - p.at < 0.4) { v.carve(); view.puff(v, dt); } window.GOREV?.uzak(p, Array.from(B[B.length - 1].subarray(49, 64)), dt);
}

/* ---------- her kare ---------- */
let dC = null, dV = 0, dT = 0; const resend = () => { dC = null; rJ = undefined; };
function gotDents(p, L) { const v = p.v; if (!v || !Array.isArray(L)) return; const N = L.slice(0, 28).filter(e => Array.isArray(e) && e.length === 8 && e.every(x => typeof x === 'number' && isFinite(x))).map(e => { const l = Math.hypot(e[3], e[4], e[5]) || 1; return { p: e.slice(0, 3).map(x => clamp(x, -5, 5)), n: [e[3] / l, e[4] / l, e[5] / l], r: clamp(e[6], 0.3, 0.8), d: clamp(e[7], 0, 0.3) }; }); if (N.length < (v.dents || []).length) v.dmgG = (v.dmgG || 0) + 1; v.dents = N; v.dmgV = (v.dmgV || 0) + 1; }
/* halat: takan kişi kendi halatını yönetir, ötekiler yalnızca kendi araçlarına düşen kuvveti hesaplar */
let rJ, rT = 0;
const idOf = v => v === G.car ? me : [...P.values()].find(p => p.v === v)?.id, carOf = id => id === me ? G.car : P.get(id)?.v;
const wire = r => { const t = r.b.v ? idOf(r.b.v) : -1; return r.b.v && t === undefined ? null : { token: r.token, h: r.a.h, t, th: r.b.v ? r.b.h : 0, p: r.b.v ? null : r.b.p.map(x => +x.toFixed(2)), k: r.b.tree ? 1 : r.b.stake ? 2 : 0, L: +r.L.toFixed(2), brk: r.brk, str: r.str }; };
const ropeOf = id => (sim.ropes || []).find(r => !r.own && r.from === id);
function gotRope(id, m) { // gelen veri sınırlanır
  const permit = allow.get(id);
  if (m && (!Number.isInteger(m.t) || m.t < -1 || m.t >= MAX || (m.t >= 0 && (!Number.isSafeInteger(m.token) || m.token <= 0)))) m = null;
  if (m?.t === me) {
    if (permit?.token !== m.token || now() >= permit.until) return null;
    permit.until = Infinity;
  } else if (permit && (permit.until === Infinity || now() >= permit.until)) allow.delete(id);
  const v = carOf(id), old = ropeOf(id), q = m && typeof m === 'object' ? m : null, t = q ? num(q.t, -1, MAX - 1, -1) : -1, to_ = t >= 0 ? carOf(t) : null; if (!q || !v || t === id || (t >= 0 ? !to_ : !(Array.isArray(q.p) && q.p.length === 3 && q.p.every(x => typeof x === 'number' && isFinite(x) && Math.abs(x) < 1e4)))) { if (old) { sim.untie(old); HALAT.ui(); } return null; }
  const h = Math.round(num(q.h, 0, 3, 0)), th = Math.round(num(q.th, 0, 3, 0)), L = num(q.L, 1, 90, 10), brk = num(q.brk, 1e4, 3e5, 9e4), str = num(q.str, 0.01, 0.4, 0.03), k = num(q.k, 0, 2, 0);
  if (old && old.a.h === h && old.b.v === (to_ || undefined) && (to_ ? old.b.h === th : old.b.p.every((x, i) => x === q.p[i]))) { old.Lt = L; old.brk = brk; old.str = str; } else { if (old) sim.untie(old); const r = sim.tie({ v, h }, to_ ? { v: to_, h: th } : { p: [...q.p], tree: k === 1, stake: k === 2 }, { own: false, from: id, L, Lt: L, brk, str }); r.d = null; if (to_ === G.car) toast(P.get(id).name + ' sana halat taktı'); HALAT.ui(); }
  return { token: q.token, h, t, th, p: to_ ? null : q.p, k, L, brk, str };
}
// davet: 'ask' istek, 'ans' yanıt, 'nask' vazgeçme. Hepsi tek kişiye gider, konuklar arasında oda sahibi aktarır.
let seq = 0; const allow = new Map(), deny = new Map(); const direct = (id, m) => { m = { ...m, to: id }; if (host) { const l = links.get(id); if (l) to(l, { id: 0, ...m }); } else if (hc) to(hc, m); };
function gotAsk(from, m) {
  const v = P.get(from)?.v, token = m.token; if (!v || !Number.isSafeInteger(token) || token <= 0) return;
  if (m.k === 'ask') { // çapraz davette küçük oda numarası önce gelir
    if (now() - (deny.get(from) ?? -99) < 4 || !HALAT.invite(v, token, from < me)) direct(from, { k: 'ans', token, ok: false });
  } else if (m.k === 'nask') { if (allow.get(from)?.token === token) { allow.delete(from); gotRope(from, null); } HALAT.uninvite(v, token); }
  else HALAT.answered(v, m.ok === true, token);
}
const ASK = ['ask', 'ans', 'nask'];
Object.assign(NET, {
  resetRopes() { allow.clear(); deny.clear(); rJ = undefined; for (const p of P.values()) p.rope = null; },
  askRope(v) { const i = idOf(v); if (i === undefined || i === me || ropeOf(i)?.b.v === G.car) return false; const token = ++seq; direct(i, { k: 'ask', token }); return token; },
  unaskRope(v, token) { const i = idOf(v); if (i !== undefined) direct(i, { k: 'nask', token }); },
  answerRope(v, ok, token) { const i = idOf(v); if (i === undefined) return; if (ok) allow.set(i, { token, until: now() + 20 }); else deny.set(i, now()); direct(i, { k: 'ans', ok, token }); }
});
function cutRope(r) { allow.delete(r.from); const m = { k: 'cut', o: r.from }; if (host) { const l = links.get(r.from); if (l) to(l, { id: 0, ...m }); } else to(hc, m); sim.untie(r); HALAT.ui(); }
function gotCut(from, o) { const r = HALAT.mine; if (o === me && r && r.b.v && r.b.v === P.get(from)?.v) HALAT.release(P.get(from).name + ' halatı çözdü'); }
NET.cutRope = cutRope; NET.nameOf = v => NET.on ? v === G.car ? null : [...P.values()].find(p => p.v === v)?.name : null;
let acc = 0, lastProg = '', pk = 0;
function step(dt) {
  if (!NET.on) return; acc += dt; if (acc >= RATE) { acc %= RATE; const b = pack().buffer; if (host) for (const l of links.values()) raw(l, b); else if (hc) raw(hc, b); }
  const L = G.lap, s = L.i + '|' + !!L.end + '|' + !!L.race; if (s !== lastProg) { lastProg = s; send({ k: 'prog', i: L.i, t: L.t, done: !!L.end }); ui(); }
  if (now() - rT > 0.1) { const r = HALAT.mine, w = r ? wire(r) : null, j = JSON.stringify(w); if (j !== rJ) { if (w || rJ) send({ k: 'rope', r: w }); rJ = j; rT = now(); } }
  const C = G.car; if ((C !== dC || C.dmgV !== dV) && now() - dT > 0.12) { dT = now(); dC = C; dV = C.dmgV; send({ k: 'dmg', L: (C.dents || []).map(e => [...e.p, ...e.n, e.r, e.d].map(x => +x.toFixed(3))) }); }
  for (const p of P.values()) if (p.v) pose(p, dt); if (pk++ % 30 === 0) ui();
}
const vec = new THREE.Vector3();
function labels() {
  for (const p of P.values()) {
    const e = p.tag, v = p.v; let show = false;
    if (v && p.buf.length) { vec.set(v.p[0], v.p[1] + v.body.roof + 0.55, v.p[2]); const d = vec.distanceTo(view.cam.position); vec.project(view.cam); show = vec.z < 1 && Math.abs(vec.x) < 1.05 && Math.abs(vec.y) < 1.05 && d < 400; if (show) { e.style.transform = `translate(${((vec.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - vec.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; const t = p.name + (now() - p.at > 2 ? ' (bekleniyor)' : d > 30 ? ` ${Math.round(d)} m` : ''); if (e.textContent !== t) e.textContent = t; } }
    e.hidden = !show;
  }
}

/* ---------- mesajlar ---------- */
const raw = (l, b) => { const c = l.d?.dataChannel; if (l.d?.open && c && c.bufferedAmount < 20000) l.d.send(b); };
const to = (l, m) => { if (l.k?.open) l.k.send(m); };
function send(m, not) { if (host) { for (const [i, l] of links) if (i !== not && l.in) to(l, { id: 0, ...m }); } else if (hc) to(hc, m); }
const worldMsg = () => ({ k: 'world', w: Object.fromEntries(WK.map(k => [k, O[k]])) });
const courseMsg = () => COURSES[O.course] && !O.dirty ? { k: 'course', c: O.course } : { k: 'course', data: JSON.stringify(world.serialize()) };
function sendCourse() { if (NET.on && host) { send(courseMsg()); for (const p of P.values()) p.prog = { i: 0, t: 0, done: false }; } }
let wj = ''; function sendWorld() { if (!NET.on || !host) return; const m = worldMsg(), j = JSON.stringify(m); if (j !== wj) { wj = j; send(m); } }
let cj = '', ct; function changed() { if (!NET.on) return; clearTimeout(ct); ct = setTimeout(() => { if (!NET.on) return; const m = { k: 'car', car: O.car, P: G.car.P, S: G.car.ses, G: G.car.look }, j = JSON.stringify(m); if (j !== cj) { cj = j; send(JSON.parse(j)); } }, 500); }

// sohbet: kişi başına en çok 0,4 saniyede bir yazı, 120 harf
let benMik = false; const yazT = new Map(), yazabilir = i => { const t = now(); if (t - (yazT.get(i) ?? -9) < 0.4) return false; yazT.set(i, t); return true; };
NET.mik = on => { benMik = on; send({ k: 'mik', on }); ui(); }; NET.ara = (pid, s) => { try { return peer?.call(pid, s) || null; } catch { return null; } };
NET.yaz = t => { if (!NET.on || !yazabilir(me)) return false; send({ k: 'msg', t }); window.SOHBET?.ekle(myName, COL[me], t, true); return true; };
function gotMsg(p, m) { if (typeof m.t === 'string' && p.sus) return SOHBET.temiz(m.t.slice(0, 400)); if (typeof m.t !== 'string' || !window.SOHBET || !yazabilir(p.id)) return ''; const t = SOHBET.temiz(m.t.slice(0, 400)); if (t) SOHBET.ekle(p.name, COL[p.id], t); return t; }
function common(id, m) { // iki tarafın da işlediği mesajlar
  const p = P.get(id); if (!p) return false; if (m.k === 'mik') { p.mik = m.on === true; ui(); return true; } if (m.k === 'msg') { gotMsg(p, m); return true; }
  if (m.k === 'car') { const p0 = P.get(id), o = p0.v; if (o && p0.car === m.car && JSON.stringify(clean(m.car, m.P)) === JSON.stringify(o.P) && JSON.stringify(cleanLook(m.G)) === JSON.stringify(o.look)) o.ses = SES.clean(m.S, m.car); else setPeer(id, { car: m.car, P: m.P, S: m.S, G: m.G }); }
  else if (m.k === 'prog') { const was = p.prog.done; p.prog = { i: num(m.i, 0, 999, 0), t: num(m.t, 0, 1e5, 0), done: m.done === true }; if (p.prog.done && !was) toast(`${p.name} bitirdi: ${G.fmt(p.prog.t)}`); ui(); }
  else if (m.k === 'dmg') gotDents(p, m.L); else if (m.k === 'rope') p.rope = gotRope(id, m.r); else return false; return true;
}
function onHost(l, m) {
  if (!m || typeof m !== 'object') return; l.seen = now();
  if (m.k === 'hello' && !l.in) {
    if (m.v !== VER) { to(l, { k: 'no', why: 'Oyun sürümleri farklı. İkiniz de sayfayı yenileyin.' }); return; } let id = 1; while (links.has(id)) id++; if (id >= MAX) { to(l, { k: 'no', why: `Oda dolu (en çok ${MAX} kişi).` }); return; }
    const car = Object.hasOwn(CARS, m.car) ? m.car : 'klasik'; l.id = id; l.in = true; links.set(id, l); setPeer(id, { pid: l.key, name: m.name, car, P: m.P, S: m.S, G: m.G });
    const all = [{ id: 0, pid: PRE + code, name: myName, car: O.car, P: G.car.P, S: G.car.ses, G: G.car.look, prog: { i: G.lap.i, t: G.lap.t, done: !!G.lap.end } }, ...[...P.values()].filter(p => p.id !== id).map(p => ({ id: p.id, pid: p.pid, name: p.name, car: p.car, P: p.v.P, S: p.v.ses, G: p.v.look, prog: p.prog }))];
    to(l, JSON.parse(JSON.stringify({ k: 'hi', v: VER, id, all, world: worldMsg().w }))); to(l, courseMsg()); send({ k: 'join', id, pid: l.key, name: P.get(id).name, car, P: P.get(id).v.P, S: P.get(id).v.ses, G: P.get(id).v.look }, id); toast(P.get(id).name + ' katıldı'); resend(); setTimeout(() => { for (const p of P.values()) if (p.id !== id && p.rope) to(l, { k: 'rope', id: p.id, r: p.rope }); for (const p of P.values()) if (p.id !== id && p.v?.dents?.length) to(l, { k: 'dmg', id: p.id, L: p.v.dents.map(e => [...e.p, ...e.n, e.r, e.d]) }); }, 300); return;
  }
  if (m.k === 'ping') { to(l, { k: 'pong', t: num(m.t, 0, 1e9, 0) }); return; } if (m.k === 'pong') { l.lat = clamp((now() - num(m.t, 0, 1e9, now())) / 2, 0, 0.5); return; }
  if (l.in && ASK.includes(m.k)) { const t = num(m.to, 0, MAX - 1, -1); if (t === 0) gotAsk(l.id, m); else if (links.has(t) && t !== l.id) to(links.get(t), { k: m.k, id: l.id, to: t, token: m.token, ok: m.ok === true }); return; }
  if (l.in && m.k === 'cut') { const o = num(m.o, 0, MAX - 1, -1); if (o === 0) gotCut(l.id, 0); else if (links.has(o) && o !== l.id) to(links.get(o), { k: 'cut', id: l.id, o }); return; }
  if (l.in && m.k === 'mik') { common(l.id, m); send({ k: 'mik', id: l.id, on: m.on === true }, l.id); return; }
  if (l.in && m.k === 'msg') { const t = gotMsg(P.get(l.id), m); if (t) send({ k: 'msg', id: l.id, t }, l.id); return; }
  if (l.in && common(l.id, m)) { const p = P.get(l.id); send(m.k === 'rope' ? { k: 'rope', id: l.id, r: p.rope } : m.k === 'dmg' ? { k: 'dmg', id: l.id, L: (p.v?.dents || []).map(e => [...e.p, ...e.n, e.r, e.d]) } : m.k === 'car' ? { k: 'car', id: l.id, car: p.car, P: p.v.P, S: p.v.ses, G: p.v.look } : { k: 'prog', id: l.id, ...p.prog }, l.id); }
}
function onGuest(m) {
  if (!m || typeof m !== 'object') return; hc.seen = now();
  if (m.k === 'ping') { to(hc, { k: 'pong', t: num(m.t, 0, 1e9, 0) }); if (m.L && typeof m.L === 'object') for (const p of P.values()) p.lat = num(m.L[p.id], 0, 0.5, 0.03); return; } if (m.k === 'pong') { lat0 = clamp((now() - num(m.t, 0, 1e9, now())) / 2, 0, 0.5); return; }
  if (m.k === 'no') { fail(String(m.why).slice(0, 120)); return; }
  if (m.k === 'hi' && !NET.on) { if (m.v !== VER) return fail('Oyun sürümleri farklı.'); me = num(m.id, 1, MAX - 1, 1); enter(false); applyW(m.world); for (const p of (Array.isArray(m.all) ? m.all : []).slice(0, MAX)) { const i = num(p?.id, 0, MAX - 1, -1); if (i >= 0 && i !== me) { setPeer(i, p); common(i, { k: 'prog', ...p.prog }); } } return; }
  if (!NET.on) return; const id = num(m.id, 0, MAX - 1, -1);
  if (m.k === 'world') applyW(m.w); else if (m.k === 'course') { try { if (typeof m.data === 'string' && m.data.length < 3e6) { const d = JSON.parse(m.data); if (Array.isArray(d.objs)) d.objs.length = Math.min(d.objs.length, 1500); G.loadC('?', d); } else if (Object.hasOwn(COURSES, m.c)) G.loadC(m.c); for (const p of P.values()) { p.prog = { i: 0, t: 0, done: false }; p.fresh = true; } } catch { toast('Arkadaşının parkuru açılamadı'); } }
  else if (m.k === 'race') race(); else if (m.k === 'join' && id > 0 && id !== me) { setPeer(id, m); toast(P.get(id).name + ' katıldı'); } else if (m.k === 'left' && id > 0) dropPeer(id); else if (ASK.includes(m.k) && id >= 0) gotAsk(id, m); else if (m.k === 'cut' && id >= 0) gotCut(id, num(m.o, 0, MAX - 1, -1)); else if (id >= 0 && id !== me) common(id, m);
}
function applyW(w) { if (!w || typeof w !== 'object') return; const R = { g: [0, 30], grip: [0.05, 3], wet: [0, 1], wind: [0, 60], windD: [-360, 360] }; for (const k in R) O[k] = num(w[k], ...R[k], O[k]); if (typeof w.therm === 'boolean') O.therm = w.therm; if (typeof w.bump === 'boolean') O.bump = w.bump; O.dmg = num(w.dmg, 0, 3, O.dmg); G.applyWorld(); G.panel(); }

/* ---------- bağlantı ---------- */
let lib; const load = () => lib ??= new Promise((ok, no) => { if (window.Peer) return ok(); const s = el('script', { src: LIB }); s.onload = () => window.Peer ? ok() : no(); s.onerror = () => { lib = null; s.remove(); no(); }; document.body.append(s); });
const MSG = { 'peer-unavailable': 'Bu kodla açık bir oda yok. Kodu ve arkadaşının sayfasının açık olduğunu kontrol et.', 'browser-incompatible': 'Bu tarayıcı doğrudan bağlantıyı desteklemiyor.', network: 'Buluşma sunucusuna ulaşılamadı. İnternet bağlantını kontrol et.', 'server-error': 'Buluşma sunucusu yanıt vermedi. Biraz sonra yeniden dene.' };
function say(t) { $('nMsg').textContent = t || ''; }
function fail(t) { leave(true); say(t); if (!$('net').open) $('net').showModal(); }
const newCode = () => [...crypto.getRandomValues(new Uint32Array(5))].map(x => ABC[x % ABC.length]).join('');
const norm2 = s => String(s).toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 5);
let gen = 0, tmo;

async function open() {
  if (busy || NET.on) return; busy = true; const g = ++gen; say('Oda açılıyor…'); ui(); try { await load(); } catch { if (g === gen) fail('Bağlantı kitaplığı yüklenemedi. Bu sayfa online oyuna izin vermiyor olabilir.'); return; } if (g !== gen) return;
  code = newCode(); const p = peer = new window.Peer(PRE + code, { debug: 0 }); tmo = setTimeout(() => { if (busy && g === gen) fail(MSG['server-error']); }, 15000);
  p.on('open', () => { if (g !== gen || NET.on) return; clearTimeout(tmo); host = true; me = 0; enter(true); });
  p.on('connection', c => {
    if (g !== gen) return c.close(); const key = c.peer; let l = pend.get(key); if (!l) { if (pend.size > 12) return c.close(); pend.set(key, l = { key, seen: now() }); }
    if (c.label === 'k' && !l.k) { l.k = c; c.on('data', m => { if (g === gen) onHost(l, m); }); c.on('close', () => gone(l, key)); c.on('error', () => gone(l, key)); }
    else if (c.label === 'd' && !l.d) { l.d = c; c.on('data', b => { if (g !== gen || !l.in) return; l.seen = now(); if (gotState(l.id, b)) { new Float32Array(b)[0] = l.id; for (const [i, o] of links) if (i !== l.id) raw(o, b); } }); } else c.close();
  });
  p.on('call', c => { if (g === gen && NET.on && window.KONUS) KONUS.gelen(c); else c.close(); });
  p.on('disconnected', () => setTimeout(() => { if (g === gen && peer && !peer.destroyed) peer.reconnect(); }, 2000));
  p.on('error', e => { if (g !== gen) return; if (e.type === 'unavailable-id' && !NET.on) { busy = false; p.destroy(); clearTimeout(tmo); open(); } else if (!NET.on) fail(MSG[e.type] || 'Oda açılamadı. Yeniden dene.'); });
}
const pend = new Map();
function gone(l, key) { if (pend.get(key) !== l) return; pend.delete(key); try { l.k?.close(); l.d?.close(); } catch { } if (l.in) { l.in = false; links.delete(l.id); dropPeer(l.id); send({ k: 'left', id: l.id }); } }

async function join(c) {
  c = norm2(c); if (busy || NET.on) return; if (c.length !== 5) { say('Oda kodu 5 karakter olmalı.'); return; } busy = true; const g = ++gen; code = c; say('Odaya bağlanılıyor…'); ui(); try { await load(); } catch { if (g === gen) fail('Bağlantı kitaplığı yüklenemedi. Bu sayfa online oyuna izin vermiyor olabilir.'); return; } if (g !== gen) return;
  const p = peer = new window.Peer({ debug: 0 }); tmo = setTimeout(() => { if (!NET.on && g === gen) fail('Bağlantı kurulamadı. Ağlardan biri doğrudan bağlantıyı engelliyor olabilir. Telefonun internetini paylaşarak dene.'); }, 25000);
  p.on('open', () => { if (g !== gen || hc) return; const L = hc = { seen: now() }; L.k = p.connect(PRE + c, { label: 'k', reliable: true }); L.d = p.connect(PRE + c, { label: 'd', reliable: false, serialization: 'raw' });
    L.k.on('open', () => L.k.send(JSON.parse(JSON.stringify({ k: 'hello', v: VER, name: myName, car: O.car, P: G.car.P, S: G.car.ses, G: G.car.look })))); L.k.on('data', m => { if (g === gen) onGuest(m); }); L.k.on('close', () => { if (g === gen) fail(NET.on ? 'Oda kapandı ya da bağlantı koptu.' : 'Bağlantı kurulamadı.'); });
    L.d.on('data', b => { if (g !== gen || !NET.on || !(b instanceof ArrayBuffer) || b.byteLength !== NF * 4) return; L.seen = now(); const i = new Float32Array(b, 0, 1)[0]; if (i !== me) gotState(i, b); }); });
  p.on('call', c => { if (g === gen && NET.on && window.KONUS) KONUS.gelen(c); else c.close(); });
  p.on('error', e => { if (g === gen && !NET.on) fail(MSG[e.type] || 'Bağlantı kurulamadı. Yeniden dene.'); });
}

function enter(h) {
  clearTimeout(tmo); busy = false; host = h; HALAT.clear(); NET.own = Object.fromEntries([...WK, 'course', 'mate', 'tscale', 'dirty'].map(k => [k, O[k]])); if (h) NET.own = { mate: O.mate, tscale: O.tscale }; if (O.mate) G.setMate(''); O.tscale = 1; G.resume(); if (G.editing) G.setEdit(false);
  NET.on = true; NET.guest = !h; NET.slot = me; cj = JSON.stringify({ k: 'car', car: O.car, P: G.car.P, S: G.car.ses, G: G.car.look }); wj = JSON.stringify(worldMsg()); lastProg = ''; resend(); $('course').disabled = $('bEdit').disabled = !h; say(''); if (!h) { $('net').close(); toast('Odaya girdin'); } G.panel(); ui();
}
function leave(quiet) {
  gen++; clearTimeout(tmo); clearTimeout(ct); busy = false; NET.wait = false; clearInterval(cd); $('count').textContent = ''; for (const id of [...P.keys()]) dropPeer(id, true); links.clear(); pend.clear(); const p = peer; peer = hc = null; try { p?.destroy(); } catch { }
  if (NET.on) { HALAT.clear(); const own = NET.own, wasG = NET.guest; NET.on = NET.guest = false; NET.own = null; NET.slot = 0; G.lap.race = false; $('course').disabled = $('bEdit').disabled = false; const mate = own.mate; delete own.mate; Object.assign(O, own); G.applyWorld(); if (wasG) G.loadC(O.course); if (mate) G.setMate(mate); G.panel(); if (!quiet) toast('Odadan çıktın'); }
  host = false; me = 0; code = ''; if (location.hash) history.replaceState(history.state, '', location.pathname + location.search); ui();
}
setInterval(() => { // canlılık: 20 sn ses çıkmayan bağlantı düşer
  if (!NET.on) return; if (host) { for (const [key, l] of [...pend]) { if (now() - l.seen > 20) gone(l, key); else to(l, { k: 'ping', t: now(), L: Object.fromEntries([...links].map(([i, q]) => [i, q.lat || 0.03])) }); } } else if (hc) { if (now() - hc.seen > 20) fail('Odayla bağlantı koptu.'); else to(hc, { k: 'ping', t: now() }); }
}, 1500);
addEventListener('pagehide', () => { try { peer?.destroy(); } catch { } });

/* ---------- yarış ---------- */
let cd; function race() {
  if (G.editing) G.setEdit(false); $('net').close(); for (const p of P.values()) p.prog = { i: 0, t: 0, done: false }; G.lap.race = false; G.spawn(); G.resume(); NET.wait = true; let n = 3; const E = $('count'); E.textContent = n; clearInterval(cd);
  cd = setInterval(() => { n--; if (n > 0) E.textContent = n; else if (n === 0) { E.textContent = 'Başla!'; NET.wait = false; G.startRace(); ui(); } else { E.textContent = ''; clearInterval(cd); } }, 1000);
}
function startRace() { if (host) { if (G.editing) G.setEdit(false); send({ k: 'race' }); race(); } }

/* ---------- arayüz ---------- */
const link = () => /^https?:$/.test(location.protocol) ? location.origin + location.pathname + '#oda=' + code : '';
// pano izni yoksa eski yöntemle kopyalar, o da olmazsa metni seçili bırakır
const copy = async (t, ok, e) => {
  let oldu = false; try { await navigator.clipboard.writeText(t); oldu = true; } catch { const i = el('input', { value: t, readOnly: true }); i.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px'; $('net').append(i); i.focus(); i.setSelectionRange(0, t.length); try { oldu = document.execCommand('copy'); } catch { } i.remove(); }
  if (oldu) { toast(ok); return say(ok); } if (e.select) { e.focus(); e.select(); } else getSelection().selectAllChildren(e); say('Kopyalanamadı. Seçili metni elle kopyala.');
};
function ui() {
  const on = NET.on, B = $('bNet'); B.textContent = on ? 'Oda ' + code : 'Arkadaşla oyna'; B.className = on ? 'on' : ''; $('nOut').hidden = on; $('nIn').hidden = !on; $('nOpen').disabled = $('nJoin').disabled = busy;
  const L = $('peers'); L.hidden = !on; if (!on) return; if ($('nCode').textContent !== code) $('nCode').textContent = code; /* yeniden yazmak seçimi siler */ const u = link(); $('nLink').hidden = $('nCopy').hidden = !u; if ($('nLink').value !== u) $('nLink').value = u; $('nFile').hidden = !!u; $('nRace').hidden = !host; $('nWait').hidden = host;
  const l = G.lap, N = G.gates().length, all = [{ id: me, name: myName + ' (sen)', prog: { i: l.i, t: l.t, done: !!l.end } }, ...P.values()].sort((a, b) => (b.prog.done - a.prog.done) || (a.prog.done ? a.prog.t - b.prog.t : b.prog.i - a.prog.i) || a.id - b.id);
  const rows = all.map(p => [p.id, p.name || '', p.prog.done ? G.fmt(p.prog.t) : N ? `${Math.min(p.prog.i, N)}/${N}` : '', p.id === me ? benMik : !!p.mik]), key = JSON.stringify(rows); if (L.key === key) return; L.key = key;
  const mk = () => rows.map(([i, n, s, k]) => { const e = el('li', { className: k ? 'konusuyor' : '' }, el('i'), el('span', { textContent: n }), el('b', { textContent: s })); e.style.setProperty('--c', COL[i]); return e; }); L.replaceChildren(...mk()); const Q = mk(); Q.forEach((e, k) => { const p = P.get(rows[k][0]); if (!p) return; const b = el('button', { textContent: p.sus ? 'Sesini aç' : 'Sustur', title: 'Bu oyuncunun mesajları ve sesi yalnızca sende kapanır' }); b.onclick = () => { p.sus = !p.sus; window.KONUS?.sesle(); L.key = ''; ui(); }; e.append(b); }); $('nList').replaceChildren(...Q);
}
$('nName').value = store.get('name', ''); $('nName').oninput = e => { myName = nameOf(e.target.value); store.set('name', e.target.value.trim().slice(0, 16)); };
$('nCodeIn').oninput = e => { e.target.value = norm2(e.target.value); }; $('nCodeIn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); join(e.target.value); } };
$('bNet').onclick = () => { say(''); ui(); $('net').showModal(); }; $('nClose').onclick = () => { if (busy) leave(true); $('net').close(); }; $('nOpen').onclick = open; $('nJoin').onclick = () => join($('nCodeIn').value); $('nLeave').onclick = () => { leave(); $('net').close(); }; $('nRace').onclick = startRace;
$('nCopy').onclick = () => copy(link(), 'Link kopyalandı', $('nLink')); if (window.MOB?.on && navigator.share) { const b = $('nCopy'); b.textContent = 'Arkadaşına gönder'; b.className = 'on'; b.onclick = () => navigator.share({ title: 'Yaylan', text: 'Odama gel, birlikte sürelim', url: link() }).catch(e => { if (e?.name !== 'AbortError') copy(link(), 'Link kopyalandı', $('nLink')); }); } $('nCopyK').onclick = () => copy(code, 'Kod kopyalandı: ' + code, $('nCode')); $('nLink').onclick = e => e.target.select();
function fromHash() { const m = /oda=([0-9a-z]+)/i.exec(location.hash); if (!m || NET.on) return; $('nCodeIn').value = norm2(m[1]); $('help').close(); say('Adını yaz ve Katıl düğmesine bas.'); ui(); if (!$('net').open) $('net').showModal(); $('nName').focus(); }
addEventListener('hashchange', fromHash); ui(); fromHash();
Object.assign(NET, { open, join, leave, startRace, P }); Object.defineProperty(NET, 'code', { get: () => code });
}
