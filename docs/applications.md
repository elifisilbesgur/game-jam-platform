# Başvuru, dosya güvenliği ve e-posta kuyruğu

## Öğrenci hesabı

1. Öğrenci `/kayit` sayfasında ad, öğrenci e-postası ve şifreyle hesap açar.
2. Yalnızca yayındaki etkinliklerin ayarlarında tanımlı alan adıyla (ör. `ogr.balikesir.edu.tr`) kayıt olunabilir. Alan adı tam eşleşmelidir: `kotu-ogr.balikesir.edu.tr` ya da `ogr.balikesir.edu.tr.kotu.com` kabul edilmez.
3. E-postaya 24 saat geçerli, tek kullanımlık bir doğrulama bağlantısı gider. Doğrulama sayfa açılınca değil, sayfadaki düğmeye basınca yapılır; böylece e-posta programlarının bağlantıyı önceden açması token'ı harcamaz.
4. E-posta doğrulanmadan başvuru yapılamaz. Panelden yeni bağlantı istenebilir (saatte en fazla 3).

**Bilinen sınırlılık:** Üniversitenin öğrenci bilgi sistemiyle (OBS) entegrasyon yoktur. E-posta doğrulaması adresin kişiye ait olduğunu kanıtlar; öğrencilik durumu (sınıf, not ortalaması) organizatör tarafından yüklenen transkript üzerinden kontrol edilir ve başvuruda `studentVerifiedAt` alanıyla işaretlenir.

## Başvuru formu

Adres: `/etkinlik/[slug]/basvuru`.

| Alan | Kural |
| --- | --- |
| Ad soyad, öğrenci no, telefon | Zorunlu. Öğrenci numarası 5–12 hane; telefon boşluk ve tire temizlenerek saklanır. |
| Fakülte / bölüm | Zorunlu. Liste yönetim panelinden (`/yonetim/fakulteler`) gelir. |
| Sınıf, not ortalaması | Zorunlu. Ortalama 0–4; virgül ya da nokta kabul edilir. |
| Kategori | Programcı ya da tasarımcı. |
| Transkript | İlk başvuruda zorunlu. PDF, en fazla 10 MB. Özel kovaya yüklenir. |
| GitHub, portfolyo, deneyim, teknolojiler, motivasyon | İsteğe bağlı. GitHub alanı yalnızca github.com kabul eder (sunucunun rastgele adreslere istek atmasını önler). |
| Ek sorular | Organizatör **Başvuru formu** sekmesinden ekler; zorunluluğunu değiştirir ya da formdan kaldırır. Kaldırılan sorunun eski cevapları silinmez. |

Doğrulama kuralları `src/modules/applications/application.schema.ts` içinde tek yerde tanımlıdır.

### Başvuru kuralları

- **Mükerrer başvuru (kabul testi 01):** Veritabanında `(eventId, userId)` benzersizdir. Aynı anda iki başvuru gönderilse bile ikincisi veritabanı tarafından durdurulur ve kullanıcıya "Bu etkinliğe zaten başvurdunuz" mesajı gösterilir.
- Başvuru yalnızca **başvuru aşaması açıkken** yapılır ve güncellenir (`isPhaseOpen`). Süre bitince form kilitlenir.
- Organizatör karar verdikten sonra başvuru değiştirilemez. Güncelleme koşullu yapılır (`WHERE status = 'SUBMITTED'`); öğrenci kaydederken organizatör karar verirse değişiklik reddedilir.
- Öğrenci numarası hesaba bir kez yazılır ve başka hesapta kullanılamaz. Önceki yıllarda reddedilme bilgisi bu numarayla bulunur.
- Başvuru alınınca kişiye etkinlikte "başvuru sahibi" rolü verilir ve "başvurunuz alındı" e-postası kuyruğa eklenir.
- Başvuru sahibi durumunu panelinden takip eder.

## Dosya güvenliği

| Kontrol | Uygulama |
| --- | --- |
| Dosya türü | Tarayıcının söylediği türe ve uzantıya güvenilmez; dosyanın ilk baytları (imza) kontrol edilir. `.pdf` uzantılı bir resim reddedilir. |
| İzinli biçimler | Transkript: PDF. Görseller: PNG, JPEG, WEBP. SVG kabul edilmez (içinde çalıştırılabilir kod olabilir). |
| Boyut | Transkript 10 MB, görsel 5 MB. Sunucu işlemlerinin istek sınırı 12 MB. |
| Dosya adı | Kullanıcının verdiği ad depolamada kullanılmaz; anahtar `transcript/2027/<rastgele-uuid>.pdf` biçimindedir. Görüntülenen ad yol parçalarından ve tehlikeli karakterlerden temizlenir. |
| Bütünlük | Her dosyanın SHA-256 özeti `FileObject` tablosunda saklanır. |
| Erişim (kabul testi 06) | Dosyalar `/api/dosyalar/[id]` adresinden açılır. Özel dosyaları yalnızca yükleyen kişi, o etkinlikte başvuruları görme izni olan organizatör ve sistem yöneticisi açabilir. İzin varsa depolamaya **5 dakika geçerli imzalı bağlantıyla** yönlendirilir. İzin yoksa 404 döner. |
| Kovalar | Herkese açık kova (logo, kapak) ve özel kova (transkript) ayrıdır. |

## E-posta kuyruğu (kabul testi 04)

E-posta gönderimi iş kaydından ayrıdır:

1. İşlem (ör. başvuru) ve e-posta aynı transaction içinde kaydedilir; e-posta `EmailMessage` tablosuna `PENDING` olarak yazılır.
2. Cevap kullanıcıya döndükten hemen sonra kuyruk işlenir (`after()`).
3. SMTP hata verirse başvuru kaydı etkilenmez. E-posta `FAILED` olur, hata mesajı saklanır ve 1, 4, 16, 64 dakika gibi artan aralıklarla yeniden denenir (en fazla 5 deneme).
4. Bir e-posta önce koşullu güncellemeyle `SENDING` durumuna alınır; iki işlem aynı anda çalışsa bile aynı e-posta iki kez gönderilmez.
5. Zamanlanmış iş: canlı ortamda bir zamanlayıcı `POST /api/cron/jobs` adresine `Authorization: Bearer <CRON_SECRET>` başlığıyla istek atar. Yerelde `npm run jobs:run` ile elle çalıştırılır.

## Tema görselleri

Tema sekmesinden logo, kapak ve arka plan görseli yüklenir. Yükleme yeni bir **taslak** tema sürümü oluşturur. Ön izlendikten sonra sürüm geçmişinden yayına alınır.
