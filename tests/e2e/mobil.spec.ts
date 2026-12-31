// Telefon görünümü: menü, oda kartları, taşma.

import { expect, test } from "@playwright/test";
import { ACCOUNTS, expectAccessible, login, noHorizontalOverflow } from "./helpers";

test("menü açılır, yedi odayı içerir ve Esc ile kapanır", async ({ page }) => {
  await page.goto("/");
  await noHorizontalOverflow(page);
  const button = page.getByRole("button", { name: "Menüyü aç" });
  await button.click();
  const sheet = page.locator(".menu-sheet");
  await expect(sheet).toHaveAttribute("data-open", "true");
  await expect(sheet.getByRole("link", { name: "Arşiv", exact: true })).toBeVisible();
  await expect(sheet.locator("section").first().getByRole("listitem")).toHaveCount(7);
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveAttribute("data-open", "false");
});

test("oda kartına dokununca ilgili sayfa açılır", async ({ page }) => {
  await page.goto("/");
  await page.locator('a[data-room="arcade"]:visible').tap();
  await page.waitForURL("**/oyunlar");
  await expect(page.locator("h1:visible").first()).toBeVisible();
});

test("oyun telefonda ekrana sığar ve dokunmayla başlar", async ({ page }) => {
  for (const slug of ["ates-bocegi-nobeti", "fener-bekcisi"]) {
    await page.goto(`/oyunlar/${slug}`);
    const canvas = page.frameLocator("iframe").first().locator("canvas#oyun");
    await expect(canvas).toBeVisible();
    const size = await canvas.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { right: r.right, bottom: r.bottom, ratio: r.width / r.height, w: innerWidth, h: innerHeight };
    });
    expect(size.right).toBeLessThanOrEqual(size.w + 1);
    expect(size.bottom).toBeLessThanOrEqual(size.h + 1);
    expect(size.ratio).toBeCloseTo(640 / 360, 1);
    const before = await canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL());
    await canvas.tap();
    await expect.poll(() => canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL())).not.toBe(before);
  }
});

test("giriş yapmış kullanıcıda başlık taşmaz; form sayfaları erişilebilir", async ({ page }) => {
  await login(page, ACCOUNTS.participant);
  for (const path of ["/", "/panel", "/panel/profil"]) {
    await page.goto(path);
    await noHorizontalOverflow(page);
  }
  await page.goto("/panel/profil");
  await expectAccessible(page);
});

test("telefonda imleç efekti yüklenmez; karakter bölümü ekrana sığar", async ({ page }) => {
  await page.goto("/");
  const slider = page.getByRole("slider", { name: /karakterini döndür/ });
  await slider.scrollIntoViewIfNeeded();
  await expect(slider).toBeVisible();
  await expect(page.locator("html")).not.toHaveClass(/pixel-cursor/);
  await noHorizontalOverflow(page);
  await page.goto("/giris");
  await expect(page.locator("canvas[data-buddy]")).toBeHidden();
});
