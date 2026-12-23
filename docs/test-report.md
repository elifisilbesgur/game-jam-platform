# Test raporu

Bu dosya `npm run test:report` ile otomatik üretilir; elle düzenlenmez. Testler her çalıştırmada temiz bir test
veritabanı üzerinde aynı sonucu verecek şekilde yazılmıştır (tekrarlanabilir rapor).

- Tarih: 23.12.2026 21:47:45
- Commit: `e938a94` (duzeltme/odev-eksikleri)
- Ortam: Node v22.24.0, 4 çekirdek, 16 GB bellek (linux); uygulama ve veritabanı aynı makinede
- Sonuç: **tüm testler geçti**

## Katmanlara göre özet

| Katman | Test | Geçti | Başarısız | Atlandı | Süre |
|---|---:|---:|---:|---:|---:|
| Birim | 379 | 379 | 0 | 0 | 0.9 sn |
| Entegrasyon | 63 | 63 | 0 | 0 | 18.1 sn |
| Performans (servis) | 2 | 2 | 0 | 0 | 2.3 sn |
| Uçtan uca | 33 | 33 | 0 | 0 | 98.7 sn |

## Kritik kabul testleri (KT-01 … KT-24)

| No | Beklenen davranış | Durum | Test |
|---|---|---|---|
| KT-01 | Mükerrer başvuru engellenir | ✅ geçti | entegrasyon: `kt-01-04-basvuru-kabul.test.ts` |
| KT-02 | Son kontenjan için iki eş zamanlı kabul kotayı aşmaz | ✅ geçti | entegrasyon: `kt-01-04-basvuru-kabul.test.ts` |
| KT-03 | Önceki ret tanınır | ✅ geçti | entegrasyon: `kt-01-04-basvuru-kabul.test.ts` |
| KT-04 | E-posta hatasında kabul kaydı korunur ve tekrar gönderilir | ✅ geçti | entegrasyon: `kt-01-04-basvuru-kabul.test.ts` |
| KT-05 | Geçici kimlik bilgisi yeniden kullanılamaz | ✅ geçti | entegrasyon: `kt-05-09-erisim-yoklama.test.ts`<br>uçtan uca: `giris.spec.ts` |
| KT-06 | Başkasının transkriptine erişim engellenir | ✅ geçti | entegrasyon: `kt-05-09-erisim-yoklama.test.ts`<br>uçtan uca: `yetki.spec.ts` |
| KT-07 | Yetkisiz etkinliğe erişim engellenir | ✅ geçti | entegrasyon: `kt-05-09-erisim-yoklama.test.ts`<br>uçtan uca: `yetki.spec.ts` |
| KT-08 | Süresi dolmuş QR reddedilir | ✅ geçti | entegrasyon: `kt-05-09-erisim-yoklama.test.ts` |
| KT-09 | Mükerrer yoklama reddedilir | ✅ geçti | entegrasyon: `kt-05-09-erisim-yoklama.test.ts` |
| KT-10 | Yetersiz tasarımcıda tutarsız takım üretilmez | ✅ geçti | entegrasyon: `kt-10-13-takim-jam.test.ts` |
| KT-11 | Yarışma teması erken okunamaz | ✅ geçti | entegrasyon: `kt-10-13-takim-jam.test.ts` |
| KT-12 | Ayrılan üyenin yetkileri güncellenir | ✅ geçti | entegrasyon: `kt-10-13-takim-jam.test.ts` |
| KT-13 | Süre sonrası teslim engellenir | ✅ geçti | entegrasyon: `kt-10-13-takim-jam.test.ts` |
| KT-14 | Başka jürinin puanı değiştirilemez | ✅ geçti | entegrasyon: `kt-14-18-juri-hakedis.test.ts` |
| KT-15 | Hatalı ağırlıklar reddedilir | ✅ geçti | entegrasyon: `kt-14-18-juri-hakedis.test.ts` |
| KT-16 | Onaylı hakediş korunur | ✅ geçti | entegrasyon: `kt-14-18-juri-hakedis.test.ts` |
| KT-17 | Süre düzeltmesi denetlenir | ✅ geçti | entegrasyon: `kt-14-18-juri-hakedis.test.ts` |
| KT-18 | Başka kişinin ücreti okunamaz | ✅ geçti | entegrasyon: `kt-14-18-juri-hakedis.test.ts`<br>uçtan uca: `yetki.spec.ts` |
| KT-19 | Zararlı/izinsiz dosya reddedilir | ✅ geçti | entegrasyon: `kt-19-24-dosya-tema-belge-oy.test.ts` |
| KT-20 | Yeni görsel tema eskiyi etkilemez | ✅ geçti | entegrasyon: `kt-19-24-dosya-tema-belge-oy.test.ts` |
| KT-21 | GitHub kesintisinde sistem çalışır | ✅ geçti | entegrasyon: `kt-19-24-dosya-tema-belge-oy.test.ts` |
| KT-22 | İptal edilen belge geçersizdir | ✅ geçti | entegrasyon: `kt-19-24-dosya-tema-belge-oy.test.ts` |
| KT-23 | HTML5 oyun izoledir | ✅ geçti | entegrasyon: `kt-19-24-dosya-tema-belge-oy.test.ts` |
| KT-24 | Eş zamanlı oylar tutarlı kalır | ✅ geçti | entegrasyon: `kt-19-24-dosya-tema-belge-oy.test.ts` |

## Performans

Servis katmanında eş zamanlı işlemler (gerçek PostgreSQL, tek işlem süreleri):

| Senaryo | İşlem | Toplam süre | İşlem/sn | p50 | p95 | En uzun | Eşik (p95) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Aynı anda başvuru | 40 | 770 ms | 52 | 641 ms | 735 ms | 736 ms | 2500 ms |
| Aynı anda sürüm yükleme (10 takım) | 50 | 394 ms | 127 | 287 ms | 390 ms | 392 ms | 1500 ms |

HTTP yük testi: 10 eş zamanlı kullanıcı, 20.5 sn, 294 istek, 14.4 istek/sn, hata oranı %0.00 (http://localhost:3000).

| Sayfa | İstek | Hata | p50 | p95 | p99 |
|---|---:|---:|---:|---:|---:|
| Stüdyo (ana sayfa) (`/`) | 37 | 0 | 1098 ms | 1343 ms | 1454 ms |
| Etkinlik sayfası (`/etkinlik/jam-2026-guz`) | 38 | 0 | 675 ms | 1008 ms | 1027 ms |
| Eğitim programı (`/etkinlik/jam-2026-guz/program`) | 38 | 0 | 656 ms | 942 ms | 1024 ms |
| Galeri (`/etkinlik/jam-2026-guz/galeri`) | 37 | 0 | 616 ms | 867 ms | 980 ms |
| Arşiv (`/arsiv`) | 38 | 0 | 893 ms | 1187 ms | 1192 ms |
| Arşiv detayı (`/arsiv/jam-2025`) | 36 | 0 | 774 ms | 1021 ms | 1162 ms |
| Giriş (`/giris`) | 35 | 0 | 539 ms | 937 ms | 1098 ms |
| Sağlık kontrolü (`/api/health`) | 35 | 0 | 124 ms | 359 ms | 555 ms |

Eşikler sağlandı (p95 ≤ 1500 ms, hata ≤ %1).

## Nasıl tekrar üretilir

```bash
# Test veritabanı (geliştirme verisinden ayrı) ve uygulama verisi
export TEST_DATABASE_URL=postgresql://gamejam:gamejam_dev@localhost:5432/gamejam_test
DATABASE_URL=$TEST_DATABASE_URL npx prisma migrate deploy
npx vitest run --reporter=default --reporter=json --outputFile=reports/vitest.json
npm run build && npm run test:e2e          # örnek veriyle (npm run db:seed) çalışan sunucuya karşı
npm run test:perf                           # sunucu açıkken
npm run test:report
```
