import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

// Geliştirme sırasında Next.js dosyaları yeniden yükler; her seferinde
// yeni bağlantı açılmasın diye istemci global değişkende saklanır.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  // Vercel'de sunucu istekler arasında dondurulur; boştaki bağlantılar önce kapatılır. Başka yerde etkisizdir.
  attachDatabasePool(pool);
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
