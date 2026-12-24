// Sitenin hazır kartları ve soruları. Öğretmen bölümünde eklenenler yalnızca o cihazda saklanır.
// grup: kisi | yiyecek | disari | ihtiyac | eylem     e: "gidelim" ile okunuşu (parka, eve)
const KARTLAR = [
  {id:'anne', ad:'anne', grup:'kisi'}, {id:'baba', ad:'baba', grup:'kisi'},
  {id:'alperen', ad:'Alperen', grup:'kisi'}, {id:'hatice', ad:'Hatice teyze', grup:'kisi'},

  {id:'pilav', ad:'pilav', grup:'yiyecek'}, {id:'corba', ad:'çorba', grup:'yiyecek'},
  {id:'dondurma', ad:'dondurma', grup:'yiyecek'}, {id:'patates', ad:'patates', grup:'yiyecek'},
  {id:'balik', ad:'balık', grup:'yiyecek'}, {id:'mandalina', ad:'mandalina', grup:'yiyecek'},
  {id:'karpuz', ad:'karpuz', grup:'yiyecek'},

  {id:'park', ad:'park', e:'parka', grup:'disari'}, {id:'disari', ad:'dışarı', e:'dışarı', grup:'disari'},
  {id:'market', ad:'market', e:'markete', grup:'disari'}, {id:'yuruyus', ad:'yürüyüş', e:'yürüyüşe', grup:'disari'},
  {id:'ev', ad:'ev', e:'eve', grup:'disari'}, {id:'okul', ad:'okul', e:'okula', grup:'disari'},

  {id:'su', ad:'su', grup:'ihtiyac'}, {id:'tuvalet', ad:'tuvaletim var', grup:'ihtiyac'},
  {id:'yardim', ad:'yardım et', grup:'ihtiyac'}, {id:'aciktim', ad:'acıktım', grup:'ihtiyac'},
  {id:'uyku', ad:'uykum var', grup:'ihtiyac'}, {id:'aci', ad:'canım acıyor', grup:'ihtiyac'},
  {id:'bitti', ad:'bitti', grup:'ihtiyac'}, {id:'evet', ad:'evet', grup:'ihtiyac'}, {id:'hayir', ad:'hayır', grup:'ihtiyac'},

  {id:'istiyorum', ad:'istiyorum', grup:'eylem'}, {id:'ver', ad:'ver', grup:'eylem'},
  {id:'gidelim', ad:'gidelim', grup:'eylem'}, {id:'istemiyorum', ad:'istemiyorum', grup:'eylem'},
];

// cevap: kabul edilenler, ilki ipucunda gösterilir. liste: bu gruptaki her kart da doğru sayılır.
// tam: doğru cevaptan sonra okunan cümle ({c} yazdığı cevap, {e} "parka" gibi okunuşu)
const SORULAR = [
  {id:'ad', soru:'Adın ne?', cevap:['umut'], tam:'Adım Umut.', resim:'kimlik'},
  {id:'yas', soru:'Kaç yaşındasın?', cevap:['9','dokuz'], tam:'Dokuz yaşındayım.', resim:'pasta'},
  {id:'yemek', soru:'En sevdiğin yemek ne?', cevap:['balık'], liste:'yiyecek', tam:'En sevdiğim yemek {c}.', resim:'balik'},
  {id:'iste', soru:'Ne yemek istersin?', cevap:[], liste:'yiyecek', tam:'{c} istiyorum.', resim:'aciktim'},
  {id:'yer', soru:'Nereye gidelim?', cevap:[], liste:'disari', tam:'{e} gidelim.', resim:'yer'},
];
