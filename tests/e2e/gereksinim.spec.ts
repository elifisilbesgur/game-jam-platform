// Ödev gereksinimleri: hesap açma, formda yazılanların korunması, işlem kayıtları, panelden ayarlar, tarayıcıda oyun.

import { expect, test } from "@playwright/test";
import { ACCOUNTS, collectErrors, EVENTS, expectAccessible, login } from "./helpers";

/** Örnek veride başvurusu değerlendirme bekleyen aday. */
const CANDIDATE = "aday1@ogr.gamejam.local";
const manage = `/yonetim/etkinlikler/${EVENTS.jam}`;

test("yönetici dışarıdan jüri için hesap açar; hatada yazılanlar kalır", async ({ page }) => {
  await login(page, ACCOUNTS.admin);
  await page.goto("/yonetim/kullanicilar");
  const email = `juri-${Date.now()}@disaridan.example`;
  await page.getByLabel("Ad soyad").fill("Dış Jüri");
  await page.getByLabel("E-posta").fill("gecersiz");
  await page.getByRole("button", { name: /Hesabı aç/ }).click();
  await expect(page.getByText("Geçerli bir e-posta adresi girin.")).toBeVisible();
  await expect(page.getByLabel("Ad soyad")).toHaveValue("Dış Jüri");
  await expect(page.getByLabel("E-posta")).toHaveValue("gecersiz");
  await page.getByLabel("E-posta").fill(email);
  await page.getByRole("button", { name: /Hesabı aç/ }).click();
  await expect(page.getByText(/Hesap açıldı/)).toBeVisible();
  await expect(page.getByLabel("Ad soyad")).toHaveValue("");
  await expect(page.locator("li", { hasText: email })).toContainText("Etkinleştirme bekliyor");
  await expectAccessible(page);
});

test("başvuru formu doğrulama hatasında alanları silmez", async ({ page }) => {
  await login(page, CANDIDATE);
  await page.goto(`/etkinlik/${EVENTS.camp}/basvuru`);
  await page.getByLabel("Telefon").fill("12");
  await page.getByLabel("Önceki deneyim").fill("İki küçük oyun yaptım.");
  await page.getByLabel("Sınıf").selectOption("4");
  await page.locator('input[name="transcript"]').setInputFiles({ name: "yeni.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") });
  await page.getByRole("button", { name: /Başvurumu güncelle/ }).click();
  await expect(page.getByText(/Geçerli bir telefon/)).toBeVisible();
  await expect(page.getByLabel("Telefon")).toHaveValue("12");
  await expect(page.getByLabel("Önceki deneyim")).toHaveValue("İki küçük oyun yaptım.");
  await expect(page.getByLabel("Sınıf")).toHaveValue("4");
  expect(await page.locator('input[name="transcript"]').evaluate((el: HTMLInputElement) => el.files?.[0]?.name)).toBe("yeni.pdf");
});

test("başvuruyu geri çekmek için onay kutusu gerekir", async ({ page }) => {
  await login(page, CANDIDATE);
  await page.goto(`/etkinlik/${EVENTS.camp}/basvuru`);
  await page.locator("summary", { hasText: "Başvurumu geri çek" }).click();
  await page.getByRole("button", { name: "Başvurumu geri çek" }).click();
  await expect(page.getByText("Devam etmek için kutuyu işaretleyin.")).toBeVisible();
});

test("işlem kayıtları konuya göre süzülür; yönetim sayfaları erişilebilir", async ({ page }) => {
  await login(page, ACCOUNTS.organizer);
  const errors = collectErrors(page);
  await page.goto(`${manage}/kayitlar`);
  await page.getByLabel("Konu").selectOption("basvuru");
  await page.getByRole("button", { name: "Listele" }).click();
  await expect(page).toHaveURL(/konu=basvuru/);
  for (const tab of ["kayitlar", "puanlama", "basvuru-formu", "istatistik", "duyurular"]) {
    await page.goto(`${manage}/${tab}`);
    await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
    await expectAccessible(page);
  }
  expect(errors).toEqual([]);
  await page.goto("/yonetim/kayitlar");
  await expect(page.getByText(/yetkiniz yok/i)).toBeVisible();
});

test("ziyaretçi yayındaki oyunu tarayıcıda açar", async ({ page }) => {
  await page.goto("/oyunlar/ates-bocegi-nobeti");
  const frame = page.frameLocator("iframe").first();
  await expect(frame.locator("canvas#oyun")).toBeVisible();
});
