// Masaüstü: sağ üstte simgeler, altta hız ve açık olan yardımcılar, sağdan açılan menü.
(() => {
  if (window.MOB?.on) return;
  const $ = id => document.getElementById(id), D = document, H = D.documentElement, W = D.body, G = () => window.oyun, { mk, sim, ib, kb } = UI; W.classList.add('masa');
  const tikla = id => () => $(id).click(), tus = (e, k) => { e.append(mk('kbd', { textContent: k })); return e; }, menu = v => G().menu(v), kapa = f => () => { menu(false); f(); };
  const full = () => D.fullscreenElement, tam = () => { if (full()) D.exitFullscreen(); else H.requestFullscreen?.().catch(() => { }); }, tFull = kb('tam', 'Tam ekran', tam); D.addEventListener('fullscreenchange', () => { tFull.childNodes[1].textContent = full() ? 'Küçült' : 'Tam ekran'; });
  const bTele = kb('gosterge', 'Yay göstergesi', () => { const O = G().O; O.tele = !O.tele; G().save(); durum(); }); bTele.title = 'Yayların, teker yüklerinin ve dengenin canlı göstergesi';
  const { sheet, kay } = UI.kur({
    kapat: () => menu(false), oyun: ['kam', 'ses', 'dunya'], oyna: [kb('arkadas', 'Arkadaşla oyna', tikla('bNet')), kb('parkur', 'Parkur yap', tikla('bEdit'))],
    hizli: mk('div', { className: 'hizli' }, tus(kb('duzelt', 'Doğrult', tikla('bReset')), 'R'), tus(kb('basa', 'Başa dön', tikla('bStart')), '⌫'), tus(kb('onar', 'Onar', tikla('bFix')), 'O'), tus(kb('halat', 'Halat', kapa(tikla('bRope'))), 'Z')),
    alt: [bTele, ...(H.requestFullscreen ? [tFull] : []), kb('klavye', 'Tuşlar', tikla('bHelp'))]
  });
  // sağ üst: kamera, halat, menü
  const kam = ib('kamera', 'Kamera (C)', () => G().cycleCam()), hal = ib('halat', 'Halat (Z)', tikla('bRope')), men = ib('menu', 'Menü (Esc)', () => menu()), bitir = mk('button', { id: 'dbitir', className: 'on', onclick: () => G().setEdit(false) }, 'Sürmeye dön', mk('kbd', { textContent: 'Tab' }));
  const cipler = mk('div', { id: 'dcip' }), kurtar = mk('button', { id: 'mkur', hidden: true, onclick: tikla('bReset') }, sim('duzelt'), 'Aracı doğrult', mk('kbd', { textContent: 'R' }));
  W.append(mk('nav', { id: 'dbar' }, kam, hal, men), bitir, kurtar); $('spd').append($('wheel')); $('spd').before(cipler);
  // açıklama, menünün solunda ayarın hizasında çıkar
  const tip = $('tip'); W.append(tip); tip.textContent = '';
  kay.addEventListener('pointerover', v => { const e = v.target.closest('.pr'), t = e?.dataset.d; tip.classList.toggle('on', !!t); if (!t) return; tip.textContent = t; const r = e.getBoundingClientRect(), k = sheet.getBoundingClientRect(); tip.style.right = innerWidth - k.left + 10 + 'px'; tip.style.top = Math.max(12, Math.min(innerHeight - tip.offsetHeight - 12, r.top)) + 'px'; });
  kay.addEventListener('pointerleave', () => tip.classList.remove('on')); kay.addEventListener('scroll', () => tip.classList.remove('on'), { passive: true });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && /number|text/.test(e.target.type)) return e.target.blur();
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range' || e.repeat || e.metaKey || e.ctrlKey || D.querySelector('dialog[open]')) return;
    if (e.key === 'Escape' && !G().editing && !W.classList.contains('aiming')) menu(); else if (e.key.toLowerCase() === 'ç' || e.key === ',') bTele.click();
  }, true);
  // yalnızca açık olanlar yazar: kilitler, arazi vitesi, hız sınırı, ağır çekim
  let son = '', kT = 0; function durum() {
    const g = G(), c = g.car, O = g.O, P = c.P, L = [], orta = P.split > 0 && P.split < 1; if (g.paused) L.push('Duraklatıldı'); if (O.spd !== 'gaz') L.push((O.spd === 'sinir' ? 'Sınır ' : 'Sabit ') + O.target + ' km/h'); if (O.gas < 100) L.push('Gaz %' + O.gas); if (P.lowOn) L.push('Arazi vitesi'); if (P.df >= 0.99) L.push('Ön kilit'); if (P.dc >= 0.99 && orta) L.push('Orta kilit'); if (P.dr >= 0.99) L.push('Arka kilit'); if (O.tscale !== 1 && !window.NET?.on) L.push('Zaman ' + O.tscale + '×'); if (g.view.C.lock) L.push('Açı kilitli');
    const B = g.abOku(); if (B.A && B.B || B.n === 'B') L.push('Süspansiyon ' + B.n); const t = L.join('|'); if (t !== son) { son = t; cipler.replaceChildren(...L.map(q => mk('span', { textContent: q }))); }
    W.classList.toggle('teleyok', O.tele === false); bTele.classList.toggle('acik', O.tele !== false); hal.classList.toggle('on', $('bRope').className === 'on'); W.classList.toggle('dirgos', O.st !== 'normal');
    const n = performance.now(); if (c.dir([0, 1, 0])[1] < 0.4 && Math.hypot(c.v[0], c.v[2]) < 2) kT ||= n; else kT = 0; const k = !(kT && n - kT > 900) || g.editing; if (kurtar.hidden !== k) kurtar.hidden = k;
  }
  // ilk açılış: sürmek için yeten beş tuş
  const ilk = mk('dialog', { id: 'dilk' }, mk('h2', { textContent: 'Yaylan' }), mk('dl', {}, ...[['W A S D', 'Sür. Yön tuşları da olur'], ['Boşluk', 'El freni'], ['Fare', 'Sürükle: etrafa bak. Tekerlek: yakınlaş'], ['R', 'Devrilince aracı doğrult'], ['Esc', 'Menü: araç, parkur ve ayarlar']].flatMap(([a, q]) => [mk('dt', {}, mk('kbd', { textContent: a })), mk('dd', { textContent: q })])), mk('div', { className: 'row' }, mk('button', { className: 'on', textContent: 'Sürmeye başla', onclick: () => ilk.close() }), mk('button', { textContent: 'Bütün tuşlar', onclick: () => { ilk.close(); $('bHelp').click(); } }))); W.append(ilk);
  window.MASA = { durum, tanit: () => ilk.showModal() };
})();
