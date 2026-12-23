// Hesapsız başvurudan kabulde açılan hesaba kadar bütün yol. E-postalar kuyruk tablosundan okunur.

import { randomInt } from "node:crypto";
import { expect, test } from "@playwright/test";
import { Client } from "pg";
import { ACCOUNTS, EVENTS, expectAccessible, login } from "./helpers";

async function mailText(to: string, kind: string): Promise<string> {
  const client = new Client({ connectionString: process.env.DATABASE_URL ?? "postgresql://gamejam:gamejam_dev@localhost:5432/gamejam" });
  await client.connect();
  try {
    const { rows } = await client.query('SELECT "text" FROM "EmailMessage" WHERE "to" = $1 AND "kind" = $2 ORDER BY "createdAt" DESC LIMIT 1', [to, kind]);
    return rows[0].text;
  } finally {
    await client.end();
  }
}
const pathIn = (text: string) => {
  const url = new URL(/https?:\/\/\S+/.exec(text)![0]);
  return url.pathname + url.search;
};

test("öğrenci hesapsız başvurur; kabul edilince hesabı açılır ve katılımını onaylar", async ({ browser, page }) => {
  test.setTimeout(120_000);
  const n = randomInt(100_000, 999_999);
  const email = `hesapsiz${n}@ogr.gamejam.local`;
  const password = "Hesapsiz-2027";

  await page.goto(`/etkinlik/${EVENTS.camp}/basvuru`);
  await expect(page.getByText("Başvurmak için hesap gerekmez.")).toBeVisible();
  await page.getByLabel("Öğrenci e-postası").fill("biri@gmail.com");
  await page.getByRole("button", { name: "Kod gönder" }).click();
  await expect(page.getByText(/Öğrenci e-postanızı yazın/)).toBeVisible();
  await page.getByLabel("Öğrenci e-postası").fill(email);
  await page.getByRole("button", { name: "Kod gönder" }).click();
  await expect(page.getByText(/Kod e-postanıza gönderildi/)).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Kodu yeniden gönder" }).click();
  await expect(page.getByRole("button", { name: "Kodu yeniden gönder" })).toBeEnabled();
  const code = /\b\d{6}\b/.exec(await mailText(email, "application.code"))![0];
  await page.getByLabel("Doğrulama kodu").fill(code === "000000" ? "111111" : "000000");
  await page.getByRole("button", { name: "Devam et" }).click();
  await expect(page.getByText(/Kod hatalı/).first()).toBeVisible();
  await page.getByLabel("Doğrulama kodu").fill(code);
  await page.getByRole("button", { name: "Devam et" }).click();

  await page.getByLabel("Ad soyad").fill("Hesapsız Aday");
  await page.getByLabel("Öğrenci numarası").fill(`2027${n}`);
  await page.getByLabel("Telefon").fill("0532 111 22 33");
  await page.getByLabel("Fakülte / bölüm").selectOption({ index: 1 });
  await page.getByLabel("Sınıf").selectOption("2");
  await page.getByLabel("Genel not ortalaması").fill("3,40");
  await page.getByLabel("Kategori").selectOption("DESIGNER");
  await page.locator('input[name="transcript"]').setInputFiles({ name: "transkript.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") });
  await page.getByLabel(/dizüstü bilgisayarınızı/).selectOption({ index: 1 });
  await page.getByRole("button", { name: "Başvuruyu gönder" }).click();
  await expect(page.getByText(/Başvurunuz alındı/)).toBeVisible();
  await page.getByRole("button", { name: "Bu sayfadan çık" }).click();
  await expect(page.getByLabel("Öğrenci e-postası")).toBeVisible();

  // E-postadaki bağlantı başvuruyu yeniden açar.
  await page.goto(pathIn(await mailText(email, "application.received")));
  await page.getByRole("button", { name: "Başvurumu aç" }).click();
  await expect(page.getByText("Değerlendiriliyor")).toBeVisible();
  await expect(page.getByRole("button", { name: "Başvurumu güncelle" })).toBeVisible();

  const organizer = await (await browser.newContext()).newPage();
  await login(organizer, ACCOUNTS.organizer);
  await organizer.goto(`/yonetim/etkinlikler/${EVENTS.camp}/basvurular?q=2027${n}`);
  await organizer.getByRole("link", { name: "Hesapsız Aday" }).click();
  await organizer.getByLabel("Karar", { exact: true }).selectOption("ACCEPT");
  await organizer.getByLabel("Gerekçe").last().fill("Tarayıcı testi: elle kabul gerekçesi");
  await organizer.getByRole("button", { name: "Kararı uygula" }).click();
  await expect(organizer.getByText(/Kabul edildi/).first()).toBeVisible();
  await organizer.context().close();

  await page.goto(pathIn(await mailText(email, "account.activation")));
  await page.getByLabel("Şifre", { exact: true }).fill(password);
  await page.getByLabel("Şifre (tekrar)").fill(password);
  await page.getByRole("button", { name: "Hesabımı etkinleştir" }).click();
  await expect(page.getByRole("link", { name: /Giriş sayfasına git/ })).toBeVisible();
  await page.goto(pathIn(await mailText(email, "application.accepted")));
  await page.getByRole("button", { name: "Katılıyorum" }).click();
  await expect(page.getByText(/Katılımınız onaylandı/)).toBeVisible();
  await login(page, email, password);
  await expect(page.getByText("Katılım onaylandı")).toBeVisible();
});
