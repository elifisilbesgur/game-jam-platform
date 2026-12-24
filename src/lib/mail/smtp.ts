// SMTP ile e-posta gönderimi. Yerelde Mailpit'e (http://localhost:8025) gider;
// canlı ortamda SMTP_USER / SMTP_PASS ile gerçek bir sunucu kullanılır.

import nodemailer from "nodemailer";
import { env } from "@/lib/env";
import { isUndeliverable, type Mailer } from "./mailer";

const transport = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS ?? "" } : undefined,
});

export const smtpMailer: Mailer = {
  async send(message) {
    // Gerçek sunucuda (kimlik doğrulamalı) demo hesaplara e-posta gönderilmez: her biri hata olarak geri
    // döner ve gönderen adresin güvenilirliğini düşürür. Yerelde Mailpit hepsini alır.
    if (env.SMTP_USER && isUndeliverable(message.to)) {
      console.info(`Demo adresine e-posta gönderilmedi: ${message.subject}`);
      return;
    }
    await transport.sendMail({ from: env.MAIL_FROM, ...message });
  },
};
