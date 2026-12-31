// Araç ve parkur seçimi: menüde resimli iki düğme, dokununca resimli liste. Seçim yine #car ve #course üzerinden yapılır.
(() => {
  const G = window.oyun, { O, $, store } = G, { mk, sim, git } = UI;
  const P = { test: ['Kolay', 'Her engelden biraz. İlk sürüş için'], dag: ['Kolay', 'Dağın eteğinde toprak yol'], kum: ['Kolay', 'Yumuşak tepeler, dümdüz gaz'], dere: ['Kolay', 'Sığ sulardan geçilen yol'], camur: ['Orta', 'Islak zemin, ağaç araları'], kanyon: ['Orta', 'Kaya basamakları, yavaş sürüş'], denge: ['Orta', 'Kalas ve tahterevalli'], yuktepe: ['Orta', 'Yükle çıkılan tepe'], gecit: ['Orta', 'Kayaların arasından ince geçiş'], yilan: ['Orta', 'Hep tırmanan bol viraj'], zirve: ['Zor', 'Dik yol, kenarı uçurum'], cifte: ['Çok zor', 'Teker teker seçilen uzun yol'], sakar: ['Yol', 'Muğla. Çam ormanında virajlı geçit'], kapadokya: ['Yol', 'Peri bacaları arasında toprak patika'], kas: ['Yol', 'Antalya. 150 m tırmanan firketeler'], erciyes: ['Yol', 'Kayseri. Taşlı, dik dağ yolu'], kackar: ['Yol', 'Rize. Ormandan yaylaya çıkan yol'], istanbul: ['Pist', '5,3 km asfalt, uzun düzlük, hızlı virajlar'], rallikros: ['Pist', '1,35 km, yarı asfalt yarı toprak. Uzun kol joker'], drift: ['Serbest', 'Asfaltta yan kayma, puanlı'], kurtarma: ['Serbest', 'Saplanmış araçları halatla çek'], bos: ['Serbest', 'Boş alan. Parkurunu buraya kur'] };
  const GR = [['Kolay', ['test', 'dag', 'kum', 'dere']], ['Orta', ['camur', 'kanyon', 'denge', 'yuktepe', 'gecit', 'yilan']], ['Zor', ['zirve', 'cifte']], ['Türkiye rotaları', ['kapadokya', 'sakar', 'kas', 'erciyes', 'kackar']], ['Pist', ['istanbul', 'rallikros', 'drift']], ['Serbest', ['kurtarma', 'bos']]];
  const ad = k => COURSES[k].name.replace(/ \((çok zor|orta|kendin yap)\)$/, ''), res = (t, k) => { const i = mk('img', { src: `img/${t}-${k}.jpg`, alt: '', loading: 'lazy', width: 96, height: 54 }); i.onerror = () => i.classList.add('yok'); return i; };
  const satir = (img, n, d, on, f) => { const e = mk('button', { className: 'secs' + (on ? ' on' : ''), onclick: f }, img, mk('span', {}, mk('b', { textContent: n }), mk('small', { textContent: d }))); e.setAttribute('aria-pressed', on); if (on) e.append(mk('i', { textContent: 'Seçili' })); return e; };
  const sec = (id, v) => { const s = $(id); s.value = v; s.onchange({ target: s }); };
  const bos = () => mk('span', { className: 'yok resim' }, sim('parkur'));
  function arac() { return Object.entries(CARS).map(([k, c]) => satir(res('a', k), c.name, c.note, O.car === k, () => { if (O.car !== k) sec('car', k); G.panel(); })); }
  function parkur() {
    const gec = k => () => { sec('course', k); if (window.MOB?.on) MOB.kapat(); else G.panel(); }, h = t => mk('h3', { textContent: t }), o = [], benim = Object.keys(store.get('courses', {}));
    if (benim.length) o.push(h('Benim parkurlarım'), ...benim.map(n => satir(bos(), n, 'Senin yaptığın', O.course === '*' + n, gec('*' + n))));
    const bilinen = new Set(GR.flatMap(g => g[1])); for (const [t, L] of [...GR, ['Diğer', Object.keys(COURSES).filter(k => !bilinen.has(k))]]) { const V = L.filter(k => COURSES[k]); if (V.length) o.push(h(t), ...V.map(k => satir(res('p', k), ad(k), (P[k]?.[0] === 'Çok zor' ? 'Çok zor. ' : '') + (P[k]?.[1] || ''), O.course === k, gec(k)))); } return o;
  }
  const bA = mk('button', { className: 'secb', onclick: () => git('araclar') }), bP = mk('button', { className: 'secb', onclick: () => git('parkurlar') }); $('top').after(mk('div', { className: 'secler' }, bA, bP));
  function yaz() {
    const dol = (e, img, t, n) => e.replaceChildren(img, mk('span', {}, mk('small', { textContent: t }), mk('b', { textContent: n }))); dol(bA, res('a', O.car), 'Araç', CARS[O.car].name); const k = O.course, hazir = COURSES[k]; bP.disabled = $('course').disabled;
    dol(bP, hazir ? res('p', k) : bos(), bP.disabled ? 'Parkuru odayı açan seçer' : 'Parkur', hazir ? ad(k) : k[0] === '*' ? k.slice(1) : 'Paylaşılan parkur');
  }
  window.SECIM = { arac, parkur, yaz }; yaz();
})();
