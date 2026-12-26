// Kısa görevler: kurtarma, yük taşıma, dar geçit, dereden geçiş. Menüde "Görevler" sekmesi, sürerken üstte küçük bir şerit.
(() => {
  const G = window.oyun, { el, btn, store, toast, O, view, sim, world, fmt } = G, KONI = 0.235;
  const L = {
    kurtar: { ad: 'Mahsur araç', simge: 'halat', parkur: 'kurtarma', ne: 'Çamura saplanan aracı halatla toprak yola çek.', ipucu: () => window.HALAT && G.mate ? `Yola ${Math.max(0, uzak()).toFixed(0)} m` : '', bitti: () => uzak() <= 0 },
    yuk: { ad: 'Yükü zirveye çıkar', simge: 'govde', parkur: 'yuktepe', ne: 'Yükü devirmeden tepeye ulaş. Gösterge dolarsa yük düşer.', yuk: true, cubuk: true, bitti: tamam },
    dar: { ad: 'Dar geçit', simge: 'direk', parkur: 'gecit', ne: 'Hiçbir koniye değmeden bütün kapılardan geç.', bitti: tamam, kaldi: () => koni() && 'Koniye değdin' },
    dere: { ad: 'Dereyi geç', simge: 'su', parkur: 'dere', ne: 'Üç dereyi motoru susturmadan geç. En derini sonda.', bitti: tamam, kaldi: () => G.car.stall && 'Motor su aldı ve sustu' }
  };
  let g = null, kutu = null, dusen = null; const M = window.GOREV = { asil: null, get on() { return !!g; } };
  function tamam() { const n = G.gates().length; return n > 0 && G.lap.i === n; }
  // mahsur aracın çamur kenarına kalan yolu
  const uzak = () => { const m = G.mate, s = world.stuck; if (!m || !s) return 99; const d = Math.hypot(m.p[0] - s.x, m.p[2] - s.z), T = world.terrain, ic = m.wh.some(w => T.surf(w.hub[0], w.hub[2]) === 3); return ic ? Math.max(0.6, 11 - d) : 11 - d; };
  // gövdenin üstten görünüşü koninin tabanına değiyor mu
  const koni = () => { const v = G.car, yan = Math.max(v.body.w, v.P.track + v.P.W) / 2; for (const o of G.gates()) { if (Math.hypot(o.x - v.p[0], o.z - v.p[2]) > 8) continue; for (const s of [-1, 1]) { const x = o.x + Math.cos(o.yaw) * s * o.w / 2, z = o.z - Math.sin(o.yaw) * s * o.w / 2, q = v.inv([x - v.p[0], o.y + 0.25 - v.p[1], z - v.p[2]]), a = q[0] + v.com[0], b = q[2] + v.com[2]; if (Math.abs(a) < yan + KONI * 0.6 && b < v.zf + KONI * 0.6 && b > v.zr - KONI * 0.6) return true; } } return false; };
  // yük: tavanda, kasalı araçta kasada
  const yukle = on => { const v = G.car, P = v.P, B = v.body; if (on) { M.asil ||= { cargo: P.cargo, cargoY: P.cargoY, cargoZ: P.cargoZ }; const m = Math.round(P.mass * 0.1 / 10) * 10; if (P.cargo === m) return; const k = Math.cbrt(m / 700); Object.assign(P, { cargo: m, ...(B.style === 'pickup' ? { cargoY: B.hood - 0.1, cargoZ: -1.2 } : { cargoY: B.roof + 0.3 * k + 0.03, cargoZ: -0.35 }) }); } else if (M.asil) { Object.assign(P, M.asil); M.asil = null; } else return; v.refresh(); view.buildCar(v); };
  const dusur = () => { const v = G.car, P = v.P, k = Math.cbrt(P.cargo / 700), m = new THREE.Mesh(new THREE.BoxGeometry(Math.min(v.body.w * 0.9, 0.9 * k + 0.2), 0.6 * k, 0.8 * k), new THREE.MeshStandardMaterial({ color: 0xb98c50, roughness: 0.7 })); m.castShadow = true; m.position.set(...v.pt([0, P.cargoY, P.cargoZ])); m.quaternion.set(...v.q); const yan = v.dir([Math.sign(v.gf[0]) || 1, 0, 0]); dusen = { m, v: v.v.map((q, i) => q + yan[i] * -1.6), w: [yan[2] * 2.4, 0, -yan[0] * 2.4], h: 0.3 * k }; view.sc.add(m); P.cargo = 0; v.refresh(); view.buildCar(v); };
  const dusenSil = () => { if (dusen) { view.sc.remove(dusen.m); dusen.m.geometry.dispose(); dusen.m.material.dispose(); dusen = null; } };
  const enIyi = id => store.get('gorev', {})[id] || 0;

  function ciz() {
    if (!kutu) { kutu = el('section', { id: 'gorev' }); document.body.append(kutu); } kutu.hidden = !g; document.body.classList.toggle('gorevde', !!g); if (!g) return; const T = L[g.id], son = g.son;
    kutu.className = son || ''; kutu.replaceChildren(el('div', {}, el('b', { textContent: son === 'iyi' ? 'Görev tamam' : son === 'kotu' ? g.neden : T.ad }), g.yazi = el('small', { textContent: son === 'iyi' ? fmt(g.t) + (g.rekor ? ', yeni en iyi' : `, en iyi ${fmt(enIyi(g.id))}`) : son ? 'Yeniden deneyebilirsin' : T.ne }), ...(T.cubuk && !son ? [g.cubuk = el('i', {}, el('u'))] : [])), ...(son ? [btn('Yeniden', true, () => G.spawn())] : []), btn('Bitir', false, () => M.bitir()));
  }
  M.basla = id => {
    if (window.NET?.on) return toast('Görevler odadayken oynanmaz'); if (G.editing) G.setEdit(false); const once = g ? g.once : O.course; M.iptal(); O.course = L[id].parkur; G.loadC(L[id].parkur); g = { id, once, v: G.car };
    if (L[id].parkur === 'gecit') { const v = G.car, w = Math.max(v.body.w, v.P.track + v.P.W) + 2 * KONI + 0.62; for (const o of G.gates()) o.w = w; world.rebuild(); view.buildObjs(); }
    G.spawn(); G.resume(); window.MOB?.on ? MOB.kapat() : G.menu(false);
  };
  M.iptal = () => { if (!g) return; const v = g.v; g = null; dusenSil(); if (M.asil) { Object.assign(v.P, M.asil); M.asil = null; v.refresh(); if (view.cars.some(c => c.v === v)) view.buildCar(v); } ciz(); };
  M.bitir = () => { const o = g?.once; M.iptal(); if (o && o !== O.course && o !== '?') G.loadC(o); G.save(); };
  M.sifir = () => { if (!g) return; dusenSil(); Object.assign(g, { t: 0, son: null, neden: '', egik: 0, git: false }); if (L[g.id].yuk) yukle(true); ciz(); };
  M.step = dt => {
    if (dusen) { const q = dusen, p = q.m.position, y = world.terrain.height(p.x, p.z) + q.h; q.v[1] -= 9.8 * dt; p.x += q.v[0] * dt; p.y += q.v[1] * dt; p.z += q.v[2] * dt; q.m.rotation.x += q.w[0] * dt; q.m.rotation.z += q.w[2] * dt; if (p.y < y) { p.y = y; q.v[1] = Math.max(0, -q.v[1] * 0.25); const s = Math.exp(-dt * 5); q.v[0] *= s; q.v[2] *= s; q.w = q.w.map(e => e * s); } }
    if (!g) return; const T = L[g.id], v = G.car; if (O.course !== T.parkur || G.editing || window.NET?.on || v !== g.v) return M.iptal(); if (g.son) return; if (Math.abs(v.speed()) > 0.6) g.git = true; if (!g.git) return; g.t += dt;
    let kotu = T.kaldi?.();
    if (T.yuk) { const e = Math.hypot(v.gf[0] / 0.52, v.gf[2] / 0.68) / Math.max(0.35, v.gf[1]); g.egik = e > g.egik ? e : g.egik + (e - g.egik) * Math.min(1, dt * 3); g.asim = e > 1 ? (g.asim || 0) + dt : 0; if (g.asim > 0.22 || v.up()[1] < 0.35) { dusur(); kotu = 'Yük düştü'; } }
    if (kotu) { g.son = 'kotu'; g.neden = kotu; } else if (T.bitti()) { const b = store.get('gorev', {}); g.son = 'iyi'; g.rekor = !b[g.id] || g.t < b[g.id]; if (g.rekor) { b[g.id] = g.t; store.set('gorev', b); } }
    if (g.son) return ciz(); if ((g.n = (g.n || 0) + 1) % 6) return; const n = G.gates().length; if (g.t > 4) g.yazi.textContent = [fmt(g.t).slice(0, -3), T.ipucu ? T.ipucu() : `Kapı ${G.lap.i}/${n}`].filter(Boolean).join(', '); if (g.cubuk) { const k = Math.min(1, g.egik); g.cubuk.firstChild.style.width = k * 100 + '%'; g.cubuk.classList.toggle('az', k > 0.75); }
  };
  M.panel = () => Object.entries(L).map(([id, T]) => { const e = UI.kb(T.simge, T.ad, () => M.basla(id)), t = enIyi(id); e.classList.add('gorevk'); e.lastChild.append(el('small', { textContent: T.ne }), ...(t ? [el('small', { className: 'iyi', textContent: 'En iyi ' + fmt(t) })] : [])); return e; });
  if (O.tab === 'gorev') G.panel();
})();
