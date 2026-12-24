// Ses sırası: öğretmenin bu cihazdaki kayıtları, ses/umut.mp3 içindeki hazır kayıtlar, kaydı olmayanlar için cihazın Türkçe sesi (SESLER: metin -> [başlangıç, süre]).
const Ses = (() => {
  let ac = null, tampon = null, sira = 0, calan = [], yukleme = null;
  const kendi = new Map(); // metin -> {wav, tampon}, IndexedDB'de saklanır
  const kucuk = t => t.toLocaleLowerCase('tr').replace(/[.,!]/g, '').replace(/\s+/g, ' ').trim();
  const turkce = () => { try { return speechSynthesis.getVoices().find(v => /^tr/i.test(v.lang)) || null } catch (e) { return null } };
  try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => {} } catch (e) {}
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) {}
  const ham = fetch('ses/umut.mp3').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);

  function ac_() {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state !== 'running') ac.resume();
    } catch (e) {}
    if (ac && !yukleme) yukleme = ham.then(b => b && ac.decodeAudioData(b)).then(t => { tampon = t }).catch(() => {});
  }
  addEventListener('pointerdown', ac_, {capture: true});
  addEventListener('keydown', ac_, {capture: true});

  function sus() {
    sira++;
    calan.forEach(s => { try { s.stop() } catch (e) {} }); calan = [];
    try { speechSynthesis.cancel() } catch (e) {}
  }
  /* Öğretmenin kayıtları */
  const db = new Promise((son, hata) => {
    const i = indexedDB.open('umut', 1);
    i.onupgradeneeded = () => i.result.createObjectStore('ses');
    i.onsuccess = () => son(i.result); i.onerror = () => hata(i.error);
  });
  db.catch(() => {});
  const islem = async (kip, f) => { const d = await db; return new Promise((son, hata) => { const t = d.transaction('ses', kip), i = f(t.objectStore('ses')); t.oncomplete = () => son(i && i.result); t.onerror = t.onabort = () => hata(t.error) }) };
  const coz = b => new OfflineAudioContext(1, 1, 22050).decodeAudioData(b.slice(0));
  const hazir = (async () => {
    const k = await islem('readonly', s => s.getAllKeys()), v = await islem('readonly', s => s.getAll());
    await Promise.all(k.map(async (x, i) => { try { kendi.set(x, {wav: v[i], tampon: await coz(v[i])}) } catch (e) {} }));
  })().catch(() => {});
  async function kaydet(metin, wav) {
    const tampon = await coz(wav); await islem('readwrite', s => s.put(wav, kucuk(metin))); kendi.set(kucuk(metin), {wav, tampon});
  }
  async function kayitSil(metin) { await islem('readwrite', s => s.delete(kucuk(metin))); kendi.delete(kucuk(metin)) }
  // Ham kaydı her telefonda çalan, baştaki ve sondaki sessizliği atılmış WAV'a çevirir. Ses yoksa null döner.
  async function wavYap(ham) {
    const t = await coz(ham), v = t.getChannelData(0), H = t.sampleRate;
    let ust = 0; for (const x of v) ust = Math.max(ust, Math.abs(x));
    if (ust < .02) return null;
    const pen = H * .02 | 0, sesli = [];
    for (let i = 0; i + pen <= v.length; i += pen) { let e = 0; for (let j = 0; j < pen; j++) e += v[i + j] ** 2; if (Math.sqrt(e / pen) > ust * .06) sesli.push(i) }
    if (!sesli.length) return null;
    const a = v.subarray(Math.max(0, sesli[0] - H * .08 | 0), Math.min(v.length, sesli.at(-1) + H * .2 | 0));
    const b = new DataView(new ArrayBuffer(44 + a.length * 2)), yaz = (o, m) => [...m].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    yaz(0, 'RIFF'); b.setUint32(4, 36 + a.length * 2, true); yaz(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
    b.setUint32(24, H, true); b.setUint32(28, H * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); yaz(36, 'data'); b.setUint32(40, a.length * 2, true);
    a.forEach((x, i) => b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x * .9 / ust)) * 32767, true));
    return b.buffer;
  }

  // Metni en uzun kayıtlı parçalara böler; bir kelimenin bile kaydı yoksa null döner.
  function parcala(metin, var_) {
    const k = kucuk(metin).split(' '), cikti = [];
    for (let i = 0; i < k.length;) {
      let j = k.length;
      while (j > i && !var_(k.slice(i, j).join(' '))) j--;
      if (j === i) return null;
      cikti.push(k.slice(i, j).join(' ')); i = j;
    }
    return cikti;
  }
  async function kayit(metin, no, oz) {
    await hazir;
    const p = parcala(metin, oz ? x => kendi.has(x) : x => Object.hasOwn(SESLER, x));
    if (!p) return false;
    if (!oz) await yukleme;
    if (!(oz || tampon) || !ac || no !== sira) return false;
    let t = ac.currentTime + .03;
    for (const x of p) {
      const t0 = oz ? kendi.get(x).tampon : tampon, [b, s] = oz ? [0, t0.duration] : SESLER[x], n = ac.createBufferSource();
      n.buffer = t0; n.connect(ac.destination); n.start(t, b, s); calan.push(n); t += s + .08;
    }
    await new Promise(r => setTimeout(r, (t - ac.currentTime) * 1000));
    return true;
  }
  function cihaz(metin, no) {
    return new Promise(son => {
      let basladi = false, bitti = false;
      const bit = v => { if (!bitti) { bitti = true; son(v) } };
      try {
        const u = new SpeechSynthesisUtterance(metin), v = turkce();
        if (v) u.voice = v;
        u.lang = 'tr-TR'; u.rate = Ayar.hiz || .85;
        u.onstart = () => { basladi = true }; u.onend = () => bit(true); u.onerror = () => bit(basladi);
        speechSynthesis.speak(u);
        setTimeout(() => { if (!basladi) { if (no === sira) { try { speechSynthesis.cancel() } catch (e) {} } bit(false) } }, 1500);
        setTimeout(() => bit(true), 3000 + metin.length * 160);
      } catch (e) { bit(false) }
    });
  }
  async function soyle(metin) {
    sus(); const no = sira;
    if (await kayit(metin, no, true) || no !== sira) return;
    const once = Ayar.ses === 'cihaz' && !!turkce();
    if (once && await cihaz(metin, no)) return;
    if (no !== sira) return;
    if (await kayit(metin, no, false)) return;
    if (no === sira && !once) await cihaz(metin, no);
  }
  return {soyle, sus, turkce, kucuk, kendi, hazir, kaydet, kayitSil, wavYap};
})();
