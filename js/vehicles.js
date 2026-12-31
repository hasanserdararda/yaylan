// Ayarlanabilir bütün parametreler ve hazır araçlar.
'use strict';
// [anahtar, ad, min, max, adım, birim, açıklama]
const AXLE_PARAMS = [
  ['type', 'Aks tipi', 'sel', ['Bağımsız', 'Sabit aks'], 'Sabit aksta iki teker birbirine bağlıdır: biri çıkınca diğeri iner. Bağımsızda her teker kendi başına hareket eder.'],
  ['k', 'Yay sertliği', 5, 200, 1, 'N/mm', 'Teker başına yay sertliği. Düşük: yumuşak, çok yaylanır. Yüksek: sert, zemini doğrudan hissettirir.'],
  ['prog', 'Yay artışı', 0, 2, 0.05, '', 'Yay sıkıştıkça ne kadar sertleşsin. 0 doğrusal yaydır.'],
  ['cb', 'Sıkışma sönümü', 0, 15000, 100, 'Ns/m', 'Amortisörün sıkışırken gösterdiği direnç. 0 yaparsan araç zıplar durur.'],
  ['cr', 'Açılma sönümü', 0, 20000, 100, 'Ns/m', 'Amortisörün geri açılırken gösterdiği direnç. Çok yüksekse tümsek dizisinde süspansiyon çöker.'],
  ['knee', 'Hızlı sönüm oranı', 0.1, 1.5, 0.05, '×', 'Piston hızı 0,4 m/s üstündeyken sönümün oranı. Düşük değer sert darbeleri yutar.'],
  ['bump', 'Sıkışma payı', 40, 500, 5, 'mm', 'Tekerin yukarı gidebileceği yol.'],
  ['droop', 'Sarkma payı', 20, 500, 5, 'mm', 'Tekerin aşağı sarkabileceği yol. Çapraz geçişlerde tekerin yerde kalmasını sağlar.'],
  ['lift', 'Yükseltme', -150, 500, 5, 'mm', 'Yalnızca bu aksın yüksekliği. Önü ve arkayı ayrı yükseltip burnu kaldırabilirsin.'],
  ['fric', 'Yay sürtünmesi', 0, 800, 10, 'N', 'Yaprak yayların birbirine sürtünmesi. Küçük titreşimi yutar ama yolu daha kuru hissettirir. Helezon yayda 0.'],
  ['pre', 'Ön yükleme (elle)', 0, 400, 5, 'mm', 'Yalnızca "Yüksekliği koru" kapalıyken geçerlidir: yayın baştan ne kadar sıkışık olduğu.'],
  ['bs', 'Dayanma takozu', 20, 800, 10, 'N/mm', 'Yolun sonundaki lastik takozun sertliği.'],
  ['arb', 'Viraj demiri', 0, 80, 1, 'N/mm', 'Sağ ve sol tekeri birbirine bağlar. Yatmayı azaltır, çapraz esnemeyi kısıtlar.'],
  ['inset', 'Yay konumu', 0.3, 1, 0.05, '×', 'Sabit aksta yayların merkeze uzaklığı. Küçük değer daha fazla çapraz esneme verir.'],
  ['rc', 'Yatma merkezi', -0.2, 0.9, 0.05, 'm', 'Yükseldikçe gövde virajda daha az yatar, yan kuvvet doğrudan tekere biner.'],
  ['anti', 'Dalma/çökme önleme', 0, 1, 0.05, '', 'Fren ve gazda gövdenin öne dalmasını, arkaya çökmesini azaltır.'],
  ['camber', 'Kamber', -8, 8, 0.25, '°', 'Tekerin üstten içe (eksi) ya da dışa (artı) eğimi.'],
  ['toe', 'Toe', -4, 4, 0.1, '°', 'Tekerlerin önden bakınca içe kapanma açısı.'],
  ['psi', 'Lastik basıncı', 3, 60, 1, 'psi', 'Düşük basınç: lastik ezilir, kumda çamurda batmaz, engeli sarar. Yüksek basınç: sert, az sürtünmeli ama zıplatır.'],
];
const PARAMS = {
  govde: { name: 'Gövde ve denge', items: [
    ['mass', 'Gövde ağırlığı', 300, 6000, 25, 'kg', 'Yayların taşıdığı ağırlık.'],
    ['cargo', 'Yük', 0, 3000, 25, 'kg', 'Eklenen yük. Yayları çökertir, ağırlık merkezini kaydırır.'],
    ['cargoZ', 'Yük konumu (ön/arka)', -2.5, 2, 0.05, 'm', 'Eksi değer arkaya, artı değer öne.'],
    ['cargoY', 'Yük yüksekliği', 0, 2.5, 0.05, 'm', 'Yüksek yük aracı devrilmeye yatkın yapar.'],
    ['comY', 'Ağırlık merkezi yüksekliği', -0.3, 1.8, 0.02, 'm', 'Teker merkezine göre. Alçaldıkça araç daha dengeli olur.'],
    ['comZ', 'Ağırlık merkezi (ön/arka)', -1, 1, 0.02, 'm', 'Artı değer öne kaydırır.'],
    ['comX', 'Ağırlık merkezi (yan)', -0.6, 0.6, 0.02, 'm', 'Artı değer sola kaydırır.'],
    ['wb', 'Dingil mesafesi', 1.6, 4.5, 0.05, 'm', 'Ön ve arka teker arası.'],
    ['track', 'İz genişliği', 1.1, 2.8, 0.02, 'm', 'Sağ ve sol teker arası. Genişledikçe devrilmek zorlaşır.'],
    ['inertia', 'Atalet', 0.4, 2.5, 0.05, '×', 'Gövdenin dönmeye direnci.'],
    ['drag', 'Hava direnci', 0, 3, 0.05, '', ''],
    ['down', 'Yere basma kuvveti', 0, 8, 0.1, '', 'Hızla artan aerodinamik bastırma.'],
  ] },
  lastik: { name: 'Tekerlek', items: [
    ['R', 'Teker yarıçapı', 0.25, 0.95, 0.01, 'm', ''],
    ['W', 'Teker genişliği', 0.14, 0.75, 0.01, 'm', ''],
    ['rim', 'Jant oranı', 0.35, 0.85, 0.01, '×', 'Büyük jant ince yanak demektir. Düşük basınçta jant yere vurur.'],
    ['mu', 'Lastik tutunması', 0.2, 2.5, 0.05, '×', ''],
    ['mUns', 'Teker ağırlığı', 8, 200, 1, 'kg', 'Yaysız ağırlık. Ağır teker engellerde daha çok savrulur.'],
    ['lat', 'Yanak sertliği', 0.3, 2.5, 0.05, '×', 'Direksiyon tepkisinin keskinliği.'],
    ['tread', 'Diş derinliği', 0, 1, 0.05, '', '0 yol lastiği: asfaltta iyi, çamurda zayıf. 1 çamur lastiği: yumuşak zeminde iyi, asfaltta kaygan.'],
    ['lsens', 'Yük duyarlılığı', 0, 0.3, 0.01, '', 'Üstüne yük binen lastiğin tutunması aynı oranda artmaz. Büyüdükçe virajda yatan araç daha çok kayar.'],
    ['tdamp', 'Lastik sönümü', 0, 0.3, 0.01, '', 'Lastiğin kendi iç sönümü.'],
  ] },
  motor: { name: 'Motor ve aktarma', items: [
    ['tq', 'Motor torku', 40, 1500, 5, 'Nm', 'Arttıkça motor sesi de kalınlaşır.'],
    ['rpmMax', 'Azami devir', 2500, 11000, 100, 'd/d', 'Tork eğrisinin üst devri.'],
    ['lim', 'Devir kesici', 'sw', null, 'Kapalıyken motor azami devri aşabilir.'],
    ['cutRPM', 'Kesme devri', 2000, 11000, 100, 'd/d', 'En fazla azami devir kadar.'],
    ['hard', 'Sertlik', 0, 1, 0.05, '', '0 torku kısar, 1 yakıtı keser.'],
    ['beat', 'Kesme hızı', 5, 30, 1, 'Hz', 'Saniyedeki vuruş.'],
    ['snork', 'Şnorkel', 'sw', null, 'Motorun havayı tavandan almasını sağlar. Kapalıyken su kaputa ulaşınca motor susar.'],
    ['turbo', 'Turbo', 0, 1, 0.05, '', 'Torkun ne kadarı turbodan gelsin. Arttıkça gaza basınca güç gecikerek gelir, turbo ıslığı da duyulur.'],
    ['lay', 'Motor yerleşimi', 'sel', ['Boyuna', 'Enine'], 'Boyuna motor gaz verince gövdeyi yana yatırır. Enine motor burnu kaldırır.'],
    ['ebrake', 'Motor freni', 0, 1, 0.02, '×', 'Gaz bırakınca motorun yavaşlatması.'],
    ['final', 'Son dişli oranı', 2, 9, 0.05, '', 'Büyüdükçe çekiş artar, azami hız düşer.'],
    ['low', 'Arazi vitesi oranı', 1, 6, 0.1, '×', 'Arazi vitesi açıkken ek çarpan.'],
    ['lowOn', 'Arazi vitesi', 'sw', null, 'Yavaş ve güçlü sürüş (V tuşu).'],
    ['autoG', 'Otomatik vites', 'sw', null, 'Açıkken tork konvertörü devri kaydırır, geçişler yumuşaktır. Kapalıyken debriyaj motoru tekere kilitler, Q ve E ile değiştirirsin.'],
    ['shT', 'Vites geçiş süresi', 0.05, 1, 0.01, 's', 'Kısa: yarış kutusu gibi çat diye geçer. Uzun: güç kesilir, devir belirgin düşer.'],
    ['split', 'Ön/arka güç dağılımı', 0, 1, 0.05, 'ön', '0 arkadan itiş, 1 önden çekiş, 0,5 eşit dört çeker. Orta kilit tam kapalıyken iki aks birlikte döndüğü için etkisi görünmez.'],
    ['g1', '1. vites', 0.5, 8, 0.05, '', 'Büyük oran: çok çekiş, az hız.'],
    ['g2', '2. vites', 0.4, 6, 0.05, '', ''],
    ['g3', '3. vites', 0.3, 4, 0.05, '', ''],
    ['g4', '4. vites', 0.3, 3, 0.05, '', ''],
    ['g5', '5. vites', 0.2, 2.5, 0.05, '', 'Küçük oran: yüksek hız, az çekiş.'],
    ['gr', 'Geri vites', 0.5, 8, 0.05, '', ''],
    ['dc', 'Orta diferansiyel kilidi', 0, 1, 0.05, '', '0 açık, 1 tam kilitli. Güç dağılımı 0 ya da 1 iken etkisizdir.'],
    ['df', 'Ön diferansiyel kilidi', 0, 1, 0.05, '', 'Bir teker havadayken diğerine güç gitmesini sağlar.'],
    ['dr', 'Arka diferansiyel kilidi', 0, 1, 0.05, '', ''],
  ] },
  fren: { name: 'Direksiyon ve fren', items: [
    ['steerMax', 'Azami direksiyon açısı', 10, 55, 1, '°', ''],
    ['steerR', 'Arka teker dönüşü', -1, 1, 0.05, '×', 'Eksi: ters yöne döner, dar döner. Artı: yengeç yürüyüşü.'],
    ['acker', 'Ackermann', 0, 1.5, 0.05, '×', 'İç tekerin dıştakinden fazla dönmesi.'],
    ['caster', 'Kaster', -3, 12, 0.5, '°', 'Dönüşte tekeri viraja yatırır ve direksiyonu ortaya çeker.'],
    ['scrub', 'Kingpin kaçıklığı', -0.05, 0.15, 0.005, 'm', 'Büyüdükçe tek tekere gelen darbe direksiyonu daha çok çeker.'],
    ['compl', 'Direksiyon esnemesi', 0, 1.5, 0.05, '°', '100 Nm moment başına tekerin kendi kendine kaçma açısı.'],
    ['steerV', 'Çevirme hızı', 10, 250, 5, '°/s', ''],
    ['steerSp', 'Hızla azalan dönüş', 0, 1, 0.05, '×', 'Yüksek hızda direksiyon açısını kısar.'],
    ['brake', 'Fren gücü', 200, 8000, 50, 'Nm', 'Teker başına.'],
    ['bias', 'Fren dağılımı', 0.2, 0.9, 0.01, 'ön', ''],
    ['abs', 'ABS', 'sw', null, 'Teker kilitlenmesini önler.'],
    ['hbG', 'El freni gücü', 0.2, 3, 0.05, '×', 'Kol yalnızca arka tekerleri sıkar. 1 sıradan araba gibi: yokuşta tutar, yolda sert çekince arkayı kaydırır. Drift için büyüt.'],
    ['hbS', 'El freni çekme süresi', 0.05, 1, 0.05, 's', 'Kolun en alttan en üste çekilme süresi. Küçük değer arkayı aniden kilitler.'],
  ] },
};
const AX = (o) => Object.assign({ type: 1, k: 35, prog: 0.3, cb: 2200, cr: 3800, knee: 0.55, bump: 200, droop: 200, lift: 0, pre: 120, bs: 160, arb: 6, inset: 0.65, rc: 0.25, anti: 0.2, camber: 0, toe: 0, fric: 0, psi: 24 }, o);
const BASE = {
  autoH: true, mass: 1500, cargo: 0, cargoZ: -1, cargoY: 0.7, comY: 0.34, comZ: 0.08, comX: 0, wb: 2.55, track: 1.58, inertia: 1, drag: 0.9, down: 0,
  R: 0.42, W: 0.28, rim: 0.52, mu: 1, mUns: 42, lat: 1, tdamp: 0.08, tread: 0.6, lsens: 0.1,
  tq: 340, rpmMax: 5200, lim: true, hard: 0, beat: 12, snork: false, turbo: 0, lay: 0, ebrake: 0.25, final: 4.1, g1: 3.6, g2: 2.2, g3: 1.45, g4: 1.05, g5: 0.78, gr: 3.8, shT: 0.32, low: 2.7, lowOn: false, autoG: true, split: 0.5, dc: 1, df: 0, dr: 0.3,
  steerMax: 34, steerR: 0, acker: 0.7, caster: 5, scrub: 0.03, compl: 0.25, steerV: 90, steerSp: 0.55, brake: 2400, bias: 0.6, abs: true, hbG: 1, hbS: 0.25,
};
// body: ölçüler teker merkezi hizasına göre (m)
const CARS = {
  klasik: { name: 'Klasik 4x4', note: 'Dengeli, sabit akslı', body: { style: 'jeep', oto: 'klasik', cls: 1, w: 1.68, belly: 0.02, hood: 0.72, roof: 1.38, fo: 0.45, ro: 0.5, col: 0x5c7352, c2: 0xece7d8, rim: { disc: 8, hole: 0.13, col: 0xe6e1d2, bead: false } }, P: {}, f: { k: 32, arb: 8, rc: 0.42 }, r: { k: 34, cr: 3600, arb: 3, rc: 0.45 } },
  crawler: { name: 'Kaya tırmanıcı', note: 'Çok yumuşak, dev esneme', body: { style: 'crawler', oto: 'crawler', w: 1.25, belly: 0.16, hood: 0.72, roof: 1.42, fo: 0.2, ro: 0.15, col: 0xd2541f, c2: 0x2a2d30, rim: { n: 8, w: 0.17, col: 0x6b6f72 } },
    P: { mass: 1250, comY: 0.22, comZ: 0.18, wb: 2.75, track: 1.86, R: 0.5, W: 0.36, rim: 0.43, mu: 1.15, mUns: 58, tq: 420, final: 5.1, low: 4, lowOn: true, df: 1, dr: 1, steerMax: 42, steerR: -0.4, brake: 3500 },
    f: { k: 16, prog: 0.5, cb: 1500, cr: 2600, bump: 260, droop: 330, arb: 0, inset: 0.6, rc: 0.45, psi: 9 }, r: { k: 15, prog: 0.5, cb: 1400, cr: 2500, bump: 280, droop: 340, arb: 1, inset: 0.6, rc: 0.5, psi: 8 } },
  trophy: { name: 'Çöl yarışçısı', note: 'Uzun yol, güçlü sönüm', body: { style: 'truck', oto: 'trophy', w: 1.86, belly: 0.1, hood: 0.7, roof: 1.32, fo: 0.55, ro: 0.75, col: 0x1f5c9e, c2: 0xf0ede4, rim: { n: 6, w: 0.24, col: 0x33373a } },
    P: { mass: 1900, comY: 0.3, wb: 3.05, track: 2.1, R: 0.48, W: 0.34, rim: 0.46, mu: 1.1, mUns: 55, tq: 820, rpmMax: 7000, shT: 0.18, final: 4.3, split: 0.35, dc: 0.5, df: 0.3, dr: 0.8, steerSp: 0.65, brake: 4200, drag: 1.1 },
    f: { type: 0, k: 30, prog: 0.9, cb: 4200, cr: 6200, knee: 0.7, bump: 330, droop: 260, arb: 9, psi: 26 }, r: { type: 1, k: 32, prog: 0.9, cb: 4600, cr: 6800, knee: 0.7, bump: 400, droop: 300, arb: 7, inset: 0.8, rc: 0.45, psi: 24 } },
  kasa: { name: 'Yük kamyoneti', note: 'Boşken sert, yüklüyken oturur', body: { style: 'pickup', oto: 'kasa', w: 1.78, belly: 0.06, hood: 0.74, roof: 1.4, fo: 0.6, ro: 0.95, col: 0x8f2b26, c2: 0xe4dcc8, rim: { disc: 6, hole: 0.15, col: 0xbfc2c2, bead: false } },
    P: { mass: 1800, comY: 0.36, comZ: 0.22, wb: 3.2, track: 1.62, R: 0.41, W: 0.27, tq: 450, rpmMax: 4200, shT: 0.42, turbo: 0.6, final: 3.9, cargo: 0, cargoZ: -1.3, dr: 0.5 },
    f: { type: 0, k: 58, cb: 3200, cr: 5200, bump: 140, droop: 120, arb: 22, psi: 35 }, r: { type: 1, k: 78, prog: 0.8, cb: 3000, cr: 5400, bump: 170, droop: 130, arb: 0, inset: 0.75, rc: 0.42, fric: 300, psi: 40 } },
  kutu: { name: 'Köşeli hatchback', note: 'Küçük, hafif, önden çekişli', body: { style: 'hatch', oto: 'kutu', w: 1.616, belly: -0.069, hood: 0.58, roof: 1.132, fo: 0.637, ro: 0.542, col: 0xb5402c, c2: 0x262729, rim: { kapak: 16, ic: 0.66, dis: 0.86, yar: 0.13, col: 0xb9bdbe, bead: false } },
    P: { mass: 820, comY: 0.24, comZ: 0.28, wb: 2.4, track: 1.38, R: 0.31, W: 0.19, rim: 0.6, mUns: 18, tread: 0.2, tq: 145, rpmMax: 6500, lay: 1, final: 3.9, g1: 3.45, g2: 1.95, g3: 1.3, g4: 0.97, g5: 0.8, gr: 3.2, split: 1, dc: 0, dr: 0, steerMax: 36, steerSp: 0.6, caster: 3, scrub: 0.01, brake: 1100, bias: 0.7, drag: 0.5 },
    f: { type: 0, k: 21, cb: 1300, cr: 2300, bump: 110, droop: 95, arb: 6, rc: 0.08, anti: 0.1, psi: 28 }, r: { type: 0, k: 18, cb: 1000, cr: 1900, bump: 125, droop: 110, arb: 7, rc: 0.1, psi: 27 } },
  tofas: { name: 'Tofaş tarzı sedan', note: 'Arkadan itişli, arka sabit akslı', body: { style: 'hatch', oto: 'tofas', sed: 1, w: 1.616, belly: -0.095, hood: 0.59, roof: 1.125, fo: 0.77, ro: 0.96, col: 0xeeece6, c2: 0x282a2c, rim: { kapak: 14, ic: 0.7, dis: 0.85, yar: 0.12, col: 0xb2b6b8, bead: false } },
    P: { mass: 990, comY: 0.27, comZ: 0.04, wb: 2.49, track: 1.36, R: 0.31, W: 0.19, rim: 0.58, mUns: 22, tread: 0.2, tq: 135, rpmMax: 6000, shT: 0.36, lay: 0, final: 4.3, g1: 3.75, g2: 2.15, g3: 1.36, g4: 1, g5: 0.83, gr: 3.5, split: 0, dc: 0, dr: 0.35, steerMax: 38, steerSp: 0.6, caster: 4, brake: 1200, bias: 0.68, drag: 0.6 },
    f: { type: 0, k: 22, cb: 1300, cr: 2300, bump: 110, droop: 95, arb: 7, rc: 0.08, anti: 0.1, psi: 28 }, r: { type: 1, k: 21, cb: 1200, cr: 2200, bump: 130, droop: 115, arb: 2, inset: 0.7, rc: 0.33, psi: 28 } },
  broadway: { name: 'Broadway tarzı sedan', note: 'Önden çekişli, yumuşak aile sedanı', body: { style: 'hatch', oto: 'broadway', sed: 2, w: 1.64, belly: -0.105, hood: 0.565, roof: 1.105, fo: 0.775, ro: 0.855, col: 0xb4b7b8, c2: 0x3b3e41, rim: { kapak: 18, ic: 0.7, dis: 0.87, yar: 0.1, col: 0xc3c7c8, bead: false } },
    P: { mass: 860, comY: 0.25, comZ: 0.26, wb: 2.48, track: 1.38, R: 0.3, W: 0.18, rim: 0.59, mUns: 18, tread: 0.2, tq: 120, rpmMax: 6000, lay: 1, final: 4.05, g1: 3.6, g2: 2.1, g3: 1.38, g4: 1.03, g5: 0.82, gr: 3.5, split: 1, dc: 0, dr: 0, steerMax: 36, steerSp: 0.6, caster: 3, scrub: 0.01, brake: 1100, bias: 0.7, drag: 0.5 },
    f: { type: 0, k: 18, cb: 1050, cr: 1900, bump: 125, droop: 105, arb: 5, rc: 0.08, anti: 0.1, psi: 28 }, r: { type: 0, k: 16, cb: 850, cr: 1600, bump: 140, droop: 120, arb: 5, rc: 0.1, psi: 27 } },
  toros: { name: 'Toros tarzı sedan', note: 'Önden çekişli, arka sabit akslı, yumuşak ve dayanıklı', body: { style: 'hatch', oto: 'toros', sed: 3, w: 1.62, belly: -0.086, hood: 0.58, roof: 1.13, fo: 0.74, ro: 0.98, col: 0xf0efea, c2: 0x4b4f52, rim: { kapak: 24, ic: 0.6, dis: 0.87, yar: 0.06, col: 0xb4b8ba, bead: false } },
    P: { mass: 910, comY: 0.27, comZ: 0.2, wb: 2.44, track: 1.33, R: 0.31, W: 0.18, rim: 0.57, mUns: 21, tread: 0.2, tq: 118, rpmMax: 5700, shT: 0.36, lay: 0, final: 4.2, g1: 3.65, g2: 2.15, g3: 1.4, g4: 1.02, g5: 0.82, gr: 3.5, split: 1, dc: 0, dr: 0, steerMax: 37, steerSp: 0.6, caster: 3, scrub: 0.01, brake: 1100, bias: 0.68, drag: 0.6 },
    f: { type: 0, k: 18, cb: 1050, cr: 1950, bump: 130, droop: 110, arb: 5, rc: 0.08, anti: 0.1, psi: 27 }, r: { type: 1, k: 18, cb: 1000, cr: 1850, bump: 145, droop: 125, arb: 1, inset: 0.72, rc: 0.33, psi: 28 } },
  buggy: { name: 'Kum arabası', note: 'Hafif, arkadan itiş', body: { style: 'buggy', oto: 'buggy', w: 1.05, belly: 0.02, hood: 0.4, roof: 1.18, fo: 0.35, ro: 0.4, col: 0xe3a51c, c2: 0xece8dc, rim: { disc: 5, hole: 0.17, col: 0xd8d6cc, bead: false } },
    P: { mass: 560, comY: 0.2, comZ: -0.25, wb: 2.3, track: 1.7, R: 0.36, W: 0.3, rim: 0.42, mUns: 20, tq: 170, rpmMax: 8000, shT: 0.2, final: 5.4, split: 0, dc: 0, dr: 0.9, steerMax: 36, brake: 1100, drag: 0.7 },
    f: { type: 0, k: 13, cb: 900, cr: 1500, bump: 240, droop: 200, arb: 9, psi: 12 }, r: { type: 0, k: 18, cb: 1200, cr: 2000, bump: 260, droop: 210, arb: 0, toe: 0.6, psi: 16 } },
  canavar: { name: 'Canavar kamyon', note: 'Dev lastik, dört teker döner', body: { style: 'truck', oto: 'canavar', w: 1.9, belly: 0.45, hood: 1.15, roof: 1.85, fo: 0.4, ro: 0.55, col: 0x4d2f7d, c2: 0x9fd13f, rim: { n: 5, w: 0.32, col: 0xd0d2d2 } },
    P: { mass: 3200, comY: 0.55, wb: 3.3, track: 2.4, R: 0.84, W: 0.62, rim: 0.4, mu: 1.1, mUns: 170, tq: 1300, rpmMax: 6500, final: 8.2, df: 0.8, dr: 0.8, steerMax: 32, steerR: -0.7, brake: 8000, inertia: 1.2 },
    f: { k: 42, prog: 0.8, cb: 6500, cr: 9500, bump: 400, droop: 320, arb: 4, inset: 0.75, rc: 0.75, psi: 14 }, r: { k: 42, prog: 0.8, cb: 6500, cr: 9500, bump: 400, droop: 320, arb: 4, inset: 0.75, rc: 0.75, psi: 14 } },
  konfor: { name: 'Pamuk salon', note: 'Aşırı yumuşak, sallanan kasa', body: { style: 'jeep', oto: 'konfor', w: 1.72, belly: 0, hood: 0.7, roof: 1.42, fo: 0.65, ro: 0.7, col: 0x7f9fa8, c2: 0x7f9fa8, rim: { n: 14, w: 0.07, col: 0xd5d6d3, bead: false } },
    P: { mass: 1700, comY: 0.42, wb: 2.8, track: 1.55, R: 0.38, W: 0.25, tq: 300 }, f: { type: 0, k: 14, cb: 700, cr: 1100, bump: 200, droop: 180, arb: 1, psi: 22 }, r: { type: 0, k: 14, cb: 700, cr: 1100, bump: 200, droop: 180, arb: 0, psi: 22 } },
};
// Modifiye parçaları: [anahtar, ad, sayfa, seçenekler]. Seçenek: [ad, etkisi, fabrika ayarına yaptığı değişiklik (P, id)]. İlk seçenek fabrikadır, saklanmaz.
const iki = (P, f) => { f(P.f); f(P.r); };
// Havalı korna ezgileri: [ad, dakikadaki vuruş, 'nota:vuruş …'] (- sus). Yalnız anonim ya da bu oyun için yazılmış ezgiler; telifli şarkı konmaz.
const KORNA = [
  ['Mafya filmi', 104, 'E4:1 A4:.5 B4:.5 C5:1.5 B4:.5 A4:1 F4:1 G#4:.5 A4:.5 B4:2 E5:1 D5:.5 C5:.5 B4:.5 G#4:.5 A4:2.5'],
  ['La Cucaracha', 200, 'C4:.5 C4:.5 C4:.5 F4:1.5 A4:1 C4:.5 C4:.5 C4:.5 F4:1.5 A4:2 -:.5 F4:1 F4:.5 E4:.5 E4:.5 D4:.5 D4:.5 C4:2'],
  ['Üsküdar', 112, 'G4:.75 D5:.25 D5:.5 D5:.5 Eb5:.25 D5:.25 Eb5:.25 F5:.25 D5:.5 D5:.5 C5:.75 C5:.25 Bb4:.5 C5:.5 D5:.25 Eb5:.25 D5:.25 C5:.25 Bb4:.25 A4:.25 G4:.9'],
  ['Oyun havası', 250, 'A4:1 A4:.5 Bb4:.5 C#5:1 D5:1 E5:1 D5:1 C#5:1.5 D5:.5 E5:1 F5:.5 E5:.5 D5:1 C#5:1 Bb4:1 C#5:1 A4:3'],
];
const MODS = [
  ['tampon', 'Ön tampon', 'gor', [['Fabrika', ''], ['Boru', 'Önden çarpmada hasar azalır. +22 kg', P => { P.mass += 22; P.comZ += 0.015; }], ['Çelik', 'Önden çarpmada hasar çok azalır. +45 kg, burun ağırlaşır', P => { P.mass += 45; P.comZ += 0.03; }], ['Gövde rengi', 'Fabrika tamponu gövde renginde boyanır'], ['Krom', 'Fabrika tamponu krom kaplanır'], ['Yok', 'Tampon sökülür. −14 kg, önden çarpmada daha çok hasar alır', P => { P.mass -= 14; P.comZ -= 0.01; }]]],
  ['arkat', 'Arka tampon', 'gor', [['Fabrika', ''], ['Boru', 'Arkadan çarpmada hasar azalır. +20 kg', P => { P.mass += 20; P.comZ -= 0.015; }], ['Çelik', 'Arkadan çarpmada hasar çok azalır. +38 kg', P => { P.mass += 38; P.comZ -= 0.025; }], ['Gövde rengi', 'Fabrika tamponu gövde renginde boyanır'], ['Krom', 'Fabrika tamponu krom kaplanır'], ['Yok', 'Tampon sökülür. −12 kg, arkadan çarpmada daha çok hasar alır', P => { P.mass -= 12; P.comZ += 0.01; }]]],
  ['uc', 'Egzoz ucu', 'gor', [['Fabrika', ''], ['Geniş', ''], ['Çift', ''], ['Oval', ''], ['Köşeli', ''], ['Yandan', 'Kapının altından, arka tekerin önünden çıkar']]],
  ['ucr', 'Egzoz ucu rengi', 'gor', [['Krom', ''], ['Siyah', ''], ['Titanyum', ''], ['Bakır', '']]],
  ['yan', 'Yan koruma', 'gor', [['Yok', ''], ['Basamaklı demir', 'Yandan çarpmada hasar azalır. +40 kg, altta durur', P => { P.mass += 40; P.comY -= 0.01; }]]],
  ['raf', 'Tavan', 'gor', [['Boş', ''], ['Raf', '+30 kg, ağırlık merkezi biraz yükselir', P => { P.mass += 30; P.comY += 0.015; }], ['Yüklü raf', '+95 kg. Virajda daha çok yatar', P => { P.mass += 95; P.comY += 0.05; }]]],
  ['bar', 'Far barı', 'gor', [['Yok', ''], ['Takılı', 'Farları açınca gece daha uzağı aydınlatır']]],
  ['snork', 'Şnorkel', 'gor', [['Fabrika', ''], ['Takılı', 'Motor havayı tavandan alır, derin suda susmaz', P => { P.snork = true; }]]],
  ['vinc', 'Vinç', 'gor', [['Standart', ''], ['Güçlü', 'Halatı yüzde 60 daha güçlü sarar. +30 kg', P => { P.mass += 30; P.comZ += 0.02; }]]],
  ['kit', 'Yükseklik (cm)', 'perf', [['Fabrika', ''], ['+4', 'Altı daha az vurur, virajda biraz daha yatar', P => iki(P, a => { a.lift += 40; a.droop += 20; })], ['+8', 'Yüksek engelleri aşar, devrilmeye daha yatkın olur', P => iki(P, a => { a.lift += 80; a.droop += 40; })], ['+15', 'Büyük kayaları aşar, virajda dikkat ister', P => iki(P, a => { a.lift += 150; a.droop += 40; })], ['+35', 'Dev görünür, çok kolay devrilir', P => iki(P, a => { a.lift += 350; a.droop += 40; })], ['−10', 'Asfaltta dengeli, arazide altı vurur', P => iki(P, a => { a.lift -= 100; })]]],
  ['tekerlek', 'Lastik', 'perf', [['Fabrika', ''], ['Yol', 'Asfaltta daha iyi tutunur, çamurda zorlanır', P => { P.mu *= 1.1; P.lat *= 1.15; P.tread = Math.min(P.tread, 0.1); }], ['Arazi', 'Biraz büyük ve dişli. Toprakta iyi, asfaltta idare eder', P => { P.R *= 1.05; P.W *= 1.08; P.mUns *= 1.12; P.tread = Math.max(P.tread, 0.65); }], ['Çamur', 'Büyük ve derin dişli. Çamurda çok iyi, asfaltta kaygan', P => { P.R *= 1.1; P.W *= 1.15; P.mUns *= 1.25; P.tread = 1; }]]],
  ['sok', 'Amortisör', 'perf', [['Fabrika', ''], ['Konfor', 'Yumuşak ve yaylı', P => iki(P, a => { a.k *= 0.88; a.cb *= 0.8; a.cr *= 0.85; })], ['Arazi', 'Uzun yol, sert darbede daha sakin', P => iki(P, a => { a.cb *= 1.25; a.cr *= 1.3; a.bump += 25; a.droop += 25; })], ['Spor', '2 cm alçak ve sert, virajda az yatar', P => iki(P, a => { a.k *= 1.35; a.cb *= 1.45; a.cr *= 1.45; a.arb = a.arb * 1.4 + 2; a.lift -= 20; })]]],
  ['kilit', 'Diferansiyel', 'perf', [['Fabrika', ''], ['Yarım kilit', 'Bir teker boşa dönünce gücün bir kısmı ötekine gider', P => kilitle(P, 0.5)], ['Tam kilit', 'Teker havada kalsa da çeker, asfaltta dönmeyi zorlaştırır', P => kilitle(P, 1)]]],
  ['motor', 'Motor', 'perf', [['Fabrika', ''], ['Yazılım', 'Yüzde 15 daha güçlü', P => { P.tq *= 1.15; }], ['Turbo', 'Yüzde 35 daha güçlü, güç biraz gecikerek gelir', P => { P.tq *= 1.35; P.turbo = Math.max(P.turbo, 0.55); }]]],
  ['egzoz', 'Egzoz', 'perf', [['Fabrika', ''], ['Spor', 'Daha açık ve tok ses, yüzde 3 güç', P => { P.tq *= 1.03; }]]],
  ['korna', 'Korna', 'perf', [['Fabrika', ''], ['Kamyon', 'Kalın havalı korna, bastığın sürece çalar'], ...KORNA.map(([n]) => [n, 'Bir dokunuşta baştan sona çalar, basılı tutunca tekrarlar, yeniden dokununca susar'])]],
];
const kilitle = (P, k) => { if (P.split > 0) P.df = Math.max(P.df, k); if (P.split < 1) P.dr = Math.max(P.dr, k); }; // yalnız çekişli aks
const cleanMods = o => { const m = {}; for (const [k, , , L] of MODS) if (Number.isInteger(o?.[k]) && o[k] > 0 && o[k] < L.length) m[k] = o[k]; return m; };
// parçaların takılı olduğu fabrika ayarı
function modSetup(id, m) {
  const P = makeSetup(id); m = cleanMods(m); for (const [k, , , L] of MODS) if (m[k]) L[m[k]][2]?.(P);
  const lim = (o, its) => { for (const [k, , a, b, s] of its) if (typeof a === 'number' && typeof o[k] === 'number') o[k] = +Math.min(b, Math.max(a, s >= 1 ? Math.round(o[k]) : o[k])).toFixed(4); }; for (const g of Object.values(PARAMS)) lim(P, g.items); lim(P.f, AXLE_PARAMS); lim(P.r, AXLE_PARAMS); return P;
}
// parça değişince: elle ayarlanan değer korunur, yalnız parçanın farkı eklenir
function modGec(P, id, m0, m1) {
  const A = modSetup(id, m0), B = modSetup(id, m1), it = Object.fromEntries([...Object.values(PARAMS).flatMap(g => g.items), ...AXLE_PARAMS].map(i => [i[0], i]));
  const f = (p, a, b) => { for (const k in a) { if (k === 'f' || k === 'r') { if (p[k]) f(p[k], a[k], b[k]); continue; } if (a[k] === b[k] || p[k] === undefined) continue; if (typeof a[k] !== 'number' || Math.abs(p[k] - a[k]) < 1e-3) p[k] = b[k]; else { const i = it[k]; p[k] = +Math.min(i[3], Math.max(i[2], p[k] + b[k] - a[k])).toFixed(4); } } }; f(P, A, B); return P;
}
// Parçanın sahip olduğu ayarlar: parça seçilince bunlar parçanın değerine gelir. Ayar sayfaları da aynı değerleri gösterir, ikinci bir kopya yoktur.
const ANA = { kit: ['f.lift', 'r.lift'], sok: ['f.k', 'r.k', 'f.cb', 'r.cb', 'f.cr', 'r.cr', 'f.arb', 'r.arb', 'f.bump', 'r.bump'], tekerlek: ['R', 'W', 'mu', 'lat', 'mUns', 'tread'], kilit: ['df', 'dr'], motor: ['tq', 'turbo'] };
const yol = (P, y) => { const [a, k] = y.split('.'); return k ? [P[a], k] : [P, a]; }, oku = (P, y) => { const [o, k] = yol(P, y); return o[k]; };
// parçanın ayarı elle değiştirilmiş mi
const parcaElle = (P, id, m, k) => { const F = modSetup(id, m); return !!ANA[k]?.some(y => Math.abs(oku(P, y) - oku(F, y)) > 1e-3); };
const parcaYaz = (P, F, k, d) => { for (const y of ANA[k]) { const [o, n] = yol(P, y), i = AXLE_PARAMS.find(q => q[0] === n) || Object.values(PARAMS).flatMap(g => g.items).find(q => q[0] === n), v = oku(F, y) + (Number.isFinite(d?.[y]) ? d[y] : 0); o[n] = +Math.min(i[3], Math.max(i[2], v)).toFixed(4); } };
// parça değiştir. H: her seçeneğin üstüne yapılan ince ayar; o seçeneğe dönünce geri gelir, hiçbir şey kaybolmaz
function parcaTak(P, id, m0, m1, H = {}) {
  const A = modSetup(id, m0), B = modSetup(id, m1), D = Object.keys(ANA).filter(k => (m0[k] || 0) !== (m1[k] || 0));
  for (const k of D) { const a = k + (m0[k] || 0); if (parcaElle(P, id, m0, k)) H[a] = Object.fromEntries(ANA[k].map(y => [y, +(oku(P, y) - oku(A, y)).toFixed(4)])); else delete H[a]; }
  modGec(P, id, m0, m1); for (const k of D) parcaYaz(P, B, k, H[k + (m1[k] || 0)]); return P;
}
// görünüm: gövde rengi, jant biçimi ve jant rengi. Boş alan fabrika görünümüdür
const PAINT = [['Beyaz', 0xeeece6], ['Gümüş', 0xaeb4b8], ['Füme', 0x43484c], ['Siyah', 0x17181a], ['Bordo', 0x6e1522], ['Kırmızı', 0xb3211c], ['Turuncu', 0xd2611f], ['Sarı', 0xe0a71c], ['Bej', 0xc9b48c], ['Yeşil', 0x2f5a3c], ['Turkuaz', 0x2f8587], ['Mavi', 0x1f5c9e], ['Lacivert', 0x1b2a4a], ['Mor', 0x4d2f7d]];
const RIMS = { celik: ['Çelik', { disc: 10, hole: 0.1 }], kapak: ['Tam kapak', { disc: 20, hole: 0.045, cap: true }], bes: ['Düz kollu', { n: 5, w: 0.3 }], cift: ['Çift kollu', { n: 10, w: 0.13, pair: 0.16 }], sekiz: ['Sekiz kollu', { n: 8, w: 0.17 }], tel: ['İnce kollu', { n: 18, w: 0.07 }], derin: ['Derin', { n: 6, w: 0.24, cukur: 45, dudak: 34 }], ye: ['Y kollu', { n: 6, w: 0.17, catal: 1 }], pervane: ['Pervane', { n: 9, w: 0.17, bukum: 32 }], ag: ['Ağ', { n: 10, w: 0.075, ag: 1, bukum: 26 }], yildiz: ['Yıldız', { n: 5, w: 0.42, sivri: 1 }] };
// jant ince ayarı: [anahtar, ad, en az, en çok, adım, birim, açıklama, yalnız kollu jantta]
const JANT = [['n', 'Kol sayısı', 3, 20, 1, '', '', 1], ['w', 'Kol kalınlığı', 40, 200, 5, '%', '', 1], ['bukum', 'Kol bükümü', -50, 50, 2, '°', 'Kollar pervane gibi kıvrılır.', 1], ['cukur', 'Çukurluk', 0, 100, 5, '%', 'Göbek içeri çekilir, kollar içe doğru iner.', 1], ['dudak', 'Dudak genişliği', 0, 60, 2, '%', 'Kolların önünde kalan derin kenar.', 1], ['gobek', 'Göbek boyu', 60, 180, 5, '%', '', 1]];
const JCOL = [['dc', 'Dudak rengi'], ['gc', 'Göbek rengi'], ['kc', 'Fren kaliperi rengi']], JYUZ = ['Saten', 'Parlak', 'Mat', 'Krom'];
const cleanJant = o => { const j = {}; for (const [k, , a, b] of JANT) if (Number.isFinite(o?.[k])) j[k] = Math.min(b, Math.max(a, Math.round(o[k]))); for (const [k] of JCOL) if (Number.isInteger(o?.[k]) && o[k] >= 0 && o[k] <= 0xffffff) j[k] = o[k]; if (Number.isInteger(o?.yz) && o.yz > 0 && o.yz < JYUZ.length) j.yz = o.yz; if (o?.cv === 0 || o?.cv === 1) j.cv = o.cv; return j; };
const RCOL = [['Gümüş', 0xc9cbcc], ['Antrasit', 0x43474b], ['Siyah', 0x17181a], ['Beyaz', 0xecebe6], ['Altın', 0xb98a2a], ['Bronz', 0x7c5638], ['Kırmızı', 0xa51f1b]];
const cleanLook = o => { const c = v => Number.isInteger(v) && v >= 0 && v <= 0xffffff ? v : null; return { c: c(o?.c), r: typeof o?.r === 'string' && Object.hasOwn(RIMS, o.r) ? o.r : null, rc: c(o?.rc), k: o?.k === 'mat' || o?.k === 'metalik' ? o.k : null, m: cleanMods(o?.m), j: cleanJant(o?.j) }; };
function lookBody(id, look) { const B = CARS[id].body, L = cleanLook(look), K = L.r ? { bead: false, col: 0xc9cbcc, ...RIMS[L.r][1] } : { ...B.rim }; if (L.rc !== null) { K.col = L.rc; K.tint = true; } const J = L.j; if (!K.disc && !K.kapak) { for (const k of ['n', 'bukum', 'cukur', 'dudak', 'gobek']) if (J[k] !== undefined) K[k] = J[k]; if (J.w) K.w = (K.w || 0.26) * J.w / 100; } if (J.cv !== undefined) K.bead = !!J.cv; K.dc = J.dc; K.gc = J.gc; K.yz = J.yz || 0; return { kal: J.kc, ...B, col: L.c ?? B.col, rim: K, kap: L.k, mod: L.m }; }
function makeSetup(id) { const c = CARS[id]; return Object.assign({}, BASE, c.P, { car: id, cutRPM: c.P.rpmMax ?? BASE.rpmMax, f: AX(c.f), r: AX(c.r) }); }
// Play sürümünde marka adı geçmez
if (typeof navigator !== 'undefined' && / YaylanApp\//.test(navigator.userAgent || '')) { CARS.tofas.name = 'Köşeli sedan'; CARS.broadway.name = 'Doksanlar sedanı'; CARS.toros.name = 'Yetmişler sedanı'; }
if (typeof module !== 'undefined') module.exports = { RIMS, JANT, AXLE_PARAMS, PARAMS, CARS, makeSetup, cleanLook, lookBody, MODS, cleanMods, KORNA, modSetup, modGec, ANA, parcaElle, parcaYaz, parcaTak };
