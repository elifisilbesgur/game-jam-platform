# Arayüz tasarımı

## Tasarım sistemi

- **Renkler:** Uygulamanın nötr tonları (`zinc-*`) `src/app/globals.css` içinde lacivert-lavanta bir palete çevrilmiştir. Bu sayede bütün sayfalar aynı görünümü paylaşır. Vurgu rengi mor (`violet-600`), sahnedeki etkileşim rengi sarıdır (`amber`).
- **Kontrast:** İkincil metin tonları WCAG AA (4.5:1) eşiğini hem açık hem koyu zeminde sağlar. Koyu temada `zinc-500` biraz açılır, çünkü birçok sayfa bu tonu `dark:` varyantı olmadan kullanır.
- **Yazı tipleri** (`assets/fonts`, OFL lisanslı):
  - Lexend: gövde metni,
  - Fraunces: başlıklar,
  - Pixelify Sans: etiketler ve küçük oyun dokunuşları.

  Dosyalar Latin ve Türkçe karakterlere indirgenmiş WOFF2'lerdir. Derleme ve çalışma sırasında dış bir yazı tipi sunucusuna istek gitmez. Etkinlik temalarında seçilebilen Geist ailesi `geist` paketinden yerel olarak yüklenir.
- **Açık/koyu tema:** Tailwind'in `dark:` varyantı `<html class="dark">` sınıfına bağlıdır. İlk boyamadan önce küçük bir betik kayıtlı tercihi (`localStorage["gj-tema"]`) ya da işletim sisteminin temasını uygular, bu yüzden sayfa açılırken yanıp sönmez. Düğme: `src/components/theme-toggle.tsx`.

## Ana sayfa: piksel stüdyo binası

- **Çizim:** Sahne (`src/components/studio/scene-art.ts`) kesitten görülen üç katlı bir binadır. 384×224 piksellik bir ızgarada kodla çizilir ve SVG olarak `crispEdges` ile basılır. Hiçbir hazır görsele bağlı değildir.
- **Odalar ve bağlandıkları yerler:**

  | Yer | Oda | Bağlantı |
  |---|---|---|
  | Çatı | Neon tabela | Öne çıkan etkinliğin sayfası |
  | 3. kat | Arşiv kütüphanesi | `/arsiv` |
  | 3. kat | Jüri ve ödül salonu | Etkinliğin sonuçları |
  | 2. kat | Eğitim sınıfı | Eğitim programı (giriş gerekir) |
  | 2. kat | Foto stüdyosu | Galeri ve canlı duvar |
  | 2. kat | Planlama odası | Etkinlik takvimi |
  | Zemin | Atari salonu | Oyun vitrini |
  | Zemin | Jam alanı | Katılımcı paneli (giriş gerekir) |
  | Zemin | Başvuru lobisi | Başvuru formu |

  Bağlantılar öne çıkan etkinliğe göre veritabanından üretilir (`src/app/page.tsx`, `src/components/site-links.ts`). Giriş isteyen odaların etiketinde kilit simgesi durur ve ekran okuyucuya "giriş gerekir" diye söylenir.
- **Hareket:** Asansör katlar arasında gidip gelir. Lobide bir öğrenci bankoya yürür, foto stüdyosunda flaş patlar, çatıdaki ikaz lambası yanıp söner, neon tabela titrer. Hepsi `prefers-reduced-motion` tercihinde durur.
- **Gündüz/gece:** Renkler CSS değişkenleri üzerinden değişir (`studio.css`). Gece görünümünde yıldızlar, ay, şehir ışıkları ve oda lambalarının ışık konileri belirir.
- **Erişilebilirlik:**
  - Odalar klavyeyle gezilebilir ve odakta kesikli sarı çerçeve alır.
  - Geniş ekranlarda etiketler odaların içinde sürekli görünür.
  - Aynı bağlantılar sahnenin altındaki "Hızlı erişim" çubuğunda metin olarak da durur; dar ekranlarda ve ekran okuyucularda asıl yol budur.
  - 360, 390, 768, 1024 ve 1440 piksel genişliklerde sayfalarda yana taşma yoktur.

## Öne çıkan etkinlik ve geri sayım

Kurallar `src/modules/events/featured.ts` içindedir ve birim testleri vardır.

- **Öne çıkan etkinliğin seçimi**, sırasıyla:
  1. başvurusu açık etkinlik,
  2. başka bir aşaması açık etkinlik,
  3. sıradaki aşaması en yakın başlayan etkinlik,
  4. en son oluşturulan etkinlik.
- **Geri sayım:** Üst menüdeki geri sayım açık aşamanın bitişini, açık aşama yoksa sıradaki aşamanın başlangıcını gösterir.
- **Sayılar:** Ana sayfadaki sayılar yalnızca toplamdır (onaylı katılımcı, takım, yayınlanan oyun, arşivdeki etkinlik). Kişisel veri seçilmez.
