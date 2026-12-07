# Flower1342 · Claude Code devir notu

Bu klasör çalıştırılabilir projenin köküdür. İlk olarak bu dosyayı ve `devir/TEKNIK.md` dosyasını oku. Kullanıcı Türkçe konuşuyor ve kısa, somut yanıtları tercih ediyor.

## Başlangıç

```sh
npm ci
npm run dev
```

Üretim derlemesi için `npm run build`, sonucu incelemek için `npm run preview`. Node 24 ve npm 11 ile kontrol edildi. Çalıştırma için API anahtarı, .env dosyası veya veritabanı gerekmiyor. Tam kaynak, lockfile, görseller, üretilmiş dist ve önceki commit'ler pakette.

## Teslim edilen durum

Aktif dal **main**. Kaynak commit'i **b0f13bfb30f7f37c5bad024dbd37acfa4034c8fe**. Kullanıcının son dal tercihi yalnızca main üzerinde çalışmak. Canlı site https://flower1342.vercel.app/ ve örnek hediye https://flower1342.vercel.app/f/daisy/#birthday.Deniz. Arşiv proje durumunu devreder. Yeni özellik taleplerini kullanıcıdan al.

## Ürün kararları

- İlk ekranda çiçek önde. Telefon dikeyinde ayarlar altta, tablet ve bilgisayarda sağda. Ayarlar açıkken yapılan değişiklik sahnede görünmeli.
- Odakta çiçek ve çıkış kontrolü görünür. Parmakla döndürme ve iki parmakla yakınlaştırma desteklenir. Sap boyu büyümeyi ve yaprak sayısını da etkiler.
- Arayüz Türkçe ve İngilizce. Çiçek seçiminde Türkçe adlar önemli. Bir tür eklerken eş adları kontrol et, örneğin Lilyum mevcut Zambak kaydı.
- Boş ithaf kartı görünmez. Oluşturma Ayarlar içinde, paylaşım düğmesi ikon. İsim, not ve görünüm seçilen bağlantıdan geri yüklenir. Alıcı dolu kartı arayüzde salt okunur görür.
- Kısa, taşınabilir hediye bağlantıları sunucusuz çalışmalı. Eski gönderilmiş hediye bağlantılarının türünü, kartını ve ayarlarını koru.
- Rüzgâr, çim, büyüme ve odak birlikte çalışmalı. Piksel seviyelerinin sonuncusunda uzun kenar 2048 px; bu kullanıcının açık tercihidir.
- Müzik nota tuşuna dokununca başlayan özgün melodidir. Fiziksel iPhone üzerinde ses ve performans ayrıca denenmeli.

## Git geçmişini açmak

Klasörün mevcut hali doğrudan çalışır. Aynı klasörde geçmişle geliştirmek için, **yalnızca ZIP'ten yeni çıkarılmış Flower1342 klasöründe**:

```sh
git init -b main
git fetch ./main.bundle refs/heads/main
git reset --mixed FETCH_HEAD
git fetch ./main.bundle refs/tags/original-v1:refs/tags/original-v1
git log -1 --oneline
```

Son komut b0f13bf göstermeli. CLAUDE.md, devir belgeleri ve bundle, uygulamanın kaynak commit'inden sonra pakete eklenen devir dosyalarıdır. Alternatif olarak temiz bir kaynak checkout'u için `git clone -b main ./main.bundle ../flower1342-main` kullanabilirsin. Bu yöntemde origin yerel bundle dosyasını gösterir. GitHub deposu: github.com/trs-1342/Flower1342 (origin). main.bundle ve SHA256SUMS yalnız ilk devir paketine aitti, depoda tutulmaz.
