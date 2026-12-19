// Entegrasyon testleri ayrı bir test veritabanında çalışır. Uygulama kodu DATABASE_URL okuduğu için
// Prisma istemcisi oluşturulmadan önce test veritabanına yönlendirilir.
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
