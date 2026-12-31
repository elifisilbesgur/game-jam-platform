// Vercel derlemesi (vercel.json): bekleyen migrasyonları uygular, istenirse örnek veriyi yükler, siteyi derler.
// ORNEK_VERI=1 ise demo hesaplar ve örnek etkinlikler yüklenir; var olan kayıtlar ikinci kez eklenmez.

import { spawnSync } from "node:child_process";
import { directDatabaseUrl } from "./direct-database-url";

function run(command: string, extra: Record<string, string> = {}) {
  console.log(`> ${command}`);
  const { status } = spawnSync(command, { shell: true, stdio: "inherit", env: { ...process.env, ...extra } });
  if (status !== 0) process.exit(status ?? 1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL tanımlı değil. Vercel'de Settings > Environment Variables bölümüne ekleyin.");
  process.exit(1);
}
const direct = { DATABASE_URL: directDatabaseUrl(url) };

run("prisma migrate deploy", direct);
run("tsx scripts/ornek-arsiv-tamamla.ts", direct);
if (process.env.ORNEK_VERI === "1") {
  if ((process.env.DEMO_PASSWORD ?? "").length < 12) {
    console.error("ORNEK_VERI=1 için DEMO_PASSWORD de verilmeli (en az 12 karakter).");
    process.exit(1);
  }
  run("npm run db:seed", direct);
}
run("next build");
