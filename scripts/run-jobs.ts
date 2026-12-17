// Zamanlanmış işleri elle çalıştırır (yerelde deneme için):  npm run jobs:run
import "dotenv/config";
import { appUrl } from "../src/lib/app-url";
import { sendQueuedEmails } from "../src/lib/mail/queue";
import { smtpMailer } from "../src/lib/mail/smtp";
import { expireInvitations } from "../src/modules/applications/selection-service";
import { notifyRevealedThemes } from "../src/modules/jam/service";

async function main() {
  console.log("Süresi dolan davetler:", await expireInvitations(appUrl()));
  console.log("Tema bildirimi gönderilen kişi:", await notifyRevealedThemes(appUrl()));
  console.log("E-posta kuyruğu:", await sendQueuedEmails(smtpMailer, { limit: 100 }));
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
