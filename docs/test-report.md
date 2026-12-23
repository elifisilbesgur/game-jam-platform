# Test raporu

Bu dosya `npm run test:report` ile otomatik üretilir; elle düzenlenmez. Testler her çalıştırmada temiz bir test
veritabanı üzerinde aynı sonucu verecek şekilde yazılmıştır (tekrarlanabilir rapor).

- Tarih: 23.12.2026 23:19:50
- Commit: `f453504` (ozellik/kabulde-hesap)
- Ortam: Node v22.24.0, 4 çekirdek, 16 GB bellek (linux); uygulama ve veritabanı aynı makinede
- Sonuç: **tüm testler geçti**

## Katmanlara göre özet

| Katman | Test | Geçti | Başarısız | Atlandı | Süre |
|---|---:|---:|---:|---:|---:|
| Birim | 383 | 383 | 0 | 0 | 0.6 sn |
| Entegrasyon | 71 | 71 | 0 | 0 | 13.8 sn |
| Performans (servis) | 2 | 2 | 0 | 0 | 1.4 sn |
| Uçtan uca | 34 | 34 | 0 | 0 | 107.4 sn |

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
| Aynı anda başvuru | 40 | 486 ms | 82.3 | 415 ms | 468 ms | 470 ms | 2500 ms |
| Aynı anda sürüm yükleme (10 takım) | 50 | 245 ms | 204.3 | 157 ms | 218 ms | 244 ms | 1500 ms |

HTTP yük testi: 10 eş zamanlı kullanıcı, 20.2 sn, 275 istek, 13.6 istek/sn, hata oranı %0.00 (http://localhost:3000).

| Sayfa | İstek | Hata | p50 | p95 | p99 |
|---|---:|---:|---:|---:|---:|
| Stüdyo (ana sayfa) (`/`) | 35 | 0 | 1145 ms | 1463 ms | 1620 ms |
| Etkinlik sayfası (`/etkinlik/jam-2026-guz`) | 36 | 0 | 772 ms | 995 ms | 1138 ms |
| Eğitim programı (`/etkinlik/jam-2026-guz/program`) | 36 | 0 | 719 ms | 993 ms | 1010 ms |
| Galeri (`/etkinlik/jam-2026-guz/galeri`) | 34 | 0 | 665 ms | 836 ms | 1027 ms |
| Arşiv (`/arsiv`) | 35 | 0 | 980 ms | 1273 ms | 1277 ms |
| Arşiv detayı (`/arsiv/jam-2025`) | 33 | 0 | 783 ms | 1081 ms | 1114 ms |
| Giriş (`/giris`) | 33 | 0 | 597 ms | 786 ms | 1149 ms |
| Sağlık kontrolü (`/api/health`) | 33 | 0 | 121 ms | 638 ms | 656 ms |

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
