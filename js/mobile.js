// Telefon ve tablet: dokunmatik direksiyon ve pedallar, tam ekran, tek sayfalık menü. Denemek için adrese ?mobil=1 ekle.
(() => {
  const on = /[?&]mobil=1/.test(location.search) || (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches);
  const $ = id => document.getElementById(id), D = document, H = D.documentElement;
  const MOB = window.MOB = { on, w: 0, s: 0, hb: 0, dx: null }; if (!on) return;
  D.body.classList.add('mob'); Object.assign(QUAL.oto, { pr: 1.25, sh: 1024, grass: 0.45 }); // telefonda hafif başla
  const mk = (tag, o = {}, ...k) => { const e = Object.assign(D.createElement(tag), o); e.append(...k); return e; };
  const G = () => window.oyun, full = () => D.fullscreenElement || D.webkitFullscreenElement, can = !!(H.requestFullscreen || H.webkitRequestFullscreen), app = navigator.standalone || matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches;
  async function goFull() { try { if (!full()) await (H.requestFullscreen ? H.requestFullscreen({ navigationUI: 'hide' }) : H.webkitRequestFullscreen()); } catch { return; } try { await screen.orientation.lock('landscape'); } catch { } }
  const toggleFull = () => { if (full()) (D.exitFullscreen || D.webkitExitFullscreen).call(D); else if (can) goFull(); else start.showModal(); };

  /* ---------- üst çubuk ve menü ---------- */
  const menu = v => { D.body.classList.toggle('menu', v ?? !D.body.classList.contains('menu')); bMenu.textContent = D.body.classList.contains('menu') ? 'Oyuna dön' : 'Menü'; release(); MOB.hb = D.body.classList.contains('menu') ? 1 : 0; }; // menüdeyken araç el freninde bekler
  const b = (t, f) => mk('button', { textContent: t, onclick: f }), bMenu = b('Menü', () => { if (G()?.editing) G().setEdit(false); else menu(); }), bFull = b('Tam ekran', toggleFull);
  const bar = mk('nav', { id: 'mbar' }, bMenu, b('Kamera', () => $('cams').querySelector('.on + button:not([title^="L:"])') ? $('cams').querySelector('.on + button').click() : $('cams').firstElementChild.click()), b('Düzelt', () => $('bReset').click()), b('Başa dön', () => $('bStart').click()), b('Halat', () => $('bRope').click())); if (!app) bar.append(bFull);
  const left = mk('div', { id: 'mleft' }), sheet = mk('div', { id: 'sheet' }, left, $('panel')); left.append($('top'), $('drv'), $('trac'), $('cams')); D.body.append(sheet, bar); D.body.append($('spd'));
  for (const id of ['bEdit', 'bNet', 'bHelp']) $(id).addEventListener('click', () => menu(false)); $('course').addEventListener('change', () => menu(false));
  const fs = () => { bFull.textContent = full() ? 'Küçült' : 'Tam ekran'; }; for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, fs);

  /* ---------- direksiyon ve pedallar ---------- */
  const knob = mk('u'), st = mk('div', { id: 'mst', className: 'pad' }, knob), ped = (id, t) => mk('div', { id, className: 'pad ped' }, mk('u'), mk('span', { textContent: t })), gas = ped('mgas', 'Gaz'), brk = ped('mbrk', 'Fren'), hb = ped('mhb', 'El freni'), up = b('Vites +', () => key('e')), dn = b('Vites −', () => key('q')), gears = mk('div', { id: 'mvit' }, up, dn);
  st.setAttribute('aria-label', 'Direksiyon'); D.body.append(mk('div', { id: 'pads' }, st, hb, gears, brk, gas));
  const key = k => dispatchEvent(new KeyboardEvent('keydown', { key: k })) && dispatchEvent(new KeyboardEvent('keyup', { key: k }));
  const hold = (e, start, move, end) => { let id = null; e.onpointerdown = v => { if (id !== null) return; v.preventDefault(); id = v.pointerId; try { e.setPointerCapture(id); } catch { } e.classList.add('on'); start?.(v); move(v); }; e.onpointermove = v => { if (v.pointerId === id) move(v); }; e.end = () => { id = null; e.classList.remove('on'); end(); }; e.onpointerup = e.onpointercancel = e.onlostpointercapture = v => { if (v.pointerId === id) e.end(); }; };
  let x0 = 0; hold(st, v => { x0 = v.clientX; MOB.start = true; }, v => { MOB.dx = (v.clientX - x0) / 78; }, () => { MOB.dx = null; });
  // parmak pedalda ne kadar yukarıdaysa o kadar çok basar
  const pedal = (e, k) => hold(e, null, v => { const r = e.getBoundingClientRect(); MOB[k] = Math.max(0.15, Math.min(1, (r.bottom - v.clientY) / r.height * 1.35)); e.firstChild.style.height = MOB[k] * 100 + '%'; }, () => { MOB[k] = 0; e.firstChild.style.height = 0; });
  pedal(gas, 'w'); pedal(brk, 's'); hold(hb, null, () => { MOB.hb = 1; }, () => { MOB.hb = 0; });
  const release = () => { for (const e of [st, gas, brk, hb]) if (e.classList.contains('on')) e.end(); }; addEventListener('blur', release); D.addEventListener('visibilitychange', release);
  // sürüş döngüsünden çağrılır: eski direksiyon değerinden yenisini verir
  MOB.steer = (s, O, max) => {
    if (MOB.dx === null) return O.st === 'normal' || O.st === undefined ? 0 : s; if (MOB.start) { MOB.start = false; MOB.base = O.st === 'normal' ? 0 : s; }
    const d = Math.max(-1, Math.min(1, MOB.dx)); let v = Math.max(-1, Math.min(1, MOB.base - Math.sign(d) * Math.abs(d) ** 1.4)); if (O.st === 'kademeli') { const q = O.step / max; v = Math.max(-1, Math.min(1, Math.round(v / q) * q)); } return v;
  };
  MOB.draw = (s, auto) => { knob.style.transform = `translateX(${-s * 62}px)`; gears.hidden = auto; };
  D.addEventListener('contextmenu', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); }); D.addEventListener('gesturestart', e => e.preventDefault());

  /* ---------- açılış ---------- */
  const go = mk('button', { className: 'on', textContent: can && !app ? 'Tam ekran oyna' : 'Oyna', onclick: () => { start.close(); if (can && !app) goFull(); } });
  const start = mk('dialog', { id: 'mstart' }, mk('h2', { textContent: 'Yaylan' }), mk('p', { textContent: 'Sol alttaki alanda parmağını sağa sola kaydır, araç döner. Sağda gaz ve fren var. Pedalın üst kısmı daha çok basar.' }), mk('p', { textContent: 'Boş alanda sürüklersen kamera döner, iki parmakla yakınlaşır. Telefonu yan tutman daha rahat olur.' }));
  if (!can && !app) start.append(mk('p', { className: 'ipucu', textContent: 'Bu tarayıcı sayfayı tam ekran yapamıyor. Safari’de Paylaş düğmesine basıp Ana Ekrana Ekle’yi seç. Oyunu oradan açınca tam ekran çalışır.' }));
  start.append(mk('div', { className: 'row' }, go)); if (can && !app) start.lastChild.append(b('Böyle oyna', () => start.close())); D.body.append(start);
  MOB.open = () => { if (!$('net').open) start.showModal(); }; $('bHelp').addEventListener('click', () => { $('help').close(); start.showModal(); });
})();
