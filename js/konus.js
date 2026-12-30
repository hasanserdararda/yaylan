// Odada bas-konuş. Ses, konuşandan ötekilere doğrudan gider (WebRTC), kaydedilmez. Mikrofon izni ilk basışta istenir, odadan çıkınca mikrofon bırakılır.
'use strict';
{
const G = window.oyun, { keys, toast } = G, { ib } = UI;
let mik = null, istek = false, ben = false, son = 0, dugmede = false; const giden = new Map(), gelenler = new Map(); // oyuncu no -> arama
const dugme = ib('mikrofon', 'Konuş, basılı tut', null); dugme.hidden = true;
const oturum = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch { } };
async function ac() {
  if (mik || istek) return; if (!navigator.mediaDevices?.getUserMedia) { toast('Bu tarayıcı mikrofonu kullanamıyor'); return; } istek = true;
  try {
    oturum('play-and-record'); const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); if (!window.NET?.on) { s.getTracks().forEach(t => t.stop()); oturum('playback'); return; }
    mik = s; const t = s.getAudioTracks()[0]; t.enabled = false; t.onended = () => { if (mik === s) kapat(); }; toast('Mikrofon hazır. Konuşurken basılı tut'); SES.boot();
  } catch (e) { oturum('playback'); toast(e?.name === 'NotAllowedError' ? 'Mikrofon izni verilmedi. İzni tarayıcının site ayarlarından açabilirsin' : 'Mikrofon açılamadı'); } finally { istek = false; }
}
function kapat() { for (const c of giden.values()) c.close(); giden.clear(); if (mik) { const s = mik; mik = null; s.getTracks().forEach(t => t.stop()); oturum('playback'); } soyle(false); }
function soyle(v) { if (v === ben) return; ben = v; if (mik) mik.getAudioTracks()[0].enabled = v; dugme.classList.toggle('on', v); if (window.NET?.on) NET.mik(v); }
// mikrofonu açık olan herkesi arar, karşı taraf yalnızca dinler
function ara() { for (const [i, p] of NET.P) { if (!p.pid || giden.has(i)) continue; const c = NET.ara(p.pid, mik); if (!c) continue; giden.set(i, c); const bit = () => setTimeout(() => { if (giden.get(i) === c) giden.delete(i); }, 3000); c.on('close', bit); c.on('error', bit); } }
function gelen(c) {
  const e = [...NET.P].find(([, p]) => p.pid === c.peer); if (!e) { c.close(); return; } const i = e[0], old = gelenler.get(i); if (old) sil(i); const a = new Audio(); a.autoplay = true; a.setAttribute('playsinline', ''); const g = { c, a }; gelenler.set(i, g);
  c.on('stream', s => { a.srcObject = s; sesle(); a.play().catch(() => { }); }); const bit = () => { if (gelenler.get(i) === g) sil(i); }; c.on('close', bit); c.on('error', bit); c.answer();
}
function sil(i) { const g = gelenler.get(i); if (!g) return; gelenler.delete(i); g.a.pause(); g.a.srcObject = null; try { g.c.close(); } catch { } }
function sesle() { const v = (G.O.vses ?? 100) / 100; for (const [i, { a }] of gelenler) { a.volume = v; a.muted = v === 0 || !!NET.P.get(i)?.sus; } }
for (const n of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, () => { for (const { a } of gelenler.values()) if (a.srcObject && a.paused) a.play().catch(() => { }); }, { passive: true, capture: true });
{ let id = null; const bit = v => { if (v && v.pointerId !== id) return; id = null; dugmede = false; }; dugme.addEventListener('pointerdown', v => { if (id !== null || window.MOB?.duzen) return; v.preventDefault(); id = v.pointerId; try { dugme.setPointerCapture(id); } catch { } dugmede = true; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) dugme.addEventListener(n, bit); addEventListener('blur', () => bit()); }
let on = false, sonK = 0; function step() {
  const n = !!window.NET?.on; if (n !== on) { on = n; dugme.hidden = !n; if (!n) { kapat(); for (const i of [...gelenler.keys()]) sil(i); } } if (!n) return;
  const bas = dugmede || keys.has('t'); if (bas && !mik) { if (!son) ac(); son = 1; } else if (!bas) son = 0; soyle(bas && !!mik); const t = performance.now(); if (bas || !mik) sonK = t; else if (window.MOB?.on && t - sonK > 20000) kapat(); if (mik) ara(); // telefon mikrofon açıkken sesi arama gibi tek hoparlöre verir
  for (const i of giden.keys()) if (!NET.P.has(i)) { giden.get(i).close(); giden.delete(i); } for (const i of gelenler.keys()) if (!NET.P.has(i)) sil(i);
}
// biri konuşurken oyun sesi kısılır, hem anlaşılır hem yankı azalır
const kis = () => !on ? 1 : ben ? 0.25 : [...NET.P.values()].some(p => p.mik && !p.sus) ? 0.45 : 1;
document.addEventListener('visibilitychange', () => { if (document.hidden) { dugmede = false; soyle(false); } });
{ const m = document.getElementById('mbar'); if (m) m.append(dugme); else document.getElementById('dbar').prepend(dugme); }
window.KONUS = { step, gelen, sesle, kis, get mik() { return mik; }, get gelenler() { return gelenler; } };
}
