# Yaratıcı girdiler (madde 10)

## Ayarlar

- Her etkinlikte varsayılan olarak **iki kavram, iki renk ve bir cümle** istenir. Organizatör **Yaratıcı girdiler** sekmesinden sayıları 0–5 arasında değiştirebilir.
- Son düzenleme zamanı ayarlanabilir. Boş bırakılırsa Game Jam (yarışma) aşamasının başlangıcı kullanılır. Süre dolunca girdiler değiştirilemez.

## Katılımcı

- `/etkinlik/[slug]/yaratici` sayfasından girdilerini girer. Paneldeki **Yaratıcı girdiler** bağlantısı buraya gider.
- Kurallar:
  - kavram en fazla 40 karakter,
  - renk `#RRGGBB` biçiminde (büyük harfe çevrilerek saklanır),
  - cümle en fazla 200 karakter.
- Boş bırakılan alan kaydedilmez; süre bitene kadar tamamlanabilir.

## Gizlilik

- Takımlar kurulana kadar girdiyi **yalnızca sahibi** görür. Takımlar kurulduktan sonra yalnızca **takım arkadaşları** görür (takım modülüyle birlikte gelir).
- Organizatör içerik görmez; yalnızca kimin kaç girdisinin eksik olduğunu görür.
- Kural sorguda uygulanır: `visibleOwnerIds` görebileceğiniz kişileri döndürür ve veritabanından yalnızca onların girdileri okunur.
