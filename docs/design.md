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

## Ana sayfa: piksel stüdyo

- **Çizim:** Sahne (`src/components/studio/scene-art.ts`) 320×144 piksellik bir ızgarada kodla çizilir ve SVG olarak `crispEdges` ile basılır. Hiçbir hazır görsele bağlı değildir.
- **Gündüz/gece:** Renkler CSS değişkenleri üzerinden değişir (`studio.css`). Gece görünümünde yıldızlar, yanan pencereler ve lamba ışıkları belirir.
- **Animasyonlar:** Yanıp sönen imleçler, neon titremesi ve yıldızlar `prefers-reduced-motion` tercihinde kapanır.
- **Bölgeler:** Her bölge gerçek bir modüle giden bağlantıdır: arşiv, galeri, oyun vitrini, başvuru/panel, etkinlik sayfası, takvim, sonuçlar. Bağlantılar öne çıkan etkinliğe göre veritabanından üretilir (`src/components/site-links.ts`).
- **Erişilebilirlik:** Bölgeler klavyeyle gezilebilir ve odakta etiketlerini gösterir. Aynı bağlantılar sahnenin altındaki "Hızlı erişim" çubuğunda metin olarak da durur; dar ekranlarda ve ekran okuyucularda asıl yol budur.

## Öne çıkan etkinlik ve geri sayım

Kurallar `src/modules/events/featured.ts` içindedir ve birim testleri vardır.

- **Öne çıkan etkinliğin seçimi**, sırasıyla:
  1. başvurusu açık etkinlik,
  2. başka bir aşaması açık etkinlik,
  3. sıradaki aşaması en yakın başlayan etkinlik,
  4. en son oluşturulan etkinlik.
- **Geri sayım:** Üst menüdeki geri sayım açık aşamanın bitişini, açık aşama yoksa sıradaki aşamanın başlangıcını gösterir.
- **Sayılar:** Ana sayfadaki sayılar yalnızca toplamdır (onaylı katılımcı, takım, yayınlanan oyun, arşivdeki etkinlik). Kişisel veri seçilmez.
