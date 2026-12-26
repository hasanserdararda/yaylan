// Yük görevi ve römork. Menüde "Görev ve römork" sekmesi, görevdeyken üstte küçük bir şerit.
(() => {
  const G = window.oyun, { el, btn, store, toast, O, view, sim, world, fmt } = G;
  const L = {
    yuk: { ad: 'Yükü zirveye çıkar', simge: 'govde', parkur: 'yuktepe', ipucu: () => rm && rm.risk() > 0.75 ? 'Yavaşla, yük yatıyor' : '', ne: 'Römorktaki paleti devirmeden tepeye ulaş.', yuk: true, cubuk: true, bitti: tamam }
  };
  let g = null, kutu = null, rm = null, goz = null; const M = window.GOREV = { get romork() { return rm; }, get on() { return !!g; } };
  function tamam() { const n = G.gates().length; return n > 0 && G.lap.i === n; }
  // yük, aracın çektiği römorkta serbest duran bir palettir; düşmesine fizik karar verir
  // Görev dışında O.rom ('', 'bos', 'yuk') ile her parkurda takılır; O.romKg 0 ise ağırlık araca göre seçilir
  const sok = () => { if (!rm) return; goz.sil(); rm = goz = sim.romork = null; view.C.ek = 0; }, durum = () => g ? 'yuk' : ['bos', 'yuk'].includes(O.rom) ? O.rom : '';
  const iz = d => [d, g ? 0 : +O.romKg || 0, G.car.zr, G.car.P.R].join(), tak = () => { const d = durum(); sok(); if (!d) return; rm = sim.romork = new Romork(sim, G.car, { bos: d === 'bos', kg: g ? 0 : clamp(+O.romKg || 0, 0, 1500) }); goz = new RomorkModel(view, rm); rm.iz0 = iz(d); rm.uyari = false; view.C.ek = 2.6 * rm.k; };
  const enIyi = id => store.get('gorev', {})[id] || 0;

  function ciz() {
    if (!kutu) { kutu = el('section', { id: 'gorev' }); document.body.append(kutu); } kutu.hidden = !g; document.body.classList.toggle('gorevde', !!g); if (!g) return; const T = L[g.id], son = g.son;
    kutu.className = son || ''; kutu.replaceChildren(el('div', {}, el('b', { textContent: son === 'iyi' ? 'Görev tamam' : son === 'kotu' ? g.neden : T.ad }), g.yazi = el('small', { textContent: son === 'iyi' ? fmt(g.t) + (g.rekor ? ', yeni en iyi' : `, en iyi ${fmt(enIyi(g.id))}`) : son ? 'Yeniden deneyebilirsin' : T.ne }), ...(T.cubuk && !son ? [g.cubuk = el('i', {}, el('u'))] : [])), ...(son ? [btn('Yeniden', true, () => G.spawn())] : []), btn('Bitir', false, () => M.bitir()));
  }
  M.basla = id => {
    if (window.NET?.on) return toast('Görevler odadayken oynanmaz'); if (G.editing) G.setEdit(false); const once = g ? g.once : O.course; M.iptal(); O.course = L[id].parkur; G.loadC(L[id].parkur); g = { id, once, v: G.car };
    G.spawn(); G.resume(); window.MOB?.on ? MOB.kapat() : G.menu(false);
  };
  M.iptal = () => { if (!g) return; g = null; tak(); ciz(); };
  M.bitir = () => { const o = g?.once; M.iptal(); if (o && o !== O.course && o !== '?') G.loadC(o); G.save(); };
  M.sifir = () => { tak(); if (!g) return; Object.assign(g, { t: 0, son: null, neden: '', egik: 0, git: false }); ciz(); };
  M.step = dt => {
    const d = durum(); if (d ? !rm || rm.cek !== G.car || rm.iz0 !== iz(d) || rm.bozuk() : rm) tak();
    if (rm) { rm.olc(dt); rm.iz(); goz.sync(); if (!g && rm.dustu && !rm.uyari && !rm.bos) { rm.uyari = true; toast('Yük düştü. Düzelt yeniden yükler'); } }
    if (!g) return; const T = L[g.id], v = G.car; if (O.course !== T.parkur || G.editing || window.NET?.on || v !== g.v) return M.iptal(); if (g.son) return; if (Math.abs(v.speed()) > 0.6) g.git = true; if (!g.git) return; g.t += dt;
    let kotu = '';
    if (T.yuk) { const e = rm.risk(); g.egik = e > g.egik ? e : g.egik + (e - g.egik) * Math.min(1, dt * 3); if (rm.dustu) kotu = 'Yük düştü'; else if (rm.g.dir([0, 1, 0])[1] < 0.4) kotu = 'Römork devrildi'; }
    if (kotu) { g.son = 'kotu'; g.neden = kotu; } else if (T.bitti()) { const b = store.get('gorev', {}); g.son = 'iyi'; g.rekor = !b[g.id] || g.t < b[g.id]; if (g.rekor) { b[g.id] = g.t; store.set('gorev', b); } }
    if (g.son) return ciz(); if ((g.n = (g.n || 0) + 1) % 6) return; const n = G.gates().length; if (g.t > 4) g.yazi.textContent = [fmt(g.t).slice(0, -3), T.ipucu ? T.ipucu() : `Kapı ${G.lap.i}/${n}`].filter(Boolean).join(', '); if (g.cubuk) { const k = Math.min(1, g.egik); g.cubuk.firstChild.style.width = k * 100 + '%'; g.cubuk.classList.toggle('az', k > 0.75); }
  };
  M.duzelt = () => { if (rm && !g?.son) { rm.koy(); rm.uyari = false; } };
  M.temizle = () => { O.rom = ''; O.romKg = 0; tak(); };
  M.panel = row => {
    const sec = d => { O.rom = d; if (!g) tak(); G.panel(); G.save(); }, kart = Object.entries(L).map(([id, T]) => { const e = UI.kb(T.simge, T.ad, () => M.basla(id)), t = enIyi(id); e.classList.add('gorevk'); e.lastChild.append(el('small', { textContent: T.ne }), ...(t ? [el('small', { className: 'iyi', textContent: 'En iyi ' + fmt(t) })] : [])); return e; }), d = durum(), out = [...kart, el('h3', { textContent: 'Römork' })];
    if (g) return [...out, el('p', { style: 'color:var(--dim)', textContent: 'Görevdeyken römork kendiliğinden takılır.' })];
    out.push(el('div', { className: 'row' }, btn('Yok', !d, () => sec('')), btn('Boş römork', d === 'bos', () => sec('bos')), btn('Yüklü römork', d === 'yuk', () => sec('yuk'))));
    if (d === 'yuk') out.push(row(['romKg', 'Yük ağırlığı', 50, 1500, 10, 'kg', 'Ağır yük aracı yokuşta zorlar, frende ve virajda iter.'], () => +O.romKg || Romork.oto(G.car.P), v => { O.romKg = v; G.save(); }), el('div', { className: 'row' }, btn('Yeniden yükle', false, () => { M.duzelt(); toast('Yük yerine kondu'); })));
    return [...out, el('p', { style: 'color:var(--dim)', textContent: 'Römork her parkurda ve odada kullanılır. Düzelt, römorku ve düşen yükü de toplar.' })];
  };
  /* ---------- odadaki römorklar ---------- */
  const ters = q => [-q[0], -q[1], -q[2], q[3]], carp = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const don = (a, b, f) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((x, i) => x + (b[i] * s - x) * f), l = Math.hypot(...q) || 1; return q.map(x => x / l); };
  // 15 sayı: durum (0 yok, 1 boş, 2 yüklü, 3 yük yerde), römorkun yönü, yükün yeri ve yönü (yükteyken römorka göre), teker yolları
  M.paket = () => { const a = new Array(15).fill(0); if (!rm || rm.cek !== G.car) return a; const y = rm.y, c = rm.g, d = a[0] = rm.bos ? 1 : rm.dustu ? 3 : 2, o = y.pt([0, 0, 0]); a.splice(1, 4, ...c.q); a.splice(5, 3, ...(d === 3 ? o : c.loc(o))); a.splice(8, 4, ...(d === 3 ? y.q : carp(ters(c.q), y.q))); a[12] = rm.w[0].s; a[13] = rm.w[1].s; return a; };
  M.uzak = (p, a, dt) => { // p: oyuncu, a: son paket; araç yoksa sil
    const v = p.v, d = v && a ? Math.round(a[0]) : 0, birim = q => { const l = Math.hypot(...q); return l > 0.5 && l < 1.5 ? q.map(x => x / l) : null; }, q = d > 0 && d < 4 ? birim(a.slice(1, 5)) : null, r = d > 1 ? birim(a.slice(8, 12)) : [0, 0, 0, 1];
    if (!q || !r || p.rom && (p.rom.r.cek !== v || p.rom.r.bos !== (d === 1))) { p.rom?.goz.sil(); p.rom = null; if (!q || !r) return; } let yeni = false; if (!p.rom) { const R = new Romork(sim, v, { bos: d === 1 }); p.rom = { r: R, goz: new RomorkModel(view, R), q, l: a.slice(5, 8), s: r, d }; yeni = true; }
    const m = p.rom, R = m.r, f = yeni || p.rom.d !== d ? 1 : 1 - Math.exp(-dt * 14), L = a.slice(5, 8).map(x => clamp(x, -1e4, 1e4)); m.q = don(m.q, q, yeni ? 1 : f); m.l = m.l.map((x, i) => x + (L[i] - x) * f); m.s = don(m.s, r, f); m.d = d;
    R.g.koy([0, 0, 0], m.q); const B = v.pt(R.top), A = R.g.pt([0, R.D.cy, R.D.L]); R.g.koy([B[0] - A[0], B[1] - A[1], B[2] - A[2]], m.q); if (d === 3) R.y.koy(m.l, m.s); else R.y.koy(R.g.pt(d === 1 ? [0, R.D.dy + R.b[1], 0] : m.l), carp(m.q, m.s));
    R.w.forEach((w, i) => { w.s = clamp(a[12 + i], -0.3, 0.3); w.ang += v.speed() / R.D.R * dt; }); m.goz.sync();
  };
  if (O.tab === 'gorev') G.panel();
})();
