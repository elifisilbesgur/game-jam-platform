# Sürüm notları

Biçim: her sürümde eklenenler, değişenler ve düzeltilenler. Tarihler yayın tarihidir.

## 1.6.2 — 2026-12-31

### Değişenler
- Arşivdeki örnek etkinliğe piksel stüdyodan dört fotoğraf ve eksik başvurular eklendi; başvuru ve katılımcı sayıları tutarlı.

### Düzeltilenler
- Örnek oyunlar telefonda ekrana sığar; yazılar okunur, dokunma doğru yeri bulur.
- Ana sayfadaki bilgi satırında sıfır olan sayılar (ör. başvuru sürerken katılımcı) gösterilmez.

## 1.6.1 — 2026-12-28

### Eklenenler
- Zamanlanmış işler GitHub'dan gün içinde de çalışır. Gizli anahtar saklanmaz; uygulama GitHub'ın imzalı kimliğini doğrular.

## 1.6.0 — 2026-12-27

### Eklenenler
- Arşivdeki örnek oyun "Fener Bekçisi" ve yayındaki "Ateş Böceği Nöbeti" tarayıcıda oynanır.

### Değişenler
- Örnek etkinlik, takım, oyun, kişi, sponsor ve metinler özgün içerikle yenilendi; etkinlik ve oyun adresleri de değişti.
- README görselleri yeni örnek veriyle çekildi.

### Düzeltilenler
- Örnek etkinliklerde Takvim ve Organizatörler bölümleri görünür; ana sayfadaki "Etkinlik Takvimini İncele" düğmesi takvime gider.

## 1.5.2 — 2026-12-27

### Düzeltilenler
- Google uygulama şifresi aradaki boşluklarla yapıştırılırsa da e-posta gönderimi çalışır.

## 1.5.1 — 2026-12-27

### Değişenler
- Gönderilemeyen e-postanın hata nedeni sunucu kaydına da yazılır (alıcı adresi yazılmadan).

## 1.5.0 — 2026-12-27

### Eklenenler
- Site Vercel'de yayınlanabilir (`vercel.json`, `npm run build:vercel`): migrasyonlar derlemede uygulanır, istenirse örnek veri yüklenir.
- Toplam 4 MB'ı geçen dosyalar parça parça yüklenir; bağlantı koparsa yalnızca kopan parça yeniden gönderilir. Sınırlar ve denetimler aynı.

### Değişenler
- HTML5 oyun dosyaları akış olarak sunulur; büyük oyun dosyaları da Vercel'in yanıt sınırına takılmaz.
- GitHub'daki zamanlanmış işler 20 dakikada bir çalışır.

## 1.4.4 — 2026-12-24

### Değişenler
- Öğrenci e-posta alan adı ayarına virgülle birden fazla alan adı yazılabilir.
- Canlıda demo hesapların uydurma (`.local`) adreslerine e-posta gönderilmez.

### Kaldırılanlar
- Hiçbir yerde kullanılmayan beş hazır simge, birkaç fonksiyon ve tip.

## 1.4.3 — 2026-12-24

### Değişenler
- Başvuru kodu e-postası sadeleşti: yalnızca düz metin, kod artık konuda değil. Amaç, okul posta filtresine takılma olasılığını azaltmak.
- Kod gönderilince gereksiz klasörüne de bakılması hatırlatılır.

## 1.4.2 — 2026-12-24

### Değişenler
- Google Cloud kurulum betiği e-posta için Gmail'i (uygulama şifresiyle) de destekler; Brevo seçeneği duruyor.

## 1.4.1 — 2026-12-24

### Değişenler
- Google Cloud ve Render kurulumu üç kova yerine tek özel kova (`gamejam-dosyalar`) kullanır; yedekleme aynı kovayı bir kez alır.

## 1.4.0 — 2026-12-24

### Eklenenler
- Dosya yüklerken yüzde gösterilir; sunucunun kabul edeceğinden büyük dosyalar gönderilmeden uyarı verilir.

### Değişenler
- Ana sayfa ve arşiv daha hızlı: sahne çizimleri hazır metin olarak basılıyor, ana sayfa yarı boyuta indi. Görüntü aynı.
- Örnek veride başvurusu açık etkinlik ve yarışması süren etkinlik 30 gün boyunca bu durumda kalır.

### Düzeltilenler
- 10 MB'tan büyük video, eğitim materyali ve oyun dosyaları yüklenemiyordu; belgelerdeki 25 MB sınırına kadar yükleniyor.

## 1.3.4 — 2026-12-24

### Düzeltilenler
- Yönetim sayfalarındaki geniş tablolar (teslimler, hakediş, devam, envanter, ikram ve diğerleri) telefonda sayfayı taşırmıyor, kendi içinde kayıyor.
- Giriş yapmış kullanıcıda üst menü küçük tablet genişliğinde ekrana sığıyor.

## 1.3.3 — 2026-12-24

### Eklenenler
- README'ye animasyonlar ve sayfaların ekran görüntüleri (`docs/img`).

### Düzeltilenler
- Yönetimdeki "Jüri ve sonuçlar" sayfasında kriter tablosu kartın dışına taşmıyor; sıralama tablosu telefonda kendi içinde kayıyor.

## 1.3.2 — 2026-12-24

### Eklenenler
- Google Cloud Run kurulum betiği (`scripts/google-cloud.sh`) ve belgesi: derleme, migrasyon, iki servis, zamanlayıcı, gizli değerler ve bütçe uyarısı.
- CI, canlıda kullanılan üretim imajını her değişiklikte derleyip çalıştırır.

### Kaldırılanlar
- Azure App Service kurulumu ve imaj iş akışı; site Google Cloud'da yayınlanıyor.

## 1.3.1 — 2026-12-23

### Değişenler
- Piksel imlecin renkleri soluklaştırıldı, arkasındaki iz kısaltıldı ve silikleştirildi.

## 1.3.0 — 2026-12-23

### Eklenenler
- Piksel fare imleci: bulunduğu odaya göre şekil değiştirir, hareket edince arkasında sönen kareler bırakır, tıklayınca kareler saçılır.
- Ana sayfada "Karakterini seç" bölümü: Programcı ya da Tasarımcı karakteri fareyle, parmakla ya da ok tuşlarıyla döndürülür; seçilen kategori başvuru formuna işlenir.
- Giriş kartında oturan karakter başıyla fareyi izler, şifre yazılırken gözlerini kapatır.
- Sonuçlar sayfasındaki ödül kartlarında dönen kupa.

## 1.2.0 — 2026-12-23

### Değişenler
- Başvurmak için hesap gerekmez. Öğrenci e-postasını tek kullanımlık kodla doğrular, başvurusunu e-postasındaki bağlantıdan izler ve günceller.
- Hesap, başvuru kabul edilince kendiliğinden açılır; öğrenci şifresini süreli ve tek kullanımlık bağlantıdan belirler. Reddedilen ve yedekte kalan öğrenciye hesap açılmaz.
- Aynı etkinliğe aynı e-posta ya da öğrenci numarasıyla ikinci başvuruyu veritabanı da engeller.
- Önceden yapılmış başvurular ve açılmış hesaplar olduğu gibi çalışmaya devam eder.

### Düzeltilenler
- Güvenlik: başkasının e-postasıyla açılmış doğrulanmamış hesap, o adresin başvurusunu göremez ve kabulde devralınamaz.

## 1.1.1 — 2026-12-23

### Eklenenler
- Azure App Service kurulumu: üretim imajını derleyen iş akışı, adım adım belge ve sunucunun zamanlanmış işleri kendisinin çalıştırması (`JOBS_INTERVAL_MINUTES`).

### Düzeltilenler
- Güvenlik: Azure istemci adresini kapı numarasıyla yazar; numara atılmasaydı her bağlantı yeni bir adres sayılır ve IP başına sınırlar atlatılırdı.

## 1.1.0 — 2026-12-23

### Eklenenler
- Yönetici, öğrenci e-postası olmayan jüri, eğitmen ve organizatörler için hesap açar; kişi süreli ve tek kullanımlık bağlantıyla şifresini belirler.
- Öğrenci başvurusunu geri çekebilir, onayladığı katılımdan ayrılabilir; organizatör onaylı katılımcıyı gerekçeyle çıkarabilir. Rol, takım üyeliği ve kontenjandaki yer birlikte kapanır, yarışma başlamadıysa sıradaki yedek davet edilir.
- İşlem kayıtları ekranı: etkinlik ve sistem düzeyinde, konuya göre süzme ve sayfalama.
- Puanlama sayfasından yeni aday kriteri eklenir; GitHub, portfolyo gibi hazır alanlar etkinliğe göre zorunlu yapılır.
- Başvuru sonucu, tema açıklaması ve program değişikliği e-postalarının metni panelden değişir; bu olaylar uygulama içi bildirim olarak da düşer.
- İstatistiklerde bölüm dağılımı, arşiv sayfasında herkese açık videolar.

### Değişenler
- Organizatör, kendi puanını kaydetmeden diğer organizatörlerin puan ve notlarını görmez.
- Etkinlik kopyalama; jüri kriterlerini, yaratıcı girdi türlerini, şablonları, sponsor logolarını ve bütün kuralları da alır.
- Örnek verideki yayınlanmış oyun tarayıcıda oynanır.

### Düzeltilenler
- Formda doğrulama hatası olunca yazılanlar ve seçilen dosya artık silinmez.

## 1.0.2 — 2026-12-23

### Eklenenler
- Yoklama süreleri etkinlik ayarlarından değiştirilir: kaç dakika sonra "geç" sayılacağı, QR yoklamanın ne zaman açılıp kapanacağı. Önceden kodda sabitti; varsayılanlar aynı kaldı.

### Düzeltilenler
- Sunucu gönderim sırasında kapanırsa "Gönderiliyor" durumunda kalan e-posta 15 dakika sonra yeniden denenir; panelden de yeniden gönderilebilir.
- Belgelerdeki, bitmiş özellikler için "eklenecek" diyen cümleler güncellendi.

## 1.0.1 — 2026-12-23

### Eklenenler
- Güvenlik raporu (`docs/security-report.md`): denetim yöntemi, bulgular, canlı ölçümler, OWASP Top 10 eşlemesi.
- Sayfalama: bildirimler, galeri, e-posta gönderim kaydı ve sertifika listesi. Önceden en yeni 100, 60 ve 200 kayıtla sınırlıydı, eskilere ulaşılamıyordu.

### Düzeltilenler
- Güvenlik: Prisma CLI'nin bağımlılığı `mysql2` yamalı sürüme sabitlendi (`npm audit` 0 açık).

## 1.0.0 — 2026-12-20

İlk tam sürüm: yönergedeki bütün modüller, 24 kritik kabul testi, belgeler ve canlıya alma hazırlığı.

### Eklenenler
- **Test altyapısı**
  - Kritik kabul testleri KT-01…KT-24: gerçek PostgreSQL üzerinde, servis katmanında.
  - Playwright ile uçtan uca testler: masaüstü ve telefon görünümü, her sayfada WCAG 2.1 AA taraması, açık ve koyu temada.
  - Ölçümlü eş zamanlı başvuru ve teslim testi, HTTP yük testi.
  - Otomatik test raporu (`docs/test-report.md`).
- **Veri saklama ve silme işi:** süresi dolan transkript, telefon, özel notlar, eski e-postalar,
  bağlantılar ve bildirimler silinir.
- **Yedekleme ve geri yükleme:** veritabanı ve dosya deposu, özet doğrulamalı. CI'da her gönderimde tatbikat yapılır.
- **Canlıya alma:**
  - Türkçe 404 ve hata sayfaları;
  - sağlık kontrolü ucu (`/api/health`);
  - Dockerfile;
  - zamanlanmış işler iş akışı.
- **Belgeler:** README, mimari ve teknoloji gerekçeleri, kurulum ve canlıya alma, API, tehdit analizi,
  veri saklama, yedekleme, bilinen sınırlılıklar.
- **Erişilebilirlik:** etkinlik tema renkleri üzerindeki yazı rengi otomatik seçilir (beyaz ya da koyu,
  hangisi okunaklıysa). Uyarı yalnızca hiçbir yazı rengi okunaklı kalmıyorsa çıkar.

### Düzeltilenler
- **Eş zamanlı sürüm yükleme:** çok sayıda takım aynı anda yükleyince işlemler zaman aşımına düşüyordu.
  Kilit tutan işlem ikinci bir veritabanı bağlantısı bekliyordu, havuz tükeniyordu.
- **Güvenlik, IP adresi:** istemci adresi `X-Forwarded-For` zincirinin ilk değerinden alınıyordu.
  Saldırgan her denemede farklı adres yazarak IP başına giriş ve oy sınırını atlatabiliyordu.
- **Güvenlik politikası (CSP):** imzalı depo bağlantısından gelen galeri ve arşiv fotoğraflarını engelliyordu.
- **Kontrast:** arşiv rafındaki ve tema renkli düğmelerdeki yazılar yetersiz kontrastlıydı.
- **Logo bağlantısı:** görünen yazıyla erişilebilir adı uyuşmuyordu.

## 0.9.0 — 2026-12-19

### Eklenenler
- **Profil ve kullanıcı yönetimi:** sayfalı liste, hesap pasifleştirme. Kendini ya da son yöneticiyi
  pasifleştirme engellenir.
- **Devamsızlık uyarısı:** katılımcı paneli, organizatörün devam listesi ve e-posta hatırlatması.
- **Tekrar başvuru raporu:** önceki yıllarda başvuran, reddedilen ve katılan öğrenciler.
- **Çalışma alanları:** kapasiteli salonlar ve takımların dağıtımı.
- **Eğitim takvimi:** liste ve ay görünümü, `.ics` dışa aktarma.
- **Güvenlik:**
  - her istekte güvenlik başlıkları (CSP, HSTS, çerçeve engeli);
  - IP başına istek sınırı;
  - CI'da bağımlılık açığı ve sızan anahtar taraması;
  - Dependabot.

### Değişenler
- **Arayüz:**
  - Akan oda geçişleri: odaya yakınlaşarak girme, geri çekilerek çıkma.
  - Ofis binasının çevresine kampüs manzarası eklendi; arşiv odası zenginleştirildi.
  - Okul logosu ile oyun kolu işareti yan yana.
  - Giriş ve kayıt sayfaları yeniden tasarlandı.
  - Telefon düzeni: odalar hamburger menüde.

## 0.8.0 — 2026-12-18

### Eklenenler
- **Takım ve jam:** takım üretimi ve değişiklik kaydı, gizli jam teması, süre uzatma, görev panosu, devlog, destek talepleri.
- **Oyun teslimi:** sürüm geçmişi, kesinleştirme, yayın. HTML5 oyunlar ayrı kökende, kum havuzunda çalışır.
- **Jüri:** dinamik kriterler, değiştirilemez değerlendirme, sonuçlar, ödüller, halk oylaması.
- **İletişim ve belgeler:**
  - hedefli duyurular ve bildirimler;
  - düzenlenebilir e-posta şablonları, hatırlatmalar;
  - QR doğrulamalı sertifikalar.
- **Galeri:** beğeni, yorum, etiket, moderasyon, canlı duvar. WebP küçük görseller, ClamAV taraması.
- **Yönetim:** bütçe, envanter, ikram planı, organizatör görevleri, istatistik paneli (CSV/PDF).
- **Ana sayfa:** çok katlı, etkileşimli piksel stüdyo. Açık ve koyu tema.

## 0.5.0 — 2026-12-17

### Eklenenler
- **Etkinlik yönetimi:** aşamalar, dinamik ayarlar, sürümlü tema.
- **Kayıt ve başvuru:** öğrenci kaydı, dinamik başvuru formu, güvenli dosya yükleme, e-posta kuyruğu.
- **Seçim:** aday değerlendirme, sıralama, kontenjan korumalı kabul, yedekten otomatik davet.
- **Eğitim kampı:** program, materyaller, soru-cevap, imzalı QR ve elle yoklama, devam oranı.
- **Hakediş:** ücret tarifeleri, değiştirilemez hakediş ve düzeltme kayıtları, yaratıcı girdiler.

## 0.1.0 — 2026-12-16

### Eklenenler
- Çekirdek veri modeli: kimlik, etkinlik, roller, tema, dosya, denetim kaydı.
- Argon2id şifre özeti, oturum yönetimi (token özeti, güvenli çerez).
- Giriş ve çıkış, hatalı giriş sınırı.
- Merkezi yetkilendirme ve yetki matrisi.
- Şifre değiştirme, ilk girişte zorunlu değişiklik, e-postayla sıfırlama.
- Örnek etkinlikler ve demo hesaplar. CI: lint, tip kontrolü, testler.
