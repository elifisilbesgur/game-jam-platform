// Piksel imleç, döndürülebilir karakter, giriş kartındaki karakter ve ödül kupası.

import { expect, test, type Page } from "@playwright/test";
import { collectErrors, EVENTS } from "./helpers";

/** Canvas'ın o anki görüntüsü; hareketin olup olmadığı iki görüntü karşılaştırılarak anlaşılır. */
const picture = (page: Page, selector: string) => page.locator(selector).first().evaluate((c) => (c as HTMLCanvasElement).toDataURL());

/** Çizim başlayıp durağan hâle gelene kadar bekler. */
async function atRest(page: Page, selector: string) {
  let previous = "";
  await expect
    .poll(
      async () => {
        const now = await picture(page, selector);
        const same = now === previous && now.length > 2000;
        previous = now;
        return same;
      },
      { intervals: [250], timeout: 15_000 },
    )
    .toBe(true);
}

const cursorOf = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).cursor);

test("imleç odaya göre değişir, iz bırakır ve fare durunca iz silinir", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/pixel-cursor/);
  await expect(page.locator("a.zone")).toHaveCount(7);
  const cursors = await Promise.all(["arcade", "gallery", "jury", "archive", "desks"].map((z) => cursorOf(page, `a.zone[data-zone="${z}"]`)));
  for (const c of cursors) expect(c).toContain("data:image/png");
  expect(new Set(cursors).size).toBe(5);

  await page.mouse.move(200, 200);
  await page.mouse.move(600, 260, { steps: 10 });
  await expect(page.locator("canvas[data-trail]")).toHaveCount(1);
  await expect(page.locator("canvas[data-trail]")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("hareketi azalt tercihinde iz yoktur, karakter kendiliğinden dönmez ama döndürülebilir", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/pixel-cursor/);
  await page.mouse.move(200, 200);
  await page.mouse.move(600, 260, { steps: 10 });
  await expect(page.locator("canvas[data-trail]")).toHaveCount(0);

  const slider = page.getByRole("slider", { name: /karakterini döndür/ });
  await slider.scrollIntoViewIfNeeded();
  await atRest(page, "canvas[role=slider]");
  const before = await picture(page, "canvas[role=slider]");
  await slider.press("ArrowRight");
  await expect.poll(() => picture(page, "canvas[role=slider]")).not.toBe(before);
});

test("karakter fareyle döner; seçilen kategori başvuru bağlantısına yazılır", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  const slider = page.getByRole("slider", { name: "Programcı karakterini döndür" });
  await slider.scrollIntoViewIfNeeded();
  await expect.poll(async () => (await picture(page, "canvas[role=slider]")).length).toBeGreaterThan(5000);
  const start = Number(await slider.getAttribute("aria-valuenow"));
  const box = (await slider.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => Number(await slider.getAttribute("aria-valuenow"))).not.toBe(start);

  await expect(page.getByRole("link", { name: "Programcı olarak başvur" })).toHaveAttribute("href", /kategori=PROGRAMMER$/);
  await page.getByRole("button", { name: "Tasarımcı" }).click();
  await expect(page.getByRole("button", { name: "Tasarımcı" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("link", { name: "Tasarımcı olarak başvur" })).toHaveAttribute("href", /kategori=DESIGNER$/);
  expect(errors).toEqual([]);
});

test("giriş kartındaki karakter şifre alanında gözlerini kapatır ve forma engel olmaz", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/giris");
  await atRest(page, "canvas[data-buddy]");
  const open = await picture(page, "canvas[data-buddy]");
  await page.locator('input[name="password"]').focus();
  await expect.poll(() => picture(page, "canvas[data-buddy]")).not.toBe(open);
  await atRest(page, "canvas[data-buddy]");
  const closed = await picture(page, "canvas[data-buddy]");
  await page.locator('input[name="email"]').focus();
  await expect.poll(() => picture(page, "canvas[data-buddy]")).not.toBe(closed);
  expect(errors).toEqual([]);
});

test("ödül kartında kupa döner ve durur", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(`/etkinlik/${EVENTS.archived}/sonuclar`);
  await expect(page.locator("canvas[data-trophy]").first()).toBeVisible();
  await atRest(page, "canvas[data-trophy]");
  expect(errors).toEqual([]);
});
