# Başvuru, dosya güvenliği ve e-posta kuyruğu

## Başvuru ve hesap sırası

Ödevin 05. maddesi hesabın **kabul edilen öğrenciye** kendiliğinden açılmasını ister. Bu yüzden başvurmak için hesap gerekmez.

1. Öğrenci `/etkinlik/[slug]/basvuru` sayfasında öğrenci e-postasını yazar. Yalnızca etkinliğin alan adları (ör. `ogr.balikesir.edu.tr`; virgülle birden fazla yazılabilir) kabul edilir; eşleşme tamdır, `kotu-ogr.balikesir.edu.tr` geçmez.
2. Adrese 10 dakika geçerli, tek kullanımlık 6 haneli kod gider. Bir kod en fazla 5 kez denenir, bir adres saatte en fazla 5 kod alır (`applicant-access.ts`).
3. Doğru kod, tarayıcıya yalnızca o etkinlik ve o e-posta için 4 saatlik erişim verir (`httpOnly` çerez). Form açılır, başvuru `userId` boş olarak kaydedilir.
4. "Başvurunuz alındı" e-postasındaki bağlantı (`/basvuru-takip?token=...`) başvuruyu yeniden açar. Öğrenci durumunu görür, süre bitene kadar günceller ya da geri çeker. Bağlantısını bulamayan yeni kod ister.
5. Kabulde, kabul kararıyla **aynı transaction içinde** şifresiz hesap açılır (`accounts/applicant-account.ts`) ve süreli, tek kullanımlık etkinleştirme bağlantısı gider. Öğrenci şifresini kendisi belirler. Yedekten çağrılanın hesabı da o anda açılır.
6. Reddedilen, yedekte kalan ya da başvurusunu geri çeken öğrenciye hesap açılmaz.

Özel durumlar:

- **Adreste doğrulanmış hesap varsa** (ör. geçen yılın katılımcısı) ikinci hesap açılmaz; başvuru o hesaba bağlanır. Öğrenci giriş yaparak da başvurabilir.
- **Adreste doğrulanmamış hesap varsa** onu başkası açmış olabilir. Başvuru o hesaba gösterilmez; kabulde eski şifresi ve oturumları silinir, etkinleştirme bağlantısı yalnızca adresin sahibine gider.
- Hesap açılınca hesapsız erişim bağlantıları ve çerezi geçersiz olur.
- Kodların ve token'ların yalnızca özeti saklanır. Bir adrese ait hesap olup olmadığı hiçbir cevapta söylenmez.
- `/kayit` sayfası başvuru için değil, yayınlanan oyunlara oy vermek isteyen öğrenciler içindir.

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

- **Mükerrer başvuru (kabul testi 01):** Veritabanında `(eventId, email)`, `(eventId, studentNumber)` ve `(eventId, userId)` benzersizdir. Aynı anda iki başvuru gönderilse bile ikincisi veritabanı tarafından durdurulur ve kullanıcıya "Bu etkinliğe zaten başvurdunuz" mesajı gösterilir.
- Başvuru yalnızca **başvuru aşaması açıkken** yapılır ve güncellenir (`isPhaseOpen`). Süre bitince form kilitlenir.
- Organizatör karar verdikten sonra başvuru değiştirilemez. Güncelleme koşullu yapılır (`WHERE status = 'SUBMITTED'`); öğrenci kaydederken organizatör karar verirse değişiklik reddedilir.
- Öğrenci numarası, hesap açılınca hesaba bir kez yazılır ve başka hesapta kullanılamaz. Önceki yıllarda reddedilme bilgisi bu numarayla bulunur.
- Başvuru alınınca "başvurunuz alındı" e-postası kuyruğa eklenir. "Başvuru sahibi" rolü, başvuru bir hesaba bağlanınca verilir.
- Başvuru sahibi durumunu e-postasındaki bağlantıdan, hesabı varsa panelinden takip eder.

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
3. SMTP hata verirse başvuru kaydı etkilenmez. E-posta `FAILED` olur, hata mesajı saklanır ve 1, 4, 16, 64 dakika gibi artan aralıklarla yeniden denenir (en fazla 5 deneme). Sunucu gönderim sırasında kapanırsa e-posta `SENDING` durumunda kalır; 15 dakika sonra yarım kalmış sayılır ve yeniden denenir.
4. Bir e-posta önce koşullu güncellemeyle `SENDING` durumuna alınır; iki işlem aynı anda çalışsa bile aynı e-posta iki kez gönderilmez.
5. Zamanlanmış iş: canlı ortamda bir zamanlayıcı `POST /api/cron/jobs` adresine `Authorization: Bearer <CRON_SECRET>` başlığıyla istek atar. Yerelde `npm run jobs:run` ile elle çalıştırılır.

## Tema görselleri

Tema sekmesinden logo, kapak ve arka plan görseli yüklenir. Yükleme yeni bir **taslak** tema sürümü oluşturur. Ön izlendikten sonra sürüm geçmişinden yayına alınır.

## Aday değerlendirme (madde 04)

Organizatör ekranları: **Başvurular**, **Seçim**, **Puanlama**, **E-postalar** sekmeleri.

- **Liste:** kategori, durum, fakülte, bölüm, sınıf, en az not ortalaması ve ad/öğrenci no ile filtrelenir; sayfa başına 20 başvuru. Filtreleme ve sayfalama sunucuda yapılır. CSV olarak dışa aktarılır (Excel'de Türkçe karakterlerle açılır; formül enjeksiyonuna karşı korumalıdır).
- **Bağımsız puanlama:** Her organizatör 1–5 rubrikle (portfolyo, deneyim, teknoloji, motivasyon) puan verir. Puan `(başvuru, organizatör)` çiftiyle saklanır; herkes yalnızca kendi puanını oluşturur ve değiştirir. Özel notlar yalnızca organizatörlere görünür. Organizatör, kendi puanını kaydetmeden diğerlerinin puan ve notlarını görmez.
- **Ek kriterler:** Organizatör Puanlama sekmesinden kendi kriterini ve kategori ağırlıklarını ekler; hazır kriter 0 ağırlıkla devre dışı kalır. Kriter eklenmeden önce verilmiş puanda eksik olan kriter sayılmaz, kalanlar 100'e tamamlanır.
- **Zorunlu alanlar:** GitHub, portfolyo, deneyim, teknoloji ve motivasyon alanlarının zorunluluğu Başvuru formu sekmesinden ayarlanır.
- **GitHub:** Otomatik ön puan 0–100. GitHub özeti başvuru gönderildiğinde ve liste açıldığında arka planda çekilir, `GithubProfile` tablosunda 24 saat önbellekte tutulur. GitHub'a ulaşılamazsa sayfa yine açılır, puan "bekliyor" görünür ve diğer kriterler işlemeye devam eder (kabul testi 21). Organizatör ön puanı gerekçe yazarak değiştirebilir.
- **Öğrencilik onayı:** Organizatör transkripti inceleyip "öğrenciliği onayla" der.
- **Önceki ret (kabul testi 03):** Adayın öğrenci numarası önceki yılların etkinliklerinde aranır; reddedilmişse bonus eklenir.
- **Puan hesabı:** Her kriter 0–1 arasına çekilir, kategori ağırlıklarıyla çarpılır; organizatörlerin ortalaması alınır, sınıf ve önceki ret bonusları eklenir. Organizatör puanları arasındaki fark eşiği aşarsa aday "tartışılacak" olarak işaretlenir.
- **Ağırlıklar ve oyun sözlüğü** Puanlama sekmesinden değiştirilir. Bir kategorinin ağırlık toplamı 100 değilse kaydedilmez.

## Seçim ve kabul (madde 05)

1. **Seçim** sekmesi her kategoride puan sırasını ve planı gösterir: boş kontenjan kadar kabul, yedek sayısı kadar yedek, kalanlar ret. Eşitlikte motivasyon, sonra başvuru zamanı belirler.
2. "Sıralamaya göre sonuçları uygula" her kararı ayrı bir transaction'da uygular ve adaylara e-posta kuyruğa eklenir.
3. **Elle karar:** Sıralamadan farklı bir karar verilirse gerekçe zorunludur; gerekçe başvuruya ve işlem kaydına yazılır.
4. **Kontenjan koruması (kabul testi 02):** Kabul işlemi transaction içinde etkinliğin ayar satırını kilitler (`SELECT ... FOR UPDATE`), dolu yerleri ondan sonra sayar. İki organizatör aynı anda son yeri verirse ikincisi "kontenjan dolu" hatası alır.
5. **Katılım daveti:** Kabul edilen adayın hesabı açılır. Adaya, ayarlardaki gün sayısı kadar geçerli bir bağlantı gider (`/davet?token=...`). Aday "Katılıyorum" ya da "Katılamıyorum" der. Katılan adaya "katılımcı" rolü verilir.
6. **Tek kullanımlık bağlantı (kabul testi 05):** Veritabanında yalnızca token özeti tutulur; cevap verilince özet silinir. Aynı bağlantı ikinci kez açılırsa "geçersiz" denir.
7. **Süresi dolan davetler:** Zamanlanmış iş (`/api/cron/jobs`, yerelde `npm run jobs:run`) süresi geçen davetleri `EXPIRED` yapar ve boşalan yere yedek listesindeki sıradaki adayı otomatik davet eder. Davetini reddeden adayın yeri de aynı şekilde yedeğe geçer.
8. **Ayrılma** (`withdraw.ts`): Öğrenci başvurusunu geri çekebilir ya da onayladığı katılımdan ayrılabilir; organizatör onaylı katılımcıyı gerekçeyle çıkarabilir. Durum `WITHDRAWN` olur, katılımcı rolü ve takım üyeliği aynı transaction içinde kalkar. Yarışma başlamadıysa sıradaki yedek davet edilir. Yarışma bitince ayrılma kapanır. Onaylı katılımcının rolü Roller sayfasından tek başına kaldırılamaz; yoksa yeri dolu kalırdı.
9. **E-postalar** sekmesi etkinliğin bütün e-postalarını gönderim durumu, deneme sayısı ve son hatayla listeler; "Yeniden gönder" düğmesi vardır.
