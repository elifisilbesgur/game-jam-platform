// Zamanlanmış işler. Canlı ortamda bir zamanlayıcı (ör. her 5 dakikada) bu adrese istek atar:
//   Authorization: Bearer <CRON_SECRET>
// - E-posta kuyruğundaki bekleyen ve başarısız e-postaları gönderir.
// - Onay süresi dolan davetleri EXPIRED yapar ve yerine sıradaki yedeği çağırır.

import { NextResponse } from "next/server";
import { appUrl } from "@/lib/app-url";
import { sendQueuedEmails } from "@/lib/mail/queue";
import { smtpMailer } from "@/lib/mail/smtp";
import { expireInvitations } from "@/modules/applications/selection-service";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: { code: "DISABLED", message: "CRON_SECRET tanımlı değil." } }, { status: 503 });
  }
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Yetkisiz." } }, { status: 401 });
  }
  const invitations = await expireInvitations(appUrl());
  const emails = await sendQueuedEmails(smtpMailer, { limit: 100 });
  return NextResponse.json({ invitations, emails });
}
