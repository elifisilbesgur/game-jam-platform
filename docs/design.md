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

## Ana sayfa: etkileşimli stüdyo

- **Görseller:** Sahne, asma katlı bir oyun geliştirme ofisinin gündüz ve gece görselleridir: `assets/studio/studio-gunduz.webp` ve `studio-gece.webp` (1184×378, WebP). Görünen görsel sitenin açık/koyu temasını izler. İki görsel aynı kompozisyondadır, bu yüzden tıklanabilir bölgeler ikisinde de aynıdır.
- **Etiketler:** Görsellerde gömülü yazılar var. Sitenin kendi etiketleri bu yazıların tam üstüne oturur (`STUDIO_AREAS.label`). Böylece etiketler her boyutta keskin kalır, metinleri koddan değişebilir ve ekran okuyucu bağlantı adlarını okur. Etiket boyutları sahnenin genişliğine bağlıdır (container query, `cqw`).
- **Bölümler ve bağlantıları:**

  | Kat | Bölüm | Bağlantı |
  |---|---|---|
  | Asma kat | Etkinlik arşivi | `/arsiv` |
  | Asma kat | Kampüs pencereleri | Galeri ve canlı duvar |
  | Asma kat | Ödül salonu | Etkinliğin sonuçları |
  | Alt kat | Atari köşesi | Oyun vitrini |
  | Alt kat | Geliştirici masaları | Başvuru açıksa başvuru formu, değilse katılımcı paneli |
  | Alt kat | Program ve görev panoları | Etkinlik takvimi |
  | Alt kat | Neon tabelalı sahne | Etkinlik sayfası |

  Bağlantılar öne çıkan etkinliğe göre veritabanından üretilir (`src/app/page.tsx`).
- **Dar ekranlar:** Sahne en az 760 piksel genişlikte kalır ve yana kaydırılır. Etiketler okunur kalır, bölgeler parmakla seçilebilir. Sayfanın kendisi yana taşmaz; 360, 390, 768, 1024 ve 1440 piksel genişliklerde test edildi.
- **Erişilebilirlik:**
  - Bölgeler klavyeyle gezilebilir ve odakta kesikli sarı çerçeve alır.
  - Giriş isteyen bölgelerin etiketinde kilit simgesi durur ve ekran okuyucuya "giriş gerekir" diye söylenir.
  - Sahnenin altındaki "Hızlı Erişim" çubuğu aynı yerlere metin bağlantılarıyla gider.
  - "Aktif etkinlik" satırındaki sayılar veritabanından gelir ve yalnızca toplamdır.
- **Başlık yazı tipi:** Oswald (dar, büyük harf). Metin Lexend ile yazılır.

## Öne çıkan etkinlik ve geri sayım

Kurallar `src/modules/events/featured.ts` içindedir ve birim testleri vardır.

- **Öne çıkan etkinliğin seçimi**, sırasıyla:
  1. başvurusu açık etkinlik,
  2. başka bir aşaması açık etkinlik,
  3. sıradaki aşaması en yakın başlayan etkinlik,
  4. en son oluşturulan etkinlik.
- **Geri sayım:** Üst menüdeki geri sayım açık aşamanın bitişini, açık aşama yoksa sıradaki aşamanın başlangıcını gösterir.
- **Sayılar:** Ana sayfadaki sayılar yalnızca toplamdır (onaylı katılımcı, takım, yayınlanan oyun, arşivdeki etkinlik). Kişisel veri seçilmez.
