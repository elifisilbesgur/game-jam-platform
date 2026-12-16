# Kimlik doğrulama ve oturum yönetimi

Oturum yönetimi hazır bir kütüphane yerine projede yazılmıştır. Böylece her adım açıkça görülebilir ve test edilebilir.

## Akış

1. Kullanıcı e-posta ve şifresiyle giriş yapar. Şifre, veritabanındaki argon2id özetiyle karşılaştırılır (`src/lib/auth/password.ts`).
2. Doğruysa 256 bitlik rastgele bir **token** üretilir (`tokens.ts`).
3. Token'ın kendisi tarayıcıya çerez olarak gönderilir; veritabanına yalnızca **SHA-256 özeti** yazılır (`Session.id`).
4. Sonraki her istekte çerezdeki token özetlenir ve veritabanında aranır (`session.ts → validate`).
5. Oturum süresi dolmuşsa ya da hesap pasifleştirilmişse oturum silinir ve kullanıcı giriş sayfasına yönlendirilir.

## Güvenlik kararları

| Karar | Neden |
| --- | --- |
| Veritabanında token değil özeti | Veritabanı sızarsa bile ele geçen değerlerle oturum açılamaz. |
| Çerez `httpOnly` | Sayfaya enjekte edilen JavaScript (XSS) çerezi okuyamaz. |
| Çerez `sameSite=lax` | Başka bir siteden gönderilen form isteklerinde çerez gitmez (CSRF koruması). |
| Çerez canlıda `secure` | Çerez yalnızca HTTPS üzerinden gönderilir. |
| 30 gün, kayan süre | Aktif kullanıcı sürekli giriş yapmak zorunda kalmaz; kullanılmayan oturum kendiliğinden düşer. |
| Pasif hesapta oturum silinir | Hesabı pasifleştirilen kişi açık oturumunu kullanmaya devam edemez. |
| Şifre değişince diğer oturumlar kapanır | Şifresi çalınan kullanıcı şifreyi değiştirince saldırganın oturumu da düşer. |

## Kod yapısı

| Dosya | Görev |
| --- | --- |
| `tokens.ts` | Rastgele token üretimi ve özetleme |
| `session.ts` | Oturum kuralları; veritabanından bağımsız, birim testli |
| `session-store.ts` | Oturumların Prisma ile veritabanına yazılması |
| `server.ts` | Çerez okuma/yazma ve mevcut kullanıcıyı bulma |
| `password.ts` | argon2id şifre özeti |

`session.ts` veritabanını doğrudan çağırmaz, `SessionStore` arayüzünü kullanır. Testlerde bellekte çalışan sahte bir store verilir; uygulamada Prisma store'u kullanılır.
