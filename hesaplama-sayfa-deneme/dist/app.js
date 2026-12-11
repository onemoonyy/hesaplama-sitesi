(() => {
// Tüm hesaplamalar burada tanımlanır. Fonksiyonlar saf (arayüzden bağımsız) olduğu için test edilebilir.
const round = (n, d = 2) => Math.round((n + Number.EPSILON) * 10 ** d) / 10 ** d;
const out = (label, value, unit = "") => ({ label, value, unit });
const fail = (msg) => { throw new Error(msg); };
const positive = (v, name) => { if (!(v > 0)) fail(`${name} sıfırdan büyük olmalı.`); };
const nonNegative = (v, name) => { if (!(v >= 0)) fail(`${name} negatif olamaz.`); };
const integer = (v, name) => { if (!Number.isInteger(v)) fail(`${name} tam sayı olmalı.`); };

const n = (id, label) => ({ id, label, type: "number" });
const sel = (id, label, options) => ({ id, label, type: "select", options });
const time = (id, label) => ({ id, label, type: "time" });
const gender = sel("cinsiyet", "Cinsiyet", [["erkek", "Erkek"], ["kadin", "Kadın"]]);

const parseTime = (s, name) => {
  const m = /^(\d{2}):(\d{2})$/.exec(s ?? "");
  if (!m || +m[1] > 23 || +m[2] > 59) fail(`${name} geçerli bir saat olmalı.`);
  return +m[1] * 60 + +m[2];
};
// "2 4 6,5" -> [2, 4, 6.5]  (ondalık için virgül veya nokta)
const parseNumbers = (text) => {
  const list = String(text).split(/[\s;]+/).filter(Boolean).map((x) => Number(x.replace(",", ".")));
  if (list.length === 0 || list.some(Number.isNaN)) fail("Yalnızca sayı girin; ondalık için virgül veya nokta kullanın.");
  return list;
};

// Saat dilimi seçenekleri (dakika cinsinden UTC farkı). Türkiye yıl boyunca UTC+3'tedir.
const TR_OFFSET = 180;
const ZONES = [-720, -660, -600, -570, -540, -480, -420, -360, -300, -240, -210, -180, -120, -60, 0, 60, 120, 180, 210, 240, 270, 300, 330, 345,
  360, 390, 420, 480, 525, 540, 570, 600, 630, 660, 720, 765, 780, 840];
const zoneLabel = (m) => `UTC${m < 0 ? "-" : "+"}${Math.floor(Math.abs(m) / 60)}${Math.abs(m) % 60 ? ":" + String(Math.abs(m) % 60).padStart(2, "0") : ""}`;
// Seçilen dilimin Türkiye'ye göre durumu: fark = Türkiye - seçilen dilim (saat). Pozitifse seçilen dilim geridedir.
const describeOffset = (fark) => {
  if (fark === 0) return "Türkiye ile aynı saatte";
  const hours = String(round(Math.abs(fark))).replace(".", ",");
  return `Türkiye'den ${hours} saat ${fark > 0 ? "geride" : "ileride"}`;
};
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

// Harf notu katsayıları (yaygın 4'lük tablo). Okulun tablosu farklıysa kullanıcı katsayıyı sayı olarak girebilir.
const GRADE_POINTS = { AA: 4, BA: 3.5, BB: 3, CB: 2.5, CC: 2, DC: 1.5, DD: 1, FD: 0.5, FF: 0 };
const gradePoint = (token) => {
  const key = token.toUpperCase();
  if (key in GRADE_POINTS) return GRADE_POINTS[key];
  const v = Number(token.replace(",", "."));
  if (Number.isNaN(v)) fail(`"${token}" tanınmadı. Harf notu (AA, BB...) veya 0-4 arası katsayı girin.`);
  if (v < 0 || v > 4) fail("Katsayılar 0 ile 4 arasında olmalı.");
  return v;
};

// Sınav türüne göre kaç yanlışın 1 doğruyu götürdüğü
const WRONG_PER_CORRECT = { kpss: 4, ags: 4 };

// YDS: 80 soru, her doğru 1,25 puan, yanlış doğruyu götürmez
const YDS_TOTAL = 80;
const ydsLevel = (p) => (p >= 90 ? "A" : p >= 80 ? "B" : p >= 70 ? "C" : p >= 60 ? "D" : p >= 50 ? "E" : "Seviye yok (50 puanın altı)");

// ÖSYM eşdeğerlik tablosu: [TOEFL iBT, YDS]. Tabloda ara puanlar için resmî kural yoktur.
const TOEFL_YDS = [[48, 40], [54, 45], [60, 50], [66, 55], [72, 60], [78, 65], [84, 70], [90, 75], [96, 80], [102, 85], [108, 90], [114, 95], [120, 100]];
const lastRow = (index, value) => TOEFL_YDS.filter((row) => row[index] <= value).at(-1);

// Para birimi adları yalnızca sonuçta etiket olarak kullanılır; kur her zaman kullanıcıdan alınır.
const CURRENCIES = { usd: "Amerikan doları", eur: "Euro", gbp: "İngiliz sterlini", chf: "İsviçre frangı", jpy: "Japon yeni", diger: "Diğer döviz" };

const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

// Birim dönüşümü için ortak üretici: factor = birimin temel birime (metre / kilogram) oranı
const converter = (table) => ({ deger, from, to }) => {
  if (!Number.isFinite(deger)) fail("Geçerli bir sayı girin.");
  if (!(from in table) || !(to in table)) fail("Geçerli bir birim seçin.");
  return [out("Sonuç", round((deger * table[from].factor) / table[to].factor, 6), table[to].label)];
};
const units = (table) => Object.entries(table).map(([key, u]) => [key, u.label]);
const LENGTH = {
  milimetre: { label: "Milimetre", factor: 0.001 },
  santimetre: { label: "Santimetre", factor: 0.01 },
  metre: { label: "Metre", factor: 1 },
  kilometre: { label: "Kilometre", factor: 1000 },
  inc: { label: "İnç", factor: 0.0254 },
  fit: { label: "Fit", factor: 0.3048 },
  yarda: { label: "Yarda", factor: 0.9144 },
  mil: { label: "Mil", factor: 1609.344 },
};
const WEIGHT = {
  miligram: { label: "Miligram", factor: 1e-6 },
  gram: { label: "Gram", factor: 0.001 },
  kilogram: { label: "Kilogram", factor: 1 },
  ton: { label: "Ton", factor: 1000 },
  ons: { label: "Ons", factor: 0.028349523125 },
  libre: { label: "Libre", factor: 0.45359237 },
};
const TEMPERATURE = {
  celsius: { label: "Santigrat (Celsius)", unit: "Santigrat derece", toC: (v) => v, fromC: (v) => v },
  fahrenheit: { label: "Fahrenheit", unit: "Fahrenheit derece", toC: (v) => ((v - 32) * 5) / 9, fromC: (v) => (v * 9) / 5 + 32 },
  kelvin: { label: "Kelvin", unit: "Kelvin", toC: (v) => v - 273.15, fromC: (v) => v + 273.15 },
};
const temperatureOptions = Object.entries(TEMPERATURE).map(([key, t]) => [key, t.label]);
const unitInputs = (table) => [n("deger", "Değer"), sel("from", "Birimden", units(table)), sel("to", "Birime", units(table))];

const calculations = [
  {
    slug: "vucut-kitle-indeksi", category: "Sağlık", title: "Vücut kitle indeksi",
    description: "Kilo ve boyunuzdan VKİ değerini ve kategorisini bulur.",
    inputs: [n("kilo", "Kilo (kg)"), n("boy", "Boy (cm)")],
    example: { kilo: 70, boy: 175 },
    calculate({ kilo, boy }) {
      positive(kilo, "Kilo"); positive(boy, "Boy");
      const v = kilo / (boy / 100) ** 2;
      const c = v < 18.5 ? "Zayıf" : v < 25 ? "Normal" : v < 30 ? "Fazla kilolu" : "Obez";
      return [out("VKİ", round(v, 1), "kg/m²"), out("Kategori", c)];
    },
  },
  {
    slug: "bazal-metabolizma", category: "Sağlık", title: "Bazal metabolizma hızı",
    description: "Dinlenirken günlük harcadığınız kalori miktarı (Mifflin-St Jeor).",
    inputs: [gender, n("kilo", "Kilo (kg)"), n("boy", "Boy (cm)"), n("yas", "Yaş")],
    example: { cinsiyet: "erkek", kilo: 70, boy: 175, yas: 30 },
    calculate({ cinsiyet, kilo, boy, yas }) {
      positive(kilo, "Kilo"); positive(boy, "Boy"); positive(yas, "Yaş");
      const v = 10 * kilo + 6.25 * boy - 5 * yas + (cinsiyet === "erkek" ? 5 : -161);
      return [out("Bazal metabolizma", round(v), "kcal/gün")];
    },
  },
  {
    slug: "gunluk-su-ihtiyaci", category: "Sağlık", title: "Günlük su ihtiyacı",
    description: "Kilonuza göre önerilen günlük su miktarını hesaplar.",
    inputs: [n("kilo", "Kilo (kg)")],
    example: { kilo: 70 },
    calculate({ kilo }) {
      positive(kilo, "Kilo");
      return [out("Günlük su", round(kilo * 0.033), "litre")];
    },
  },
  {
    slug: "ideal-kilo", category: "Sağlık", title: "İdeal kilo",
    description: "Boy ve cinsiyete göre ideal kiloyu hesaplar (Devine formülü).",
    inputs: [gender, n("boy", "Boy (cm)")],
    example: { cinsiyet: "erkek", boy: 175 },
    calculate({ cinsiyet, boy }) {
      positive(boy, "Boy");
      const fazla = Math.max(boy / 2.54 - 60, 0);
      return [out("İdeal kilo", round((cinsiyet === "erkek" ? 50 : 45.5) + 2.3 * fazla, 1), "kg")];
    },
  },
  {
    slug: "kredi-taksiti", category: "Finans", title: "Kredi taksiti",
    description: "Eşit taksitli kredide aylık ödeme ve toplam geri ödemeyi bulur.",
    inputs: [n("tutar", "Kredi tutarı (₺)"), n("faiz", "Aylık faiz oranı (%)"), n("vade", "Vade (ay)")],
    example: { tutar: 100000, faiz: 3, vade: 12 },
    calculate({ tutar, faiz, vade }) {
      positive(tutar, "Kredi tutarı"); nonNegative(faiz, "Faiz oranı"); positive(vade, "Vade"); integer(vade, "Vade");
      const r = faiz / 100;
      const taksit = r === 0 ? tutar / vade : (tutar * r * (1 + r) ** vade) / ((1 + r) ** vade - 1);
      return [out("Aylık taksit", round(taksit), "₺"), out("Toplam ödeme", round(taksit * vade), "₺"), out("Toplam faiz", round(taksit * vade - tutar), "₺")];
    },
  },
  {
    slug: "bilesik-faiz", category: "Finans", title: "Bileşik faiz",
    description: "Anaparanın faizle zaman içinde ulaşacağı tutarı hesaplar.",
    inputs: [n("anapara", "Anapara (₺)"), n("oran", "Yıllık faiz oranı (%)"), n("yil", "Süre (yıl)"),
      sel("sikLik", "Faiz ekleme sıklığı", [["1", "Yıllık"], ["2", "6 aylık"], ["4", "3 aylık"], ["12", "Aylık"]])],
    example: { anapara: 1000, oran: 10, yil: 2, sikLik: "1" },
    calculate({ anapara, oran, yil, sikLik }) {
      positive(anapara, "Anapara"); nonNegative(oran, "Faiz oranı"); positive(yil, "Süre");
      const m = Number(sikLik);
      const son = anapara * (1 + oran / 100 / m) ** (m * yil);
      return [out("Son tutar", round(son), "₺"), out("Kazanılan faiz", round(son - anapara), "₺")];
    },
  },
  {
    slug: "kdv", category: "Finans", title: "KDV hesaplama",
    description: "KDV hariç tutardan KDV dahil tutarı veya tersini bulur.",
    inputs: [n("tutar", "Tutar (₺)"), n("oran", "KDV oranı (%)"), sel("tur", "Girdiğiniz tutar", [["haric", "KDV hariç"], ["dahil", "KDV dahil"]])],
    example: { tutar: 100, oran: 20, tur: "haric" },
    calculate({ tutar, oran, tur }) {
      positive(tutar, "Tutar"); nonNegative(oran, "KDV oranı");
      const net = tur === "haric" ? tutar : tutar / (1 + oran / 100);
      const kdv = net * (oran / 100);
      return [out("KDV tutarı", round(kdv), "₺"), out("KDV hariç tutar", round(net), "₺"), out("KDV dahil tutar", round(net + kdv), "₺")];
    },
  },
  {
    slug: "yuzde-degisimi", category: "Finans", title: "Yüzde değişimi",
    description: "İki değer arasındaki artış veya azalış oranını bulur.",
    inputs: [n("eski", "Eski değer"), n("yeni", "Yeni değer")],
    example: { eski: 50, yeni: 75 },
    calculate({ eski, yeni }) {
      if (eski === 0) fail("Eski değer sıfır olamaz.");
      const p = ((yeni - eski) / Math.abs(eski)) * 100;
      return [out("Değişim", round(p), "%"), out("Yön", p > 0 ? "Artış" : p < 0 ? "Azalış" : "Değişim yok")];
    },
  },
  {
    slug: "indirim", category: "Finans", title: "İndirim hesaplama",
    description: "İndirim sonrası ödeyeceğiniz tutarı ve kazancınızı bulur.",
    inputs: [n("fiyat", "Fiyat (₺)"), n("indirim", "İndirim oranı (%)")],
    example: { fiyat: 200, indirim: 25 },
    calculate({ fiyat, indirim }) {
      positive(fiyat, "Fiyat");
      if (!(indirim >= 0 && indirim <= 100)) fail("İndirim oranı 0 ile 100 arasında olmalı.");
      const tutar = (fiyat * indirim) / 100;
      return [out("İndirim tutarı", round(tutar), "₺"), out("Ödenecek tutar", round(fiyat - tutar), "₺")];
    },
  },
  {
    slug: "hesap-bolusme", category: "Finans", title: "Hesap bölüşme ve bahşiş",
    description: "Bahşiş dahil toplam hesabı kişi başına böler.",
    inputs: [n("hesap", "Hesap tutarı (₺)"), n("bahsis", "Bahşiş (%)"), n("kisi", "Kişi sayısı")],
    example: { hesap: 600, bahsis: 10, kisi: 4 },
    calculate({ hesap, bahsis, kisi }) {
      positive(hesap, "Hesap tutarı"); nonNegative(bahsis, "Bahşiş"); positive(kisi, "Kişi sayısı"); integer(kisi, "Kişi sayısı");
      const toplam = hesap * (1 + bahsis / 100);
      return [out("Toplam", round(toplam), "₺"), out("Kişi başı", round(toplam / kisi), "₺")];
    },
  },
  {
    slug: "saatlik-ucret", category: "Finans", title: "Saatlik ücret hesaplama",
    description: "Saatlik ücret, günlük çalışma saati ve gün sayısından kazancı hesaplar.",
    inputs: [n("ucret", "Saatlik ücret (₺)"), n("saat", "Günlük çalışma saati"), n("gun", "Çalışılan gün sayısı")],
    example: { ucret: 150, saat: 8, gun: 22 },
    calculate({ ucret, saat, gun }) {
      positive(ucret, "Saatlik ücret"); positive(saat, "Günlük çalışma saati"); positive(gun, "Gün sayısı"); integer(gun, "Gün sayısı");
      if (saat > 24) fail("Günlük çalışma saati 24'ü geçemez.");
      return [out("Günlük kazanç", round(ucret * saat), "₺"), out("Toplam kazanç", round(ucret * saat * gun), "₺"), out("Toplam çalışma", round(saat * gun), "saat")];
    },
  },
  {
    slug: "kur-hesaplama", category: "Finans", title: "Kur hesaplama",
    description: "Girdiğiniz kura göre dövizi liraya veya lirayı dövize çevirir, komisyonu da hesaba katar.",
    note: "Araç canlı kur göstermez, kuru siz girersiniz. Güncel kuru bankanızdan veya TCMB'nin sayfasından alın. Alış ve satış kuru farklıdır, işleminize uygun olanı yazın.",
    inputs: [
      sel("yon", "Çeviri yönü", [["doviz-tl", "Döviz → Türk lirası"], ["tl-doviz", "Türk lirası → Döviz"]]),
      sel("para", "Para birimi", Object.entries(CURRENCIES)),
      n("tutar", "Çevrilecek tutar"), n("kur", "Kur (1 birim döviz kaç ₺)"), n("komisyon", "Komisyon veya işlem ücreti (%)"),
    ],
    example: { yon: "doviz-tl", para: "usd", tutar: 100, kur: 35, komisyon: 0 },
    calculate({ yon, para, tutar, kur, komisyon }) {
      if (yon !== "doviz-tl" && yon !== "tl-doviz") fail("Geçerli bir çeviri yönü seçin.");
      if (!(para in CURRENCIES)) fail("Geçerli bir para birimi seçin.");
      positive(tutar, "Tutar"); positive(kur, "Kur");
      if (!(komisyon >= 0 && komisyon < 100)) fail("Komisyon 0 ile 100 arasında olmalı (100 hariç).");
      const toLira = yon === "doviz-tl";
      const brut = toLira ? tutar * kur : tutar / kur;
      const unit = toLira ? "₺" : CURRENCIES[para];
      const kesinti = (brut * komisyon) / 100;
      return [out("Brüt tutar", round(brut), unit), out("Komisyon", round(kesinti), unit), out("Eline geçen", round(brut - kesinti), unit)];
    },
  },
  {
    slug: "yuzde-hesaplama", category: "Matematik", title: "Yüzde hesaplama",
    description: "Bir sayının belirli bir yüzdesini bulur.",
    inputs: [n("sayi", "Sayı"), n("yuzde", "Yüzde (%)")],
    example: { sayi: 200, yuzde: 15 },
    calculate({ sayi, yuzde }) {
      if (!Number.isFinite(sayi) || !Number.isFinite(yuzde)) fail("Geçerli sayılar girin.");
      return [out("Sonuç", round((sayi * yuzde) / 100, 4))];
    },
  },
  {
    slug: "ortalama", category: "Matematik", title: "Ortalama hesaplama",
    description: "Sayı listesinin ortalamasını, medyanını ve toplamını bulur.",
    inputs: [{ id: "liste", label: "Sayılar (boşlukla ayırın)", type: "text", placeholder: "örn. 2 4 6,5 8" }],
    example: { liste: "2 4 6 8" },
    calculate({ liste }) {
      const s = parseNumbers(liste);
      const sorted = [...s].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      const medyan = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      const toplam = s.reduce((a, b) => a + b, 0);
      return [out("Ortalama", round(toplam / s.length, 4)), out("Medyan", round(medyan, 4)), out("Toplam", round(toplam, 4)),
        out("Adet", s.length), out("En küçük", sorted[0]), out("En büyük", sorted[sorted.length - 1])];
    },
  },
  {
    slug: "faktoriyel", category: "Matematik", title: "Faktöriyel",
    description: "0 ile 100 arasındaki bir sayının faktöriyelini tam olarak hesaplar.",
    inputs: [n("sayi", "Sayı (0-100)")],
    example: { sayi: 10 },
    calculate({ sayi }) {
      integer(sayi, "Sayı");
      if (sayi < 0 || sayi > 100) fail("Sayı 0 ile 100 arasında olmalı.");
      let f = 1n;
      for (let i = 2n; i <= BigInt(sayi); i++) f *= i;
      return [out(`${sayi}!`, f.toString())];
    },
  },
  {
    slug: "ebob-ekok", category: "Matematik", title: "EBOB ve EKOK",
    description: "İki sayının en büyük ortak bölenini ve en küçük ortak katını bulur.",
    inputs: [n("a", "Birinci sayı"), n("b", "İkinci sayı")],
    example: { a: 12, b: 18 },
    calculate({ a, b }) {
      positive(a, "Birinci sayı"); positive(b, "İkinci sayı"); integer(a, "Birinci sayı"); integer(b, "İkinci sayı");
      const g = gcd(a, b);
      return [out("EBOB", g), out("EKOK", (a / g) * b)];
    },
  },
  {
    slug: "asal-sayi", category: "Matematik", title: "Asal sayı kontrolü",
    description: "Bir sayının asal olup olmadığını kontrol eder.",
    inputs: [n("sayi", "Sayı")],
    example: { sayi: 97 },
    calculate({ sayi }) {
      integer(sayi, "Sayı");
      if (sayi < 2 || sayi > 1e12) fail("Sayı 2 ile 1.000.000.000.000 arasında olmalı.");
      for (let i = 2; i * i <= sayi; i++) {
        if (sayi % i === 0) return [out("Sonuç", "Asal değil"), out("En küçük bölen", i)];
      }
      return [out("Sonuç", "Asal")];
    },
  },
  {
    slug: "saat-farki", category: "Zaman", title: "Saat farkı hesaplama",
    description: "İki saat arasındaki süreyi bulur. Gece yarısını geçen vardiyalarda da çalışır.",
    inputs: [time("baslangic", "Başlangıç saati"), time("bitis", "Bitiş saati")],
    example: { baslangic: "09:00", bitis: "17:30" },
    calculate({ baslangic, bitis }) {
      const bas = parseTime(baslangic, "Başlangıç saati");
      const dak = (parseTime(bitis, "Bitiş saati") - bas + 1440) % 1440; // bitiş küçükse ertesi gün sayılır
      return [out("Süre", `${Math.floor(dak / 60)} saat ${dak % 60} dakika`), out("Toplam dakika", dak, "dk"), out("Ondalık saat", round(dak / 60), "saat")];
    },
  },
  {
    slug: "turkiye-saati", category: "Zaman", title: "Türkiye saati hesaplama",
    description: "Başka bir UTC diliminde saat kaçsa Türkiye'de saatin kaç olduğunu bulur ve seçilen dilimin Türkiye'den ileride mi geride mi olduğunu söyler. Yaz saati uygulayan ülkeler için güncel farkı seçin.",
    inputs: [time("saat", "Saat"), { ...sel("dilim", "Saat dilimi", ZONES.map((m) => [String(m), zoneLabel(m)])), default: "0" }],
    example: { saat: "15:00", dilim: "-480" },
    calculate({ saat, dilim }) {
      const offset = Number(dilim);
      if (!ZONES.includes(offset)) fail("Geçerli bir saat dilimi seçin.");
      const tr = parseTime(saat, "Saat") + TR_OFFSET - offset;
      const gun = Math.floor(tr / 1440);
      const fark = (TR_OFFSET - offset) / 60;
      return [out("Türkiye saati", hhmm(((tr % 1440) + 1440) % 1440)), out("Gün", gun === 0 ? "Aynı gün" : gun > 0 ? "Ertesi gün" : "Önceki gün"),
        out("Türkiye ile fark", describeOffset(fark))];
    },
  },
  {
    slug: "not-ortalamasi", category: "Eğitim", title: "Notlarla ağırlıklı ortalama",
    description: "Ders notlarını kredi veya ağırlıklarıyla birlikte ortalamaya çevirir.",
    inputs: [
      { id: "notlar", label: "Notlar (0-100, boşlukla ayırın)", type: "text", placeholder: "örn. 80 90 70" },
      { id: "agirliklar", label: "Ders kredileri (aynı sırayla)", type: "text", placeholder: "örn. 3 4 2" },
    ],
    example: { notlar: "80 90 70", agirliklar: "3 4 2" },
    calculate({ notlar, agirliklar }) {
      const g = parseNumbers(notlar), w = parseNumbers(agirliklar);
      if (g.length !== w.length) fail("Not sayısı ile kredi sayısı eşit olmalı.");
      if (g.some((x) => x < 0 || x > 100)) fail("Notlar 0 ile 100 arasında olmalı.");
      if (w.some((x) => !(x > 0))) fail("Krediler sıfırdan büyük olmalı.");
      const toplam = w.reduce((a, b) => a + b, 0);
      const agirlikli = g.reduce((acc, x, i) => acc + x * w[i], 0) / toplam;
      return [out("Ağırlıklı ortalama", round(agirlikli)), out("Toplam kredi", round(toplam, 4)), out("Ders sayısı", g.length)];
    },
  },
  {
    slug: "net-hesaplama", category: "Eğitim", title: "Net hesaplama",
    description: "KPSS ve AGS için doğru ve yanlış sayısından sınav netini bulur.",
    note: "Yanlış cezası oranları sınav kılavuzlarına göre değişebilir. Kesin bilgi için ÖSYM veya MEB'in güncel kılavuzuna bakın.",
    inputs: [
      sel("sinav", "Sınav", [["kpss", "KPSS (4 yanlış 1 doğruyu götürür)"], ["ags", "AGS (4 yanlış 1 doğruyu götürür)"]]),
      n("toplam", "Toplam soru sayısı"), n("dogru", "Doğru sayısı"), n("yanlis", "Yanlış sayısı"),
    ],
    example: { sinav: "kpss", toplam: 40, dogru: 30, yanlis: 8 },
    calculate({ sinav, toplam, dogru, yanlis }) {
      if (!(sinav in WRONG_PER_CORRECT)) fail("Geçerli bir sınav seçin.");
      positive(toplam, "Toplam soru sayısı");
      [[toplam, "Toplam soru sayısı"], [dogru, "Doğru sayısı"], [yanlis, "Yanlış sayısı"]].forEach(([v, name]) => integer(v, name));
      nonNegative(dogru, "Doğru sayısı"); nonNegative(yanlis, "Yanlış sayısı");
      if (dogru + yanlis > toplam) fail("Doğru ve yanlış toplamı soru sayısını geçemez.");
      return [out("Net", round(dogru - yanlis / WRONG_PER_CORRECT[sinav])), out("Boş sayısı", toplam - dogru - yanlis)];
    },
  },
  {
    slug: "finalden-kac-almaliyim", category: "Eğitim", title: "Finalden kaç almalıyım",
    description: "Geçmek için final sınavından almanız gereken en düşük notu bulur.",
    note: "Hesap yalnızca vize ve final ağırlıklarına göre yapılır. Okulunuzda finalden alt sınır veya ek şart varsa onu ayrıca kontrol edin.",
    inputs: [n("vize", "Vize notu"), n("vizeAgirlik", "Vize ağırlığı (%)"), n("gecme", "Geçme notu")],
    example: { vize: 60, vizeAgirlik: 40, gecme: 50 },
    calculate({ vize, vizeAgirlik, gecme }) {
      if (!(vize >= 0 && vize <= 100)) fail("Vize notu 0 ile 100 arasında olmalı.");
      if (!(vizeAgirlik >= 0 && vizeAgirlik < 100)) fail("Vize ağırlığı 0 ile 100 arasında olmalı (100 hariç).");
      if (!(gecme > 0 && gecme <= 100)) fail("Geçme notu 0 ile 100 arasında olmalı.");
      const gerekli = (gecme - (vize * vizeAgirlik) / 100) / ((100 - vizeAgirlik) / 100);
      const durum = gerekli > 100 ? "Finalden 100 alsanız bile geçemezsiniz" : gerekli <= 0 ? "Finalden 0 alsanız bile geçersiniz" : "Geçmek mümkün";
      return [out("Finalden gereken not", round(Math.max(gerekli, 0))), out("Durum", durum), out("Final ağırlığı", 100 - vizeAgirlik, "%")];
    },
  },
  {
    slug: "harf-notu-ortalamasi", category: "Eğitim", title: "Harf notu ortalaması (4'lük sistem)",
    description: "Harf notları ve kredilerden dönem veya genel not ortalamasını hesaplar.",
    note: "Varsayılan katsayılar: AA 4,0; BA 3,5; BB 3,0; CB 2,5; CC 2,0; DC 1,5; DD 1,0; FD 0,5; FF 0. Okulunuzun tablosu farklıysa harf yerine katsayıyı sayı olarak yazın (örn. 3,5).",
    inputs: [
      { id: "harfler", label: "Harf notları veya katsayılar (boşlukla ayırın)", type: "text", placeholder: "örn. AA BB 3,5" },
      { id: "krediler", label: "Ders kredileri (aynı sırayla)", type: "text", placeholder: "örn. 3 4 2" },
    ],
    example: { harfler: "AA BB CC", krediler: "3 4 2" },
    calculate({ harfler, krediler }) {
      const tokens = String(harfler).split(/[\s;]+/).filter(Boolean);
      if (tokens.length === 0) fail("En az bir not girin.");
      const points = tokens.map(gradePoint), credits = parseNumbers(krediler);
      if (points.length !== credits.length) fail("Not sayısı ile kredi sayısı eşit olmalı.");
      if (credits.some((c) => !(c > 0))) fail("Krediler sıfırdan büyük olmalı.");
      const toplam = credits.reduce((a, b) => a + b, 0);
      const gno = points.reduce((acc, p, i) => acc + p * credits[i], 0) / toplam;
      return [out("Not ortalaması", round(gno), "/ 4"), out("Toplam kredi", round(toplam, 4)), out("Ders sayısı", points.length)];
    },
  },
  {
    slug: "yds-puan-hesaplama", category: "Eğitim", title: "YDS puan hesaplama",
    description: "YDS doğru sayısından puanı ve seviyeyi (A-E) hesaplar.",
    note: "YDS'de yanlış cevaplar puanı düşürmez, bu yüzden yalnızca doğru sayısı girilir. Sonuç 80 soruluk standart değerlendirmeye göre tahmindir; ÖSYM soru iptal ederse değişebilir. Resmî puan için ÖSYM sonuç belgesine bakın.",
    inputs: [n("dogru", "Doğru sayısı (0-80)")],
    example: { dogru: 64 },
    calculate({ dogru }) {
      integer(dogru, "Doğru sayısı");
      if (dogru < 0 || dogru > YDS_TOTAL) fail(`Doğru sayısı 0 ile ${YDS_TOTAL} arasında olmalı.`);
      const puan = dogru * 1.25;
      return [out("YDS puanı", round(puan), "/ 100"), out("Seviye", ydsLevel(puan))];
    },
  },
  {
    slug: "toefl-yds-esdegerligi", category: "Eğitim", title: "TOEFL ve YDS eşdeğerliği",
    description: "TOEFL iBT puanının YDS karşılığını veya bir YDS puanı için gereken TOEFL iBT puanını bulur.",
    note: "Sonuçlar ÖSYM eşdeğerlik tablosuna göre (TOEFL iBT 0-120 ölçeği) verilir. Tabloda ara puanlar için resmî bir kural yoktur, bu yüzden araç bir alttaki satırı esas alır. IELTS bu tabloda yer almaz. Başvuru için ÖSYM'nin güncel tablosunu kontrol edin.",
    inputs: [
      sel("yon", "Dönüşüm yönü", [["toefl-yds", "TOEFL iBT → YDS"], ["yds-toefl", "YDS → TOEFL iBT"]]),
      n("puan", "Puan (TOEFL iBT 0-120 veya YDS 0-100)"),
    ],
    example: { yon: "toefl-yds", puan: 96 },
    calculate({ yon, puan }) {
      if (yon === "toefl-yds") {
        integer(puan, "TOEFL iBT puanı");
        if (puan < 0 || puan > 120) fail("TOEFL iBT puanı 0 ile 120 arasında olmalı.");
        const row = lastRow(0, puan);
        if (!row) return [out("YDS karşılığı", "Tabloda karşılığı yok (48'in altı)")];
        return [out("YDS karşılığı", row[1], "puan"), out("YDS seviyesi", ydsLevel(row[1])),
          out("Not", puan === row[0] ? "Tablodaki satırla birebir" : `Ara puan: TOEFL iBT ${row[0]} satırı esas alındı`)];
      }
      if (yon !== "yds-toefl") fail("Geçerli bir dönüşüm yönü seçin.");
      if (!(puan >= 0 && puan <= 100)) fail("YDS puanı 0 ile 100 arasında olmalı.");
      const row = lastRow(1, puan);
      if (!row) return [out("TOEFL iBT karşılığı", "Tabloda karşılığı yok (40'ın altı)")];
      const next = TOEFL_YDS[TOEFL_YDS.indexOf(row) + 1];
      return [out("TOEFL iBT karşılığı", row[0]), out("Esas alınan satır", `YDS ${row[1]}`),
        out("Bir üst basamak", next ? `YDS ${next[1]} için TOEFL iBT ${next[0]}` : "Yok (en üst satır)")];
    },
  },
  {
    slug: "uzunluk-donusturme", category: "Dönüştürücü", title: "Uzunluk dönüştürme",
    description: "Metre, kilometre, inç, mil gibi uzunluk birimlerini çevirir.",
    inputs: unitInputs(LENGTH), example: { deger: 1, from: "kilometre", to: "metre" },
    calculate: converter(LENGTH),
  },
  {
    slug: "sicaklik-donusturme", category: "Dönüştürücü", title: "Sıcaklık dönüştürme",
    description: "Santigrat, Fahrenheit ve Kelvin arasında dönüştürür.",
    inputs: [n("deger", "Değer"), sel("from", "Birimden", temperatureOptions), sel("to", "Birime", temperatureOptions)],
    example: { deger: 100, from: "celsius", to: "fahrenheit" },
    calculate({ deger, from, to }) {
      if (!Number.isFinite(deger)) fail("Geçerli bir sayı girin.");
      if (!(from in TEMPERATURE) || !(to in TEMPERATURE)) fail("Geçerli bir birim seçin.");
      const celsius = TEMPERATURE[from].toC(deger);
      if (celsius < -273.15) fail("Sıcaklık mutlak sıfırın altında olamaz.");
      return [out("Sonuç", round(TEMPERATURE[to].fromC(celsius), 4), TEMPERATURE[to].unit)];
    },
  },
  {
    slug: "agirlik-donusturme", category: "Dönüştürücü", title: "Ağırlık dönüştürme",
    description: "Kilogram, gram, ton, libre ve ons arasında çevirir.",
    inputs: unitInputs(WEIGHT), example: { deger: 1, from: "kilogram", to: "libre" },
    calculate: converter(WEIGHT),
  },
];

// Tarayıcı tarafı: formu okur, hesaplamayı çalıştırır, sonucu gösterir.

const format = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 6 });
const money = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const text = (tag, content, cls) => Object.assign(document.createElement(tag), { textContent: content, className: cls ?? "" });

function showResult(box, rows) {
  const dl = document.createElement("dl");
  for (const r of rows) {
    const formatter = r.unit === "₺" ? money : format;
    const value = typeof r.value === "number" ? formatter.format(r.value) : r.value;
    dl.append(text("dt", r.label), text("dd", r.unit ? `${value} ${r.unit}` : value));
  }
  box.replaceChildren(dl);
}

function initCalculator(calc) {
  const form = document.getElementById("form");
  const box = document.getElementById("sonuc");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const raw = Object.fromEntries(new FormData(form));
    const values = Object.fromEntries(calc.inputs.map((i) => [i.id, i.type === "number" ? Number(raw[i.id]) : raw[i.id]]));
    try {
      showResult(box, calc.calculate(values));
    } catch (err) {
      box.replaceChildren(text("p", err.message, "hata"));
    }
  });
}

function initSearch(input) {
  input.addEventListener("input", () => {
    const q = input.value.trim().toLocaleLowerCase("tr");
    document.querySelectorAll(".kart").forEach((k) => { k.hidden = !k.textContent.toLocaleLowerCase("tr").includes(q); });
    document.querySelectorAll("section").forEach((s) => { s.hidden = !s.querySelector(".kart:not([hidden])"); });
  });
}

function initTheme(button) {
  const root = document.documentElement;
  const isDark = () => (root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
  const refresh = () => { button.textContent = isDark() ? "Gündüz modu" : "Gece modu"; };
  button.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("tema", next); } catch { /* tercih saklanamıyorsa sorun değil */ }
    refresh();
  });
  refresh();
}

function initMenu(button) {
  const nav = document.getElementById("ana-menu");
  const groups = [...nav.querySelectorAll("details")];
  const closeAll = (except) => groups.forEach((d) => { if (d !== except) d.open = false; });

  button.addEventListener("click", () => {
    const open = nav.classList.toggle("acik");
    button.setAttribute("aria-expanded", String(open));
  });
  // Bir kategori açılınca diğerleri kapanır
  groups.forEach((d) => d.addEventListener("toggle", () => { if (d.open) closeAll(d); }));
  // Menü dışına tıklayınca veya Esc'ye basınca açık liste kapanır
  document.addEventListener("click", (e) => { if (!nav.contains(e.target)) closeAll(); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const openGroup = groups.find((d) => d.open);
    if (openGroup) { openGroup.open = false; openGroup.querySelector("summary").focus(); }
  });
}

const slug = document.body.dataset.slug;
if (slug) initCalculator(calculations.find((c) => c.slug === slug));
const search = document.getElementById("ara");
if (search) initSearch(search);
const themeButton = document.getElementById("tema");
if (themeButton) initTheme(themeButton);
const menuButton = document.getElementById("menu-ac");
if (menuButton) initMenu(menuButton);

})();
