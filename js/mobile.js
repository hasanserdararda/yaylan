// Telefon ve tablet: dokunmatik sürüş, ayarlanabilir kontroller, tam ekran, arabayı gösteren yan menü. Denemek için adrese ?mobil=1 ekle.
(() => {
  const on = /[?&]mobil=1/.test(location.search) || (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches);
  const $ = id => document.getElementById(id), D = document, H = D.documentElement, W = D.body, cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const MOB = window.MOB = { on, w: 0, s: 0, hb: 0, cur: 0, kam: 1, menu: false, bos: true, tabs: [['oyun', 'Menü'], ['surus', 'Sürüş'], ['dok', 'Kontroller']] }; if (!on) return;
  W.classList.add('mob'); Object.assign(QUAL.oto, { pr: 1.25, sh: 1024, grass: 0.45 }); // telefonda hafif başla
  const mk = (tag, o = {}, ...k) => { const e = Object.assign(D.createElement(tag), o); e.append(...k); return e; }, b = (t, f) => mk('button', { textContent: t, onclick: f });
  // çizgi simgeler: 24×24
  const SIM = { cevir: 'M8.5 2.5h7a1.5 1.5 0 0 1 1.5 1.5v9M7 4v12a1.5 1.5 0 0 0 1.5 1.5H11M14 21.5h6.5a1.5 1.5 0 0 0 1.5-1.5v-4M19.5 18.5l2.5-2.5M3 14.5a7 7 0 0 0 4.5 6.5M3 14.5l-1.5 2M3 14.5l2 1.5', menu: 'M4 7h16M4 12h16M4 17h16', kapat: 'M6 6l12 12M18 6L6 18', geri: 'M15 5l-7 7 7 7', sifir: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5', kamera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7', duzelt: 'M12 2.5v6M9 5.5l3-3 3 3M4 18v-3.5l2-3.5h12l2 3.5V18zM7 18v2.5M17 18v2.5', basa: 'M6 21V4h12l-3 4 3 4H6', halat: 'M12 3v7.5M12 10.5a4.7 4.7 0 1 1-4.7 4.7', onar: 'M14.5 6.5a4.5 4.5 0 0 0-6 5.600L3.5 17 7 20.5l4.900-5a4.5 4.5 0 0 0 5.600-6l-3 3-2.900-.6-.6-2.900z', tam: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    gaz: 'M8.5 3h7l2 18h-11zM9 8.5h6.300M8.5 13h7.300M8 17.5h8.300', fren: 'M4 6h16v9H4zM8.5 6v9M12 6v9M15.5 6v9M12 15v5', el: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M10 16V8.5h2.7a2.300 2.300 0 0 1 0 4.7H10', arti: 'M6 14l6-6 6 6', eksi: 'M6 10l6 6 6-6',
    sus: 'M7 3h10M7 21h10M16 5.5L8 8l8 2.7-8 2.600 8 2.7-8 2.5', lastik: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7', govde: 'M12 4v16M7 20h10M4 7.5h16M5 7.5L2.5 13h5zM19 7.5L16.5 13h5z', motor: 'M7 8h9l2 2.5h3v6h-3L16 19H9l-3-3H3v-5h4zM9 4.5h6M12 4.5V8', fren2: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4M3.5 12H10M14 12h6.5M12 14v6.5', surus: 'M4.5 18a9 9 0 1 1 15 0M12 14l4-5', gor: 'M12 3s6 6.7 6 11a6 6 0 0 1-12 0c0-4.300 6-11 6-11z', dok: 'M7 7.5h10a4.5 4.5 0 0 1 4.5 4.5v2.5a3 3 0 0 1-5.5 1.5H8a3 3 0 0 1-5.5-1.5V12A4.5 4.5 0 0 1 7 7.5zM8 10v4M6 12h4M16.5 12h.01', ses: 'M4 10v4h3l5 4V6l-5 4zM15.5 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8.5 8.5 0 0 1 0 11', dunya: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17M3.5 12h17M12 3.5c4 4.5 4 12.5 0 17M12 3.5c-4 4.5-4 12.5 0 17', kayit: 'M6.5 4h11v16.5L12 16.5l-5.5 4z', parkur: 'M3 19h18M5 19l5-10 4 5.5L18 7l2 12', arkadas: 'M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M3 19.5a6 6 0 0 1 12 0M16 5.300a3 3 0 0 1 0 5.5M18 14a6 6 0 0 1 3 5.5', yardim: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17M9.5 9.7a2.5 2.5 0 1 1 3.7 2.200c-.8.5-1.200.9-1.200 1.900M12 16.800h.01' }; SIM.fren_ = SIM.fren2; SIM.kam = SIM.kamera;
  const sim = k => { const q = D.createElementNS('http://www.w3.org/2000/svg', 'svg'), t = D.createElementNS('http://www.w3.org/2000/svg', 'path'); q.setAttribute('viewBox', '0 0 24 24'); q.setAttribute('aria-hidden', 'true'); t.setAttribute('d', SIM[k]); q.append(t); return q; };
  const ib = (k, t, f) => { const e = mk('button', { className: 'ib', title: t, onclick: f }, sim(k)); e.setAttribute('aria-label', t); return e; }; // yalnız simge
  const kb = (k, t, f) => mk('button', { className: 'kb', onclick: f }, sim(k), mk('span', { textContent: t })); // simge ve ad
  // geri alınamayan işler basılı tutunca olur
  const tut = (e, f) => { let z, id = null; const bit = v => { if (v.pointerId !== id) return; id = null; if (!z) return; clearTimeout(z); z = 0; e.classList.remove('tutuyor'); G().toast('Başa dönmek için basılı tut'); }; e.onclick = null; e.classList.add('uzun'); e.onpointerdown = v => { if (id !== null) return; id = v.pointerId; v.preventDefault(); e.classList.add('tutuyor'); z = setTimeout(() => { z = 0; e.classList.remove('tutuyor'); navigator.vibrate?.(15); f(); }, 700); }; e.onpointerup = e.onpointercancel = e.onpointerleave = e.onlostpointercapture = bit; return e; };
  const G = () => window.oyun, full = () => D.fullscreenElement || D.webkitFullscreenElement, can = !!(H.requestFullscreen || H.webkitRequestFullscreen), app = navigator.standalone || matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches;
  async function goFull() { try { if (!full()) await (H.requestFullscreen ? H.requestFullscreen({ navigationUI: 'hide' }) : H.webkitRequestFullscreen()); } catch { return; } try { await screen.orientation.lock('landscape'); } catch { } }
  const toggleFull = () => { if (full()) (D.exitFullscreen || D.webkitExitFullscreen).call(D); else if (can) goFull(); else start.showModal(); };

  /* ---------- kontrol ayarları ---------- */
  const EK = [['v', 'Arazi vitesi'], ['j', 'Ön kilit'], ['n', 'Orta kilit'], ['b', 'Arka kilit'], ['y', 'Çekiş'], ['o', 'Onar'], ['.', 'Diğer araç'], ['t', 'Ağır çekim'], ['u', 'Halatı sar'], ['i', 'Halatı bırak'], ['g', 'Saydam gövde']];
  const D0 = { tur: 0, mes: 78, teker: 220, egim: 28, olu: 3, egri: 1.4, enc: 100, hiz: 20, don: 20, ters: false, gazT: 0, frenT: 0, pmin: 15, pyol: 75, pegri: 1, pbas: 20, pbir: 20, tut: false, hbT: 0, boy: 100, say: 30, solak: false, titres: false, kam: 1, kamT: false, hbG: true, bar: 'k', ek: '', msay: 0, mboy: 43, sade: true, yer: {}, surum: 0 };
  const D0E = { say: 72, bar: 'kdbh', mboy: 48 };
  const oku = () => { const o = structuredClone(D0); try { const s = JSON.parse(localStorage.getItem('yaylan.dokunma') || '{}'); for (const k in o) if (typeof s[k] === typeof o[k] && s[k] !== null) o[k] = s[k]; if (s.say && o.surum < 2) { if (o.say === D0E.say) o.say = D0.say; if (o.bar === D0E.bar) o.bar = D0.bar; if (o.mboy === D0E.mboy) o.mboy = D0.mboy; } } catch { } o.surum = 2; return o; }; // eski fabrika değerleri yenisiyle değişir
  let A = oku(), yt; const yaz = () => { clearTimeout(yt); yt = setTimeout(() => { try { localStorage.setItem('yaylan.dokunma', JSON.stringify(A)); } catch { } }, 250); };

  /* ---------- üst çubuk ve menü ---------- */
  const ekBirak = () => ek.querySelectorAll('.on').forEach(e => e.end()), release = () => { ekBirak(); for (const e of [st, gas, brk, hb]) if (e.classList.contains('on')) e.end(); MOB.tw = MOB.ts = 0; if (A.hbT !== 1) MOB.hb = 0; };
  const menu = v => { MOB.menu = v ?? !MOB.menu; W.classList.toggle('menu', MOB.menu); MOB.bos = true; bosYaz(); release(); yerles(); if (MOB.menu) G()?.panel(); };
  const bosYaz = () => { W.classList.toggle('bos', MOB.bos); bBos.replaceChildren(...['Boşta', 'Viteste'].map((t, i) => mk('span', { textContent: t, className: MOB.bos === !i ? 'on' : '' }))); };
  const bBos = mk('button', { id: 'mbos', title: 'Boşta araç yerinde durur, gaz yalnızca motoru çalıştırır', onclick: () => { MOB.bos = !MOB.bos; bosYaz(); release(); G().toast(MOB.bos ? 'Araç duruyor, gaz yalnızca motoru çalıştırır' : 'Ayar yaparken sürebilirsin'); } });
  const bMenu = ib('menu', 'Menü', () => { if (MOB.duzen) return; if (G()?.editing) G().setEdit(false); else menu(true); }); bMenu.id = 'mmenu';
  const sonraki = () => { const e = $('cams').querySelector('.on + button:not([title^="L:"])') || $('cams').firstElementChild; e.click(); G().toast('Kamera: ' + e.textContent); };
  const BAR = [['k', 'Kamera', sonraki, 'kamera'], ['d', 'Düzelt', () => $('bReset').click(), 'duzelt'], ['b', 'Başa dön', () => $('bStart').click(), 'basa'], ['h', 'Halat', () => $('bRope').click(), 'halat']];
  const barB = BAR.map(([k, t, f, q]) => { const e = ib(q, t, () => { if (!MOB.duzen) f(); }); return k === 'b' ? tut(e, () => { if (!MOB.duzen) f(); }) : e; }), bar = mk('nav', { id: 'mbar' }, ...barB);
  // menü: ana sayfa (araç, parkur, hızlı işler, bölümler) ve bölüm sayfaları
  const git = t => { G().O.tab = t; G().panel(); G().save(); }, kapa = f => () => { menu(false); f(); };
  const baslik = mk('h2'), bGeri = ib('geri', 'Bütün ayarlar', () => git('oyun')), bKapat = ib('kapat', 'Oyuna dön', () => menu(false)), ust = mk('header', { id: 'must' }, bGeri, baslik); let eminT;
  const bSil = ib('sifir', 'Bu bölümü sıfırla', () => { if (bSil.classList.contains('emin')) { emin(false); G().resetTab(); } else { emin(true); eminT = setTimeout(() => emin(false), 3000); } }); const emin = v => { clearTimeout(eminT); bSil.classList.toggle('emin', v); bSil.replaceChildren(v ? 'Sıfırlansın mı?' : sim('sifir')); }; ust.append(bSil, bKapat);
  const tFull = kb('tam', 'Tam ekran', toggleFull), hizli = mk('div', { className: 'hizli' }, kb('duzelt', 'Düzelt', kapa(BAR[1][2])), tut(kb('basa', 'Başa dön'), kapa(BAR[2][2])), kb('onar', 'Onar', () => $('bFix').click()), kb('halat', 'Halat', kapa(BAR[3][2]))); if (!app) hizli.append(tFull);
  const kart = ([k, t]) => kb(k === 'fren' ? 'fren_' : k, t, () => git(k)), grup = (t, L) => [mk('h3', { textContent: t }), mk('div', { className: 'kartlar' }, ...L.map(kart))];
  const AD = { sus: 'Süspansiyon', lastik: 'Tekerlek', govde: 'Denge', motor: 'Motor', fren: 'Direksiyon ve fren', surus: 'Hız ve çekiş', gor: 'Görünüm', kayit: 'Kayıtlı ayarlar', dok: 'Kontroller', kam: 'Kamera', ses: 'Ses', dunya: 'Dünya ve grafik', halat: 'Halat ve vinç' }, al = (...L) => L.map(k => [k, AD[k]]);
  const ev = mk('div', { id: 'mev' }, hizli, ...grup('Araç', al('sus', 'lastik', 'motor', 'surus', 'govde', 'fren', 'gor', 'kayit')), ...grup('Oyun', al('dok', 'kam', 'ses', 'dunya', 'halat')), mk('div', { className: 'kartlar alt' }, kb('arkadas', 'Arkadaşla oyna', kapa(() => $('bNet').click())), kb('parkur', 'Parkur yap', kapa(() => $('bEdit').click())), kb('yardim', 'Yardım', kapa(() => start.showModal()))));
  const left = mk('div', { id: 'mleft' }), kay = mk('div', { id: 'mkay' }), sheet = mk('div', { id: 'sheet' }, ust, $('panel')); W.append(sheet, bBos); $('body').before(kay); kay.append(left, $('body')); W.append($('spd')); left.append($('top'), ev, $('drv'), $('trac'), $('cams')); $('tip').textContent = '';
  $('spdModes').before(mk('h3', { textContent: 'Hız' })); $('stModes').before(mk('h3', { textContent: 'Direksiyon bırakılınca' })); $('trac').before(mk('h3', { id: 'trh', textContent: 'Çekiş ve yükseklik' }));
  const fs = () => { tFull.lastChild.textContent = full() ? 'Küçült' : 'Tam ekran'; }; for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, fs);
  // ayar çubukları: yalnızca yana sürükleyince değişir. Dokunmak ve menüyü kaydırmak değeri bozmaz, değer parmağa atlamaz.
  { let c = null; const son = v => { if (!c || v.pointerId !== c.id) return; const q = c; c = null; if (q.on) { q.r.classList.remove('tut'); q.r.dispatchEvent(new Event('change', { bubbles: true })); } };
    W.addEventListener('pointerdown', v => {
      if (c || !v.isPrimary || v.button) return; const s = v.target.closest?.('.pr,.sl'), r = s?.querySelector('input[type=range]'); if (!r || r.disabled || v.target.closest('button,select,input')) return;
      const q = r.getBoundingClientRect(); if (Math.abs(v.clientY - q.top - q.height / 2) > q.height / 2 + 8 || v.clientX < q.left - 8 || v.clientX > q.right + 8) return; c = { id: v.pointerId, r, s, x: v.clientX, y: v.clientY, w: q.width - 22, on: false };
    });
    W.addEventListener('pointermove', v => {
      if (!c || v.pointerId !== c.id) return; const dx = v.clientX - c.x, dy = v.clientY - c.y;
      if (!c.on) { if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) { c = null; return; } if (Math.abs(dx) < 8) return; c.on = true; c.x = v.clientX; c.v = +c.r.value; c.r.classList.add('tut'); try { c.s.setPointerCapture(c.id); } catch { } return; }
      const r = c.r, e = r.value; r.value = c.v + dx / c.w * (r.max - r.min); if (r.value !== e) r.dispatchEvent(new Event('input', { bubbles: true }));
    });
    W.addEventListener('pointerup', son); W.addEventListener('pointercancel', son); }
  // bölüm sayfası: önce en çok kullanılanlar, kalanı katlı. Açık bölümler ve kaydırma yeri hatırlanır.
  const TEMEL = { sus: 'k cb cr lift arb psi', lastik: 'R W mu', govde: 'mass cargo comY track', motor: 'tq rpmMax lim turbo autoG shT', fren: 'steerMax steerV brake bias abs' }, acik = {}, yerK = {}; let sonT;
  const kat = (t, ad, L, ac) => { const k = t + ad, e = mk('details', { open: acik[k] ?? ac }, mk('summary', { textContent: ad }), ...L); e.addEventListener('toggle', () => { acik[k] = e.open; }); return e; };
  function katla(t) {
    const B = $('body'), L = [...B.children]; if (TEMEL[t]) { const T = new Set(TEMEL[t].split(' ')), R = L.filter(e => e.dataset.k && !T.has(e.dataset.k) && e.dataset.k !== 'autoH'); if (R.length) B.append(kat(t, 'Gelişmiş ayarlar', R, false)); }
    else if (t === 'dok' || t === 'ses' || t === 'dunya') { let g = null, ilk = true; for (const e of L) { if (e.tagName === 'H3') { g = kat(t, e.textContent, [], ilk); ilk = false; e.replaceWith(g); } else if (g) g.append(e); } }
  }
  kay.addEventListener('scroll', () => { if (sonT) yerK[sonT] = kay.scrollTop; }, { passive: true });
  MOB.tab = t => { emin(false); sheet.dataset.tab = t; const evde = t === 'oyun', y = yerK[t] || 0; sonT = null; baslik.textContent = evde ? 'Yaylan' : AD[t] || t; bGeri.hidden = evde; bSil.hidden = evde || t === 'surus' || t === 'kayit'; katla(t); kay.scrollTop = y; sonT = t; yerK[t] = y; };
  // ayarın adına dokununca açıklaması altında açılır
  kay.addEventListener('click', v => { const e = v.target.closest('.pr>span')?.parentNode; if (e?.dataset.d) e.classList.toggle('ac'); });
  // menü ekranın bir bölümünü kaplar, araba kalan boşluğun ortasına kayar
  MOB.off = () => { if (!MOB.menu) return null; const r = sheet.getBoundingClientRect(); return [r.width / 2, innerHeight * 0.04]; };

  /* ---------- düğme ve pedallar ---------- */
  const yolla = (t, k) => dispatchEvent(new KeyboardEvent(t, { key: k })), key = k => { yolla('keydown', k); yolla('keyup', k); };
  const knob = mk('u'), st = mk('div', { id: 'mst', className: 'pad' }, mk('i', { textContent: '◀' }), knob, mk('i', { textContent: '▶' })), ped = (id, t, k) => { const e = mk('div', { id, className: 'pad ped' }, mk('u'), sim(k), ...(k === 'el' ? [] : [mk('span', { textContent: t })])); e.setAttribute('role', 'button'); e.setAttribute('aria-label', t); return e; }, gas = ped('mgas', 'Gaz', 'gaz'), brk = ped('mbrk', 'Fren', 'fren'), hb = ped('mhb', 'El freni', 'el'), gears = mk('div', { id: 'mvit' }, ib('arti', 'Vites büyüt', () => key('e')), ib('eksi', 'Vites küçült', () => key('q'))), ek = mk('div', { id: 'mek' }), pads = mk('div', { id: 'pads' }, st, ek, hb, gears, brk, gas, bMenu, bar), kurtar = mk('button', { id: 'mkur', hidden: true, onclick: () => $('bReset').click() }, sim('duzelt'), 'Aracı düzelt');
  st.setAttribute('aria-label', 'Direksiyon'); W.append(pads, kurtar); const PARCA = [st, ek, hb, gears, brk, gas, bMenu, bar]; let gen = 58; new ResizeObserver(() => { gen = Math.max(20, (st.clientWidth - knob.offsetWidth) / 2 - 6); }).observe(st);
  const hold = (e, start, move, end) => { let id = null; e.onpointerdown = v => { if (id !== null) return; v.preventDefault(); id = v.pointerId; try { e.setPointerCapture(id); } catch { } e.classList.add('on'); if (A.titres) navigator.vibrate?.(8); start?.(v); move(v); }; e.onpointermove = v => { if (v.pointerId === id) move(v); }; e.end = kalk => { id = null; e.classList.remove('on'); end(kalk === true); }; e.onpointerup = v => { if (v.pointerId === id) e.end(true); }; e.onpointercancel = e.onlostpointercapture = v => { if (v.pointerId === id) e.end(); }; };
  let x0 = 0, a0 = 0, topla = 0, dokun = false, d = 0, son = 0; const aci = v => { const r = st.getBoundingClientRect(); return Math.atan2(v.clientY - r.top - r.height / 2, v.clientX - r.left - r.width / 2) * 57.2958; };
  hold(st, v => {
    x0 = v.clientX; a0 = aci(v); topla = 0; const t = performance.now(); if (t - son < 300) { MOB.cur = 0; } son = t; MOB.base = kalir() ? MOB.cur : 0; dokun = A.tur !== 3; if (A.tur === 3) { sifir = ham; G().toast('Eğim ortalandı'); }
  }, v => {
    if (A.tur === 0) d = (v.clientX - x0) / A.mes; else if (A.tur === 1) { const r = st.getBoundingClientRect(); d = v.clientX < r.left + r.width / 2 ? -1 : 1; } else if (A.tur === 2) { const a = aci(v); let q = a - a0; if (q > 180) q -= 360; if (q < -180) q += 360; topla += q; a0 = a; d = topla / A.teker; }
  }, () => { dokun = false; d = 0; });
  const kalir = () => { const s = G()?.O.st; return s === 'kademeli' || s === 'kalici'; };
  // pedal: parmağın yüksekliği, sürükleme mesafesi ya da tam basan düğme
  const pedal = (e, k, tur) => { let y0 = 0; hold(e, v => { y0 = v.clientY; if (k === 'ts') MOB.tw = 0; }, v => { const r = e.getBoundingClientRect(), t = A[tur], p = t === 2 ? 1 : cl((t ? y0 - v.clientY : r.bottom - v.clientY) / (r.height * A.pyol / 100), 0, 1); MOB[k] = t === 2 ? 1 : A.pmin / 100 + (1 - A.pmin / 100) * p ** A.pegri; }, kalk => { if (!(kalk && k === 'tw' && A.tut && !MOB.menu)) MOB[k] = 0; }); };
  MOB.tw = MOB.ts = 0; pedal(gas, 'tw', 'gazT'); pedal(brk, 'ts', 'frenT');
  hold(hb, v => { if (A.hbT === 1) MOB.hb = MOB.hb ? 0 : 1; }, v => { if (A.hbT === 0) MOB.hb = 1; else if (A.hbT === 2) { const r = hb.getBoundingClientRect(); MOB.hb = cl((r.bottom - v.clientY) / (r.height * 0.8), 0.1, 1); } }, () => { if (A.hbT !== 1) MOB.hb = 0; });
  const birak = () => release(); addEventListener('blur', birak); D.addEventListener('visibilitychange', birak);

  /* ---------- telefonu eğerek dönme ---------- */
  let ham = 0, sifir = 0, dinle = false, geldi = false;
  const egil = e => { if (e.beta === null) return; const B = e.beta / 57.2958, C = e.gamma / 57.2958, q = (screen.orientation?.angle ?? window.orientation ?? 0) / 57.2958; ham = -Math.asin(cl(-Math.cos(B) * Math.sin(C) * Math.cos(q) - Math.sin(B) * Math.sin(q), -1, 1)) * 57.2958; if (!geldi) { geldi = true; sifir = ham; } };
  const egimYok = m => { removeEventListener('deviceorientation', egil); dinle = geldi = false; A.tur = 0; uygula(); yaz(); if (dokAcik()) G().panel(); G()?.toast(m); };
  async function egimAc() { if (dinle) return; try { const E = window.DeviceOrientationEvent; if (!E) throw 0; if (E.requestPermission && await E.requestPermission() !== 'granted') throw 0; addEventListener('deviceorientation', egil); dinle = true; setTimeout(() => { if (!geldi && A.tur === 3) egimYok('Bu cihazdan eğim bilgisi gelmiyor, kaydırmaya dönüldü'); }, 2000); } catch { egimYok('Eğim algılayıcısına izin verilmedi, kaydırmaya dönüldü'); } }
  const dokAcik = () => G()?.O.tab === 'dok' && MOB.menu;

  /* ---------- her kare ---------- */
  const yurut = (x, t, h, dt) => h >= 20 ? t : x + cl(t - x, -h * dt, h * dt);
  MOB.step = (dt, O, max) => {
    let q = A.tur === 3 ? (dinle ? (ham - sifir) / A.egim : 0) : d; const akt = dokun || A.tur === 3, o = A.tur === 1 ? 0 : A.olu / 100; q = cl(q, -1, 1); q = Math.sign(q) * (Math.max(0, Math.abs(q) - o) / (1 - o)) ** A.egri * (A.ters ? -1 : 1) * A.enc / 100;
    let hedef = kalir() && !akt ? MOB.cur : cl((kalir() && A.tur !== 3 ? MOB.base : 0) - q, -1, 1); if (O.st === 'kademeli') { const k = O.step / max; hedef = cl(Math.round(hedef / k) * k, -1, 1); }
    MOB.cur = yurut(MOB.cur, hedef, akt ? A.hiz : A.don, dt); MOB.w = yurut(MOB.w, MOB.tw, MOB.tw > MOB.w ? A.pbas : A.pbir, dt); MOB.s = yurut(MOB.s, MOB.ts, MOB.ts > MOB.s ? A.pbas : A.pbir, dt); return MOB.cur;
  };
  MOB.draw = (s, auto) => { knob.style.transform = A.tur === 2 ? `rotate(${-s * A.teker}deg)` : `translateX(${-s * gen}px)`; gears.hidden = auto; durum(); gas.firstChild.style.height = MOB.w * 100 + '%'; brk.firstChild.style.height = MOB.s * 100 + '%'; hb.firstChild.style.height = MOB.hb * 100 + '%'; };
  // sürerken simgeler söner, durunca sayaç kaybolur, devrilince düzeltme düğmesi çıkar
  let hT = 0, dT = 0, kT = 0, ed = false; const sinif = (n, v) => { if (W.classList.contains(n) !== v) W.classList.toggle(n, v); };
  function durum() {
    const c = G()?.car, t = performance.now(); if (!c) return; const u = Math.hypot(c.v[0], c.v[2]), y = c.dir([0, 1, 0])[1]; if (u > 0.6) { hT ||= t; dT = 0; } else { dT ||= t; hT = 0; }
    if (ed !== G().editing) { ed = G().editing; bMenu.replaceChildren(sim(ed ? 'kapat' : 'menu')); bMenu.title = ed ? 'Sürmeye dön' : 'Menü'; bMenu.setAttribute('aria-label', bMenu.title); }
    sinif('suruyor', A.sade && hT > 0 && t - hT > 3000); sinif('duruyor', A.sade && dT > 0 && t - dT > 3000 && !MOB.w); if (y < 0.4 && u < 2) kT ||= t; else kT = 0; const k = !(kT && t - kT > 900) || MOB.menu || MOB.duzen || G().editing; if (kurtar.hidden !== k) kurtar.hidden = k;
  }
  // menüde boşta: araç frende, motor gaza serbestçe uyar
  MOB.ctl = v => {
    if (!MOB.menu || !MOB.bos) return; const P = v.P, w = MOB.w, h = 850 + w * (Math.min(P.lim ? P.cutRPM : P.rpmMax, P.rpmMax) * 1.03 - 850); // yüksüz motor yarım gazda da sınıra dayanır, pedalı devre bağla
    v.in = { ...v.in, thr: w ? cl((h - v.rpm) / 450 + 0.1 * w, 0, 1) : 0, brk: 1, hb: 1 }; v.free = true;
  };

  /* ---------- görünüm ve yerleşim ---------- */
  function uygula() {
    MOB.kam = A.kam; MOB.kamT = A.kamT ? -1 : 1; const s = W.style; s.setProperty('--k', A.boy / 100); s.setProperty('--say', A.say / 100); s.setProperty('--ma', 1 - A.msay / 100); s.setProperty('--mb', A.mboy); st.dataset.tur = A.tur; W.classList.toggle('solak', A.solak); hb.hidden = !A.hbG; BAR.forEach(([k], i) => barB[i].hidden = !A.bar.includes(k));
    ekBirak(); ek.replaceChildren(...EK.filter(([k]) => A.ek.includes(k)).map(([k, t]) => { const e = b(t); hold(e, () => yolla('keydown', k), () => { }, () => yolla('keyup', k)); return e; })); ek.hidden = !ek.children.length; if (A.tur === 3 && !window.DeviceOrientationEvent?.requestPermission) egimAc(); yerles();
  }
  function yerles() { const Y = MOB.menu ? {} : A.yer.yatay || {}; for (const e of PARCA) { const p = Y[e.id], s = e.style; e.classList.toggle('ozel', !!p); s.left = p ? cl(p[0], 0.03, 0.97) * 100 + '%' : ''; s.top = p ? cl(p[1], 0.05, 0.96) * 100 + '%' : ''; s.setProperty('--s', p ? p[2] : 1); if (p && e.offsetWidth) { const c = getComputedStyle(pads), x = e.offsetWidth / 2, y = e.offsetHeight / 2, f = parseFloat; s.left = cl(p[0] * innerWidth, f(c.paddingLeft) + x, innerWidth - f(c.paddingRight) - x) + 'px'; s.top = cl(p[1] * innerHeight, 10 + y, innerHeight - f(c.paddingBottom) - y) + 'px'; } } }
  addEventListener('resize', yerles);
  // yerleri düzenle: her parça sürüklenir, seçili olan büyür ve küçülür
  let sec = null, tasi = null; const secili = e => { sec?.classList.remove('secili'); sec = e; e?.classList.add('secili'); };
  let oz = false; // hiçbir şey taşınmadıysa yerler sabitlenmez, ekrana göre kendi ayarlanır
  const boyut = k => { if (!sec) return G().toast('Önce bir düğmeye dokun'); const p = A.yer.yatay[sec.id]; oz = true; p[2] = cl(+(p[2] * k).toFixed(3), 0.5, 2.2); yerles(); yaz(); };
  const duzBar = mk('div', { id: 'mduz' }, mk('span', { textContent: 'Sürükleyip yerleştir' }), b('Küçült', () => boyut(1 / 1.12)), b('Büyüt', () => boyut(1.12)), b('İlk yerleri', () => { delete A.yer.yatay; oz = false; yerles(); topYer(); yaz(); }), mk('button', { className: 'on', textContent: 'Bitti', onclick: () => duzenle(false) })); W.append(duzBar);
  function topYer() { const Y = A.yer.yatay ||= {}, R = PARCA.filter(e => e.offsetWidth && !Y[e.id]).map(e => [e.id, e.getBoundingClientRect()]); for (const [i, r] of R) Y[i] = [(r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight, 1]; yerles(); }
  function duzenle(v) { if (v) menu(false); W.classList.toggle('duzen', v); MOB.duzen = v; secili(null); release(); if (v) { oz = !!A.yer.yatay; topYer(); } else { if (!oz) delete A.yer.yatay; yaz(); menu(true); } }
  addEventListener('resize', () => { if (MOB.dik) return; if (MOB.duzen) topYer(); yerles(); });
  // oyun yan tutuşa göre: telefon dikken durur ve çevirmeyi ister
  const cevir = mk('div', { id: 'mcevir', hidden: true }, sim('cevir'), mk('h2', { textContent: 'Telefonu yan çevir' }), mk('p', { textContent: 'Oyun yan tutuşa göre tasarlandı. Ekran dönmüyorsa telefonun ayarlarından ekran döndürme kilidini kapat.' })); cevir.setAttribute('role', 'alert'); if (can) cevir.append(b('Benim için çevir', goFull)); W.append(cevir);
  const yatikMi = matchMedia('(orientation:portrait)'), yonBak = () => { const v = yatikMi.matches; if (MOB.dik === v) return; MOB.dik = v; cevir.hidden = !v; if (v) { release(); G()?.keys.clear(); if (start?.open) start.close(); } else { yerles(); if (ilk) { ilk = false; MOB.open(); } } }; let ilk = false; yatikMi.addEventListener('change', yonBak);
  pads.addEventListener('pointerdown', v => { if (!MOB.duzen) return; const e = PARCA.find(q => q.contains(v.target)); if (!e) return; v.stopPropagation(); v.preventDefault(); secili(e); const p = A.yer.yatay[e.id]; tasi = { id: v.pointerId, p, x: v.clientX - p[0] * innerWidth, y: v.clientY - p[1] * innerHeight }; }, true);
  addEventListener('pointermove', v => { if (!tasi || v.pointerId !== tasi.id) return; oz = true; tasi.p[0] = cl((v.clientX - tasi.x) / innerWidth, 0.03, 0.97); tasi.p[1] = cl((v.clientY - tasi.y) / innerHeight, 0.05, 0.96); yerles(); }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, v => { if (tasi?.id === v.pointerId) { tasi = null; yaz(); } });

  /* ---------- Kontroller sekmesi ---------- */
  MOB.reset = () => { A = structuredClone(D0); MOB.cur = MOB.hb = 0; uygula(); yaz(); };
  MOB.panel = (el, btn, row, car, changed) => {
    const h = t => el('h3', { textContent: t }), yenile = () => setTimeout(() => G().panel()), R = (k, n, ...r) => row([k, n, ...r], () => A[k], v => { A[k] = v; if (k === 'solak') for (const Y of Object.values(A.yer)) for (const p of Object.values(Y)) p[0] = 1 - p[0]; if (k === 'hbT') MOB.hb = 0; uygula(); yaz(); if (k === 'tur' && v === 3) egimAc(); if (['tur', 'gazT', 'frenT'].includes(k)) yenile(); });
    const sec = (k, L) => el('div', { className: 'row' }, ...L.map(([q, t]) => btn(t, A[k].includes(q), () => { A[k] = A[k].includes(q) ? A[k].replace(q, '') : A[k] + q; uygula(); yaz(); yenile(); }))), t = A.tur;
    return [h('Direksiyon'), R('tur', 'Dönme şekli', 'sel', ['Kaydırma', 'Oklar', 'Direksiyon', 'Telefonu eğ'], 'Eğme açıkken direksiyon alanına dokununca o anki duruş orta kabul edilir.'),
      ...(t === 0 ? [R('mes', 'Tam kırma mesafesi', 30, 200, 2, 'px', 'Küçük değer daha hassas: az kaydırınca çok döner.')] : t === 2 ? [R('teker', 'Tam kırma turu', 60, 540, 10, '°', 'Direksiyonu kaç derece çevirince tekerler sonuna kadar kırılsın.')] : t === 3 ? [R('egim', 'Tam kırma eğimi', 8, 60, 1, '°', 'Telefonu kaç derece yatırınca tekerler sonuna kadar kırılsın.')] : []),
      ...(t === 1 ? [] : [R('olu', 'Ölü bölge', 0, 30, 1, '%', 'Ortadaki bu kadarlık hareket sayılmaz.'), R('egri', 'Orta yumuşaklığı', 0.6, 3, 0.1, '', '1 düz orantı. Büyüdükçe ortada ince, uçlarda hızlı döner.')]),
      R('enc', 'En çok dönüş', 20, 100, 5, '%', 'Tekerin kırılabileceği açının ne kadarı kullanılsın.'), R('hiz', 'Kırma hızı', 1, 20, 0.5, '', '20 anında uygular. Küçük değer direksiyonu yavaş döndürür.'), R('don', 'Toplama hızı', 0.5, 20, 0.5, '', 'Bırakınca ortaya dönme hızı. 20 anında toplar.'), R('ters', 'Ters çevir', 'sw', null, 'Sağ ile solu değiştirir.'),
      el('p', { className: 'not', textContent: 'Bırakınca toplasın mı, yerinde mi kalsın: Sürüş sekmesinden seçilir. Yerinde kalıyorsa iki kez dokunmak ortalar.' }),
      h('Gaz ve fren'), R('gazT', 'Gaz', 'sel', ['Kademeli', 'Sürükle', 'Düğme'], 'Kademeli: pedalın neresine bastığın önemli. Sürükle: parmağını yukarı çektikçe artar. Düğme: hep tam basar.'), R('frenT', 'Fren', 'sel', ['Kademeli', 'Sürükle', 'Düğme'], 'Gazla aynı seçenekler.'),
      ...(A.gazT === 2 && A.frenT === 2 ? [] : [R('pmin', 'İlk dokunuş', 0, 60, 1, '%', 'Pedala en alttan dokununca verilen güç.'), R('pyol', 'Pedal yolu', 30, 100, 5, '%', 'Pedalın ne kadarında tam güce ulaşılsın.'), R('pegri', 'Pedal eğrisi', 0.4, 3, 0.1, '', '1 düz orantı. Büyüdükçe başta hafif, sonda sert.')]),
      R('pbas', 'Basma hızı', 0.5, 20, 0.5, '', '20 anında uygular. Küçük değer gazı yavaş yavaş verir.'), R('pbir', 'Bırakma hızı', 0.5, 20, 0.5, '', '20 anında keser.'), R('tut', 'Gaz kilitlensin', 'sw', null, 'Parmağını çekince gaz o seviyede kalır, frene basınca bırakır.'),
      h('El freni ve vites'), R('hbT', 'El freni', 'sel', ['Basılı tut', 'Aç / kapat', 'Kademeli'], 'Kademelide düğmenin üst kısmı daha çok çeker.'), row(['autoG', 'Vites', 'sel', ['Elle', 'Otomatik'], 'Ellede Vites + ve − düğmeleri çıkar.'], () => car.P.autoG, v => { car.P.autoG = !!v; if (v && car.gear < 1) car.gear = 1; changed('autoG'); }),
      h('Düğmelerin yeri ve boyu'), el('div', { className: 'row' }, btn('Yerlerini düzenle', false, () => duzenle(true))), R('boy', 'Boyut', 60, 160, 5, '%', 'Bütün düğmeler. Tek tek büyütmek için Yerlerini düzenle.'), R('say', 'Koyuluk', 10, 100, 5, '%', 'Küçük değerde düğmeler saydamlaşır.'), R('solak', 'Sağ sol yer değişsin', 'sw', null, 'Direksiyon sağa, pedallar sola geçer.'), ...(navigator.vibrate ? [R('titres', 'Dokununca titret', 'sw', null, '')] : []),
      h('Ekrandaki düğmeler'), sec('bar', BAR), el('div', { className: 'row', style: 'margin:4px 0' }, btn('El freni', A.hbG, () => { A.hbG = !A.hbG; MOB.hb = 0; uygula(); yaz(); yenile(); })), sec('ek', EK),
      h('Kamera ve menü'), R('sade', 'Sürerken sadeleş', 'sw', null, 'Sürerken menü ve kısayol simgeleri soluklaşır, araç durunca hız göstergesi kaybolur.'), R('kam', 'Kamera hassasiyeti', 0.2, 3, 0.1, '×', 'Parmakla döndürme hızı.'), R('kamT', 'Yukarı aşağı ters', 'sw', null, ''), R('mboy', 'Menü boyutu', 35, 70, 1, '%', 'Menünün ekranda kapladığı yer.'), R('msay', 'Menü saydamlığı', 0, 80, 5, '%', 'Arkasındaki görüntü ne kadar görünsün.')];
  };
  D.addEventListener('contextmenu', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); }); D.addEventListener('gesturestart', e => e.preventDefault());

  /* ---------- açılış ---------- */
  const go = mk('button', { className: 'on', textContent: can && !app ? 'Tam ekran oyna' : 'Oyna', onclick: () => { start.close(); if (A.tur === 3) egimAc(); if (can && !app) goFull(); } });
  const start = mk('dialog', { id: 'mstart' }, mk('h2', { textContent: 'Yaylan' }), mk('p', { textContent: 'Solda direksiyon, sağda el freni, fren ve gaz var. Pedalın ne kadar üstüne basarsan o kadar güç verir. Boş alanda sürüklersen kamera döner, iki parmakla yakınlaşır.' }), mk('p', { textContent: 'Araç, parkur ve bütün ayarlar soldaki menü simgesinde.' }));
  if (!can && !app) start.append(mk('p', { className: 'ipucu', textContent: 'Bu tarayıcı sayfayı tam ekran yapamıyor. Safari’de Paylaş düğmesine basıp Ana Ekrana Ekle’yi seç. Oyunu oradan açınca tam ekran çalışır.' }));
  start.append(mk('div', { className: 'row' }, go)); if (can && !app) start.lastChild.append(b('Böyle oyna', () => { start.close(); if (A.tur === 3) egimAc(); })); W.append(start);
  MOB.open = () => { if (yatikMi.matches) { ilk = true; return yonBak(); } if (!$('net').open) start.showModal(); }; $('bHelp').addEventListener('click', () => { $('help').close(); start.showModal(); }); uygula();
yonBak();
})();
