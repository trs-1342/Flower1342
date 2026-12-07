# Teknik devir

## Kod haritası

| Dosya | Sorumluluk |
|---|---|
| src/main.tsx | TR/EN arayüz, varsayılan sahne, durum doğrulama ve URL'ye yansıtma, kart düzenleme/alıcı görünümü, müzik ve paylaşım |
| src/gifts.ts | Kısa bağlantı kodlayıcı ve çözücü, kutlamalar, materyal ve kâğıt listeleri |
| src/Stage.tsx | WebGL ve Canvas oluşturma, kamera, dokunma, ölçek, PNG, büyüme animasyonu ve temizleme |
| src/botany.ts | Tür kimlikleri, TR/EN ve bilimsel adlar, renkler, yaprak ve taç yaprak geometrisi, tomurcuk ve açık konumlar |
| src/finish.ts | Opal, çini ve bulutsu yüzeyleri için shader'lar |
| src/meadow.ts | Çim geometrisi ve sönümlü yay kullanan rüzgâr hareketi |
| src/music.ts | Tarayıcıda özgün melodiyi PCM/WAV olarak üretir |
| src/style.css | Mobil düzen, 720 px ve üzerindeki yan panel, odak ve kart tasarımları |
| src/edition.ts, src/flowers/ | Sürüm bayrağı ve önceki nokta-bulut geometrileri |
| plates.json, public/plates/, pages.mjs | Tür listesi, paylaşım görselleri, her çiçeğin statik HTML sayfası ve sosyal önizleme meta etiketleri |
| tests/interface.py | Chromium ile üretim çıktısı üzerinde çalışan arayüz testi |

Sürüm bilgileri package.json ve package-lock.json içinde sabit. React 19.1.0, Three.js 0.179.1, TypeScript 5.8.3 ve Vite 6.3.6.

## Katalog ve davranış

14 tür ve bir karışık buket var. Tam katalog ve URL kimlikleri plates.json içinde. Yeni tür eklerken botany.ts içindeki geometri ile katalog kaydını, plates.json girdisini ve public/plates/<id>.jpg dosyasını birlikte güncelle. Üretim sayfası /f/<id>/ biçiminde açılır. Başlangıçta ana sürüm botanik lotus gösterir.

Dokuz materyal: Işık İpliği, Botanik, Kristal, Opal, Çini, Bulutsu, Piksel, Çizgi Film ve Prizma. Açılış seçenekleri Tomurcuk, Sarmal ve Dalga. Rüzgâr şiddeti ve çim ayrı kontroller. Azaltılmış hareket tercihi açılış/dönüş davranışını etkiler. Canvas modunda bazı efektler basitleştirilir. PNG düğmesi sahneyi dışa aktarır.

## Hediye URL sözleşmesi

- Tür yol üzerinde, kişisel bilgiler ve ayarlar # sonrasında. Fragment HTTP isteğine eklenmez.
- **Yeni biçim (v1, 2026-12-07): `#1<base64url>`.** compact() artık yalnız bunu üretir. Alanlar bit akışına paketlenir (varsayılandan farklı olanlar: 5 bit indeks + 4 bitlik varint grupları), isim ve not 6 bitlik Türkçe öncelikli alfabeyle yazılır (sık harf = URL'de tek karakter, büyük harf için SHIFT, alfabe dışı karakter için ESC + kod noktası), akış sabit tohumlu mulberry32 anahtar akışıyla XOR'lanır. Sonuç: kart metni bağlantıda okunmaz (spoiler yok), Türkçe metinde eski %C4%9F kodlamasından kısa. Şifreleme değil, gizleme: kodu bilen çözer.
- v1 başındaki ilk bit taslak (#_ karşılığı). Yeni alanlar: `view` (0 Serbest, 1 Önden, 2 Yukarıdan, 3 Yandan, 4 Alttan, 5 Gezinti) ve `seal` (varsayılan 1 = alıcı önce zarfı görür, dokununca açar). v1 olmayan eski bağlantılarda seal 0 kabul edilir, eski davranış korunur.
- Eski biçimler hâlâ çözülür: `#birthday.Deniz` gibi takma adlar, `#~` kompakt, `#_` taslak, `#style=opal&name=Deniz`.
- gifts.ts içindeki `keys` sırası, enum indeksleri, `defaults`, `glyphs` dizisi ve anahtar tohumu yayımlanmış bağlantıların parçasıdır. Yeni alanı yalnız sona ekle, glyphs'i değiştirme (62 boş, ileride kullanılabilir). Yapısal değişiklikte yeni sürüm karakteri ver (#2…), #1 çözücüsünü tut.
- İsim 36, not 80 UTF-16 kod birimi ile sınırlı. `node tests/codec.mjs` gidiş-dönüş, gizlilik (kelime bağlantıda görünmüyor) ve eski bağlantı testlerini çalıştırır.
- Sosyal platformların okuyacağı görsel ve açıklama türe özeldir, kart içeriği önizlemeye girmez.

## Diğer eklemeler (2026-12-07)

- Mühürlü zarf: alıcı kartı dokunarak açar, açınca çiçek yeniden büyür, destekleyen telefonda kısa titreşim.
- Bakış açısı seçimi (Ayarlar), yumuşak geçişli kamera; Gezinti modu yavaş yörünge. Parmakla döndürme geçişi keser.
- Klavye: oklar döndürür/eğer (Shift ile hızlı), + / - yakınlaştırır.
- Paylaş panelinde QR kodu (qrcode-generator), başka cihazda açmak için. Sistem paylaşımı spoiler içermeyen metin gönderir.
- favicon.svg/.ico, apple-touch-icon, manifest.webmanifest (ana ekrana eklenebilir), tür sayfalarında og:description.

## Yerel test

İlk terminal, paket kökünde:

```sh
npm ci
npm run build
python3 -m http.server 4177 --bind 127.0.0.1 --directory dist
```

İkinci terminal, yine paket kökünde:

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install playwright   # ya da CHROMIUM=/usr/bin/chromium-browser ile sistem tarayıcısı
python -m playwright install chromium
python tests/interface.py
```

Testin varsayılan adresi http://127.0.0.1:4177. ORIGIN ile adresi, CHROMIUM ile tarayıcı yürütülebilir dosyasını değiştirebilirsin. Python ve Playwright yalnızca bu test için gerekli. Test masaüstü ekran görüntüsünü /tmp/desk.png altında yazar; komutlar Linux içindir.

## Vercel

- Proje flower1342. Proje kimliği prj_THHpeogPmws0Bs5FxKvFAc7rUQLr. Ekip trs-1342s-projects, ekip kimliği team_ffQ7MIHEvgB8eQU18mPHbSaV.
- Kök dizin paket kökü. Framework Vite. Build npm run build. Çıktı dist/. vercel.json sondaki eğik çizgiyi etkinleştirir. pages.mjs VERCEL_PROJECT_PRODUCTION_URL değerini, yoksa flower1342.vercel.app adresini sosyal önizlemeler için kullanır.
- Son bilinen yayın kaynak dosyaları üzerinden doğrudan Vercel'e yapıldı. Yerel main için Git remote tanımlı değil. GitHub görünürlüğü doğrulanmadı. package.json içindeki private alanı npm paket yayınıyla ilgilidir.
- Claude Code ortamında Vercel yetkisi o ortamın kendi oturumundan gelir. Mevcut projeye CLI ile bağlanmak gerekirse önce `npx vercel login`, ardından paket kökünde `npx vercel link --project flower1342 --scope trs-1342s-projects`. Proje eşleşmesini doğrula. Önizleme için `npx vercel`, üretim yayını istendiğinde `npx vercel --prod`.
- Üretim doğrulamasında ana adresi, /f/daisy/ sayfasını, /plates/daisy.jpg görselini ve örnek hediye bağlantısını kontrol et.
