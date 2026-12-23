# Duyuru ve bildirim (madde 14)

## Duyuru

- Organizatör **Duyurular** sekmesinden duyuru yazar.
- Hedef roller seçilebilir (ör. yalnızca jüri); hiçbir rol seçilmezse etkinlikteki herkese gider.
- Yayın zamanı boşsa duyuru hemen yayınlanır. İleri bir tarih verilirse zamanlanmış iş o zamanda yayınlar. Yayınlanmamış duyuru iptal edilebilir.
- Yayınlama koşullu güncellemeyle yapılır; iki iş aynı anda çalışsa da duyuru bir kez gider.
- Yayınlanan duyuru her alıcıya uygulama içi bildirim olarak düşer. "E-posta da gönder" seçildiyse ayrıca e-posta kuyruğa eklenir.

## Uygulama içi bildirim

- Üst menüde **Bildirimler** bağlantısı okunmamış bildirim sayısını gösterir.
- `/bildirimler` sayfasında bildirimler tek tek ya da topluca okundu yapılır.
- Kişi yalnızca kendi bildirimini değiştirebilir: sorgu her zaman `userId` ile filtrelenir.

## E-posta şablonları

- Duyuru, hatırlatma, belge, başvuru sonucu, tema açıklaması ve program değişikliği e-postalarının konusu ve metni panelden düzenlenir. Kabul e-postasında `{{baglanti}}` zorunludur; aday onu kullanarak cevap verir. Etkinliğe özel şablon yoksa varsayılan metin kullanılır.
- Kullanılabilir değişkenler:

  | Değişken | Anlamı |
  | --- | --- |
  | `{{ad}}` | alıcının adı |
  | `{{etkinlik}}` | etkinlik adı |
  | `{{baslik}}` | duyuru ya da hatırlatma başlığı |
  | `{{mesaj}}` | duyuru metni |
  | `{{baglanti}}` | ilgili sayfanın bağlantısı |
  | `{{tarih}}` | ilgili tarih |
  | `{{belge_no}}` | belge numarası |

- **Güvenlik** (`src/modules/notify/template.ts`, birim testli):
  - Listede olmayan değişken içeren şablon kaydedilmez.
  - Değerler metne olduğu gibi, HTML'e kaçışlanarak yazılır. Şablonun kendisi de HTML olarak yorumlanmaz; kullanıcı adına ya da şablona yazılan `<script>` e-postada metin olarak görünür.
  - Konu satırındaki satır sonları silinir (başlık enjeksiyonu).
  - `{{constructor}}` gibi nesne özellikleri değişken sayılmaz.

## Zamanlanmış hatırlatmalar

Zamanlanmış iş (`/api/cron/jobs`, yerelde `npm run jobs:run`) bildirim ve e-posta gönderir:

| Hatırlatma | Kime | Ne zaman |
| --- | --- | --- |
| Başvurunun son günü | Hesabı olup henüz başvurmamış öğrenciler | Son 24 saat |
| Kabul onayının son tarihi | Kabul edilip onaylamamış aday | Son 24 saat |
| Yaklaşan eğitim | Katılımcılar ve oturumun eğitmenleri | Başlamadan 24 saat önce |
| Teslim son tarihi | Oyununu kesinleştirmemiş takımların üyeleri | Son 24 saat |
| Eksik jüri değerlendirmesi | Onaylamamış jüri üyeleri | Teslim süresi dolduktan sonra, günde bir |

Her hatırlatma `ReminderLog` tablosuna benzersiz bir anahtarla yazılır; aynı kişiye iki kez gitmez.
