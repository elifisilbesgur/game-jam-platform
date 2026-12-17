# Takımlar (madde 10)

## Ayarlar

Organizatör **Takımlar** sekmesinden şunları belirler:

- takım sayısı,
- takım başına en az programcı ve tasarımcı sayısı,
- bir takımdaki en fazla kişi.

## Kimler dağıtılır?

Katılımını onaylamış (başvurusu `CONFIRMED`) ve devam koşulunu sağlayan katılımcılar. Dağıtıma girmeyenler sayfada nedeniyle listelenir (ör. "Devam %33, eşiğin altında").

## Algoritma

1. Uygun katılımcılar kategoriye göre (programcı, tasarımcı) ayrılır.
2. Her grup Fisher–Yates ile karıştırılır.
3. Her takıma sırayla istenen sayıda programcı ve tasarımcı verilir.
4. Artan kişiler en az kişisi olan takıma, büyüklük sınırını aşmadan eklenir.

**Ön kontrol (kabul testi 10):** Programcı ya da tasarımcı sayısı kurala yetmiyorsa, ya da herkes büyüklük sınırına sığmıyorsa hiç takım üretilmez. Organizatöre ne kadar eksik olduğunu söyleyen açık bir hata gösterilir (ör. "3 takım için 3 tasarımcı gerekiyor, uygun tasarımcı sayısı 2.").

## Önizleme ve onay

- **Önizleme oluştur** bir deneme üretir ve `TeamGenerationRun` olarak saklar. Takımlar henüz kurulmaz.
- **Yeniden oluştur** yeni bir deneme üretir.
- **Bu önizlemeyi onayla** takımları kurar; diğer önizlemeler "kullanılmadı" olur. Onay koşullu güncellemeyle yapılır, aynı önizleme iki kez uygulanamaz.

## Elle değişiklik

- Üye taşıma, takımdan çıkarma ve takımsız katılımcı ekleme **gerekçe ister**.
- Her değişiklik `TeamChangeLog`'a ve denetim kaydına yazılır.
- Takım doluysa (büyüklük sınırı) taşıma ve ekleme reddedilir.

## Takımdan çıkarma (kabul testi 12)

- Ayrılan katılımcı takımdan çıkarılınca üyelik kaydı silinir.
- Takım alanı her istekte üyeliği veritabanından yeniden okur; önbellek yoktur. Bu yüzden çıkarılan kişi bir sonraki istekte 404 alır. Açık kalan sayfasından gönderdiği form da sunucuda reddedilir.
- Takım arkadaşlarının yaratıcı girdilerini de artık göremez.
- Kural `src/modules/teams/access.ts` içinde (`canAccessTeam`, `canEditTeam`) ve birim testlidir.

## Takım çalışma alanı (`/etkinlik/[slug]/takim/[teamId]`)

- Profil: ad, logo, GitHub deposu (yalnızca `https://github.com/kullanici/depo` biçimi), üye listesi.
- Görev panosu: yapılacak / yapılıyor / bitti; görev yalnızca takım üyesine atanabilir.
- Devlog gönderileri.
- Destek talepleri.
- Takımın yaratıcı girdileri (yalnızca üyeler görür).

Organizatör ve eğitmenler alanı görüntüleyebilir ama değişiklik yalnızca üyelere açıktır.
