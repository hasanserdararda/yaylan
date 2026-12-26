// Telefon ve tablet: dokunmatik sürüş, ayarlanabilir kontroller, tam ekran, arabayı gösteren yan menü. Denemek için adrese ?mobil=1 ekle.
(() => {
  const on = /[?&]mobil=1/.test(location.search) || (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches);
  const $ = id => document.getElementById(id), D = document, H = D.documentElement, W = D.body, cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const MOB = window.MOB = { on, w: 0, s: 0, hb: 0, cur: 0, kam: 1, menu: false, bos: true, tabs: [['oyun', 'Oyun'], ['surus', 'Sürüş'], ['dok', 'Kontroller']] }; if (!on) return;
  W.classList.add('mob'); Object.assign(QUAL.oto, { pr: 1.25, sh: 1024, grass: 0.45 }); // telefonda hafif başla
  const mk = (tag, o = {}, ...k) => { const e = Object.assign(D.createElement(tag), o); e.append(...k); return e; }, b = (t, f) => mk('button', { textContent: t, onclick: f });
  const G = () => window.oyun, full = () => D.fullscreenElement || D.webkitFullscreenElement, can = !!(H.requestFullscreen || H.webkitRequestFullscreen), app = navigator.standalone || matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches;
  async function goFull() { try { if (!full()) await (H.requestFullscreen ? H.requestFullscreen({ navigationUI: 'hide' }) : H.webkitRequestFullscreen()); } catch { return; } try { await screen.orientation.lock('landscape'); } catch { } }
  const toggleFull = () => { if (full()) (D.exitFullscreen || D.webkitExitFullscreen).call(D); else if (can) goFull(); else start.showModal(); };

  /* ---------- kontrol ayarları ---------- */
  const EK = [['v', 'Arazi vitesi'], ['j', 'Ön kilit'], ['n', 'Orta kilit'], ['b', 'Arka kilit'], ['y', 'Çekiş'], ['o', 'Onar'], ['.', 'Diğer araç'], ['t', 'Ağır çekim'], ['u', 'Halatı sar'], ['i', 'Halatı bırak'], ['g', 'Saydam gövde']];
  const D0 = { tur: 0, mes: 78, teker: 220, egim: 28, olu: 3, egri: 1.4, enc: 100, hiz: 20, don: 20, ters: false, gazT: 0, frenT: 0, pmin: 15, pyol: 75, pegri: 1, pbas: 20, pbir: 20, tut: false, hbT: 0, boy: 100, say: 72, solak: false, titres: false, kam: 1, kamT: false, hbG: true, bar: 'kdbh', ek: '', msay: 0, mboy: 48, yer: {} };
  const oku = () => { const o = structuredClone(D0); try { const s = JSON.parse(localStorage.getItem('yaylan.dokunma') || '{}'); for (const k in o) if (typeof s[k] === typeof o[k] && s[k] !== null) o[k] = s[k]; } catch { } return o; };
  let A = oku(), yt; const yaz = () => { clearTimeout(yt); yt = setTimeout(() => { try { localStorage.setItem('yaylan.dokunma', JSON.stringify(A)); } catch { } }, 250); };

  /* ---------- üst çubuk ve menü ---------- */
  const release = () => { for (const e of [st, gas, brk, hb]) if (e.classList.contains('on')) e.end(); MOB.tw = MOB.ts = 0; if (A.hbT !== 1) MOB.hb = 0; };
  const menu = v => { MOB.menu = v ?? !MOB.menu; W.classList.toggle('menu', MOB.menu); bMenu.textContent = MOB.menu ? 'Oyuna dön' : 'Menü'; MOB.bos = true; bosYaz(); release(); yerles(); if (MOB.menu) G()?.panel(); };
  const bosYaz = () => { bBos.textContent = MOB.bos ? 'Boşta' : 'Viteste'; bBos.className = MOB.bos ? '' : 'on'; bBos.title = 'Boşta araç yerinde durur, gaz yalnızca motoru çalıştırır'; };
  const bMenu = b('Menü', () => { if (G()?.editing) G().setEdit(false); else menu(); }), bFull = b('Tam ekran', toggleFull), bBos = b('Boşta', () => { MOB.bos = !MOB.bos; bosYaz(); G().toast(MOB.bos ? 'Boşta: gaz yalnızca motoru çalıştırır' : 'Viteste: menü açıkken sürebilirsin'); }); bBos.id = 'mbos';
  const BAR = [['k', 'Kamera', () => $('cams').querySelector('.on + button:not([title^="L:"])') ? $('cams').querySelector('.on + button').click() : $('cams').firstElementChild.click()], ['d', 'Düzelt', () => $('bReset').click()], ['b', 'Başa dön', () => $('bStart').click()], ['h', 'Halat', () => $('bRope').click()]], barB = BAR.map(([k, t, f]) => b(t, f));
  const bar = mk('nav', { id: 'mbar' }, bMenu, bBos, ...barB); barB.forEach(e => e.classList.add('surerken')); if (!app) bar.append(bFull);
  const left = mk('div', { id: 'mleft' }), kay = mk('div', { id: 'mkay' }), sheet = mk('div', { id: 'sheet' }, $('panel')); W.append(sheet, bar); $('body').before(kay); kay.append(left, $('body')); W.append($('spd')); left.append($('top'), $('drv'), $('trac'), $('cams')); $('tip').textContent = '';
  for (const id of ['bEdit', 'bNet', 'bHelp']) $(id).addEventListener('click', () => menu(false));
  const fs = () => { bFull.textContent = full() ? 'Küçült' : 'Tam ekran'; }; for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, fs);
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
  let sonT; MOB.tab = t => { sheet.dataset.tab = t; if (t !== sonT) { sonT = t; kay.scrollTop = 0; $('tip').textContent = ''; } const e = $('tabs').querySelector('.on'); if (e) $('tabs').scrollLeft = e.offsetLeft - $('tabs').clientWidth / 2 + e.offsetWidth / 2; };
  // menü ekranın bir bölümünü kaplar, araba kalan boşluğun ortasına kayar
  MOB.off = () => { if (!MOB.menu) return null; const r = sheet.getBoundingClientRect(); return innerWidth > innerHeight ? [r.width / 2, innerHeight * 0.1] : [0, r.height / 2 - innerHeight * 0.02]; };

  /* ---------- düğme ve pedallar ---------- */
  const yolla = (t, k) => dispatchEvent(new KeyboardEvent(t, { key: k })), key = k => { yolla('keydown', k); yolla('keyup', k); };
  const knob = mk('u'), st = mk('div', { id: 'mst', className: 'pad' }, mk('i', { textContent: '◀' }), knob, mk('i', { textContent: '▶' })), ped = (id, t) => mk('div', { id, className: 'pad ped' }, mk('u'), mk('span', { textContent: t })), gas = ped('mgas', 'Gaz'), brk = ped('mbrk', 'Fren'), hb = ped('mhb', 'El freni'), gears = mk('div', { id: 'mvit' }, b('Vites +', () => key('e')), b('Vites −', () => key('q'))), ek = mk('div', { id: 'mek' }), pads = mk('div', { id: 'pads' }, st, ek, hb, gears, brk, gas);
  st.setAttribute('aria-label', 'Direksiyon'); W.append(pads); const PARCA = [st, ek, hb, gears, brk, gas];
  const hold = (e, start, move, end) => { let id = null; e.onpointerdown = v => { if (id !== null) return; v.preventDefault(); id = v.pointerId; try { e.setPointerCapture(id); } catch { } e.classList.add('on'); if (A.titres) navigator.vibrate?.(8); start?.(v); move(v); }; e.onpointermove = v => { if (v.pointerId === id) move(v); }; e.end = () => { id = null; e.classList.remove('on'); end(); }; e.onpointerup = e.onpointercancel = e.onlostpointercapture = v => { if (v.pointerId === id) e.end(); }; };
  let x0 = 0, a0 = 0, topla = 0, dokun = false, d = 0, son = 0; const aci = v => { const r = st.getBoundingClientRect(); return Math.atan2(v.clientY - r.top - r.height / 2, v.clientX - r.left - r.width / 2) * 57.2958; };
  hold(st, v => {
    x0 = v.clientX; a0 = aci(v); topla = 0; const t = performance.now(); if (t - son < 300) { MOB.cur = 0; } son = t; MOB.base = kalir() ? MOB.cur : 0; dokun = A.tur !== 3; if (A.tur === 3) { sifir = ham; G().toast('Eğim ortalandı'); }
  }, v => {
    if (A.tur === 0) d = (v.clientX - x0) / A.mes; else if (A.tur === 1) { const r = st.getBoundingClientRect(); d = v.clientX < r.left + r.width / 2 ? -1 : 1; } else if (A.tur === 2) { const a = aci(v); let q = a - a0; if (q > 180) q -= 360; if (q < -180) q += 360; topla += q; a0 = a; d = topla / A.teker; }
  }, () => { dokun = false; d = 0; });
  const kalir = () => { const s = G()?.O.st; return s === 'kademeli' || s === 'kalici'; };
  // pedal: parmağın yüksekliği, sürükleme mesafesi ya da tam basan düğme
  const pedal = (e, k, tur) => { let y0 = 0; hold(e, v => { y0 = v.clientY; if (k === 'ts') MOB.tw = 0; }, v => { const r = e.getBoundingClientRect(), t = A[tur], p = t === 2 ? 1 : cl((t ? y0 - v.clientY : r.bottom - v.clientY) / (r.height * A.pyol / 100), 0, 1); MOB[k] = t === 2 ? 1 : A.pmin / 100 + (1 - A.pmin / 100) * p ** A.pegri; }, () => { if (!(k === 'tw' && A.tut && !MOB.menu)) MOB[k] = 0; }); };
  MOB.tw = MOB.ts = 0; pedal(gas, 'tw', 'gazT'); pedal(brk, 'ts', 'frenT');
  hold(hb, v => { if (A.hbT === 1) MOB.hb = MOB.hb ? 0 : 1; }, v => { if (A.hbT === 0) MOB.hb = 1; else if (A.hbT === 2) { const r = hb.getBoundingClientRect(); MOB.hb = cl((r.bottom - v.clientY) / (r.height * 0.8), 0.1, 1); } }, () => { if (A.hbT !== 1) MOB.hb = 0; });
  const birak = () => release(); addEventListener('blur', birak); D.addEventListener('visibilitychange', birak);

  /* ---------- telefonu eğerek dönme ---------- */
  let ham = 0, sifir = 0, dinle = false, geldi = false;
  const egil = e => { if (e.beta === null) return; const B = e.beta / 57.2958, C = e.gamma / 57.2958, q = (screen.orientation?.angle ?? window.orientation ?? 0) / 57.2958; ham = -Math.asin(cl(-Math.cos(B) * Math.sin(C) * Math.cos(q) - Math.sin(B) * Math.sin(q), -1, 1)) * 57.2958; if (!geldi) { geldi = true; sifir = ham; } };
  async function egimAc() { if (dinle) return; try { const E = window.DeviceOrientationEvent; if (!E) throw 0; if (E.requestPermission && await E.requestPermission() !== 'granted') throw 0; addEventListener('deviceorientation', egil); dinle = true; setTimeout(() => { if (!geldi) G()?.toast('Bu cihazdan eğim bilgisi gelmiyor'); }, 2000); } catch { A.tur = 0; uygula(); if (dokAcik()) G().panel(); G()?.toast('Eğim algılayıcısına izin verilmedi, kaydırmaya dönüldü'); } }
  const dokAcik = () => G()?.O.tab === 'dok' && MOB.menu;

  /* ---------- her kare ---------- */
  const yurut = (x, t, h, dt) => h >= 20 ? t : x + cl(t - x, -h * dt, h * dt);
  MOB.step = (dt, O, max) => {
    let q = A.tur === 3 ? (dinle ? (ham - sifir) / A.egim : 0) : d; const akt = dokun || A.tur === 3, o = A.tur === 1 ? 0 : A.olu / 100; q = cl(q, -1, 1); q = Math.sign(q) * (Math.max(0, Math.abs(q) - o) / (1 - o)) ** A.egri * (A.ters ? -1 : 1) * A.enc / 100;
    let hedef = kalir() && !akt ? MOB.cur : cl((kalir() && A.tur !== 3 ? MOB.base : 0) - q, -1, 1); if (O.st === 'kademeli') { const k = O.step / max; hedef = cl(Math.round(hedef / k) * k, -1, 1); }
    MOB.cur = yurut(MOB.cur, hedef, akt ? A.hiz : A.don, dt); MOB.w = yurut(MOB.w, MOB.tw, MOB.tw > MOB.w ? A.pbas : A.pbir, dt); MOB.s = yurut(MOB.s, MOB.ts, MOB.ts > MOB.s ? A.pbas : A.pbir, dt); return MOB.cur;
  };
  MOB.draw = (s, auto) => { knob.style.transform = A.tur === 2 ? `rotate(${-s * A.teker}deg)` : `translateX(${-s * 62}px)`; gears.hidden = auto; gas.firstChild.style.height = MOB.w * 100 + '%'; brk.firstChild.style.height = MOB.s * 100 + '%'; hb.firstChild.style.height = MOB.hb * 100 + '%'; };
  // menüde boşta: araç frende, motor gaza serbestçe uyar
  MOB.ctl = v => {
    if (!MOB.menu || !MOB.bos) return; const P = v.P, w = MOB.w, h = 850 + w * (Math.min(P.lim ? P.cutRPM : P.rpmMax, P.rpmMax) * 1.03 - 850); // yüksüz motor yarım gazda da sınıra dayanır, pedalı devre bağla
    v.in = { ...v.in, thr: w ? cl((h - v.rpm) / 450 + 0.1 * w, 0, 1) : 0, brk: 1, hb: 1 }; v.free = true;
  };

  /* ---------- görünüm ve yerleşim ---------- */
  const yon = () => innerWidth > innerHeight ? 'yatay' : 'dikey';
  function uygula() {
    MOB.kam = A.kam; MOB.kamT = A.kamT ? -1 : 1; const s = W.style; s.setProperty('--k', A.boy / 100); s.setProperty('--say', A.say / 100); s.setProperty('--ma', 1 - A.msay / 100); s.setProperty('--mb', A.mboy); st.dataset.tur = A.tur; W.classList.toggle('solak', A.solak); hb.hidden = !A.hbG; BAR.forEach(([k], i) => barB[i].hidden = !A.bar.includes(k));
    ek.replaceChildren(...EK.filter(([k]) => A.ek.includes(k)).map(([k, t]) => { const e = b(t); e.onpointerdown = () => { yolla('keydown', k); e.classList.add('on'); }; e.onpointerup = e.onpointercancel = e.onpointerleave = () => { yolla('keyup', k); e.classList.remove('on'); }; return e; })); ek.hidden = !ek.children.length; if (A.tur === 3 && !window.DeviceOrientationEvent?.requestPermission) egimAc(); yerles();
  }
  function yerles() { const Y = MOB.menu ? {} : A.yer[yon()] || {}; for (const e of PARCA) { const p = Y[e.id], s = e.style; e.classList.toggle('ozel', !!p); s.left = p ? cl(p[0], 0.03, 0.97) * 100 + '%' : ''; s.top = p ? cl(p[1], 0.05, 0.96) * 100 + '%' : ''; s.setProperty('--s', p ? p[2] : 1); } }
  addEventListener('resize', yerles);
  // yerleri düzenle: her parça sürüklenir, seçili olan büyür ve küçülür
  let sec = null, tasi = null; const secili = e => { sec?.classList.remove('secili'); sec = e; e?.classList.add('secili'); };
  const boyut = k => { if (!sec) return G().toast('Önce bir düğmeye dokun'); const p = A.yer[yon()][sec.id]; p[2] = cl(+(p[2] * k).toFixed(3), 0.5, 2.2); yerles(); yaz(); };
  const duzBar = mk('div', { id: 'mduz' }, mk('span', { textContent: 'Sürükleyip yerleştir' }), b('Küçült', () => boyut(1 / 1.12)), b('Büyüt', () => boyut(1.12)), b('İlk yerleri', () => { delete A.yer[yon()]; yerles(); topYer(); yaz(); }), mk('button', { className: 'on', textContent: 'Bitti', onclick: () => duzenle(false) })); W.append(duzBar);
  function topYer() { const Y = A.yer[yon()] ||= {}, R = PARCA.filter(e => e.offsetWidth && !Y[e.id]).map(e => [e.id, e.getBoundingClientRect()]); for (const [i, r] of R) Y[i] = [(r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight, 1]; yerles(); }
  function duzenle(v) { if (v) menu(false); W.classList.toggle('duzen', v); MOB.duzen = v; secili(null); release(); if (v) topYer(); else { yaz(); menu(true); } }
  addEventListener('resize', () => { if (MOB.duzen) topYer(); });
  pads.addEventListener('pointerdown', v => { if (!MOB.duzen) return; const e = PARCA.find(q => q.contains(v.target)); if (!e) return; v.stopPropagation(); v.preventDefault(); secili(e); const p = A.yer[yon()][e.id]; tasi = { id: v.pointerId, p, x: v.clientX - p[0] * innerWidth, y: v.clientY - p[1] * innerHeight }; }, true);
  addEventListener('pointermove', v => { if (!tasi || v.pointerId !== tasi.id) return; tasi.p[0] = cl((v.clientX - tasi.x) / innerWidth, 0.03, 0.97); tasi.p[1] = cl((v.clientY - tasi.y) / innerHeight, 0.05, 0.96); yerles(); }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, v => { if (tasi?.id === v.pointerId) { tasi = null; yaz(); } });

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
      h('Kamera ve menü'), R('kam', 'Kamera hassasiyeti', 0.2, 3, 0.1, '×', 'Parmakla döndürme hızı.'), R('kamT', 'Yukarı aşağı ters', 'sw', null, ''), R('mboy', 'Menü boyutu', 35, 70, 1, '%', 'Menünün ekranda kapladığı yer.'), R('msay', 'Menü saydamlığı', 0, 80, 5, '%', 'Arkasındaki görüntü ne kadar görünsün.')];
  };
  D.addEventListener('contextmenu', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); }); D.addEventListener('gesturestart', e => e.preventDefault());

  /* ---------- açılış ---------- */
  const go = mk('button', { className: 'on', textContent: can && !app ? 'Tam ekran oyna' : 'Oyna', onclick: () => { start.close(); if (A.tur === 3) egimAc(); if (can && !app) goFull(); } });
  const start = mk('dialog', { id: 'mstart' }, mk('h2', { textContent: 'Yaylan' }), mk('p', { textContent: 'Solda direksiyon, sağda gaz ve fren var. Boş alanda sürüklersen kamera döner, iki parmakla yakınlaşır.' }), mk('p', { textContent: 'Kontrolleri değiştirmek için Menü > Kontroller. Telefonu yan tutman daha rahat olur.' }));
  if (!can && !app) start.append(mk('p', { className: 'ipucu', textContent: 'Bu tarayıcı sayfayı tam ekran yapamıyor. Safari’de Paylaş düğmesine basıp Ana Ekrana Ekle’yi seç. Oyunu oradan açınca tam ekran çalışır.' }));
  start.append(mk('div', { className: 'row' }, go)); if (can && !app) start.lastChild.append(b('Böyle oyna', () => { start.close(); if (A.tur === 3) egimAc(); })); W.append(start);
  MOB.open = () => { if (!$('net').open) start.showModal(); }; $('bHelp').addEventListener('click', () => { $('help').close(); start.showModal(); }); uygula();
})();
