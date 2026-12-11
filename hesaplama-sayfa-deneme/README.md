# Hesaplama Aracı

Bu projede 28 hesaplama içeren, çok sayfalı ve mobil uyumlu bir web uygulaması geliştirdim. Düz JavaScript ile yazdım, harici paket kullanmadım.

## Çalıştırma
    npm test         # doğruluk ve performans testleri
    npm run build    # dist/ klasörünü üretir
    npm start        # derler ve yerelde açar

Node.js 18 veya üzeri gerekir.

## Yapı
- `src/calculations.js`: tüm hesaplamalar (arayüzden bağımsız, test edilebilir)
- `src/build.js`: her hesaplama için HTML sayfası ve üst menüyü üretir
- `src/app.js`: form, sonuç, arama, menü ve tema düğmesi
- `public/style.css`: stil (renkler dosyanın başındaki değişkenlerde)
- `test/`: testler
- `dist/`: yayına giden çıktı

## Yayın
Build komutu `npm run build`, yayın klasörü `dist`.
