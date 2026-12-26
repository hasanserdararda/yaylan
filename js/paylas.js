// Parkuru linke sığdırma: hazır parkurla farkı alınır, sıkıştırılır, adresin # kısmına yazılır. Sunucuya hiçbir şey gitmez.
(() => {
  const G = window.oyun, { world, toast, store, O, el } = G, MAXB = 12e6;
  const zig = (o, v) => { v = v < 0 ? -2 * v - 1 : 2 * v; while (v > 127) { o.push(v & 127 | 128); v = Math.floor(v / 128); } o.push(v); };
  const temel = (id, n) => { if (!Object.hasOwn(COURSES, id)) return null; const w = new World(); loadCourse(w, id); if (w.terrain.n * 2 === n) w.terrain = w.terrain.incelt(); return w.terrain.n === n ? w : null; };
  const NES = ['x', 'z', 'yaw', 'dy', 'w', 'h', 'l', 'seed'], YUV = [100, 100, 1000, 100, 100, 100, 100, 1], nes = o => [o.type, ...NES.map((k, i) => Math.round(o[k] * YUV[i]))];
  const akis = async (u, T) => { const s = new Blob([u]).stream().pipeThrough(new T('deflate-raw')), r = s.getReader(), P = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MAXB) { r.cancel(); throw new Error('büyük'); } P.push(value); } const o = new Uint8Array(n); n = 0; for (const p of P) { o.set(p, n); n += p.length; } return o; };
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const coz64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

  async function paketle(ad) {
    const t = world.terrain, B = world.kok && temel(world.kok, t.n), b = B?.terrain, N = t.n + 1, D = new Int32Array(N * N), o = []; for (let i = 0; i < D.length; i++) D[i] = Math.round(t.h[i] * 100) - (b ? Math.round(b.h[i] * 100) : 0);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = i + j * N; zig(o, D[k] - (i ? D[k - 1] : 0) - (j ? D[k - N] : 0) + (i && j ? D[k - N - 1] : 0)); }
    const S = t.sf || t.s, bs = b && (t.sf ? b.sf : b.s), Z = Uint8Array.from(S, (v, i) => bs ? v ^ bs[i] : v);
    // hazır parkurla aynı olan engeller tek tek yazılmaz
    const eski = new Map((B?.objs || []).map((q, i) => [JSON.stringify(nes(q)), i])), L = []; for (const q of world.objs) { const e = nes(q), k = eski.get(JSON.stringify(e)), s = L[L.length - 1]; if (k === undefined) L.push(e); else if (Array.isArray(s) && s.length === 2 && s[0] + s[1] === k) s[1]++; else L.push([k, 1]); }
    const s = world.start, H = new TextEncoder().encode(JSON.stringify({ v: 1, ad: ad || undefined, k: b ? world.kok : undefined, n: t.n, c: t.cell, f: t.sf ? 1 : 0, s: [+s.x.toFixed(2), +s.z.toFixed(2), +s.yaw.toFixed(3)], o: L })), u = new Uint8Array(4 + H.length + o.length + Z.length); new DataView(u.buffer).setUint32(0, H.length); u.set(H, 4); u.set(o, 4 + H.length); u.set(Z, 4 + H.length + o.length); return b64(await akis(u, CompressionStream));
  }
  async function ac(metin) { // linkteki veri yabancıdan gelir: her sayı sınanır
    const u = await akis(coz64(metin), DecompressionStream), m = new DataView(u.buffer).getUint32(0); if (m > 2e6 || m + 4 > u.length) throw 0; const d = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + m))), sayi = (v, a, b) => { if (!Number.isFinite(v)) throw 0; return Math.max(a, Math.min(b, v)); };
    if (d.v !== 1 || !Number.isInteger(d.n) || d.n < 10 || d.n > 800 || !(d.c >= 0.25 && d.c <= 4) || !Array.isArray(d.o) || !Array.isArray(d.s)) throw 0; const B = d.k === undefined ? null : temel(String(d.k), d.n); if (d.k !== undefined && !B) throw 0;
    const b = B?.terrain, N = d.n + 1, D = new Int32Array(N * N); let p = 4 + m; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let v = 0, q = 1, c; do { if (p >= u.length || q > 1e10) throw 0; c = u[p++]; v += (c & 127) * q; q *= 128; } while (c > 127); v = v % 2 ? -(v + 1) / 2 : v / 2; const k = i + j * N; D[k] = v + (i ? D[k - 1] : 0) + (j ? D[k - N] : 0) - (i && j ? D[k - N - 1] : 0); }
    const w = new World(), t = w.terrain = new Terrain(d.n, d.c); for (let i = 0; i < D.length; i++) t.h[i] = sayi((D[i] + (b ? Math.round(b.h[i] * 100) : 0)) / 100, -60, 160);
    const n = d.f ? 4 * d.n * d.n : d.n * d.n, bs = b && (d.f ? b.sf : b.s); if (u.length - p !== n || b && !bs) throw 0; const S = Uint8Array.from(u.subarray(p), (v, i) => Math.min(SURF.length - 1, bs ? v ^ bs[i] : v)); if (d.f) { t.sf = S; for (let j = 0; j < d.n; j++) for (let i = 0; i < d.n; i++) t.s[i + j * d.n] = S[2 * i + 1 + (2 * j + 1) * 2 * d.n]; } else t.s.set(S);
    const H = t.half; w.start = { x: sayi(d.s[0], -H, H), z: sayi(d.s[1], -H, H), yaw: sayi(d.s[2], -7, 7) };
    const ekle = q => { if (w.objs.length < 1500) w.add(q.type, sayi(q.x, -H, H), sayi(q.z, -H, H), sayi(q.yaw, -99, 99), { dy: sayi(q.dy, -10, 20), w: sayi(q.w, 0.02, 200), h: sayi(q.h, 0.02, 30), l: sayi(q.l, 0.02, 200), seed: sayi(q.seed, 0, 1e9) | 0 }); };
    for (const q of d.o) { if (!Array.isArray(q)) throw 0; if (typeof q[0] === 'string') { if (Object.hasOwn(PIECES, q[0])) { const e = { type: q[0] }; NES.forEach((k, i) => { e[k] = q[i + 1] / YUV[i]; }); ekle(e); } } else for (let i = 0, n = sayi(q[1], 0, 1500); i < n; i++) { const e = B?.objs[q[0] + i]; if (e) ekle(e); } }
    const r = w.serialize(); r.kok = d.k; return { d: r, ad: typeof d.ad === 'string' ? d.ad.slice(0, 40) : '' };
  }
  const adres = () => /^https?:$/.test(location.protocol) ? location.origin + location.pathname + '#parkur=' : '';
  async function paylas(ad) {
    if (!adres()) return toast('Link için oyunu internet adresinden aç'); if (!window.CompressionStream) return toast('Bu tarayıcı link oluşturamıyor. Metni kopyalayıp gönder');
    let link; try { link = adres() + await paketle(ad); } catch { return toast('Link oluşturulamadı'); } if (link.length > 6e4) return toast('Bu parkur linke sığmayacak kadar ayrıntılı. Metni kopyalayıp gönder');
    if (window.MOB?.on && navigator.share) try { return await navigator.share({ title: 'Yaylan' + (ad ? ': ' + ad : ''), url: link }); } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(link); toast('Parkur linki kopyalandı'); } catch { const i = el('input', { type: 'text', readOnly: true, value: link, onfocus: () => i.select() }), d = el('dialog', { id: 'plink', onclose: () => d.remove() }, el('h2', { textContent: 'Parkur linki' }), i, el('button', { textContent: 'Kapat', onclick: () => d.close() })); document.body.append(d); d.showModal(); i.select(); }
  }
  async function linkten() {
    const m = /#parkur=([\w-]+)/.exec(location.hash); if (!m) return; history.replaceState(history.state, '', location.pathname + location.search); if (window.NET?.on) return toast('Önce odadan çık, sonra linki aç');
    try { const { d, ad } = await ac(m[1]); store.set('gelen', d); if (G.editing) G.setEdit(false); O.gelenAd = ad; G.loadC('?', d); document.getElementById('help').close(); toast(ad ? `Parkur açıldı: ${ad}` : 'Arkadaşının parkuru açıldı'); } catch { toast('Bu parkur linki bozuk ya da eksik kopyalanmış'); }
  }
  window.PAYLAS = { paylas, paketle, ac }; addEventListener('hashchange', linkten); linkten();
})();
