// Büyük dosya yükleme: dosya parça parça gider ve sunucuda birleşir, yüzde ekranda izlenir.
// Hiçbir istek Vercel'in 4,5 MB'lık sınırını aşmamalıdır.

import { expect, test } from "@playwright/test";
import { ACCOUNTS, EVENTS, login } from "./helpers";

/** Verilen boyutta, MP4 imzasıyla başlayan dosya (sunucu türü ilk baytlardan tanır). */
function mp4(megabytes: number) {
  const buffer = Buffer.alloc(megabytes * 1024 * 1024);
  buffer.write("ftypisom", 4, "latin1");
  return { name: "kamp.mp4", mimeType: "video/mp4", buffer };
}

test("24 MB'lık video yüklenirken yüzde ilerler ve paylaşım kaydedilir", async ({ page }) => {
  await login(page, ACCOUNTS.participant);
  await page.goto(`/etkinlik/${EVENTS.jam}/galeri`);
  await page.getByText("Fotoğraf ya da video paylaş").click();
  const caption = `Büyük video ${Date.now()}`;
  await page.locator('input[name="file"]').setInputFiles(mp4(24));
  await page.locator('input[name="caption"]').fill(caption);

  const sizes: number[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET") void r.headerValue("content-length").then((n) => sizes.push(Number(n)), () => undefined);
  });

  // Yavaş bağlantı (yaklaşık 8 MB/sn): çubuğun ara değerleri görülebilsin.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: 8 * 1024 * 1024 });

  await page.getByRole("button", { name: "Paylaş", exact: true }).click();
  const bar = page.getByRole("progressbar", { name: "Dosya yükleniyor" });
  await expect(bar).toBeVisible();
  const value = async () => Number(await bar.getAttribute("value"));
  await expect.poll(value, { intervals: [50] }).toBeGreaterThan(5);
  const first = await value();
  expect(first).toBeLessThan(100);
  await expect.poll(value, { intervals: [50] }).toBeGreaterThan(first);

  await expect(page.getByText("Paylaşıldı.")).toBeVisible({ timeout: 20_000 });
  await expect(bar).toHaveCount(0);
  await expect(page.getByText(caption)).toBeVisible();
  // 24 MB yedi parça eder; ayrıca başlatma ve form isteği vardır.
  expect(sizes.filter((n) => n > 1_000_000)).toHaveLength(7);
  expect(Math.max(...sizes)).toBeLessThan(4_500_000);
});

test("sınırı aşan dosya gönderilmeden anlaşılır mesajla reddedilir", async ({ page }) => {
  await login(page, ACCOUNTS.participant);
  await page.goto(`/etkinlik/${EVENTS.jam}/galeri`);
  await page.getByText("Fotoğraf ya da video paylaş").click();
  let sent = 0;
  page.on("request", (r) => {
    if (r.method() === "POST") sent += 1;
  });
  await page.locator('input[name="file"]').setInputFiles(mp4(31));
  await page.getByRole("button", { name: "Paylaş", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "29 MB" })).toBeVisible();
  expect(sent).toBe(0);
});
