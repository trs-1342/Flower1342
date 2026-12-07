# 7 Aralık 2026 · Devir doğrulaması

- Kaynak main, commit b0f13bfb30f7f37c5bad024dbd37acfa4034c8fe. main.bundle bu dalın geçmişini ve original-v1 etiketini içerir.
- Vercel üretim alan adına karşılık gelen deployment dpl_J9MyTYMwpyMurR3CfjWu8xz6ivkh, kontrol anında READY.
- Temiz kaynak kopyasında Node v24.22.3 ve npm 11.19.1 ile npm ci ve npm run build başarılı. Vite büyük JavaScript chunk'ı için boyut uyarısı verdi.
- Yerelde sunulan dist üzerinde tests/interface.py Chromium ve yazılımsal WebGL ile geçti. 320/390/768/1440 px düzen, odak, 2048 px piksel seviyesi, çim, rüzgâr, kart ve eski bağlantılar kontrol edildi. Fiziksel cihaz testi yapılmadı.
- dist altında 15 tür/buket sayfasının başlığı ve görseli kontrol edildi.
- Git bundle ayrı klasöre klonlandı, commit doğrulandı, git fsck --full başarılı.
- SHA256SUMS her teslim dosyasının SHA-256 özetini içerir (listenin kendisi hariç). Linux'ta paket kökünde sha256sum -c SHA256SUMS ile kontrol edilebilir.
