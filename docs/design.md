# Arayüz tasarımı

## Tasarım sistemi

- **Renkler:** Uygulamanın nötr tonları (`zinc-*`) `src/app/globals.css` içinde lacivert-lavanta bir palete çevrilmiştir. Bu sayede bütün sayfalar aynı görünümü paylaşır. Vurgu rengi mor (`violet-600`), sahnedeki etkileşim rengi sarıdır (`amber`).
- **Kontrast:** İkincil metin tonları WCAG AA (4.5:1) eşiğini hem açık hem koyu zeminde sağlar. Koyu temada `zinc-500` biraz açılır, çünkü birçok sayfa bu tonu `dark:` varyantı olmadan kullanır.
- **Yazı tipleri** (`assets/fonts`, OFL lisanslı):
  - Lexend: gövde metni,
  - Oswald: başlıklar (dar, büyük harf),
  - Fraunces: etkinlik temalarında seçilebilen serif,
  - Pixelify Sans: etiketler ve küçük oyun dokunuşları.

  Dosyalar Latin ve Türkçe karakterlere indirgenmiş WOFF2'lerdir. Derleme ve çalışma sırasında dış bir yazı tipi sunucusuna istek gitmez. Etkinlik temalarında seçilebilen Geist ailesi `geist` paketinden yerel olarak yüklenir.
- **Açık/koyu tema:** Tailwind'in `dark:` varyantı `<html class="dark">` sınıfına bağlıdır. İlk boyamadan önce küçük bir betik kayıtlı tercihi (`localStorage["gj-tema"]`) ya da işletim sisteminin temasını uygular, bu yüzden sayfa açılırken yanıp sönmez. Düğme: `src/components/theme-toggle.tsx`.

## Ana sayfa: canlı piksel stüdyo

- **Çizim:** Sahne asma katlı, büyük camlı bir oyun geliştirme ofisidir. 416×144 piksellik bir ızgarada kodla çizilir (`src/components/studio/scene-art.ts`) ve sunucuda SVG olarak basılır. Hazır görsel kullanılmaz.
- **Bölümler ve bağlantıları:** Her bölüm bir `<a>` bağlantısıdır.

  | Kat | Bölüm | Bağlantı |
  |---|---|---|
  | Asma kat | Etkinlik arşivi | `/arsiv` |
  | Asma kat | Fotoğraf sergisi | Galeri ve canlı duvar |
  | Asma kat | Jüri ve ödül salonu | Etkinliğin sonuçları |
  | Alt kat | Atari köşesi | Oyun vitrini |
  | Alt kat | Geliştirici masaları | Başvuru açıksa başvuru formu, değilse katılımcı paneli |
  | Alt kat | Program ve görev panosu | Etkinlik takvimi |
  | Alt kat | Neon tabelalı sahne | Etkinlik sayfası |

- **Sürekli hareket (`fx-*`):**
  - insanlar iki katta da yürür,
  - geliştiriciler klavyede yazar, monitörlerde kod satırları akar,
  - atari ekranlarında karakter zıplar,
  - polaroidler ve flamalar sallanır, bitkiler salınır,
  - spot ışıkları döner, neon titrer, kedinin kuyruğu sallanır, kupalardan buhar çıkar,
  - dışarıda bulutlar geçer, gece yıldızlar yanıp söner, ara sıra fotoğraf flaşı patlar.
- **Üzerine gelince ya da odaklanınca (`rx-*`):** Bölüm aydınlanır, kesikli sarı çerçeve ve etiket vurgusu çıkar.

  | Bölüm | Tepki |
  |---|---|
  | Arşiv | Sunucu ışıkları hızlanır, raftan bir kitap çekilir |
  | Galeri | Flaş sık sık patlar, fotoğraflar hızlı sallanır |
  | Jüri | Kupalar parlar, jüri puan kartlarını kaldırır |
  | Atari | Işıklar akar, ekranlar parlar, ekranda "GO" yazısı çıkar, kedi kulaklarını diker |
  | Masalar | Monitörler parlar, "PUSH" balonu çıkar |
  | Program | Grafik çubukları büyür, kanban notları sallanır |
  | Sahne | Spotlar hızlanır ve parlar, neon sabitlenir, konfeti yağar |

- **Derinlik:** Fare hareketiyle camdan görünen gökyüzü, kampüs binaları ve ağaçlar farklı hızlarda kayar (`parallax-stage.tsx`).
- **Gündüz/gece:** Renkler CSS değişkenleriyle değişir ve yavaşça geçer (`studio.css`). Gece lambaların ışık konileri, ekran parıltıları, yanan bina pencereleri ve yıldızlar belirir.
- **Gerçek veri:** Program panosundaki dijital saat, öne çıkan etkinliğin geri sayımını gün:saat olarak gösterir.
- **Erişilebilirlik:**
  - Bölümler Tab ile gezilir; odakta aynı tepkiler oynar.
  - Giriş isteyen bölümlerin etiketinde kilit durur ve ekran okuyucuya "giriş gerekir" diye söylenir.
  - "Hareketi azalt" tercihinde bütün sürekli animasyonlar ve yürüyüşler durur.
  - Etiketler SVG'nin üstünde HTML katmanıdır ve sahne genişliğine göre ölçeklenir (`cqw`).
- **Dar ekranlar:** Telefonda sahne etiketsiz olarak ekrana sığar, odalar altında büyük kartlar olarak listelenir. Tablet ve üstünde etiketli sahne görünür. Sayfa yana taşmaz; 360, 390, 768, 1024 ve 1440 piksel genişliklerde test edildi.
- **Hız:** Değişmeyen çizimler sunucu açılırken bir kez SVG metnine çevrilir ve aynı renkteki komşu kareler tek şekilde birleştirilir (`src/components/pixel/markup.ts`). Görüntü aynı kalır; ana sayfa 2,2 MB'tan 1,1 MB'a (sıkıştırılmış hâlde yaklaşık 140 KB) indi.
- **Başlık yazı tipi:** Oswald (dar, büyük harf). Metin Lexend ile yazılır.

## İmleç ve 3 boyutlu karakterler

Hepsi kodla çizilir; hazır görsel ya da 3B kütüphanesi kullanılmaz.

- **Piksel imleç** (`src/components/pixel`): Şekiller `cursor-art.ts` içindeki piksel satırlarıdır ve tarayıcının kendi imleci (CSS `cursor`) olarak verilir, bu yüzden gecikmez. Oyun Vitrini'nde joystick, Galeri'de kamera, Ödüller'de kupa, Arşiv'de kitap olur. Arkasındaki kareler `pixel-cursor.tsx` içinde ayrı bir canvas'a çizilir; kareler sönünce canvas kaldırılır. Dokunmatik cihazda hiçbiri çalışmaz.
- **Voksel çizici** (`src/components/voxel/engine.ts`): Modeller küplerden oluşur (`models.ts`). Yalnızca dışarıdan görünen yüzler, arkadan öne sıralanarak canvas'a çizilir. Sürekli çalışan bir döngü yoktur; hareket bitince ya da öğe ekrandan çıkınca çizim durur.
- **Karakter bölümü** (ana sayfa, `character-picker.tsx`): Metin ve düğmeler sunucudan gelir. Çizim kodu yalnızca bölüm ekrana yaklaşınca yüklenir. "Başvur" düğmesi seçilen kategoriyi `?kategori=` ile forma taşır.
- **Giriş kartındaki karakter** (`form-buddy.tsx`): Süs öğesidir, forma dokunmaz. 1024 pikselden dar ekranda gösterilmez ve yüklenmez.
- **Dönen kupa** (`spinning-trophy.tsx`): Kazananı olan ödül kartlarında birkaç tur atıp durur, kartın üzerine gelince yeniden döner.
- **Erişilebilirlik:** Karakter klavyeyle odaklanır ve ok tuşlarıyla döner (`role="slider"`). "Hareketi azalt" tercihinde iz, kendiliğinden dönme, göz kırpma ve el sallama yoktur.

## Öne çıkan etkinlik ve geri sayım

Kurallar `src/modules/events/featured.ts` içindedir ve birim testleri vardır.

- **Öne çıkan etkinliğin seçimi**, sırasıyla:
  1. başvurusu açık etkinlik,
  2. başka bir aşaması açık etkinlik,
  3. sıradaki aşaması en yakın başlayan etkinlik,
  4. en son oluşturulan etkinlik.
- **Geri sayım:** Üst menüdeki geri sayım açık aşamanın bitişini, açık aşama yoksa sıradaki aşamanın başlangıcını gösterir.
- **Sayılar:** Ana sayfadaki sayılar yalnızca toplamdır (onaylı katılımcı, takım, yayınlanan oyun, arşivdeki etkinlik). Kişisel veri seçilmez.
