<div align="center">

<img src="public/brand/baun-logo.png" alt="Balıkesir Üniversitesi logosu" width="96">

# BAÜN Game Jam

**Oyun Geliştirme Kampı ve Game Jam Yönetim Platformu**

Başvurudan sertifikaya, bir oyun kampının bütün yaşam döngüsü tek bir oyun stüdyosunun içinde.

[![CI](https://github.com/elifisilbesgur/game-jam-platform/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/elifisilbesgur/game-jam-platform/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-4169e1?logo=postgresql&logoColor=white)
![Prisma 7](https://img.shields.io/badge/Prisma-7-2d3748?logo=prisma)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white)

<img src="docs/img/studyo.gif" alt="Etkileşimli oyun stüdyosu: fare odaların üzerinde gezdikçe odalar canlanır" width="100%">

[Animasyonlar](#animasyonlar) · [Ekran görüntüleri](#ekran-görüntüleri) · [Özellikler](#özellikler) · [Kurulum](#hızlı-başlangıç-yerel) · [Demo hesaplar](#demo-hesaplar) · [Belgeler](#belgeler)

</div>

## Proje hakkında

Balıkesir Üniversitesi Bilgisayar Mühendisliği, İleri İnternet Programlama dönem projesi.

Platform, bir oyun geliştirme kampının ve game jam'in bütün yaşam döngüsünü tek yerden yönetir:
- başvuru, puanlama ve kabul;
- eğitim programı, QR ile yoklama ve eğitmen hakedişleri;
- takım kurma, tema açıklama ve oyun teslimi;
- jüri değerlendirmesi, halk oylaması ve sonuçlar;
- sertifika, bütçe raporları ve geçmiş etkinliklerin arşivi.

Arayüz, katları ve odaları olan etkileşimli bir **oyun stüdyosu** olarak tasarlandı. Her oda bir modüle açılır.

- **Canlı uygulama:** https://baun-gamejam-lac.vercel.app
- **Kaynak kod:** https://github.com/elifisilbesgur/game-jam-platform

## Animasyonlar

Hepsi projede kodla çizilir; hazır görsel ya da 3 boyutlu çizim kütüphanesi kullanılmaz. Cihazında "hareketi azalt"
tercihi açık olan ziyaretçiye hareketler gösterilmez ya da en aza iner.

### Odaya giriş

Stüdyoda bir odaya tıklayınca kamera o odaya yaklaşır, ekran daire biçiminde kararır ve oda açılır.

<img src="docs/img/oda.gif" alt="Stüdyodan arşiv odasına giriş animasyonu" width="100%">

### Karakterini seç

Programcı ya da Tasarımcı karakteri fareyle, parmakla ya da ok tuşlarıyla kendi etrafında döner. Seçilen kategori başvuru formuna taşınır.

<img src="docs/img/karakter.gif" alt="Döndürülebilir 3 boyutlu programcı ve tasarımcı karakterleri" width="100%">

### Odaya göre değişen piksel imleç

İmleç arşivde kitap, galeride kamera, ödüllerde kupa olur; hareket edince arkasında kısa ve silik bir iz bırakır.

<img src="docs/img/imlec.gif" alt="Odadan odaya geçerken şekil değiştiren piksel imleç" width="100%">

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/img/giris.gif" alt="Giriş kartında oturan karakter"><br>
      <b>Giriş kartındaki karakter</b><br>
      <sub>El sallar, başıyla fareyi izler, şifre yazılırken gözlerini kapatır.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/img/kupa.gif" alt="Ödül kartında dönen kupa"><br>
      <b>Dönen kupa</b><br>
      <sub>Sonuçlar sayfasında kazananın kartında döner; kartın üzerine gelince bir tur daha atar.</sub>
    </td>
  </tr>
</table>

## Özellikler

| Alan | Neler var |
| --- | --- |
| Hesap ve oturum | Hesapsız başvuru, kabulde kendiliğinden açılan hesap, e-posta doğrulama, tek kullanımlık ve süreli şifre sıfırlama, davetle hesap açma, ilk girişte zorunlu şifre değişikliği, oturum iptali, başarısız girişlere hız sınırı |
| Etkinlik ve tema | Etkinlik oluşturma ve kopyalama, sponsorlar ve SSS, aşamalar (başvuru → eğitim → yarışma → sonuç), etkinliğe özel renk, yazı tipi ve logo; tema sürümleri eski etkinlikleri etkilemez |
| Başvuru ve seçim | Dinamik başvuru formu, transkript yükleme, otomatik ve rubrikli puanlama (GitHub verisi dâhil), kontenjan, asil ve yedek listeler, gerekçeli elle karar, katılım onayı, süresi dolan davette sıradaki yedeğe geçiş |
| Eğitim kampı | Program (liste ve takvim, `.ics` dışa aktarma), materyaller, QR ile süreli yoklama, devamsızlık uyarısı, eğitmen ve yardımcı hakedişleri |
| Takım ve jam | Kategori dengeli takım üretimi, çalışma alanları, gizli tema (açıklanma saatine kadar okunamaz), yaratıcı girdiler, destek talepleri |
| Oyun teslimi | Sürümlü teslim (HTML5 zip veya bağlantı), son tarih ve uzatma, kesinleştirme; HTML5 oyunlar ayrı adreste, oturum ve veriden yalıtılmış çalışır |
| Değerlendirme | Ağırlıklı jüri kriterleri, jüri ataması, değiştirilemez puanlar, ödüller, halk oylaması |
| Sosyal ve arşiv | Galeri ve canlı paylaşım duvarı, duyurular ve bildirimler, geçmiş etkinlik arşivi |
| Belge ve rapor | QR doğrulamalı PDF sertifikalar (iptal edilebilir), bütçe, envanter ve ikram, istatistikler ve tekrar başvuru raporu (CSV/PDF) |
| Yönetim | Rol ve etkinlik bazlı yetki, kullanıcı yönetimi, fakülte ve bölümler, denetim kaydı, veri saklama işi, yedekleme |

## Ekran görüntüleri

Görüntüler uygulamanın örnek verisiyle alındı; kişiler ve etkinlikler gerçek değildir. Büyütmek için görsele tıklayın.

### Stüdyo: gece ve gündüz

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/ana-sayfa-gece.webp"><img src="docs/img/ana-sayfa-gece.webp" alt="Ana sayfa, gece"></a><br>
      <b>Ana sayfa, gece</b><br>
      <sub>Her oda bir modüle açılır.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/ana-sayfa-gunduz.webp"><img src="docs/img/ana-sayfa-gunduz.webp" alt="Ana sayfa, gündüz"></a><br>
      <b>Ana sayfa, gündüz</b><br>
      <sub>Açık tema seçilince stüdyoda da gün ışır.</sub>
    </td>
  </tr>
</table>

### Başvuru ve seçim

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/etkinlik.webp"><img src="docs/img/etkinlik.webp" alt="Etkinlik sayfası"></a><br>
      <b>Etkinlik sayfası</b><br>
      <sub>Etkinliğe özel renkler, geri sayım, kurallar ve sponsorlar.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/basvuru-formu.webp"><img src="docs/img/basvuru-formu.webp" alt="Başvuru formu"></a><br>
      <b>Başvuru formu</b><br>
      <sub>Hesap açmadan, e-postaya gelen kodla başvuru.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/basvurular.webp"><img src="docs/img/basvurular.webp" alt="Başvuru listesi"></a><br>
      <b>Başvuru listesi</b><br>
      <sub>Filtreler, puanlar ve CSV çıktısı.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/puanlama.webp"><img src="docs/img/puanlama.webp" alt="Puanlama ayarları"></a><br>
      <b>Puanlama ayarları</b><br>
      <sub>Kategoriye göre kriter ağırlıkları.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/secim.webp"><img src="docs/img/secim.webp" alt="Seçim"></a><br>
      <b>Seçim</b><br>
      <sub>Puan sıralaması, kontenjan ve sonuçları uygulama.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/panel.webp"><img src="docs/img/panel.webp" alt="Katılımcı paneli"></a><br>
      <b>Katılımcı paneli</b><br>
      <sub>Devam durumu, başvurular ve etkinlik bağlantıları.</sub>
    </td>
  </tr>
</table>

### Eğitim kampı

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/egitim-programi.webp"><img src="docs/img/egitim-programi.webp" alt="Eğitim programı"></a><br>
      <b>Eğitim programı</b><br>
      <sub>Liste ya da takvim; takvime ekleme (.ics).</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/qr-yoklama.webp"><img src="docs/img/qr-yoklama.webp" alt="QR ile yoklama"></a><br>
      <b>QR ile yoklama</b><br>
      <sub>Kod her dakika yenilenir.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/devam.webp"><img src="docs/img/devam.webp" alt="Devam durumu"></a><br>
      <b>Devam durumu</b><br>
      <sub>Devam oranı ve riskli katılımcılar.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/hakedis.webp"><img src="docs/img/hakedis.webp" alt="Eğitmen hakedişi"></a><br>
      <b>Eğitmen hakedişi</b><br>
      <sub>Onaylı ders süresine göre hesaplanan ödeme.</sub>
    </td>
  </tr>
</table>

### Takım ve Game Jam

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/jam-temasi.webp"><img src="docs/img/jam-temasi.webp" alt="Jam teması ve geri sayım"></a><br>
      <b>Jam teması ve geri sayım</b><br>
      <sub>Tema, açıklanma saatine kadar gizli kalır.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/takim-panosu.webp"><img src="docs/img/takim-panosu.webp" alt="Takım alanı"></a><br>
      <b>Takım alanı</b><br>
      <sub>Görev panosu, devlog ve destek talepleri.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/takimlar.webp"><img src="docs/img/takimlar.webp" alt="Takım üretimi"></a><br>
      <b>Takım üretimi</b><br>
      <sub>Programcı ve tasarımcı dengesine göre dağıtım.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/calisma-alanlari.webp"><img src="docs/img/calisma-alanlari.webp" alt="Çalışma alanları"></a><br>
      <b>Çalışma alanları</b><br>
      <sub>Salon kapasitesi ve takım yerleşimi.</sub>
    </td>
  </tr>
</table>

### Oyunlar, jüri ve ödüller

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/oyun.webp"><img src="docs/img/oyun.webp" alt="Tarayıcıda oynanan oyun"></a><br>
      <b>Tarayıcıda oynanan oyun</b><br>
      <sub>HTML5 oyunlar siteden yalıtılmış çalışır; ziyaretçiler oy verir.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/teslimler.webp"><img src="docs/img/teslimler.webp" alt="Teslimler"></a><br>
      <b>Teslimler</b><br>
      <sub>Takımların sürümleri ve teslim durumu.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/juri-puanlama.webp"><img src="docs/img/juri-puanlama.webp" alt="Jüri puanlaması"></a><br>
      <b>Jüri puanlaması</b><br>
      <sub>Ağırlıklı kriterler ve yazılı geri bildirim.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/sonuclar.webp"><img src="docs/img/sonuclar.webp" alt="Sonuçlar"></a><br>
      <b>Sonuçlar</b><br>
      <sub>Ödüller ve jüri sıralaması.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/juri-kriterleri.webp"><img src="docs/img/juri-kriterleri.webp" alt="Jüri kriterleri"></a><br>
      <b>Jüri kriterleri</b><br>
      <sub>Etkinliğe özel puan aralıkları ve ağırlıklar.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/oyunlar.webp"><img src="docs/img/oyunlar.webp" alt="Oyun vitrini"></a><br>
      <b>Oyun vitrini</b><br>
      <sub>Yayınlanan bütün oyunlar.</sub>
    </td>
  </tr>
</table>

### Galeri ve arşiv

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/galeri.webp"><img src="docs/img/galeri.webp" alt="Galeri"></a><br>
      <b>Galeri</b><br>
      <sub>Albüm ve güne göre filtrelenen paylaşımlar.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/canli-duvar.webp"><img src="docs/img/canli-duvar.webp" alt="Canlı duvar"></a><br>
      <b>Canlı duvar</b><br>
      <sub>Salondaki ekran için kendiliğinden yenilenen duvar.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/arsiv.webp"><img src="docs/img/arsiv.webp" alt="Arşiv odası"></a><br>
      <b>Arşiv odası</b><br>
      <sub>Geçmiş etkinliklerin rafı ve son şampiyonlar.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/arsiv-etkinlik.webp"><img src="docs/img/arsiv-etkinlik.webp" alt="Arşivlenmiş etkinlik"></a><br>
      <b>Arşivlenmiş etkinlik</b><br>
      <sub>Sayılar, takvim, tema ve kazananlar.</sub>
    </td>
  </tr>
</table>

### Belgeler ve raporlar

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/sertifika.webp"><img src="docs/img/sertifika.webp" alt="PDF sertifika"></a><br>
      <b>PDF sertifika</b><br>
      <sub>Belge numarası ve doğrulama için QR kod.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/belge-dogrulama.webp"><img src="docs/img/belge-dogrulama.webp" alt="Belge doğrulama"></a><br>
      <b>Belge doğrulama</b><br>
      <sub>Belgenin geçerli olup olmadığını herkes görebilir.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/butce.webp"><img src="docs/img/butce.webp" alt="Bütçe ve maliyet raporu"></a><br>
      <b>Bütçe ve maliyet raporu</b><br>
      <sub>Gelir ve gider; CSV ve PDF çıktısı.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/istatistik.webp"><img src="docs/img/istatistik.webp" alt="İstatistikler"></a><br>
      <b>İstatistikler</b><br>
      <sub>Yalnızca toplam sayılar, kişisel veri yok.</sub>
    </td>
  </tr>
</table>

### Yönetim

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/tema-ayarlari.webp"><img src="docs/img/tema-ayarlari.webp" alt="Etkinlik teması"></a><br>
      <b>Etkinlik teması</b><br>
      <sub>Renk, yazı tipi ve sayfa düzeni; ön izlemeyle.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/takvim.webp"><img src="docs/img/takvim.webp" alt="Etkinlik takvimi"></a><br>
      <b>Etkinlik takvimi</b><br>
      <sub>Başvuru, eğitim, yarışma ve sonuç aşamaları.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/envanter.webp"><img src="docs/img/envanter.webp" alt="Ekipman envanteri"></a><br>
      <b>Ekipman envanteri</b><br>
      <sub>Takımlara verilen ve iade edilen ekipman.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/ikram.webp"><img src="docs/img/ikram.webp" alt="İkram planı"></a><br>
      <b>İkram planı</b><br>
      <sub>Öğünler, kişi sayısı ve maliyet.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/img/gorevler.webp"><img src="docs/img/gorevler.webp" alt="Organizatör görevleri"></a><br>
      <b>Organizatör görevleri</b><br>
      <sub>Sorumlusu ve son tarihi olan görev panosu.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="docs/img/kullanicilar.webp"><img src="docs/img/kullanicilar.webp" alt="Kullanıcı yönetimi"></a><br>
      <b>Kullanıcı yönetimi</b><br>
      <sub>Hesap açma, arama ve pasifleştirme.</sub>
    </td>
  </tr>
</table>

### Telefonda

<table>
  <tr>
    <td width="25%" valign="top">
      <a href="docs/img/mobil-ana.webp"><img src="docs/img/mobil-ana.webp" alt="Ana sayfa"></a><br>
      <b>Ana sayfa</b><br>
      <sub>Odalar dokunmatik düğmelerle açılır.</sub>
    </td>
    <td width="25%" valign="top">
      <a href="docs/img/mobil-program.webp"><img src="docs/img/mobil-program.webp" alt="Eğitim programı"></a><br>
      <b>Eğitim programı</b><br>
      <sub>Oturumlar ve yoklama durumu.</sub>
    </td>
    <td width="25%" valign="top">
      <a href="docs/img/mobil-arsiv.webp"><img src="docs/img/mobil-arsiv.webp" alt="Arşiv"></a><br>
      <b>Arşiv</b><br>
      <sub>Etkinlik rafı.</sub>
    </td>
    <td width="25%" valign="top">
      <a href="docs/img/mobil-panel.webp"><img src="docs/img/mobil-panel.webp" alt="Panel"></a><br>
      <b>Panel</b><br>
      <sub>Devam durumu ve kısayollar.</sub>
    </td>
  </tr>
</table>

## Teknolojiler

Next.js 16 (App Router, sunucu bileşenleri ve sunucu eylemleri) · React 19 · TypeScript · PostgreSQL 17 ·
Prisma 7 · Zod 4 · Tailwind CSS 4 · S3 uyumlu dosya deposu · ClamAV · Vitest · Playwright.
Seçim gerekçeleri ve mimari: [docs/architecture.md](docs/architecture.md).

## Hızlı başlangıç (yerel)

Gerekenler: Node.js 22 veya üstü, Docker (PostgreSQL, dosya deposu, e-posta ve virüs tarayıcı için).

```bash
git clone https://github.com/elifisilbesgur/game-jam-platform.git
cd game-jam-platform
cp .env.example .env              # yerel değerler hazır; gizli anahtar içermez
docker compose up -d              # PostgreSQL, test veritabanı, dosya deposu, Mailpit, ClamAV
npm install
npx prisma migrate deploy         # şemayı kurar
npm run storage:init              # dosya kovalarını oluşturur
npm run db:seed                   # örnek veri ve demo hesaplar
npm run dev                       # http://localhost:3000
```

Uygulamanın gönderdiği e-postalar http://localhost:8025 (Mailpit) adresinde görünür. Ayrıntılı kurulum
ve canlıya alma: [docs/deployment.md](docs/deployment.md).

## Demo hesaplar

Hepsinin şifresi `GameJam-Demo-2027`. Canlı ortamda bu şifre `DEMO_PASSWORD` ile değiştirilir.

| Rol | E-posta |
| --- | --- |
| Sistem yöneticisi | `admin@gamejam.local` |
| Organizatör | `organizator@gamejam.local` |
| Eğitmen | `egitmen@gamejam.local` |
| Yardımcı eğitmen | `yardimci@gamejam.local` |
| Jüri | `juri@gamejam.local` |
| Katılımcı (kabul edilmiş öğrenci) | `katilimci@ogr.gamejam.local` |
| Başvuru sahibi | `basvuru@ogr.gamejam.local` |
| İlk girişte şifre değiştirmesi gereken hesap | `yeni@gamejam.local` |

Örnek veri tamamen sentetiktir; gerçek öğrenci verisi kullanılmaz.

## Örnek etkinlikler

| Etkinlik | Adres | Durum |
| --- | --- | --- |
| Piksel Kampı 2027 | `/etkinlik/piksel-kampi-2027` | Başvurusu açık |
| Gece Vardiyası Jam 2026 | `/etkinlik/gece-vardiyasi-2026` | Eğitim ve yarışma aşamasında: takımlar, teslimler, jüri |
| İlk Kıvılcım Jam 2025 | `/arsiv/ilk-kivilcim-2025` | Tamamlanmış ve arşivlenmiş: sonuçlar, galeri, sertifikalar |

## Komutlar

| Komut | Ne yapar |
| --- | --- |
| `npm run dev` / `build` / `start` | Geliştirme sunucusu, üretim derlemesi, üretim sunucusu |
| `npm run lint` / `typecheck` | Kod denetimi ve tip kontrolü |
| `npm run test` | Birim ve entegrasyon testleri |
| `npm run test:e2e` / `test:perf` / `test:report` | Uçtan uca testler, yük testi, test raporu |
| `npm run db:migrate` / `db:seed` | Yeni migrasyon (geliştirme) ve örnek veri |
| `npm run jobs:run` | Zamanlanmış işleri elle çalıştırır (e-posta kuyruğu, davetler, hatırlatmalar, veri saklama) |
| `npm run backup` / `restore` | Veritabanı ve dosya deposunu yedekler, yedekten geri yükler |
| `npm run docs:permissions` | Yetki matrisini koddan yeniden üretir |

## Belgeler

| Belge | İçerik |
| --- | --- |
| [Mimari ve teknoloji gerekçeleri](docs/architecture.md) | Katmanlar, klasör düzeni, istek akışı, uzun işlemler, dış servis kesintileri |
| [Kurulum ve canlıya alma](docs/deployment.md) | Ortam değişkenleri, üretim kurulumu, zamanlanmış işler, kontrol listesi |
| [Veri modeli (ER diyagramı)](docs/er-diagram.md) | Tablolar, ilişkiler, kısıtlar, indeksler |
| [Yetki matrisi](docs/permission-matrix.md) | Rol × izin tablosu (koddan üretilir) |
| [API](docs/api.md) | HTTP uçları, sunucu eylemleri, hata biçimi |
| [Güvenlik](docs/security.md) · [Tehdit analizi](docs/threat-model.md) · [Güvenlik raporu](docs/security-report.md) | Kontroller, tehditler ve karşılıkları, denetim bulguları ve canlı ölçümler |
| [Kimlik doğrulama](docs/auth.md) · [Dosya güvenliği](docs/file-security.md) | Oturum, şifre, dosya kontrolleri |
| [Veri saklama ve silme](docs/data-retention.md) | Hangi veri ne kadar tutulur, nasıl silinir |
| [Yedekleme ve geri yükleme](docs/backup.md) | Yedek alma, doğrulama, geri yükleme tatbikatı |
| [Testler](docs/testing.md) · [Test raporu](docs/test-report.md) | Test katmanları, son çalıştırmanın sonuçları, KT-01…KT-24 |
| [Bilinen sınırlılıklar](docs/known-limitations.md) | Bilinçli olarak dışarıda bırakılanlar |
| [Sürüm notları](CHANGELOG.md) | Sürümler ve değişiklikler |
| Modüller | [Etkinlik](docs/events.md), [başvuru](docs/applications.md), [eğitim](docs/trainings.md), [hakediş](docs/payouts.md), [yaratıcı girdi](docs/creative.md), [takım](docs/teams.md), [jam](docs/jam.md), [oyun](docs/games.md), [jüri](docs/jury.md), [bildirim](docs/notifications.md), [galeri](docs/gallery.md), [sertifika](docs/certificates.md), [bütçe ve raporlar](docs/budget-reports.md), [arşiv](docs/archive.md), [tasarım](docs/design.md) |

## Lisans ve kullanım

Ders projesi olarak hazırlanmıştır. Logo ve kurum adı Balıkesir Üniversitesi'ne aittir.
