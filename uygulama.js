/* ---------- Kayıt: her şey bu cihazda, localStorage içinde ---------- */
const Depo = {
  al(k, v) { try { return JSON.parse(localStorage.getItem('umut-' + k)) ?? v } catch (e) { return v } },
  koy(k, v) { try { localStorage.setItem('umut-' + k, JSON.stringify(v)); return true } catch (e) { return false } }
};
var Ayar = Object.assign({ses: 'oto', hiz: .85, klavye: 'q', ipucu: true, cevap: 'sec', oneri: true}, Depo.al('ayar', {}));
let foto = Depo.al('foto', {}), ekKart = Depo.al('kart', []), gizli = Depo.al('gizli', []),
    ekSoru = Depo.al('soru', []), basamak = Depo.al('basamak', {});

const $ = s => document.querySelector(s);
const kacir = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const kucuk = s => s.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
const buyukBas = s => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
const karistir = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };
const kartlar = () => [...KARTLAR, ...ekKart].filter(k => !gizli.includes(k.id));
const grup = g => kartlar().filter(k => k.grup === g);
const sorular = () => [...SORULAR, ...ekSoru].filter(s => !gizli.includes('s-' + s.id));
const resim = id => foto[id] || (KARTLAR.some(k => k.id === id) || SORULAR.some(s => s.resim === id) ? `resim/${id}.webp` : '');
const gorsel = (id, ad = '') => resim(id) ? `<img src="${kacir(resim(id))}" alt="" class="${foto[id] || KARTLAR.some(k => k.id === id && k.foto) ? 'foto' : ''}">` : `<i class="bos">${kacir(ad.charAt(0))}</i>`;

const IKON = {
  geri: '<svg viewBox="0 0 24 24"><path d="M20 12H5M11 5.500L4.500 12l6.500 6.500"/></svg>',
  dinle: '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L13 19V5L7.500 9.500zM16 9c1.700 1.700 1.700 4.300 0 6M18.500 6.500c3 3 3 8 0 11"/></svg>',
  ipucu: '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M8.500 15C6.500 13.500 5.500 11.800 5.500 9.500a6.500 6.500 0 0 1 13 0c0 2.300-1 4-3 5.500z"/></svg>',
  sil: '<svg viewBox="0 0 24 24"><path d="M9 5h11v14H9l-6-7zM12 9.500l5 5M17 9.500l-5 5"/></svg>'
};
const evDugme = '<a class="ev" href="#" aria-label="Ana sayfa"><img src="resim/ev.webp" alt=""></a>';

/* ---------- Saate göre öneri ----------
   Umut'un istediği kartları saatiyle sayar; kayıt yalnızca bu cihazda durur. Kartların yeri değişmez, öneriler ayrı şeritte çıkar.
   Puan: o saate yakın istekler (yaklaşık bir saat) ağır basar, eski istekler üç haftada yarıya iner. */
const Oneri = (() => {
  const GRUPLAR = ['yiyecek', 'disari', 'ihtiyac'], DK = 60000, GUN = 1440 * DK;
  let kayit = Depo.al('istek', []); // [kart, zaman]
  const sakla = () => Depo.koy('istek', kayit);
  const dakika = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes() };
  function ekle(k, t = Date.now()) {
    if (!Ayar.oneri || !GRUPLAR.includes(k.grup)) return;
    if (kayit.some(([id, z]) => id === k.id && Math.abs(t - z) < 5 * DK)) return; // art arda basmak tek istek sayılır
    kayit = [...kayit.filter(x => t - x[1] < 90 * GUN), [k.id, t]].slice(-2000); sakla();
  }
  // Kart silinirse ya da "istemiyorum" denirse son istek sayılmaz.
  function cikar(k) {
    const i = kayit.findLastIndex(([id, z]) => id === k.id && Date.now() - z < 5 * DK);
    if (i >= 0) { kayit.splice(i, 1); sakla() }
  }
  // {tur: 'saat' | 'sik' | '', kartlar}: bu saatte en az iki kez istenmiş kart yoksa genel olarak sık istenenler
  function simdi(t = Date.now(), n = 4) {
    const m = dakika(t), p = new Map();
    for (const [id, z] of kayit) {
      const fark = Math.abs(m - dakika(z)), f = Math.min(fark, 1440 - fark), eski = .5 ** (Math.max(0, t - z) / (21 * GUN));
      const x = p.get(id) || {saat: 0, puan: 0, hep: 0}; if (f <= 75) x.saat++;
      x.puan += eski * Math.exp(-((f / 50) ** 2) / 2); x.hep += eski; p.set(id, x);
    }
    const l = GRUPLAR.flatMap(grup).filter(k => p.has(k.id)).map(k => ({k, ...p.get(k.id)}));
    const saat = l.filter(x => x.saat >= 2).sort((a, b) => b.puan - a.puan);
    if (saat.length) return {tur: 'saat', kartlar: saat.slice(0, n).map(x => x.k)};
    const sik = l.filter(x => x.hep >= 1.5).sort((a, b) => b.hep - a.hep);
    return {tur: sik.length ? 'sik' : '', kartlar: sik.slice(0, n).map(x => x.k)};
  }
  const DILIM = [['Sabah', 5, 11], ['Öğle', 11, 15], ['Öğleden sonra', 15, 18], ['Akşam', 18, 23], ['Gece', 23, 5]];
  function ozet() {
    return DILIM.map(([ad, a, b]) => {
      const s = new Map();
      for (const [id, z] of kayit) { const h = new Date(z).getHours(); if (a < b ? h >= a && h < b : h >= a || h < b) s.set(id, (s.get(id) || 0) + 1) }
      return {ad, saat: `${a}.00-${b}.00`, l: [...s].map(([id, n]) => ({k: [...KARTLAR, ...ekKart].find(k => k.id === id), n})).filter(x => x.k).sort((x, y) => y.n - x.n).slice(0, 4)};
    });
  }
  return {ekle, cikar, simdi, ozet, al: () => kayit, sil() { kayit = []; sakla() },
    yukle(y) { kayit = (Array.isArray(y) ? y : []).filter(x => Array.isArray(x) && typeof x[0] === 'string' && Number.isFinite(x[1])); return sakla() }};
})();

/* ---------- 1. Konuş: kartlarla cümle ---------- */
const Konus = (() => {
  const SEKME = [['yiyecek', 'Yiyecek', 'pilav'], ['disari', 'Dışarı', 'park'], ['ihtiyac', 'İhtiyaç', 'su']];
  let secili = 'yiyecek', dizi = [], okundu = false;

  // Yer kartı eylemle birleşince ek alır: park + gidelim -> parka gidelim
  function parcalar() {
    return dizi.map((k, i) => {
      const s = dizi[i + 1], o = dizi[i - 1];
      if (k.grup === 'disari' && s && s.grup === 'eylem' && s.id !== 'ver') return {k, ad: k.e || k.ad};
      if (o && o.grup === 'disari' && (k.id === 'istiyorum' || k.id === 'istemiyorum')) return {k, ad: 'gitmek ' + k.ad};
      return {k, ad: k.ad};
    });
  }
  const metin = () => buyukBas(parcalar().map((p, i, a) => p.ad + (p.k.grup === 'kisi' && i < a.length - 1 ? ',' : '')).join(' ')) + '.';

  const dugme = k => `<button type="button" class="kart" data-k="${kacir(k.id)}">${gorsel(k.id, k.ad)}<span>${kacir(k.ad)}</span></button>`;
  function serit() {
    $('#cumle').innerHTML = parcalar().map(p => `<div class="mini g-${p.k.grup}">${gorsel(p.k.id, p.ad)}<span>${kacir(p.ad)}</span></div>`).join('');
    $('#cumle').scrollLeft = 1e5;
    $('#cSil').disabled = $('#cOku').disabled = !dizi.length;
  }
  function ciz() {
    $('#sKisi').innerHTML = grup('kisi').map(dugme).join('');
    $('#sEylem').innerHTML = grup('eylem').map(dugme).join('');
    $('#sekme').innerHTML = SEKME.map(([g, ad, r]) => `<button type="button" data-g="${g}" class="g-${g}" aria-pressed="${g === secili}">${gorsel(r)}<span>${ad}</span></button>`).join('');
    $('#sOrta').className = 'sutun g-' + secili;
    $('#sOrta').innerHTML = grup(secili).map(dugme).join('');
    serit(); oner();
  }
  const SAAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/></svg>';
  function oner() {
    const y = $('#oneri'); y.hidden = !Ayar.oneri; if (y.hidden) return;
    const o = Oneri.simdi();
    y.innerHTML = `<b>${SAAT}<span>${o.tur === 'sik' ? 'Sık istenen' : 'Şimdi'}</span></b>${o.kartlar.map(k => `<button type="button" class="g-${k.grup}" data-k="${kacir(k.id)}">${gorsel(k.id, k.ad)}<span>${kacir(k.ad)}</span></button>`).join('') || '<p>Kullandıkça öğrenir</p>'}`;
  }
  // Cümle kurulurken öneriler yer değiştirmesin.
  const tazele = () => { if (acik === 'konus' && (!dizi.length || okundu)) oner() };
  setInterval(tazele, 5 * 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tazele() });
  $('#konus').addEventListener('click', e => {
    const s = e.target.closest('[data-g]'), b = e.target.closest('[data-k]');
    if (s) { secili = s.dataset.g; ciz(); $('#sOrta').scrollTop = 0; return }
    if (!b) return;
    const k = kartlar().find(k => k.id === b.dataset.k);
    if (okundu || dizi.length >= 8) { dizi = []; okundu = false }
    dizi.push(k); serit();
    if (k.id === 'istemiyorum') dizi.forEach(Oneri.cikar); else Oneri.ekle(k);
    Ses.soyle(parcalar().at(-1).ad);
  });
  $('#cSil').onclick = () => { const k = dizi.pop(); if (k && !okundu) Oneri.cikar(k); okundu = false; serit() };
  $('#cOku').onclick = async () => {
    if (!dizi.length) return;
    okundu = true; $('#cumle').classList.add('okunuyor');
    await Ses.soyle(metin()); $('#cumle').classList.remove('okunuyor');
  };
  return {ac() { dizi = []; okundu = false; ciz() }};
})();

/* ---------- Harf tuşları ---------- */
const Q = ['ertyuıopğü', 'asdfghjklşi', 'zcvbnmöç'], ALF = ['abcçdefg', 'ğhıijklm', 'noöprsş', 'tuüvyz'];
const klavye = rakam => (rakam ? ['1234567890'] : []).concat(Ayar.klavye === 'q' ? Q : ALF)
  .map(s => `<div>${[...s].map(h => `<button type="button" data-h="${h}">${h}</button>`).join('')}</div>`).join('');

/* ---------- 2. Yaz: beş etkinlik ----------
   esle: kelimeyle resmi eşler. eksik: eksik harfi tamamlar. harf: karışık harfleri dizer.
   klavye: soluk yazılı kelimeyi klavyede bulur. resim: gördüğü resmi klavyeyle yazar.
   Yardım her kelimede kendiliğinden azalır (basamak). İpucu kendiliğinden gelmez; istenince görünüp kaybolur
   ve o kelime biraz sonra ipucusuz tekrar sorulur. */
const BASAMAK = ['Kelimeye bakarak yazar', 'Bakar, kelime gizlenir, yazar', 'Kelimeyi görmeden yazar'];
const ETKINLIK = {esle: 'Eşleştir', eksik: 'Eksik harf', harf: 'Harfleri birleştir', klavye: 'Klavyede bul', resim: 'Resmi yaz'};
const SON = {eksik: 2, harf: 1, klavye: 0, resim: 2}; // en yüksek basamak
const anahtar = (mod, id) => mod === 'resim' ? id : mod + ':' + id;
const durum = (id, ilk = 1, son = 2) => { const d = Object.assign({b: ilk, art: 0, log: []}, basamak[id]); d.b = Math.min(d.b, son); return d };
const seviye = (mod, id) => durum(anahtar(mod, id), mod === 'resim' ? 1 : 0, SON[mod]);
function sonuc(mod, kendi) {
  const g = durum('_' + mod); g.log = [...g.log, kendi ? 1 : 0].slice(-10); basamak['_' + mod] = g; Depo.koy('basamak', basamak);
}
function isle(mod, id, kendi) {
  const d = seviye(mod, id);
  d.log = [...d.log, kendi ? 1 : 0].slice(-8);
  d.art = kendi ? Math.max(1, d.art + 1) : Math.min(-1, d.art - 1);
  if (d.art >= 2 && d.b < SON[mod]) { d.b++; d.art = 0 }
  if (d.art <= -2 && d.b > 0) { d.b--; d.art = 0 }
  basamak[anahtar(mod, id)] = d; sonuc(mod, kendi);
}

const Yaz = (() => {
  const kok = $('#yaz'), TUR = 5;
  let mod = null, sira = [], tepsi = [], hedef = null, harf, yeri, taslar, ipucu, yanlis, kilit, sayac, bekle, duydu, es;

  const kelimeler = () => grup('yiyecek');
  const zaman = (f, ms) => { clearTimeout(sayac); sayac = setTimeout(f, ms) };
  function dur() { clearTimeout(sayac); clearTimeout(bekle); clearTimeout(goster.z); kok.classList.remove('bakiyor', 'sira-sende') }
  const geri = `<button type="button" class="arac" data-is="menu" aria-label="Etkinliklere dön">${IKON.geri}</button>`;

  function menu() {
    dur(); Ses.sus(); mod = null; hedef = null;
    const kutu = s => `<u>${[...s].map(h => `<s class="${h === '_' ? 'yok' : ''}">${h === '_' ? '' : h}</s>`).join('')}</u>`, r = id => gorsel(id);
    const ornek = {esle: r('balik') + '<u class="cizgi"></u><em>balık</em>', eksik: r('karpuz') + kutu('kar_uz'), harf: `<u class="daginik">${[...'livap'].map(h => `<s>${h}</s>`).join('')}</u>`, klavye: '<u class="tuscuk"><s>a</s><s>s</s><s class="bas">d</s><s>f</s></u>', resim: r('dondurma') + kutu('____')};
    kok.innerHTML = `<header class="ust">${evDugme}<h1>Yaz</h1></header><div class="etkinlikler">${Object.entries(ETKINLIK).map(([m, ad]) => `<button type="button" class="e-${m}" data-mod="${m}"><b>${ad}</b><span class="ornek" aria-hidden="true">${ornek[m]}</span></button>`).join('')}</div>`;
  }
  function basla(m) {
    mod = m;
    if (mod === 'esle') return esBasla();
    sira = karistir(kelimeler()).slice(0, TUR).map(k => ({k, tekrar: false}));
    tepsi = []; tepsi.boy = sira.length; soru();
  }

  /* Harfle çalışan dört etkinlik */
  function soru() {
    dur();
    if (!sira.length) return bitis();
    hedef = sira.shift(); harf = [...kucuk(hedef.k.ad)]; yeri = harf.map(h => h === ' ' ? ' ' : null);
    ipucu = 0; yanlis = 0; kilit = false;
    const b = seviye(mod, hedef.k.id).b, h = harf.filter(x => x !== ' ');
    const fazla = (n, ...d) => karistir([...'aeıioöuübcçdfgğhjklmnprsştvyz'].filter(x => !h.includes(x) && !d.includes(x))).slice(0, n);
    taslar = null;
    if (mod === 'harf') {
      do taslar = karistir([...h, ...(b ? fazla(3) : [])]); while (taslar.length > 2 && new Set(h).size > 1 && taslar.join('') === h.join(''));
    } else if (mod === 'eksik') {
      const yer = harf.map((x, i) => i).filter(i => harf[i] !== ' '), n = Math.min(b + 1, Math.max(1, yer.length - 1)), eksik = karistir(yer).slice(0, n);
      yer.forEach(i => { if (!eksik.includes(i)) yeri[i] = {h: harf[i], ok: true, verili: true} });
      if (b < 2) taslar = karistir([...eksik.map(i => harf[i]), ...fazla(3)]);
    }
    kok.innerHTML = `<header class="ust">${geri}<div class="tepsi" aria-label="Tepsi">${Array.from({length: tepsi.boy}, (_, i) => `<i>${tepsi[i] ? gorsel(tepsi[i].k.id, tepsi[i].k.ad) + (tepsi[i].kendi ? '<img class="yildiz" src="resim/yildiz.webp" alt="yıldız">' : '') : ''}</i>`).join('')}</div></header>
      <div class="yazim m-${mod}">
        <div class="resimlik">${gorsel(hedef.k.id, hedef.k.ad)}<div id="goster" aria-live="polite"></div></div>
        <div class="is">
          <div class="kutular" style="--n:${harf.length}">${harf.map((x, i) => x === ' ' ? '<s></s>' : `<b data-i="${i}"${mod === 'klavye' ? ` data-soluk="${x}"` : ''}></b>`).join('')}</div>
          <p id="soz" aria-live="polite"></p>
          <div class="tuslar ${taslar ? 'taslar' : 'klavye'}">${taslar ? taslar.map((x, i) => `<button type="button" data-t="${i}">${x}</button>`).join('') : klavye(false)}</div>
          <div class="alt">${mod === 'klavye' ? '' : `<button type="button" class="arac" data-is="sil" aria-label="Son harfi sil">${IKON.sil}</button>`}${Ayar.ipucu ? `<button type="button" class="ipucu" data-is="ipucu">${IKON.ipucu}İpucu</button>` : ''}</div>
        </div>
      </div>`;
    if (hedef.tekrar && mod !== 'klavye') Ses.soyle('Şimdi ipucusuz yazalım.');
    else if (mod !== 'resim') { duydu = hedef; Ses.soyle(hedef.k.ad) }
    else if (b === 0) Ses.soyle('Bak ve yaz.');
    else if (b === 1) {
      kilit = true; kok.classList.add('bakiyor'); goster(hedef.k.ad, 3000); Ses.soyle(hedef.k.ad);
      zaman(() => { kilit = false; kok.classList.remove('bakiyor'); Ses.soyle('Şimdi sen yaz.'); bekleme() }, 3000);
    }
    if (mod === 'resim' && b === 0) goster(hedef.k.ad, 0);
    ciz(); bekleme();
  }
  function goster(t, ms) {
    const g = $('#goster'); if (!g) return;
    g.textContent = t; g.classList.add('var');
    clearTimeout(goster.z);
    if (ms) goster.z = setTimeout(() => { g.classList.remove('var'); g.textContent = '' }, ms);
  }
  // Beklerse cevap gelmez, yalnızca sıradaki kutu hafifçe belirir.
  function bekleme() {
    clearTimeout(bekle); kok.classList.remove('sira-sende');
    bekle = setTimeout(() => kok.classList.add('sira-sende'), 8000);
  }
  const bosluk = () => yeri.indexOf(null);
  function ciz() {
    const s = bosluk();
    kok.querySelectorAll('.kutular b').forEach(b => { const i = +b.dataset.i, v = yeri[i]; b.textContent = v ? v.h : ''; b.className = (v ? 'dolu' : '') + (v && v.verili ? ' verili' : v && v.ok ? ' ok' : '') + (i === s ? ' simdi' : '') });
    if (taslar) kok.querySelectorAll('[data-t]').forEach(t => { t.disabled = yeri.some(v => v && v.t === +t.dataset.t) });
  }
  function isikla(sec, sinif, ms) { const t = kok.querySelector(sec); if (!t) return; t.classList.add(sinif); setTimeout(() => t.classList.remove(sinif), ms) }
  function koy(h, t) {
    const s = bosluk(); if (!hedef || kilit || s < 0) return;
    if (mod === 'klavye' && h !== harf[s]) { yanlis++; isikla(`[data-h="${h}"]`, 'salla', 450); isikla(`[data-h="${harf[s]}"]`, 'parla', 900); bekleme(); return }
    yeri[s] = {h, t, ok: mod === 'klavye'}; ciz(); bekleme();
    if (bosluk() < 0) { kilit = true; zaman(bak, 450) }
  }
  function sil() {
    if (kilit || !hedef) return;
    for (let i = yeri.length - 1; i >= 0; i--) if (yeri[i] && yeri[i] !== ' ' && !yeri[i].ok) { yeri[i] = null; break }
    ciz(); bekleme();
  }
  function bak() {
    if (harf.every((h, i) => h === ' ' || yeri[i].h === h)) return dogru();
    yanlis++;
    kok.querySelector('.kutular').classList.add('salla'); Ses.soyle('Bir daha dene.');
    zaman(() => {
      yeri = yeri.map((v, i) => v === ' ' ? v : v.h === harf[i] ? {...v, ok: true} : null);
      kok.querySelector('.kutular').classList.remove('salla'); kilit = false; ciz(); bekleme();
    }, 900);
  }
  async function dogru() {
    dur();
    const kendi = ipucu === 0 && yanlis === 0, k = hedef.k, simdi = hedef;
    isle(mod, k.id, kendi);
    yeri = yeri.map(v => v === ' ' ? v : {...v, ok: true, verili: false}); ciz(); goster('', 1);
    if (kendi || hedef.tekrar) tepsi.push({k, kendi}); else sira.splice(Math.min(1, sira.length), 0, {k, tekrar: true});
    $('#soz').textContent = k.ad + ' istiyorum';
    kok.querySelector('.tuslar').outerHTML = `<div class="son">${kendi ? '<img src="resim/yildiz.webp" alt="yıldız">' : ''}<button type="button" class="buyuk" data-is="devam">Devam</button></div>`;
    kok.querySelector('.alt').remove();
    await Ses.soyle(buyukBas(k.ad) + ' istiyorum.');
    if (hedef === simdi && kok.querySelector('.son')) Ses.soyle(kendi ? 'Harika, kendin yazdın!' : 'Aferin, yazdın.');
  }
  // 1: kelimeyi duyar (yardım sayılmaz) 2: sıradaki harf görünüp kaybolur 3: kelimenin tamamı görünüp kaybolur
  function ipucuVer() {
    if (kilit || !hedef) return;
    bekleme();
    if (mod === 'klavye') { ipucu++; isikla(`[data-h="${harf[bosluk()]}"]`, 'parla', 1400); return }
    if (duydu !== hedef) { duydu = hedef; Ses.soyle(hedef.k.ad); return }
    ipucu++;
    if (ipucu === 1) { const i = harf.findIndex((h, i) => h !== ' ' && (!yeri[i] || yeri[i].h !== h)); goster(harf[Math.max(0, i)], 1400) }
    else { goster(hedef.k.ad, 2000); Ses.soyle(hedef.k.ad) }
  }

  /* Eşleştir: solda resimler, sağda kelimeler. Önce birine, sonra eşine dokunur. */
  function esBasla() {
    const k = karistir(kelimeler()).slice(0, 8); hedef = null; tepsi = []; tepsi.boy = k.length;
    es = {turlar: k.length > 5 ? [k.slice(0, Math.ceil(k.length / 2)), k.slice(Math.ceil(k.length / 2))] : [k]}; esTur();
  }
  function esTur() {
    dur();
    if (!es.turlar.length) return bitis();
    es.tur = es.turlar.shift(); es.secili = null; es.tamam = []; es.hata = {}; es.kelime = karistir(es.tur);
    if (es.tur.length > 2) while (es.kelime.every((k, i) => k === es.tur[i])) es.kelime = karistir(es.tur);
    kok.innerHTML = `<header class="ust">${geri}<h1>Eşleştir</h1></header>
      <div class="esle" style="--s:${es.tur.length}">${es.tur.map((k, i) => `<button type="button" class="kart" data-es="r" data-id="${kacir(k.id)}" aria-label="${kacir(k.ad)} resmi" style="--i:${i + 1};--y:1">${gorsel(k.id, k.ad)}</button>`).join('')}${es.kelime.map((k, i) => `<button type="button" class="kart" data-es="k" data-id="${kacir(k.id)}" style="--i:${i + 1};--y:2">${kacir(k.ad)}</button>`).join('')}<svg class="bag" aria-hidden="true"></svg></div>`;
  }
  // Eşlenen resimle kelimeyi, aralarındaki boşluktan geçen bir çizgiyle bağlar.
  function cizgiler() {
    const svg = kok.querySelector('.bag'); if (!svg) return;
    const o = svg.getBoundingClientRect();
    const yan = !matchMedia('(max-height:480px) and (orientation:landscape)').matches; // yatay telefonda kelimeler resimlerin altında
    svg.innerHTML = es.tamam.map((id, i) => {
      const [a, b] = ['r', 'k'].map(t => [...kok.querySelectorAll(`[data-es=${t}]`)].find(x => x.dataset.id === id).getBoundingClientRect());
      const n = yan ? [a.right, a.top + a.height / 2, b.left, b.top + b.height / 2] : [a.left + a.width / 2, a.bottom, b.left + b.width / 2, b.top];
      return `<line class="es${i}" x1="${n[0] - o.left}" y1="${n[1] - o.top}" x2="${n[2] - o.left}" y2="${n[3] - o.top}"/>`;
    }).join('');
  }
  addEventListener('resize', cizgiler);
  async function esSec(b) {
    const {es: tur, id} = b.dataset;
    if (es.tamam.includes(id)) return;
    const o = es.secili;
    if (!o || o.dataset.es === tur) { o?.classList.remove('secili'); es.secili = b; b.classList.add('secili'); if (tur === 'k') Ses.soyle(es.tur.find(k => k.id === id).ad); return }
    const k = es.tur.find(k => k.id === id);
    if (o.dataset.id !== id) {
      [o, b].forEach(x => { es.hata[x.dataset.id] = 1 });
      b.classList.add('salla'); setTimeout(() => b.classList.remove('salla'), 700); Ses.soyle('Bir daha dene.'); return;
    }
    es.secili = null; o.classList.remove('secili');
    [o, b].forEach(x => x.classList.add('es', 'es' + es.tamam.length)); es.tamam.push(id); cizgiler();
    const kendi = !es.hata[id], simdi = es.tur; tepsi.push({k, kendi}); sonuc('esle', kendi);
    await Ses.soyle(k.ad);
    if (es.tamam.length === simdi.length && es.tur === simdi && mod === 'esle' && !kok.querySelector('.buyuk')) kok.insertAdjacentHTML('beforeend', '<button type="button" class="buyuk" data-is="devam">Devam</button>');
    cizgiler();
  }

  function bitis() {
    dur(); hedef = null;
    kok.innerHTML = `<header class="ust">${geri}<h1>Tepsi doldu!</h1></header>
      <div class="raf dolu">${tepsi.map(x => `<div class="kart">${gorsel(x.k.id, x.k.ad)}<span>${kacir(x.k.ad)}</span>${x.kendi ? '<img class="yildiz" src="resim/yildiz.webp" alt="yıldız">' : ''}</div>`).join('')}</div>
      <button type="button" class="buyuk" data-is="yine">Bir daha</button>`;
  }
  const IS = {sil, ipucu: ipucuVer, devam: () => mod === 'esle' ? esTur() : soru(), menu, yine: () => basla(mod)};
  kok.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mod) basla(b.dataset.mod);
    else if (b.dataset.es) esSec(b);
    else if (b.dataset.t) koy(taslar[b.dataset.t], +b.dataset.t);
    else if (b.dataset.h) koy(b.dataset.h, -1);
    else IS[b.dataset.is]?.();
  });
  function tus(e) {
    if (!kok.querySelector('.tuslar')) return;
    if (e.key === 'Backspace') return sil();
    const h = kucuk(e.key); if ([...h].length !== 1) return;
    if (!taslar) { if (/[a-zçğıöşü]/.test(h)) koy(h, -1); return }
    const t = taslar.findIndex((x, i) => x === h && !yeri.some(v => v && v.t === i));
    if (t >= 0) koy(h, t);
  }
  return {ac: menu, dur() { dur(); hedef = null; mod = null }, tus};
})();

/* ---------- 3. Cevapla: sesli ve yazılı soru ----------
   Seçerek: bütün soruların cevapları kart olarak durur, doğru kelimeyi seçer. Yazarak: klavyeyle yazar. */
const Cevapla = (() => {
  const kok = $('#cevapla');
  let sira = [], toplam = 0, biten = 0, s, yazi, ipucu, tekrar, yanlis, tamam, z, secilen = null;
  const listesi = s => s.liste ? grup(s.liste) : [];
  const beklenen = s => s.cevap[0] || kucuk(listesi(s)[0]?.ad || '');

  const kartYazi = s => s.kart || buyukBas(beklenen(s));
  function secenekler(s) {
    const d = kartYazi(s), l = [...new Set(sorular().map(kartYazi))].filter(x => x && x !== d && !uyar(s, x));
    return karistir([d, ...karistir(l).slice(0, 11)]);
  }
  function basla() { sira = karistir(sorular()).map(s => ({s, tekrar: false})); toplam = sira.length; biten = 0; sor() }
  function sor() {
    clearTimeout(z);
    if (!sira.length) return bitis();
    ({s, tekrar} = sira.shift()); yazi = ''; ipucu = 0; yanlis = 0; tamam = false;
    const sec = Ayar.cevap !== 'yaz';
    kok.innerHTML = `<header class="ust">${evDugme}<div class="noktalar">${Array.from({length: toplam}, (_, i) => `<i class="${i < biten ? 'var' : ''}"></i>`).join('')}</div></header>
      <div class="sorma">
        <button type="button" class="soru" data-is="dinle" aria-label="Soruyu dinle">${IKON.dinle}<span>${kacir(s.soru)}</span></button>
        <div id="ipucuYeri" aria-live="polite"></div>
        <div class="cevapKutu" id="cevapKutu" aria-live="polite" ${sec ? 'hidden' : ''}></div>
        <p id="cSoz" aria-live="polite"></p>
        ${sec ? `<div class="secenek">${secenekler(s).map(x => `<button type="button" data-sec="${kacir(x)}">${kacir(x)}</button>`).join('')}</div>` : `<div class="tuslar klavye">${klavye(true)}</div>`}
        <div class="alt">${sec ? '' : `<button type="button" class="arac" data-is="sil" aria-label="Son harfi sil">${IKON.sil}</button><button type="button" class="bosTus" data-h=" " aria-label="Boşluk">boşluk</button>`}${Ayar.ipucu ? `<button type="button" class="ipucu" data-is="ipucu">${IKON.ipucu}İpucu</button>` : ''}${sec ? '' : '<button type="button" class="tamam" data-is="tamam">Tamam</button>'}</div>
      </div>`;
    ciz(); Ses.soyle(s.soru);
  }
  function ciz() { $('#cevapKutu').textContent = yazi; const t = kok.querySelector('.tamam'); if (t) t.disabled = !yazi.trim() }
  function ekle(h) { if (tamam || yazi.length >= 24 || (h === ' ' && !yazi)) return; yazi += h; $('#cSoz').textContent = ''; ciz() }
  function sil() { if (!tamam) { yazi = yazi.slice(0, -1); ciz() } }
  function uyar(s, metin) {
    const y = ' ' + kucuk(metin) + ' ', ic = x => x && y.includes(' ' + kucuk(x) + ' ');
    const k = listesi(s).find(k => ic(k.ad) || ic(k.e));
    if (k) return {c: k.ad, e: k.e || k.ad};
    const c = s.cevap.find(ic); return c ? {c, e: c} : null;
  }
  async function bak() {
    if (tamam || !yazi.trim()) return;
    const m = uyar(s, yazi), kart = secilen; secilen = null;
    if (!m) {
      yanlis++; $('#cSoz').textContent = 'Bir daha dene'; const k = kart || $('#cevapKutu'); k.classList.add('salla');
      z = setTimeout(() => k.classList.remove('salla'), 700);
      const simdi = s; await Ses.soyle('Bir daha dene.'); if (s === simdi && !tamam) Ses.soyle(s.soru);
      return;
    }
    tamam = true;
    const kendi = !ipucu && !yanlis, cumle = buyukBas((s.tam || '{c}').replace('{c}', m.c).replace('{e}', m.e));
    if (kendi || tekrar) biten++; else sira.push({s, tekrar: true});
    $('#cevapKutu').hidden = false; $('#cevapKutu').classList.add('ok');
    $('#ipucuYeri').innerHTML = ''; $('#cSoz').textContent = cumle;
    kok.querySelector('.tuslar,.secenek').outerHTML = `<div class="son">${kendi ? '<img src="resim/yildiz.webp" alt="yıldız">' : ''}<button type="button" class="buyuk" data-is="devam">Devam</button></div>`;
    kok.querySelector('.alt').remove();
    Ses.soyle(cumle);
  }
  // Dinlemek yardım sayılmaz. Yazarken ipucu sırası: resim, ilk harf, cevabın tamamı. Harf ve cevap görünüp kaybolur.
  function ipucuVer() {
    ipucu++;
    const y = $('#ipucuYeri'), r = s.liste && !s.cevap.length ? listesi(s).slice(0, 4).map(k => gorsel(k.id, k.ad)).join('') : s.resim ? gorsel(s.resim) : '';
    const adim = r ? ipucu : ipucu + 1, c = beklenen(s);
    clearTimeout(ipucuVer.z);
    const kartlar = [...kok.querySelectorAll('[data-sec]')];
    if (kartlar.length && adim > 1) { // seçerek: önce kartlar üçe iner, sonra doğru kart bir an parlar
      const d = kartlar.find(x => x.dataset.sec === kartYazi(s));
      if (adim === 2) karistir(kartlar.filter(x => x !== d)).slice(2).forEach(x => { x.disabled = true });
      else { d.classList.add('parla'); ipucuVer.z = setTimeout(() => d.classList.remove('parla'), 1400) }
      return;
    }
    if (adim === 1) { y.innerHTML = r; return }
    y.innerHTML = `<b>${kacir(adim === 2 ? [...c][0] : c)}</b>`;
    ipucuVer.z = setTimeout(() => { y.innerHTML = r }, adim === 2 ? 1400 : 2000);
  }
  function bitis() {
    kok.innerHTML = `<header class="ust">${evDugme}<h1>Bitti!</h1></header><div class="bitis"><img src="resim/yildiz.webp" alt=""><p>Bütün soruları cevapladın.</p></div><button type="button" class="buyuk" data-is="bastan">Bir daha</button>`;
    Ses.soyle('Bitti.');
  }
  const IS = {dinle: () => Ses.soyle(s.soru), sil, tamam: bak, ipucu: ipucuVer, devam: sor, bastan: basla};
  kok.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.sec) { if (!tamam) { yazi = b.dataset.sec; secilen = b; ciz(); bak() } } else b.dataset.h ? ekle(b.dataset.h) : IS[b.dataset.is]?.() });
  function tus(e) {
    if (!kok.querySelector('.tuslar')) return;
    if (e.key === 'Backspace') sil(); else if (e.key === 'Enter') { e.preventDefault(); bak() }
    else { const h = e.key === ' ' ? ' ' : kucuk(e.key); if (/^[a-zçğıöşü0-9 ]$/.test(h)) { e.preventDefault(); ekle(h) } }
  }
  return {ac: basla, dur() { clearTimeout(z); s = null; tamam = true }, tus};
})();

/* ---------- Öğretmen bölümü ---------- */
const Ogretmen = (() => {
  const kok = $('#ogretmen'), GRUP = {kisi: 'Kişiler', yiyecek: 'Yiyecekler', disari: 'Dışarı', ihtiyac: 'İhtiyaçlar', eylem: 'Eylemler'};
  let yeniFoto = null;
  const tumu = () => [...KARTLAR, ...ekKart];

  function ciz() {
    const kart = k => { const g = gizli.includes(k.id), ek = ekKart.includes(k);
      return `<li class="${g ? 'gizli' : ''}">${gorsel(k.id, k.ad)}<b>${kacir(k.ad)}</b><span><label class="kucuk">Fotoğraf<input type="file" accept="image/*" data-foto="${kacir(k.id)}"></label>${foto[k.id] && !ek ? `<button type="button" class="kucuk" data-geri="${kacir(k.id)}">Resme dön</button>` : ''}${ek ? `<button type="button" class="kucuk" data-sil="${kacir(k.id)}">Sil</button>` : `<button type="button" class="kucuk" data-gizle="${kacir(k.id)}">${g ? 'Göster' : 'Gizle'}</button>`}</span></li>` };
    kok.innerHTML = `<header class="ust">${evDugme}<h1>Öğretmen</h1></header><div class="panel">
    <p class="not">Eklediğiniz fotoğraf, kelime ve sorular yalnızca bu cihazda saklanır, internete gönderilmez. Başka bir telefona taşımak için en alttan yedek alın.</p>
    <p id="uyari" role="status"></p>
    <section><h2>Kendi sesiniz</h2>
      <p>Kelimeleri kendi sesinizle kaydedin, oyunlarda onlar çalsın. Hazır kartlar zaten Alperen'in sesiyle okunur; burası en çok yeni eklediğiniz kelimeler için işe yarar. Kaydı olmayan kelimeleri telefonun sesi okur.</p>
      <div id="kayitYeri"></div></section>
    <section><h2>Yaz bölümü nasıl gidiyor?</h2>
      <p>Her etkinliğin son on denemesi. Dolu kutucuk yardımsız ve hatasız demek.</p>
      <ul class="basamaklar">${Object.entries(ETKINLIK).map(([m, ad]) => `<li><b>${ad}</b><em>${durum('_' + m).log.map(x => `<i class="${x ? 'var' : ''}"></i>`).join('') || 'henüz deneme yok'}</em></li>`).join('')}</ul></section>
    <section><h2>Hangi saatte ne istiyor?</h2>
      <p>Konuş sayfasında dokunduğu yiyecek, yer ve ihtiyaç kartları saatiyle sayılır. Bir kart aynı saatlerde en az iki kez istenince o saatlerde üstteki şeritte öne çıkar. Bu kayıt yalnızca bu cihazda durur.</p>
      <ul class="basamaklar saatler">${Oneri.ozet().map(d => `<li><b>${d.ad}<small>${d.saat}</small></b><em>${d.l.map(x => `<span>${kacir(x.k.ad)} <strong>${x.n}</strong></span>`).join('') || 'henüz kayıt yok'}</em></li>`).join('')}</ul>
      <p>Kartları siz denediyseniz, Umut kullanmaya başlamadan önce kayıtları silin.</p>
      <button type="button" class="kucuk" id="istekSil">Saat kayıtlarını sil</button></section>
    <section><h2>Resmi yaz: kelime basamakları</h2>
      <p>Bir kelimeyi üst üste iki kez yardımsız yazınca basamak kendiliğinden yükselir, iki kez yardım alınca bir basamak iner. Eksik harf ve Harfleri birleştir de aynı şekilde kendiliğinden zorlaşır.</p>
      <ul class="basamaklar">${grup('yiyecek').map(k => { const d = durum(k.id); return `<li>${gorsel(k.id, k.ad)}<b>${kacir(k.ad)}</b><em>${d.log.map(x => `<i class="${x ? 'var' : ''}"></i>`).join('') || 'henüz deneme yok'}</em><select id="b-${kacir(k.id)}" data-bas="${kacir(k.id)}" aria-label="${kacir(k.ad)} basamağı">${BASAMAK.map((x, i) => `<option value="${i}" ${i === d.b ? 'selected' : ''}>${i + 1}. ${x}</option>`).join('')}</select></li>` }).join('')}</ul></section>
    <section><h2>Yeni kart</h2>
      <form id="kartF"><label>Kelime<input id="kAd" required maxlength="24" autocomplete="off"></label>
      <label>Nerede dursun?<select id="kGrup">${['yiyecek', 'kisi', 'disari', 'ihtiyac'].map(g => `<option value="${g}">${GRUP[g]}</option>`).join('')}</select></label>
      <label id="kEk" hidden>"Gidelim" ile okunuşu<input id="kE" maxlength="24" placeholder="sinemaya" autocomplete="off"></label>
      <label>Fotoğraf<input id="kFoto" type="file" accept="image/*"></label><button class="buyuk">Kartı ekle</button></form>
      <p>Yiyeceklere eklediğiniz her kelime yazma oyununa da girer.</p></section>
    <section><h2>Sorular</h2>
      <ul class="sorular">${[...SORULAR, ...ekSoru].map(s => { const g = gizli.includes('s-' + s.id), ek = ekSoru.includes(s); return `<li class="${g ? 'gizli' : ''}"><b>${kacir(s.soru)}</b><small>${kacir([...s.cevap, s.liste ? GRUP[s.liste] + ' kartlarından biri' : ''].filter(Boolean).join(', '))}</small>${ek ? `<button type="button" class="kucuk" data-ssil="${kacir(s.id)}">Sil</button>` : `<button type="button" class="kucuk" data-gizle="s-${kacir(s.id)}">${g ? 'Göster' : 'Gizle'}</button>`}</li>` }).join('')}</ul>
      <form id="soruF"><label>Yeni soru<input id="sSoru" required maxlength="80" placeholder="Hangi okula gidiyorsun?" autocomplete="off"></label>
      <label>Doğru cevaplar (virgülle ayırın)<input id="sCevap" required maxlength="120" autocomplete="off"></label><button class="buyuk">Soruyu ekle</button></form></section>
    <section><h2>Ayarlar</h2><div class="ayar">
      <label>Soruları cevaplama<select id="aCevap"><option value="sec">Kelime kartı seçerek</option><option value="yaz">Klavyeyle yazarak</option></select></label>
      <label>Klavye sırası<select id="aKlavye"><option value="q">Telefondaki gibi (Q)</option><option value="alf">Alfabe sırası</option></select></label>
      <label>İpucu düğmesi<select id="aIpucu"><option value="1">Görünsün</option><option value="">Görünmesin</option></select></label>
      <label>Saate göre öneri<select id="aOneri"><option value="1">Açık</option><option value="">Kapalı</option></select></label>
      <label>Ses<select id="aSes"><option value="oto">Alperen'in sesi</option><option value="cihaz">Telefonun sesi</option></select></label>
      <label>Konuşma hızı<select id="aHiz"><option value="0.7">Yavaş</option><option value="0.85">Orta</option><option value="1">Normal</option></select></label>
      <button type="button" class="kucuk" id="dene">Sesi dene</button></div>
      <p id="sesNot">${Ses.turkce() ? '' : 'Bu cihazda Türkçe ses bulunamadı. Hazır kartlar yine okunur; yeni eklediğiniz kelimelerin okunması için telefonun ayarlarından Türkçe ses indirin.'}</p></section>
    <section><h2>Kartlar ve fotoğraflar</h2><p>Gerçek kişilerin ve evdeki yemeklerin fotoğraflarını koyabilirsiniz.</p>
      ${Object.entries(GRUP).map(([g, ad]) => `<h3>${ad}</h3><ul class="kartlar">${tumu().filter(k => k.grup === g).map(kart).join('')}</ul>`).join('')}</section>
    <section><h2>Yedek</h2><p>Fotoğraflar, kayıtlar, kelimeler ve sorular tek dosyada toplanır. Dosyayı öbür telefona gönderip orada “Yedekten yükle” deyin. Yüklemek, o telefondakilerin yerine geçer.</p>
      <p class="ikili"><button type="button" class="kucuk" id="yedekAl">Yedek al</button><label class="kucuk">Yedekten yükle<input type="file" id="yedekYukle" accept=".json,application/json"></label></p></section></div>`;
    kayitCiz();
    $('#aCevap').value = Ayar.cevap === 'yaz' ? 'yaz' : 'sec'; $('#aKlavye').value = Ayar.klavye; $('#aIpucu').value = Ayar.ipucu ? '1' : ''; $('#aOneri').value = Ayar.oneri ? '1' : ''; $('#aSes').value = Ayar.ses === 'cihaz' ? 'cihaz' : 'oto'; $('#aHiz').value = String(Ayar.hiz);
  }

  /* Kendi sesiyle kayıt: metinler tek tek gelir */
  let kacinci = 0, kaydedici = null;
  const okunacak = () => {
    const k = kartlar(), l = [...k.map(x => x.ad), ...k.filter(x => x.grup === 'disari' && x.e && x.e !== x.ad).map(x => x.e), 'gitmek istiyorum', 'gitmek istemiyorum',
      ...sorular().map(x => x.soru), ...sorular().map(x => x.tam).filter(x => !x.includes('{')), ...ekSoru.flatMap(x => x.cevap),
      'Bak ve yaz', 'Şimdi sen yaz', 'Bir daha dene', 'Harika, kendin yazdın', 'Aferin, yazdın', 'Şimdi ipucusuz yazalım', 'Bitti'];
    const g = new Set(); return l.filter(x => !g.has(Ses.kucuk(x)) && g.add(Ses.kucuk(x)));
  };
  function kayitCiz() {
    const y = $('#kayitYeri'); if (!y) return;
    const l = okunacak(), var_ = x => Ses.kendi.has(Ses.kucuk(x)); kacinci = (kacinci + l.length) % l.length; const m = l[kacinci], k = var_(m);
    y.innerHTML = `<div class="kayit ${kaydedici ? 'suruyor' : ''}"><small>${kacinci + 1} / ${l.length}, kayıtlı: ${l.filter(var_).length}</small><b>${kacir(m)}</b>
      <button type="button" class="buyuk" data-kay="${kaydedici ? 'bitir' : 'basla'}">${kaydedici ? 'Bitir' : k ? 'Yeniden kaydet' : 'Kaydet'}</button>
      <p class="ikili"><button type="button" class="kucuk" data-kay="geri" ${kaydedici ? 'disabled' : ''}>Önceki</button><button type="button" class="kucuk" data-kay="dinle" ${k && !kaydedici ? '' : 'disabled'}>Dinle</button><button type="button" class="kucuk" data-kay="sil" ${k && !kaydedici ? '' : 'disabled'}>Kaydı sil</button><button type="button" class="kucuk" data-kay="ileri" ${kaydedici ? 'disabled' : ''}>Sonraki</button></p>
      <p id="kayitNot" role="status"></p></div>`;
  }
  const kayitNot = t => { const n = $('#kayitNot'); if (n) n.textContent = t };
  const KAYIT = {
    ileri() { kacinci++; kayitCiz() }, geri() { kacinci--; kayitCiz() },
    dinle() { Ses.soyle(okunacak()[kacinci]) },
    async sil() { await Ses.kayitSil(okunacak()[kacinci]); kayitCiz() },
    bitir() { if (kaydedici?.state === 'recording') kaydedici.stop() },
    async basla() {
      const metin = okunacak()[kacinci]; Ses.sus();
      let akis; Ses.oturum('play-and-record'); try { akis = await navigator.mediaDevices.getUserMedia({audio: true}) } catch (e) { Ses.oturum('playback'); return kayitNot('Mikrofona ulaşılamadı. Tarayıcının sorduğu mikrofon iznini verin. Önizleme sayfasında kayıt çalışmaz, umutkagan.tr üzerinden deneyin.') }
      const p = [], r = new MediaRecorder(akis); kaydedici = r;
      const sure = setTimeout(() => KAYIT.bitir(), 8000);
      r.ondataavailable = e => p.push(e.data);
      r.onstop = async () => {
        clearTimeout(sure); akis.getTracks().forEach(t => t.stop()); kaydedici = null; Ses.oturum('playback');
        let not = 'Ses duyulmadı, bir daha deneyin.', oldu = false;
        try { const w = await Ses.wavYap(await new Blob(p, {type: r.mimeType}).arrayBuffer()); if (w) { await Ses.kaydet(metin, w); oldu = true; not = 'Kaydedildi.' } } catch (e) { not = 'Kayıt saklanamadı, bir daha deneyin.' }
        kayitCiz(); kayitNot(not); if (oldu && acik === 'ogretmen') Ses.soyle(metin);
      };
      r.start(); kayitCiz();
    }
  };
  /* Yedek */
  const b64 = b => new Promise(son => { const r = new FileReader(); r.onload = () => son(r.result.split(',')[1]); r.readAsDataURL(new Blob([b])) });
  async function yedekAl() {
    await Ses.hazir; const sesler = {};
    for (const [k, v] of Ses.kendi) sesler[k] = await b64(v.wav);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({tur: 'umut-yedek', foto, kart: ekKart, gizli, soru: ekSoru, basamak, istek: Oneri.al(), ayar: Ayar, sesler})], {type: 'application/json'}));
    a.download = 'umut-yedek.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); uyari('Yedek dosyası hazırlandı.');
  }
  async function yedekYukle(dosya) {
    const metin = x => typeof x === 'string';
    let y; try { y = JSON.parse(await dosya.text()) } catch (e) {}
    if (y?.tur !== 'umut-yedek' || ![y.kart, y.gizli, y.soru].every(Array.isArray) || !y.kart.every(k => metin(k?.id) && metin(k.ad) && Object.hasOwn(GRUP, k.grup)) || !y.soru.every(s => metin(s?.id) && metin(s.soru) && Array.isArray(s.cevap) && s.cevap.every(metin))) return uyari('Bu dosya bir yedek dosyası değil.');
    foto = Object.fromEntries(Object.entries(y.foto || {}).filter(([, v]) => metin(v) && v.startsWith('data:image/')));
    ekKart = y.kart; gizli = y.gizli; ekSoru = y.soru; basamak = y.basamak || {}; Ayar = Object.assign(Ayar, y.ayar);
    let tamam = true; for (const [k, v] of Object.entries({foto, kart: ekKart, gizli, soru: ekSoru, basamak, ayar: Ayar})) tamam = Depo.koy(k, v) && tamam;
    tamam = Oneri.yukle(y.istek) && tamam;
    try {
      for (const k of [...Ses.kendi.keys()]) await Ses.kayitSil(k);
      for (const [k, v] of Object.entries(y.sesler || {})) await Ses.kaydet(k, Uint8Array.from(atob(v), c => c.charCodeAt(0)).buffer);
    } catch (e) { tamam = false }
    ciz(); kok.scrollTop = 0; uyari(tamam ? 'Yedek yüklendi.' : 'Yedeğin bir kısmı bu cihaza sığmadı.');
  }
  const uyari = t => { $('#uyari').textContent = t };
  function sakla(k, v) { if (!Depo.koy(k, v)) uyari('Bu cihazda yer kalmadı ya da kayıt kapalı; son değişiklik kaydedilemedi.') }
  const yenile = () => { const y = kok.scrollTop; ciz(); kok.scrollTop = y };
  async function kucult(dosya) {
    const u = URL.createObjectURL(dosya);
    try {
      const r = new Image(); r.src = u; await r.decode();
      const b = Math.min(r.naturalWidth, r.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 320;
      c.getContext('2d').drawImage(r, (r.naturalWidth - b) / 2, (r.naturalHeight - b) / 2, b, b, 0, 0, 320, 320);
      return c.toDataURL('image/jpeg', .82);
    } finally { URL.revokeObjectURL(u) }
  }
  kok.addEventListener('change', async e => {
    const t = e.target;
    if (t.dataset.foto) { try { foto[t.dataset.foto] = await kucult(t.files[0]); yenile(); sakla('foto', foto) } catch (x) { uyari('Bu fotoğraf açılamadı. Başka bir fotoğraf deneyin.') } }
    else if (t.id === 'yedekYukle') { if (t.files[0]) await yedekYukle(t.files[0]) }
    else if (t.id === 'kFoto') { yeniFoto = null; if (t.files[0]) try { yeniFoto = await kucult(t.files[0]) } catch (x) { uyari('Bu fotoğraf açılamadı. Başka bir fotoğraf deneyin.') } }
    else if (t.id === 'kGrup') $('#kEk').hidden = t.value !== 'disari';
    else if (t.dataset.bas) { basamak[t.dataset.bas] = {...durum(t.dataset.bas), b: +t.value, art: 0}; sakla('basamak', basamak) }
    else if (/^a[A-Z]/.test(t.id)) { Ayar = {cevap: $('#aCevap').value, klavye: $('#aKlavye').value, ipucu: !!$('#aIpucu').value, oneri: !!$('#aOneri').value, ses: $('#aSes').value, hiz: +$('#aHiz').value}; sakla('ayar', Ayar) }
  });
  kok.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.kay) KAYIT[d.kay]();
    else if (b.id === 'yedekAl') yedekAl();
    else if (b.id === 'istekSil') {
      if (!b.classList.contains('emin')) { b.classList.add('emin'); b.textContent = 'Silinsin mi?'; return }
      Oneri.sil(); yenile(); uyari('Saat kayıtları silindi.');
    }
    else if (b.id === 'dene') Ses.soyle('En sevdiğim yemek makarna.');
    else if (d.geri) { delete foto[d.geri]; yenile(); sakla('foto', foto) }
    else if (d.gizle) { gizli = gizli.includes(d.gizle) ? gizli.filter(x => x !== d.gizle) : [...gizli, d.gizle]; yenile(); sakla('gizli', gizli) }
    else if (d.sil || d.ssil) {
      if (!b.classList.contains('emin')) { b.classList.add('emin'); b.textContent = 'Silinsin mi?'; return }
      if (d.sil) { ekKart = ekKart.filter(k => k.id !== d.sil); delete foto[d.sil]; delete basamak[d.sil]; yenile(); sakla('kart', ekKart); sakla('foto', foto); sakla('basamak', basamak) }
      else { ekSoru = ekSoru.filter(s => s.id !== d.ssil); yenile(); sakla('soru', ekSoru) }
    }
  });
  kok.addEventListener('submit', e => {
    e.preventDefault(); const id = 'e' + Date.now().toString(36);
    if (e.target.id === 'kartF') {
      const ad = $('#kAd').value.replace(/\s+/g, ' ').trim(), g = $('#kGrup').value; if (!ad) return;
      if (g === 'yiyecek' && !/^[a-zçğıöşü ]+$/.test(kucuk(ad))) return uyari('Yazma oyunu için kelimede yalnızca Türkçe harfler olmalı.');
      ekKart = [...ekKart, {id, ad, grup: g, ...(g === 'disari' ? {e: kucuk($('#kE').value) || ad} : {})}];
      if (yeniFoto) foto[id] = yeniFoto; yeniFoto = null;
      yenile(); uyari(`“${ad}” eklendi.`); sakla('kart', ekKart); sakla('foto', foto);
    } else {
      const soru = $('#sSoru').value.trim(), cevap = $('#sCevap').value.split(',').map(kucuk).filter(Boolean); if (!soru || !cevap.length) return;
      ekSoru = [...ekSoru, {id, soru, cevap, tam: '{c}'}];
      yenile(); uyari('Soru eklendi.'); sakla('soru', ekSoru);
    }
  });
  return {ac() { ciz(); kok.scrollTop = 0; Ses.hazir.then(kayitCiz) }, dur() { KAYIT.bitir() }};
})();

/* ---------- Sayfalar arası geçiş ---------- */
const SAYFA = {konus: Konus, yaz: Yaz, cevapla: Cevapla, ogretmen: Ogretmen};
let acik = 'ana';
function yon() {
  const y = SAYFA[location.hash.slice(1)] ? location.hash.slice(1) : 'ana';
  Ses.sus(); SAYFA[acik]?.dur?.(); acik = y;
  document.querySelectorAll('.sayfa').forEach(s => { s.hidden = s.id !== y });
  SAYFA[y]?.ac();
}
addEventListener('hashchange', yon);
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('button,a')) return;
  SAYFA[acik]?.tus?.(e);
});
{ // Öğretmen bölümü iki saniye basılı tutunca açılır; klavye ve ekran okuyucuda normal tıklama yeter.
  const b = $('#ogrAc'); let z;
  const birak = () => { clearTimeout(z); b.classList.remove('basili') };
  b.addEventListener('pointerdown', () => { b.classList.add('basili'); z = setTimeout(() => { birak(); location.hash = 'ogretmen' }, 1500) });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(o => b.addEventListener(o, birak));
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('click', e => { if (e.detail === 0) location.hash = 'ogretmen' });
}
yon();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
// Resimler sayfa değişince beklemeden görünsün.
[...KARTLAR.map(k => k.id), ...SORULAR.map(s => s.resim), 'yildiz'].forEach(id => { new Image().src = `resim/${id}.webp` });
