// Zamanlanmış işler: e-posta kuyruğundaki bekleyen ve başarısız e-postaları gönderir.
// Canlı ortamda bir zamanlayıcı (ör. her 5 dakikada) bu adrese istek atar:
//   Authorization: Bearer <CRON_SECRET>

import { NextResponse } from "next/server";
import { sendQueuedEmails } from "@/lib/mail/queue";
import { smtpMailer } from "@/lib/mail/smtp";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: { code: "DISABLED", message: "CRON_SECRET tanımlı değil." } }, { status: 503 });
  }
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Yetkisiz." } }, { status: 401 });
  }
  const emails = await sendQueuedEmails(smtpMailer, { limit: 100 });
  return NextResponse.json({ emails });
}
