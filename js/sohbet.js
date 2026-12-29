// Odadaki yazılı sohbet. Yazılar odadaki tarayıcılar arasında gider, hiçbir yerde saklanmaz. Gelen yazı yalnız düz metin olarak gösterilir.
'use strict';
{
const G = window.oyun, { keys } = G, { mk, ib, sim } = UI, MAX = 120, HAZIR = ['Selam', 'Bekle', 'Geliyorum', 'Takıldım, halat at', 'Yarışalım mı?', 'Helal'];
const temiz = s => String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX);
const liste = mk('ol', { id: 'sList' }), yazi = mk('input', { id: 'sYaz', type: 'text', maxLength: MAX, placeholder: 'Mesaj yaz', autocomplete: 'off', enterKeyHint: 'send' }), gonder = mk('button', { type: 'submit', className: 'on', textContent: 'Gönder' }), form = mk('form', {}, yazi, gonder, ib('kapat', 'Sohbeti kapat', () => ac(false))); yazi.setAttribute('aria-label', 'Mesaj'); liste.setAttribute('role', 'log'); form.lastChild.type = 'button';
const kutu = mk('section', { id: 'sohbet', hidden: true }, form, mk('div', { className: 'hazir' }, ...HAZIR.map(t => mk('button', { type: 'button', textContent: t, onclick: () => { yolla(t); ac(false); } }))), liste); kutu.setAttribute('aria-label', 'Sohbet'); document.body.append(kutu);
const dugme = ib('sohbet', 'Sohbet', () => { if (!window.MOB?.duzen) ac(!acik); }); dugme.hidden = true; let acik = false, okun = 0;
const say = () => { dugme.dataset.n = okun || ''; dugme.classList.toggle('yeni', okun > 0); };
function ac(v) { acik = v && !!window.NET?.on; kutu.classList.toggle('acik', acik); if (acik) { okun = 0; say(); keys.clear(); window.ISIK?.kapat(); liste.scrollTop = liste.scrollHeight; if (!window.MOB?.on) yazi.focus(); } else yazi.blur(); }
function ekle(ad, renk, t, ben) {
  const e = mk('li', {}, mk('b', { textContent: ad }), mk('span', { textContent: t })); e.style.setProperty('--c', renk); liste.append(e); while (liste.children.length > 40) liste.firstChild.remove(); liste.scrollTop = liste.scrollHeight; setTimeout(() => e.classList.add('eski'), 9000); if (!acik && !ben) { okun = Math.min(99, okun + 1); say(); }
}
function yolla(t) { t = temiz(t); if (!t) return; if (window.NET?.yaz(t)) yazi.value = ''; else G.toast('Biraz yavaş yaz'); }
form.onsubmit = e => { e.preventDefault(); const bos = !temiz(yazi.value); yolla(yazi.value); if (bos || !yazi.value) ac(false); };
yazi.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); ac(false); } });
// odaya girince görünür, çıkınca silinir
let on = false; const step = () => { const n = !!window.NET?.on; if (n === on) return; on = n; dugme.hidden = kutu.hidden = !n; if (!n) { ac(false); liste.replaceChildren(); okun = 0; say(); } };
{ const m = document.getElementById('mbar'); if (m) m.append(dugme); else document.getElementById('dbar').prepend(dugme); }
window.SOHBET = { step, ac, ekle, temiz, get acik() { return acik; } };
}
