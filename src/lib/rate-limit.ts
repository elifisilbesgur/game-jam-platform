// Veritabanı tabanlı basit hız sınırı. Birden fazla sunucu çalışsa da aynı sayaç kullanılır.

import { prisma } from "@/lib/db";
import { RateLimitError } from "@/lib/errors";

/** Pencere içinde `limit` denemeden fazlası varsa RateLimitError fırlatır; yoksa denemeyi kaydeder. */
export async function consumeRateLimit(key: string, options: { limit: number; windowMs: number }): Promise<void> {
  const since = new Date(Date.now() - options.windowMs);
  const recent = await prisma.rateLimitHit.count({ where: { key, createdAt: { gte: since } } });
  if (recent >= options.limit) throw new RateLimitError();
  await prisma.rateLimitHit.create({ data: { key } });
}
