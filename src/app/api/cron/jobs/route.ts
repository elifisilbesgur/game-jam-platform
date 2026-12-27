// Zamanlanmış işler. Canlı ortamda bir zamanlayıcı (ör. her 5 dakikada) bu adrese istek atar:
//   Authorization: Bearer <CRON_SECRET>
// ya da GitHub'daki "Zamanlanmış işler" akışının imzalı kimliği (lib/auth/github-actions.ts).
// - Süresi geçmiş hız sınırı sayaçlarını temizler.
// - Saklama süresi dolan kişisel veriyi siler (transkript, iletişim, eski e-postalar; docs/data-retention.md).
// - E-posta kuyruğundaki bekleyen ve başarısız e-postaları gönderir.
// - Onay süresi dolan davetleri EXPIRED yapar ve yerine sıradaki yedeği çağırır.
// - Açıklanma zamanı gelen jam temalarını katılımcılara e-postayla bildirir.
// - Yarıda bırakılmış büyük yüklemelerin parçalarını siler.
// - Zamanı gelen duyuruları yayınlar, hatırlatmaları gönderir, sertifika PDF kuyruğunu işler.

import { NextResponse } from "next/server";
import { appUrl } from "@/lib/app-url";
import { isScheduledWorkflowToken } from "@/lib/auth/github-actions";
import { sendQueuedEmails } from "@/lib/mail/queue";
import { pruneRateLimitHits } from "@/lib/rate-limit";
import { smtpMailer } from "@/lib/mail/smtp";
import { purgeStaleParts } from "@/lib/storage/parts";
import { expireInvitations } from "@/modules/applications/selection-service";
import { processCertificateQueue } from "@/modules/certificates/service";
import { processThumbnails } from "@/modules/gallery/jobs";
import { notifyRevealedThemes } from "@/modules/jam/service";
import { sendReminders } from "@/modules/notify/reminders";
import { publishDueAnnouncements } from "@/modules/notify/service";
import { purgeExpiredData } from "@/modules/retention/service";

async function isAuthorized(request: Request): Promise<boolean> {
  const token = /^Bearer (.+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) return false;
  const secret = process.env.CRON_SECRET;
  if (secret && token === secret) return true;
  return isScheduledWorkflowToken(token, appUrl());
}

export async function POST(request: Request) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Yetkisiz." } }, { status: 401 });
  }
  const invitations = await expireInvitations(appUrl());
  const themeEmails = await notifyRevealedThemes(appUrl());
  const announcements = await publishDueAnnouncements(appUrl());
  const reminders = await sendReminders(appUrl());
  const certificates = await processCertificateQueue(appUrl());
  const thumbnails = await processThumbnails();
  const emails = await sendQueuedEmails(smtpMailer, { limit: 100 });
  const rateLimitPruned = await pruneRateLimitHits();
  const retention = await purgeExpiredData();
  const uploadParts = await purgeStaleParts();
  return NextResponse.json({ rateLimitPruned, retention, uploadParts, invitations, themeEmails, announcements, reminders, certificates, thumbnails, emails });
}

/** Vercel'in zamanlayıcısı aynı anahtarla GET isteği gönderir (vercel.json). */
export const GET = POST;
