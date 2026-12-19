# Testler

| Komut | Ne çalışır |
| --- | --- |
| `npm run test` | Bütün testler (birim + entegrasyon) |
| `npm run test:unit` | Yalnızca birim testleri (`tests/unit`): saf iş kuralları, veritabanı gerekmez |
| `npm run test:integration` | Yalnızca entegrasyon testleri (`tests/integration`): gerçek PostgreSQL üzerinde servisler |

## Entegrasyon testleri

Entegrasyon testleri uygulamanın servis katmanını (ör. profil güncelleme, hesap pasifleştirme, giriş,
sayfalı listeleme) gerçek bir PostgreSQL veritabanında çalıştırır. Geliştirme verisine dokunmamak için
**ayrı bir test veritabanı** kullanılır ve adresi `TEST_DATABASE_URL` ile verilir. Bu değişken yoksa
entegrasyon testleri "atlandı" (skipped) olarak raporlanır.

Yerelde bir kez kurulum:

```bash
docker compose exec postgres createdb -U gamejam gamejam_test
DATABASE_URL=postgresql://gamejam:gamejam_dev@localhost:5432/gamejam_test npx prisma migrate deploy
```

Çalıştırma:

```bash
TEST_DATABASE_URL=postgresql://gamejam:gamejam_dev@localhost:5432/gamejam_test npm run test:integration
```

Her test kendi kayıtlarını benzersiz adlarla oluşturur ve sonunda siler (`tests/integration/helpers.ts`);
dosyalar aynı veritabanını paylaştığı için sırayla çalışır. CI'da (`.github/workflows/ci.yml`) test
veritabanı `prisma migrate deploy` ile kurulur ve entegrasyon testleri her gönderimde çalışır.
