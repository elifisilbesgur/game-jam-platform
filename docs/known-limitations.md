# Bilinen sınırlılıklar

Bilinçli olarak dışarıda bırakılan ya da kurulumu yapan kişiye bırakılan konular.

## Güvenlik

- **İki aşamalı doğrulama (2FA) yok.** Parola Argon2id ile özetlenir ve deneme sınırı vardır, ama
  yönetici ve organizatör hesapları için TOTP eklenmesi önerilir.
- **Genel istek sınırı bellekte tutulur.** Tek sunucuda doğru çalışır. Birden çok kopya çalıştırılırsa
  toplam sınır kopya sayısıyla çarpılır. Giriş, şifre sıfırlama ve oy sınırları veritabanında tutulduğu
  için bundan etkilenmez. Çok kopyalı kurulumda paylaşılan bir sayaç (Redis vb.) gerekir.
- **IP adresi tek vekil varsayımıyla okunur.** En sağdaki `X-Forwarded-For` değeri alınır. Birden çok
  vekil zincirinde vekil sunucu başlığı kendisi yazmalıdır.
- **CSP'de `'unsafe-inline'` betik izni var.** Sebebi Next.js'in satır içi başlatma betikleri. Dış betik
  yasak ve kullanıcı içeriği betik olarak basılmadığı için risk düşüktür. Nonce, sayfaların önceden
  çizilmesini kapatacağı için kullanılmadı.
- **Virüs taraması isteğe bağlıdır.** `CLAMAV_HOST` verilmezse tarama atlanır; içerik imzası, boyut,
  uzantı ve zip denetimleri yine yapılır. Canlıda ClamAV kapsayıcısı çalıştırılması önerilir.
- **Geniş çaplı DDoS** uygulama katmanında engellenemez; barındırma servisinin korumasına dayanılır.

## İşlev

- **Kendi kendine hesap silme yok.** Silme talebini yönetici karşılar: hesabı pasifleştirir, oturumlar
  hemen kapanır, kişisel veri saklama sürelerine göre silinir. Ad ve öğrenci numarası "önceki ret"
  kuralı ve arşiv bütünlüğü için tutulur ([data-retention.md](data-retention.md)).
- **Ödeme yapılmaz.** Hakedişler hesaplanır, onaylanır ve "ödendi" olarak işaretlenir. Para transferi
  kurumun kendi sürecindedir; banka bilgisi tutulmaz.
- **SMS ya da anlık bildirim yok.** Bildirimler uygulama içinde ve e-postayla gider.
- **Tek dil (Türkçe) ve tek saat dilimi (Europe/Istanbul).** Tarih ve saatler sunucuda bu dilime göre
  yorumlanır.
- **GitHub puanı herkese açık veriye dayanır.** Özel depolar görülmez. API sınırı aşılırsa puan
  "bekliyor" kalır ve organizatör elle değerlendirir (KT-21).
- **E-posta teslimi SMTP servisine bağlıdır.** Gönderen alan adının SPF/DKIM kayıtları kurulumu yapana aittir.
- **Demo hesaplara gerçek e-posta gitmez.** Adresleri `.local` ile bittiği için canlıda bu e-postalar SMTP
  sunucusuna verilmez; e-posta listesinde yine "Gönderildi" görünür. Yerelde Mailpit'e düşerler.

- **Yarım kalan yükleme sonradan sürdürülemez.** 4 MB'ı geçen dosyalar parça parça gider ve kopan parça kendiliğinden
  üç kez denenir; sayfa kapanırsa dosya baştan gönderilir.
  Bir formdaki dosyaların toplamı en fazla 29 MB olabilir.
- **İstek sınırları IP başınadır.** Aynı kampüs ağından çok kişi aynı anda işlem yaparsa sınıra takılabilir
  (`src/lib/request-limit.ts`).

## Barındırma

- **Vercel'in ücretsiz planında zamanlayıcı günde bir kez çalışır.** Davet süresi, tema bildirimi ve hatırlatmaların gün
  içinde ilerlemesi için GitHub'daki zamanlanmış iş akışı da çalışır; GitHub onu saatlerce geciktirebilir ([deployment.md](deployment.md)).
- **Genel istek sınırı sunucu başınadır.** Vercel birden fazla sunucu açarsa her biri kendi sayacını tutar. Giriş, oylama ve
  yükleme gibi hassas işlemlerin sınırı veritabanındadır, bütün sunucularda ortaktır.
- **HTML5 oyunlar ikinci bir alan adı gerektirir.** Verilmezse oyunlar güvenlik için hiç oynatılmaz;
  bağlantı ve indirme seçenekleri çalışır.
- **Arka plan işleri bir zamanlayıcıya bağlıdır.** E-posta, davet süresi, hatırlatma ve PDF işleri
  `/api/cron/jobs` çağrıldıkça ilerler. Hedef sıklık 10 dakikadır. GitHub zamanlanmış iş akışları saatlerce
  gecikebildiği için canlıda sunucunun kendi zamanlayıcısı (`JOBS_INTERVAL_MINUTES`) ya da barındırma
  servisininki kullanılmalıdır. İşlem sonrası e-postalar beklemez, hemen gönderilir; zamanlayıcı kalanları tamamlar.

## Performans ölçümü

- Yük testi sonuçları ([test-report.md](test-report.md)) uygulama ve veritabanının aynı makinede çalıştığı bir
  ortamda ölçüldü. 10 eş zamanlı kullanıcıda gecikme çoğunlukla işlemci kuyruğundan gelir. Canlı ortamın sonuçları
  makineye göre değişir; `PERF_BASE_URL` ile canlı adrese karşı tekrarlanabilir.
