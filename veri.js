// Sitenin hazır kartları ve soruları. Öğretmen bölümünde eklenenler yalnızca o cihazda saklanır.
// foto: resmi gerçek fotoğraf olan kart
// grup: kisi | yiyecek | disari | ihtiyac | eylem     e: "gidelim" ile okunuşu (parka, eve)
const KARTLAR = [
  {id:'anne', ad:'anne', grup:'kisi', foto:true}, {id:'baba', ad:'baba', grup:'kisi', foto:true},
  {id:'alperen', ad:'Alperen', grup:'kisi', foto:true}, {id:'hatice', ad:'Hatice teyze', grup:'kisi', foto:true},

  {id:'pilav', ad:'pilav', grup:'yiyecek'}, {id:'corba', ad:'çorba', grup:'yiyecek'}, {id:'makarna', ad:'makarna', grup:'yiyecek'},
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

// kart: seçenek kartında yazan. cevap: kabul edilenler, ilki ipucunda gösterilir. liste: bu gruptaki her kart da doğru sayılır.
// tam: doğru cevaptan sonra okunan cümle ({c} yazdığı cevap, {e} "parka" gibi okunuşu)
const SORULAR = [
  {id:'ad', soru:'Adın ne?', kart:'Umut Kağan', cevap:['umut kağan','umut'], tam:'Adım Umut Kağan.', resim:'kimlik'},
  {id:'yas', soru:'Kaç yaşındasın?', kart:'13', cevap:['13','on üç'], tam:'On üç yaşındayım.', resim:'pasta'},
  {id:'nereli', soru:'Nerelisin?', kart:'Rize', cevap:['rize','rizeli','rizeliyim'], tam:'Rizeliyim.', resim:'yer'},
  {id:'baba', soru:'Babanın adı ne?', kart:'Mecit', cevap:['mecit'], tam:'Babamın adı Mecit.', resim:'baba'},
  {id:'anne', soru:'Annenin adı ne?', kart:'Sevim', cevap:['sevim'], tam:'Annemin adı Sevim.', resim:'anne'},
  {id:'abi', soru:'Abinin adı ne?', kart:'Kuzey Burak', cevap:['kuzey burak','kuzey'], tam:'Abimin adı Kuzey Burak.', resim:'abi'},
  {id:'sehir', soru:'Nerede yaşıyorsun?', kart:'Konya', cevap:['konya','konyada',"konya'da"], tam:"Konya'da yaşıyorum.", resim:'ev'},
  {id:'yemek', soru:'En sevdiğin yemek ne?', kart:'makarna', cevap:['makarna'], tam:'En sevdiğim yemek makarna.', resim:'makarna'},
];
