import { describe, expect, it } from "vitest";
import { applyHref, calendarHref, mainNav } from "@/components/site-links";

const base = { slug: "piksel-kampi-2027", timelineVisible: true } as const;

describe("site bağlantıları", () => {
  it("başvuru açıkken doğrudan forma, değilken etkinlik sayfasına gider", () => {
    expect(applyHref({ ...base, openPhase: "APPLICATION" })).toBe("/etkinlik/piksel-kampi-2027/basvuru");
    expect(applyHref({ ...base, openPhase: "COMPETITION" })).toBe("/etkinlik/piksel-kampi-2027");
    expect(applyHref(null)).toBe("/panel");
  });

  it("takvim bloğu gizliyse olmayan bir çapaya bağlantı vermez", () => {
    expect(calendarHref({ ...base, openPhase: null })).toBe("/etkinlik/piksel-kampi-2027#timeline");
    expect(calendarHref({ ...base, openPhase: null, timelineVisible: false })).toBe("/etkinlik/piksel-kampi-2027");
    expect(calendarHref(null)).toBe("/arsiv");
  });

  it("öne çıkan etkinlik yoksa yalnızca etkinlikten bağımsız bağlantılar kalır", () => {
    expect(mainNav(null).map((l) => l.href)).toEqual(["/oyunlar", "/arsiv"]);
    expect(mainNav({ ...base, openPhase: "APPLICATION" }).map((l) => l.label)).toEqual([
      "Başvurular",
      "Takvim",
      "Oyun Vitrini",
      "Ödüller",
      "Galeri",
      "Arşiv",
    ]);
  });
});
