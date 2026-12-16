// Zamanlanmış işleri elle çalıştırır (yerelde deneme için):  npm run jobs:run
import "dotenv/config";
import { sendQueuedEmails } from "../src/lib/mail/queue";
import { smtpMailer } from "../src/lib/mail/smtp";

sendQueuedEmails(smtpMailer, { limit: 100 })
  .then((result) => {
    console.log("E-posta kuyruğu:", result);
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
