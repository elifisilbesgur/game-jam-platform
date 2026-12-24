// E-posta gönderimi için ortak arayüz. Servisler doğrudan SMTP kütüphanesine
// bağlanmaz; testlerde gönderilen e-postaları toplayan sahte bir mailer verilir.

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

/** `.local` gerçek bir posta adresi olamaz; örnek verideki demo hesaplar bunu kullanır. */
export function isUndeliverable(address: string): boolean {
  return address.trim().toLowerCase().endsWith(".local");
}

/** E-posta gövdesine yazılan kullanıcı verisinin HTML olarak yorumlanmasını engeller. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
