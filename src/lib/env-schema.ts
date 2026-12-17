import { z } from "zod";

// Uygulamanın ihtiyaç duyduğu tüm ortam değişkenleri ve kuralları.
// Yeni bir değişken eklendiğinde hem burası hem .env.example güncellenir.
export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.url(),
  DATABASE_URL: z.string().min(1),
  S3_ENDPOINT: z.url(),
  S3_REGION: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_BUCKET_PUBLIC: z.string().min(1),
  S3_BUCKET_PRIVATE: z.string().min(1),
  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.coerce.number().int().positive(),
  /** Canlı ortamdaki SMTP sunucusu kimlik doğrulaması ister; yerelde Mailpit istemez. */
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().min(1),
  GITHUB_TOKEN: z.string().optional(),
  /** Zamanlanmış işleri (e-posta kuyruğu, süresi dolan davetler) tetikleyen gizli anahtar. */
  CRON_SECRET: z.string().optional(),
  /** QR yoklama token'larını imzalayan gizli anahtar; canlıda en az 32 karakter olmalı. */
  QR_SECRET: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Ortam değişkenleri geçersiz:\n${problems}`);
  }
  return result.data;
}
