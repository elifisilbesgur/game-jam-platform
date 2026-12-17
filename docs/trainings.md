# Eğitim kampı ve yoklama

## Eğitim oturumları (madde 06)

- Organizatör **Eğitimler** sekmesinden oturum ekler: başlık, açıklama, başlangıç–bitiş, konum. Planlanan süre saatlerden hesaplanıp saklanır.
- Bir oturuma birden fazla eğitmen ve yardımcı eğitmen atanabilir. Atanabilecek kişiler, etkinlikte eğitmen ya da yardımcı eğitmen rolü olanlardır.
- **Program değişikliği:** Bir oturumun saati ya da yeri değişirse etkinliğin bütün katılımcılarına ve oturumun eğitmenlerine e-posta kuyruğa eklenir.
- **Program sayfası** (`/etkinlik/[slug]/program`): oturumlar gün gün listelenir. Yalnızca o etkinliğin katılımcıları, eğitmenleri ve organizatörleri görür; başka etkinliğin katılımcısı 404 alır.
- **Oturum sayfası:**
  - Materyaller: PDF, PPTX, DOCX, ZIP (kaynak kodu), görsel, kısa MP4 (en fazla 25 MB) ya da bağlantı. Dosya kontrolleri başvurudaki kurallarla aynıdır (içerik imzası, boyut, rastgele ad). Materyalleri yalnızca o etkinliğin üyeleri açabilir.
  - Soru–cevap: katılımcı sorar, eğitmen cevaplar.
  - Değerlendirme: katılımcı her oturumu oturum başladıktan sonra **bir kez** 1–5 puanlar ve yorum bırakır (`(sessionId, userId)` benzersiz).

## Yoklama (madde 08)

### Elle yoklama

Eğitmen listeden her katılımcı için var / geç / mazeretli / mazeretsiz seçer.

### QR yoklama (kabul testleri 08–09)

1. Eğitmen oturum sayfasında **QR yoklamayı aç** der; ekranda QR gösterilir.
2. QR'daki bağlantıda bir token vardır: `oturumId.pencere.imza`. İmza, sunucudaki gizli anahtarla (`QR_SECRET`) üretilen HMAC-SHA256'dır; anahtar tarayıcıya hiç gelmez.
3. Pencere 60 saniyedir; ekrandaki QR her dakika kendiliğinden yenilenir. Sunucu yalnızca şu anki ve bir önceki pencerenin token'ını kabul eder; **eski bir QR'ın fotoğrafı işe yaramaz.**
4. Katılımcı kodu telefonuyla okutur, giriş yapar ve "Yoklamaya katıl" der. Sunucu sırasıyla şunları kontrol eder:
   - token imzası ve süresi,
   - oturumun var olması ve yoklamaya açık olması (başlangıçtan 15 dk önce – bitişten 15 dk sonra),
   - kişinin o etkinliğin katılımcısı olması.
5. Aynı oturuma ikinci kayıt veritabanındaki `(sessionId, userId)` benzersizlik kuralıyla engellenir.
6. Başlangıçtan 10 dakika sonra okutan "geç" sayılır.

### Değişiklik kaydı

Her yoklama kaydı ve değişikliği `AttendanceChangeLog` tablosuna eski değer, yeni değer, yöntem (elle/QR), değiştiren ve zamanla yazılır. Kayıt, elle yoklama sayfasında listelenir.

### Devam oranı

- "Var" ve "geç" katılım sayılır. Mazeretli oturumlar paydadan düşülür. Kaydı olmayan bitmiş oturum "yok" sayılır. Henüz bitmemiş oturumlar hesaba girmez.
- Eşik etkinlik ayarlarından okunur (varsayılan %70).
- Katılımcı kendi oranını program sayfasında görür; eşiğin altındaysa ya da eşiğe 10 puandan az kaldıysa uyarı gösterilir.
- Organizatörün **Devam** sekmesinde herkesin oranı ve "koşulu karşılamayanlar" listesi vardır; bu liste sertifika kararında kullanılır.
