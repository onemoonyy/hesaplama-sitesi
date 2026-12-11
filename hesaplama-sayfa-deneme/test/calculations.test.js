import test from "node:test";
import assert from "node:assert/strict";
import { calculations } from "../src/calculations.js";

const run = (slug, values) => calculations.find((c) => c.slug === slug).calculate(values);
const val = (slug, values, i = 0) => run(slug, values)[i].value;
const close = (actual, expected, tol = 0.01) => assert.ok(Math.abs(actual - expected) <= tol, `${actual} ≈ ${expected}`);

test("en az 20 hesaplama var ve slug'lar benzersiz", () => {
  assert.ok(calculations.length >= 20);
  assert.equal(new Set(calculations.map((c) => c.slug)).size, calculations.length);
});

test("sağlık", () => {
  assert.equal(val("vucut-kitle-indeksi", { kilo: 70, boy: 175 }), 22.9);
  assert.equal(val("vucut-kitle-indeksi", { kilo: 70, boy: 175 }, 1), "Normal");
  assert.equal(val("vucut-kitle-indeksi", { kilo: 100, boy: 170 }, 1), "Obez");
  close(val("bazal-metabolizma", { cinsiyet: "erkek", kilo: 70, boy: 175, yas: 30 }), 1648.75);
  close(val("bazal-metabolizma", { cinsiyet: "kadin", kilo: 60, boy: 165, yas: 30 }), 1320.25);
  close(val("gunluk-su-ihtiyaci", { kilo: 70 }), 2.31);
  close(val("ideal-kilo", { cinsiyet: "erkek", boy: 175 }), 70.5, 0.1);
  assert.throws(() => run("vucut-kitle-indeksi", { kilo: 0, boy: 175 }), /sıfırdan büyük/);
});

test("finans", () => {
  close(val("kredi-taksiti", { tutar: 100000, faiz: 3, vade: 12 }), 10046.21);
  close(val("kredi-taksiti", { tutar: 12000, faiz: 0, vade: 12 }), 1000);
  assert.equal(val("bilesik-faiz", { anapara: 1000, oran: 10, yil: 2, sikLik: "1" }), 1210);
  assert.deepEqual(run("kdv", { tutar: 100, oran: 20, tur: "haric" }).map((r) => r.value), [20, 100, 120]);
  assert.deepEqual(run("kdv", { tutar: 120, oran: 20, tur: "dahil" }).map((r) => r.value), [20, 100, 120]);
  assert.equal(val("yuzde-degisimi", { eski: 50, yeni: 75 }), 50);
  assert.throws(() => run("yuzde-degisimi", { eski: 0, yeni: 5 }), /sıfır/);
  assert.equal(val("indirim", { fiyat: 200, indirim: 25 }, 1), 150);
  assert.throws(() => run("indirim", { fiyat: 200, indirim: 120 }), /0 ile 100/);
  assert.equal(val("hesap-bolusme", { hesap: 600, bahsis: 10, kisi: 4 }, 1), 165);
  close(val("hesap-bolusme", { hesap: 0.1 + 0.2, bahsis: 0, kisi: 1 }), 0.3);
});

test("kur hesaplama", () => {
  const kur = (v) => run("kur-hesaplama", { yon: "doviz-tl", para: "usd", tutar: 100, kur: 35, komisyon: 0, ...v });
  assert.deepEqual(kur({}).map((r) => r.value), [3500, 0, 3500]);
  assert.deepEqual(kur({ komisyon: 2 }).map((r) => r.value), [3500, 70, 3430]);
  assert.equal(kur({})[0].unit, "₺");
  const tl = run("kur-hesaplama", { yon: "tl-doviz", para: "eur", tutar: 3500, kur: 35, komisyon: 0 });
  assert.deepEqual(tl.map((r) => r.value), [100, 0, 100]);
  assert.equal(tl[0].unit, "Euro");
  close(val("kur-hesaplama", { yon: "tl-doviz", para: "usd", tutar: 1000, kur: 36.5, komisyon: 0 }), 27.4);
  assert.throws(() => kur({ kur: 0 }), /sıfırdan büyük/);
  assert.throws(() => kur({ tutar: -5 }), /sıfırdan büyük/);
  assert.throws(() => kur({ komisyon: 100 }), /Komisyon/);
  assert.throws(() => kur({ komisyon: -1 }), /Komisyon/);
  assert.throws(() => kur({ yon: "x" }), /yön/);
  assert.throws(() => kur({ para: "btc" }), /para birimi/);
});

test("matematik", () => {
  assert.equal(val("yuzde-hesaplama", { sayi: 200, yuzde: 15 }), 30);
  assert.equal(val("ortalama", { liste: "2 4 6 8" }), 5);
  assert.equal(val("ortalama", { liste: "1,5 2,5" }), 2);
  assert.equal(val("ortalama", { liste: "1 2 9" }, 1), 2);
  assert.throws(() => run("ortalama", { liste: "a b" }), /sayı/);
  assert.equal(val("faktoriyel", { sayi: 0 }), "1");
  assert.equal(val("faktoriyel", { sayi: 10 }), "3628800");
  assert.throws(() => run("faktoriyel", { sayi: -1 }), /0 ile 100/);
  assert.deepEqual(run("ebob-ekok", { a: 12, b: 18 }).map((r) => r.value), [6, 36]);
  assert.equal(val("asal-sayi", { sayi: 97 }), "Asal");
  assert.equal(val("asal-sayi", { sayi: 91 }), "Asal değil");
  assert.equal(val("asal-sayi", { sayi: 91 }, 1), 7);
  assert.throws(() => run("asal-sayi", { sayi: 1 }), /2 ile/);
});

test("zaman ve eğitim", () => {
  assert.equal(val("saat-farki", { baslangic: "09:00", bitis: "17:30" }), "8 saat 30 dakika");
  assert.equal(val("saat-farki", { baslangic: "09:00", bitis: "17:30" }, 1), 510);
  assert.equal(val("saat-farki", { baslangic: "22:00", bitis: "06:00" }), "8 saat 0 dakika");
  assert.equal(val("saat-farki", { baslangic: "08:15", bitis: "08:15" }, 1), 0);
  assert.equal(val("saat-farki", { baslangic: "09:00", bitis: "10:20" }, 2), 1.33);
  assert.throws(() => run("saat-farki", { baslangic: "25:00", bitis: "10:00" }), /geçerli bir saat/);
  assert.throws(() => run("saat-farki", { baslangic: "", bitis: "10:00" }), /geçerli bir saat/);
  close(val("not-ortalamasi", { notlar: "80 90 70", agirliklar: "3 4 2" }), 82.22);
  assert.equal(val("not-ortalamasi", { notlar: "50 100", agirliklar: "1 1" }), 75);
  assert.equal(val("not-ortalamasi", { notlar: "85,5", agirliklar: "4" }), 85.5);
  assert.throws(() => run("not-ortalamasi", { notlar: "80 90", agirliklar: "3" }), /eşit/);
  assert.throws(() => run("not-ortalamasi", { notlar: "120", agirliklar: "3" }), /0 ile 100/);
  assert.throws(() => run("not-ortalamasi", { notlar: "80", agirliklar: "0" }), /sıfırdan büyük/);
});

test("saatlik ücret ve Türkiye saati", () => {
  assert.deepEqual(run("saatlik-ucret", { ucret: 150, saat: 8, gun: 22 }).map((r) => r.value), [1200, 26400, 176]);
  assert.equal(val("saatlik-ucret", { ucret: 100, saat: 7.5, gun: 2 }, 1), 1500);
  assert.throws(() => run("saatlik-ucret", { ucret: 100, saat: 25, gun: 1 }), /24/);
  assert.throws(() => run("saatlik-ucret", { ucret: 100, saat: 8, gun: 1.5 }), /tam sayı/);
  assert.throws(() => run("saatlik-ucret", { ucret: -5, saat: 8, gun: 1 }), /sıfırdan büyük/);
  assert.deepEqual(run("turkiye-saati", { saat: "15:00", dilim: "-480" }).map((r) => r.value), ["02:00", "Ertesi gün", "Türkiye'den 11 saat geride"]);
  assert.deepEqual(run("turkiye-saati", { saat: "12:00", dilim: "180" }).map((r) => r.value), ["12:00", "Aynı gün", "Türkiye ile aynı saatte"]);
  assert.deepEqual(run("turkiye-saati", { saat: "10:00", dilim: "330" }).map((r) => r.value), ["07:30", "Aynı gün", "Türkiye'den 2,5 saat ileride"]);
  assert.deepEqual(run("turkiye-saati", { saat: "01:00", dilim: "540" }).map((r) => r.value), ["19:00", "Önceki gün", "Türkiye'den 6 saat ileride"]);
  assert.equal(val("turkiye-saati", { saat: "00:00", dilim: "0" }), "03:00");
  assert.equal(val("turkiye-saati", { saat: "12:00", dilim: "0" }, 2), "Türkiye'den 3 saat geride");
  assert.equal(val("turkiye-saati", { saat: "12:00", dilim: "345" }, 2), "Türkiye'den 2,75 saat ileride");
  assert.equal(val("turkiye-saati", { saat: "12:00", dilim: "-720" }, 2), "Türkiye'den 15 saat geride");
  assert.throws(() => run("turkiye-saati", { saat: "10:00", dilim: "999" }), /saat dilimi/);
  assert.throws(() => run("turkiye-saati", { saat: "", dilim: "0" }), /geçerli bir saat/);
});

test("eğitim: net, final, harf notu", () => {
  assert.deepEqual(run("net-hesaplama", { sinav: "kpss", toplam: 40, dogru: 30, yanlis: 8 }).map((r) => r.value), [28, 2]);
  assert.equal(val("net-hesaplama", { sinav: "kpss", toplam: 20, dogru: 15, yanlis: 3 }), 14.25);
  assert.throws(() => run("net-hesaplama", { sinav: "lgs", toplam: 20, dogru: 15, yanlis: 3 }), /sınav/);
  assert.equal(val("net-hesaplama", { sinav: "ags", toplam: 80, dogru: 60, yanlis: 10 }), 57.5);
  assert.throws(() => run("net-hesaplama", { sinav: "tyt", toplam: 10, dogru: 1, yanlis: 1 }), /sınav/);
  assert.equal(val("net-hesaplama", { sinav: "kpss", toplam: 10, dogru: 0, yanlis: 0 }), 0);
  assert.throws(() => run("net-hesaplama", { sinav: "kpss", toplam: 10, dogru: 8, yanlis: 5 }), /geçemez/);
  assert.throws(() => run("net-hesaplama", { sinav: "kpss", toplam: 10, dogru: 2.5, yanlis: 1 }), /tam sayı/);
  assert.throws(() => run("net-hesaplama", { sinav: "kpss", toplam: 10, dogru: -1, yanlis: 1 }), /negatif/);

  close(val("finalden-kac-almaliyim", { vize: 60, vizeAgirlik: 40, gecme: 50 }), 43.33);
  assert.equal(val("finalden-kac-almaliyim", { vize: 20, vizeAgirlik: 50, gecme: 60 }), 100);
  assert.equal(val("finalden-kac-almaliyim", { vize: 20, vizeAgirlik: 50, gecme: 60 }, 1), "Geçmek mümkün");
  assert.match(val("finalden-kac-almaliyim", { vize: 10, vizeAgirlik: 60, gecme: 80 }, 1), /geçemezsiniz/);
  assert.equal(val("finalden-kac-almaliyim", { vize: 100, vizeAgirlik: 60, gecme: 50 }), 0);
  assert.match(val("finalden-kac-almaliyim", { vize: 100, vizeAgirlik: 60, gecme: 50 }, 1), /geçersiniz/);
  assert.throws(() => run("finalden-kac-almaliyim", { vize: 60, vizeAgirlik: 100, gecme: 50 }), /ağırlığı/);
  assert.throws(() => run("finalden-kac-almaliyim", { vize: 120, vizeAgirlik: 40, gecme: 50 }), /Vize notu/);

  close(val("harf-notu-ortalamasi", { harfler: "AA BB CC", krediler: "3 4 2" }), 3.11);
  assert.equal(val("harf-notu-ortalamasi", { harfler: "aa ff", krediler: "2 2" }), 2);
  assert.equal(val("harf-notu-ortalamasi", { harfler: "3,5", krediler: "4" }), 3.5);
  assert.throws(() => run("harf-notu-ortalamasi", { harfler: "XX", krediler: "3" }), /tanınmadı/);
  assert.throws(() => run("harf-notu-ortalamasi", { harfler: "5", krediler: "3" }), /0 ile 4/);
  assert.throws(() => run("harf-notu-ortalamasi", { harfler: "AA BB", krediler: "3" }), /eşit/);
  assert.throws(() => run("harf-notu-ortalamasi", { harfler: "AA", krediler: "0" }), /sıfırdan büyük/);
});

test("yds puan hesaplama", () => {
  assert.deepEqual(run("yds-puan-hesaplama", { dogru: 64 }).map((r) => r.value), [80, "B"]);
  assert.deepEqual(run("yds-puan-hesaplama", { dogru: 80 }).map((r) => r.value), [100, "A"]);
  assert.equal(val("yds-puan-hesaplama", { dogru: 72 }, 1), "A");
  assert.equal(val("yds-puan-hesaplama", { dogru: 71 }, 1), "B");
  assert.equal(val("yds-puan-hesaplama", { dogru: 56 }, 1), "C");
  assert.equal(val("yds-puan-hesaplama", { dogru: 48 }, 1), "D");
  assert.deepEqual(run("yds-puan-hesaplama", { dogru: 40 }).map((r) => r.value), [50, "E"]);
  assert.match(val("yds-puan-hesaplama", { dogru: 39 }, 1), /Seviye yok/);
  assert.deepEqual(run("yds-puan-hesaplama", { dogru: 0 }).map((r) => r.value), [0, "Seviye yok (50 puanın altı)"]);
  assert.equal(val("yds-puan-hesaplama", { dogru: 59 }), 73.75);
  assert.throws(() => run("yds-puan-hesaplama", { dogru: 81 }), /0 ile 80/);
  assert.throws(() => run("yds-puan-hesaplama", { dogru: -1 }), /0 ile 80/);
  assert.throws(() => run("yds-puan-hesaplama", { dogru: 2.5 }), /tam sayı/);
});

test("TOEFL ve YDS eşdeğerliği", () => {
  const conv = (yon, puan) => run("toefl-yds-esdegerligi", { yon, puan }).map((r) => r.value);
  assert.deepEqual(conv("toefl-yds", 96), [80, "B", "Tablodaki satırla birebir"]);
  assert.deepEqual(conv("toefl-yds", 100), [80, "B", "Ara puan: TOEFL iBT 96 satırı esas alındı"]);
  assert.deepEqual(conv("toefl-yds", 120).slice(0, 2), [100, "A"]);
  assert.deepEqual(conv("toefl-yds", 66).slice(0, 2), [55, "E"]);
  assert.match(conv("toefl-yds", 47)[0], /karşılığı yok/);
  assert.throws(() => conv("toefl-yds", 121), /0 ile 120/);
  assert.throws(() => conv("toefl-yds", 95.5), /tam sayı/);

  assert.deepEqual(conv("yds-toefl", 80), [96, "YDS 80", "YDS 85 için TOEFL iBT 102"]);
  assert.deepEqual(conv("yds-toefl", 82), [96, "YDS 80", "YDS 85 için TOEFL iBT 102"]);
  assert.equal(conv("yds-toefl", 73.75)[0], 84);
  assert.deepEqual(conv("yds-toefl", 100), [120, "YDS 100", "Yok (en üst satır)"]);
  assert.match(conv("yds-toefl", 39)[0], /karşılığı yok/);
  assert.throws(() => conv("yds-toefl", 101), /0 ile 100/);
  assert.throws(() => conv("diger", 80), /yön/);

  // Tablodaki her satır iki yönde de tutarlı olmalı
  for (const [toefl, yds] of [[48, 40], [72, 60], [96, 80], [120, 100]]) {
    assert.equal(conv("toefl-yds", toefl)[0], yds);
    assert.equal(conv("yds-toefl", yds)[0], toefl);
  }
});

test("dönüştürücüler", () => {
  assert.equal(val("uzunluk-donusturme", { deger: 1, from: "kilometre", to: "metre" }), 1000);
  assert.equal(run("uzunluk-donusturme", { deger: 1, from: "kilometre", to: "metre" })[0].unit, "Metre");
  assert.equal(val("uzunluk-donusturme", { deger: 12, from: "inc", to: "fit" }), 1);
  assert.throws(() => run("uzunluk-donusturme", { deger: 1, from: "km", to: "metre" }), /birim/);
  close(val("uzunluk-donusturme", { deger: 1, from: "mil", to: "kilometre" }), 1.609344, 1e-6);
  assert.equal(val("sicaklik-donusturme", { deger: 100, from: "celsius", to: "fahrenheit" }), 212);
  assert.equal(run("sicaklik-donusturme", { deger: 100, from: "celsius", to: "fahrenheit" })[0].unit, "Fahrenheit derece");
  assert.equal(val("sicaklik-donusturme", { deger: 32, from: "fahrenheit", to: "celsius" }), 0);
  assert.equal(val("sicaklik-donusturme", { deger: 300, from: "kelvin", to: "celsius" }), 26.85);
  assert.throws(() => run("sicaklik-donusturme", { deger: 1, from: "C", to: "F" }), /birim/);
  assert.equal(val("sicaklik-donusturme", { deger: 0, from: "celsius", to: "kelvin" }), 273.15);
  assert.throws(() => run("sicaklik-donusturme", { deger: -300, from: "celsius", to: "kelvin" }), /mutlak sıfır/);
  close(val("agirlik-donusturme", { deger: 1, from: "kilogram", to: "libre" }), 2.204623, 1e-5);
  assert.equal(run("agirlik-donusturme", { deger: 1, from: "kilogram", to: "libre" })[0].unit, "Libre");
  assert.equal(val("agirlik-donusturme", { deger: 1, from: "ton", to: "kilogram" }), 1000);
  close(val("agirlik-donusturme", { deger: 16, from: "ons", to: "libre" }), 1, 1e-6);
});

test("performans: her hesaplama 100.000 çağrıda 2 sn altında", () => {
  const rows = [];
  for (const c of calculations) {
    const t0 = performance.now();
    for (let i = 0; i < 100_000; i++) c.calculate(c.example);
    const ms = performance.now() - t0;
    rows.push({ hesaplama: c.slug, "100k çağrı (ms)": Math.round(ms) });
    assert.ok(ms < 2000, `${c.slug} çok yavaş: ${ms}ms`);
  }
  console.table(rows);
});
