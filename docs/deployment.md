# Kurulum ve canlıya alma

## Yerel geliştirme

Gerekenler: Node.js 22 veya üstü, Docker.

```bash
cp .env.example .env
docker compose up -d          # db (5432), db-test (5433), storage (9000/9001), mailpit (1025/8025), clamav (3310)
npm install                   # Prisma istemcisi de üretilir
npx prisma migrate deploy
npm run storage:init
npm run db:seed
npm run dev
```

| Adres | Ne var |
| --- | --- |
| http://localhost:3000 | Uygulama |
| http://127.0.0.1:3000 | HTML5 oyunların ayrı kökeni (yerelde `GAMES_ORIGIN` boşsa otomatik) |
| http://localhost:8025 | Mailpit: uygulamanın gönderdiği e-postalar |
| http://localhost:9001 | Dosya deposu yönetim paneli |

ClamAV ilk açılışta virüs imzalarını indirir, hazır olması 1–3 dakika sürer. O sürede yüklemeler
"tarama yapılamadı" hatasıyla reddedilir. Şema değişikliği için `npm run db:migrate`, arka plan işlerini
elle çalıştırmak için `npm run jobs:run` kullanılır.

## Üretim mimarisi

```
                ┌──────────── uygulama.ornek.com ───────────┐
Tarayıcı ──HTTPS┤  Next.js kapsayıcısı (Dockerfile)         ├── PostgreSQL 17 (yönetilen, TLS)
                └──────────── oyun.ornek.com ───────────────┘── S3 uyumlu depo (özel kova)  
                        ▲                                    └─ SMTP
                        └── zamanlayıcı: POST /api/cron/jobs (10 dakikada bir)
```

**Barındırma:** Uygulama bir Docker kapsayıcısı olarak çalışır; Google Cloud Run, Render, Railway, Fly.io ya da bir VPS
olabilir. Vercel'de kapsayıcı olmadan da çalışır ([Vercel kurulumu](#vercel-kurulumu)): büyük dosyalar parça
parça yüklendiği için Vercel'in 4,5 MB'lık istek sınırına takılmaz.

**Veritabanı:** Yönetilen PostgreSQL 17, otomatik yedekli ve TLS bağlantılı (ör. Neon, Supabase,
Render PostgreSQL). Bağlantı adresine `?sslmode=require` eklenir.

**Dosya deposu:** S3 uyumlu herhangi bir servis olur (Cloudflare R2, AWS S3, Backblaze B2). Kovalar
**özel** kalır:
- tarayıcı dosyalara 5 dakikalık imzalı bağlantıyla erişir;
- yükleme uygulama sunucusu üzerinden yapılır, kovaya doğrudan yazılmaz;
- bu yüzden genel erişim ve CORS ayarı gerekmez;
- Google Cloud ve Render kurulumunda üç değişken tek kovayı gösterir. Dosya anahtarları türe göre ayrı ön ek ve rastgele ad
  taşıdığı için karışmaz; kovaların ayrı olması ek bir düzen katmanıdır, erişim denetimi uygulamadadır.

**HTML5 oyunlar için ikinci adres:** Oyunlar güvenlik için uygulamadan ayrı bir kökende çalışır.
- Aynı kapsayıcıya ikinci bir alan adı bağlanır (ör. `oyun.ornek.com`) ve `GAMES_ORIGIN` bu adres yapılır.
- Ya da aynı imajdan ikinci bir servis çalıştırılır.
- `GAMES_ORIGIN` uygulama adresiyle aynıysa oyunlar hiç gösterilmez, bağlantı ve indirme seçenekleri kalır.

**E-posta:** Herhangi bir SMTP servisi (ör. Gmail, Brevo, Resend, Mailgun). Gönderen alan adı için SPF ve DKIM
kaydı eklenmezse e-postalar spam klasörüne düşebilir.

**Virüs taraması:** `CLAMAV_HOST` verilirse her yükleme taranır. Yönetilen barındırmada ClamAV ayrı bir
kapsayıcı olarak çalıştırılır (`clamav/clamav-debian` imajı, en az 2 GB bellek). Verilmezse tarama
atlanır; içerik imzası, boyut ve uzantı denetimleri yine yapılır ([known-limitations.md](known-limitations.md)).

## Ortam değişkenleri

Hepsi başlangıçta doğrulanır (`src/lib/env-schema.ts`). Eksik ya da hatalıysa uygulama açılmaz.

| Değişken | Zorunlu | Açıklama |
| --- | --- | --- |
| `APP_URL` | evet | Uygulamanın https adresi. E-posta bağlantıları ve HSTS buna göre. |
| `DATABASE_URL` | evet | PostgreSQL adresi, `?sslmode=require` ile |
| `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | evet | Depo bağlantısı (R2 için bölge `auto`). Anahtar yalnızca bu kovalara yetkili olmalı. |
| `S3_BUCKET_PUBLIC`, `S3_BUCKET_PRIVATE`, `S3_BUCKET_GAMES` | evet | Kova adları. Üçü ayrı olabilir ya da aynı özel kovayı gösterebilir. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | evet | E-posta |
| `QR_SECRET` | canlıda evet | Yoklama QR imzası, en az 32 rastgele karakter |
| `GAME_TOKEN_SECRET` | canlıda evet | Oyun dosyası bağlantısı imzası, en az 32 rastgele karakter |
| `GAMES_ORIGIN` | önerilir | HTML5 oyunların ayrı adresi |
| `CRON_SECRET` | önerilir | Zamanlanmış işleri tetikleyen anahtar. Yoksa `/api/cron/jobs` yalnızca GitHub'daki zamanlayıcı akışını kabul eder. |
| `JOBS_INTERVAL_MINUTES` | isteğe bağlı | Verilirse sunucu zamanlanmış işleri bu aralıkla kendisi çalıştırır; `CRON_SECRET` de gerekir |
| `GITHUB_TOKEN` | isteğe bağlı | Başvuru puanlamasında GitHub API sınırını yükseltir (yalnızca okuma izni yeter) |
| `CLAMAV_HOST`, `CLAMAV_PORT` | isteğe bağlı | Virüs tarayıcı |
| `SEED_STUDENT_DOMAINS` | yalnızca örnek veri yüklenirken | Örnek etkinliklere başvurabilecek alan adları, virgülle ayrılmış |
| `ORNEK_VERI` | yalnızca Vercel'de, örnek veri yüklenirken | `1` ise derleme sırasında demo hesaplar ve örnek etkinlikler yüklenir |
| `DEMO_PASSWORD` | yalnızca örnek veri yüklenirken | Demo hesapların şifresi |

Rastgele gizli değer üretmek için: `openssl rand -base64 48`. Gizli değerler barındırma servisinin
"environment / secrets" ayarına girilir. Depoya, imaja ya da istemci koduna girmez.

## Vercel kurulumu

Ücretsiz (Hobby) plan yeterlidir; ticari olmayan kullanım içindir. Veritabanı Neon'da, dosyalar Cloudflare R2'de,
e-posta Gmail ya da Brevo SMTP'dedir. Ayarlar `vercel.json` dosyasındadır: bölge Frankfurt, yalnızca `main` dalı
yayınlanır, derleme `npm run build:vercel` ile yapılır.

1. Vercel'de depoyu içe aktarın (Add New > Project). Proje adı site adresini belirler: `<ad>.vercel.app`.
2. Ortam değişkenlerini yukarıdaki tablodan girin. `GAMES_ORIGIN` ikinci bir adrestir, ör. `https://<ad>-oyun.vercel.app`.
   Üç kova değişkeni aynı özel kovayı gösterebilir. `JOBS_INTERVAL_MINUTES` Vercel'de çalışmaz, verilmez.
3. İlk yayında örnek veri isteniyorsa `ORNEK_VERI=1` ve `DEMO_PASSWORD` da girilir. Kayıtlar ikinci kez eklenmez;
   yayından sonra bu iki değişken silinir.
4. Yayınlayın. Derleme önce bekleyen migrasyonları uygular, sonra siteyi derler.
5. Settings > Domains bölümünde ikinci adresi (`<ad>-oyun.vercel.app`) aynı projeye yönlendirmesiz ekleyin.

- **Güncelleme:** `main` dalına gönderilen her değişiklik kendiliğinden yayınlanır. Ortam değişkeni değişirse
  yeniden yayınlamak (Redeploy) gerekir.
- **Zamanlanmış işler:** Ücretsiz planda zamanlayıcı günde bir kez çalışır. Davet süresi, tema açıklanması ve hatırlatma
  e-postaları gün içinde de ilerlesin diye GitHub'daki "Zamanlanmış işler" akışı aynı adresi çağırır. Gizli değer
  gerekmez: uygulama GitHub'ın imzalı kimliğini doğrular. Site adresi değişirse akıştaki `APP_URL` de değiştirilir.
  Akış 20 dakikaya ayarlıdır, ama GitHub çalışmaları geciktirebilir. Başvuru kodu gibi e-postalar bunu beklemez, işlemden hemen sonra gönderilir.
- **E-posta gitmiyorsa:** Vercel'de Logs sayfasında `posta` diye arayın; hata nedeni orada yazar. `535 Username and
  Password not accepted` görülüyorsa `SMTP_PASS` yanlıştır: Gmail'den yeni bir uygulama şifresi alınır, değişken
  güncellenir ve site yeniden yayınlanır. Bekleyen e-postalar sonraki gönderimde yeniden denenir (en fazla 5 kez).
- **Migrasyon:** Neon'un havuzlu (`-pooler`) adresi verilirse migrasyon için doğrudan adres kendiliğinden kullanılır.

## Yedek kurulum: Render + Neon + Cloudflare R2

Depodaki `render.yaml` iki servisi birlikte kurar: uygulama ve aynı imajdan oyun adresi. İkisi aynı
ortam değişkeni grubunu kullanır; `QR_SECRET`, `GAME_TOKEN_SECRET` ve `CRON_SECRET` Render tarafından
rastgele üretilir. Veritabanı Neon'da (PostgreSQL 17), dosyalar Cloudflare R2'de durur. Ücretsiz planda
servis 15 dakika istek almazsa uyur; sonraki ilk açılış yaklaşık bir dakika sürer. Sunumdan önce adresi
bir kez açmak yeterlidir.

Render ve aşağıdaki Google Cloud kurulumu yedek seçeneklerdir; asıl kurulum Vercel'dir.

## Google Cloud Run kurulumu

Site **Cloud Run**'da, aynı imajdan iki servis olarak çalışır: `gamejam` (uygulama) ve `gamejam-oyun` (oyun adresi).
İmaj Cloud Build'de derlenir, Artifact Registry'de durur. Gizli değerler Secret Manager'dadır. Zamanlanmış
işleri Cloud Scheduler tetikler. Bölge `europe-west1`. Kurulumun tamamı `scripts/google-cloud.sh` betiğindedir.

Önce şunlar hazır olmalı: Neon veritabanı (bağlantı adresi), R2'de `gamejam-dosyalar`
adında, genel erişimi kapalı bir kova ile yalnızca ona yetkili bir anahtar (Object Read & Write), bir SMTP hesabı: iki adımlı
doğrulaması açık bir Gmail hesabının uygulama şifresi (`smtp.gmail.com`, 587) ya da Brevo'da doğrulanmış
gönderen adresi ve SMTP anahtarı.

[Cloud Shell](https://shell.cloud.google.com)'de depo klasöründe sırayla:

```bash
bash scripts/google-cloud.sh hazirla
bash scripts/google-cloud.sh ayarla
bash scripts/google-cloud.sh yayinla
bash scripts/google-cloud.sh ornek-veri
bash scripts/google-cloud.sh butce
```

- **Güncelleme:** `git pull` ve ardından `yayinla`. Migrasyonlar siteden önce ayrı bir iş olarak uygulanır.
- **Ayar değişikliği:** `ayarla` ve ardından `yayinla`.
- **Hep açık (varsayılan):** En az bir sunucu çalışır ve işlemci istek bittikten sonra da ayrılmış kalır
  (`--no-cpu-throttling`). Bu gereklidir: e-postalar yanıt gönderildikten sonra yola çıkar; işlemci kısılırsa
  başvuru kodu gecikir. Maliyet 1 vCPU ve 1 GB bellek için ayda yaklaşık 52 dolardır, 90 günlük 300 dolarlık deneme
  kredisinden karşılanır.
- **Uyuyan:** Deneme bitip hesap yükseltilecekse önce `uyuyan` çalıştırılır. Sunucu boşken kapanır, zamanlanmış
  işler günde 4 kez çalışır; az ziyarette kullanım aylık ücretsiz kotaya sığacak düzeydedir. `hep-acik` geri alır.
- **Neon'un ücretsiz sınırı:** `/api/health` veritabanına sorgu atar; sürekli yoklanırsa Neon hiç uyuyamaz ve aylık
  100 işlem saati ay bitmeden dolar. Bu yüzden Cloud Run'a sağlık yoklaması tanımlanmaz ve zamanlayıcı
  20 dakikada birden sık çalıştırılmaz (ayda yaklaşık 50 saat).
- **Yükleme sınırı:** Cloud Run istek gövdesi sınırı 32 MB, uygulamanınki 30 MB'tır.

## Canlıya alma adımları

1. **Veritabanını** oluşturun ve bağlantı adresini alın.
2. **Depoda** üç kova ve yalnızca bu kovalara yetkili bir erişim anahtarı oluşturun.
3. **Uygulamayı** Dockerfile ile yayına alın:
   - derleme argümanı `APP_URL=https://…` verilir;
   - ortam değişkenleri yukarıdaki tablodan girilir;
   - sağlık kontrolü adresi `/api/health`.

   Kapsayıcı her açılışta bekleyen migrasyonları uygular (`prisma migrate deploy`).
4. **İlk kurulumda** bir kez çalıştırın (barındırma servisinin "shell" ya da "one-off job" özelliğiyle):
   ```bash
   npm run storage:init                      # kovalar yoksa oluşturur
   DEMO_PASSWORD='…' npm run db:seed          # demo hesaplar ve üç örnek etkinlik
   ```
   Örnek etkinliklerin tarihleri yüklendiği güne göre hesaplanır: başvuru ve yarışma 30 gün açık kalır. Daha uzun
   gerekirse organizatör hesabıyla etkinliğin **Takvim** sekmesinden uzatılır.
5. **Alan adlarını** bağlayın: `APP_URL` ve `GAMES_ORIGIN` adresleri. Sertifika barındırma servisinden otomatik alınır (HTTPS).
6. **Zamanlanmış işleri** kurun. Üç yol var:
   - Depodaki `Zamanlanmış işler` iş akışı (`.github/workflows/zamanlanmis-isler.yml`): dosyadaki
     `APP_URL` sitenin adresi olmalıdır, gizli değer gerekmez. GitHub sık çalışan iş akışlarını geciktirir (bu depoda 3–10 saat arayla çalıştığı
     görüldü); canlıda tek başına yeterli değildir, yedek olarak kalabilir;
   - (önerilen, sunucu hiç uyumuyorsa) `JOBS_INTERVAL_MINUTES=20`: sunucu işleri kendisi çalıştırır;
   - barındırma servisinin kendi zamanlayıcısı (Google Cloud'da betik kurar):
     `curl -X POST -H "Authorization: Bearer $CRON_SECRET" $APP_URL/api/cron/jobs`.
7. **Yedeği** planlayın ([backup.md](backup.md)).

## Yayın sonrası kontrol listesi

- [ ] `https://…/api/health` → `{"status":"ok","database":"ok"}`
- [ ] http adresi https'e yönleniyor; yanıtta `Strict-Transport-Security` ve `Content-Security-Policy` var
- [ ] Demo hesaplarla giriş: yönetici, organizatör, eğitmen, jüri, katılımcı
- [ ] Kayıt → doğrulama e-postası geliyor (zamanlanmış iş çalışıyor)
- [ ] Başvuru sırasında transkript yükleniyor; organizatör açabiliyor, başka öğrenci açamıyor (404)
- [ ] Galeriye 10 MB'tan büyük bir video yükleniyor, yüzde ilerliyor, video oynuyor
- [ ] HTML5 oyun `GAMES_ORIGIN` adresinde açılıyor
- [ ] Arşiv sayfasındaki fotoğraflar görünüyor (CSP depo kökenine izin veriyor)
- [ ] `npm run backup` ve `npm run restore -- <klasör> --verify-only` çalışıyor
- [ ] Depoda gizli değer yok: CI `security` işi yeşil

## Güncelleme

`main` dalına gönderilen her değişiklik CI'dan geçer: lint, tip, birim, entegrasyon, uçtan uca,
güvenlik taraması. Barındırma servisi `main` dalını otomatik yayına alacak şekilde bağlanır. Yeni
migrasyon kapsayıcı açılırken uygulanır. Geri dönülemez bir şema değişikliğinden önce yedek alınır.
