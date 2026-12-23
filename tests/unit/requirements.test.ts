import { describe, expect, it } from "vitest";
import { applicationSchema } from "@/modules/applications/application.schema";
import { canWithdraw } from "@/modules/applications/eligibility";
import { missingRequiredFields } from "@/modules/applications/optional-fields";
import { parseExtraCriteriaForm, parseExtraScores, parseWeightsForm } from "@/modules/applications/selection";
import { auditLabel, parseAuditGroup } from "@/modules/audit/labels";

const reader = (values: Record<string, string>) => (name: string) => values[name] ?? null;

describe("ayarlanabilir başvuru alanları", () => {
  const input = applicationSchema.pick({ githubUrl: true, portfolioUrl: true, experience: true, technologies: true, motivation: true }).parse({ motivation: "Öğrenmek" });
  it("yalnızca zorunlu yapılmış ve boş bırakılmış alan hata verir", () => {
    expect(missingRequiredFields([], input)).toEqual({});
    expect(Object.keys(missingRequiredFields(["githubUrl", "motivation", "bilinmeyen"], input))).toEqual(["githubUrl"]);
  });
});

describe("eklenen aday kriterleri", () => {
  const form = { criterion_a_label: "Uyum", criterion_a_PROGRAMMER: "10", criterion_a_DESIGNER: "", criterion_b_label: " ", criterion_yeni_label: "Sunum", criterion_yeni_PROGRAMMER: "-1" };
  it("adı silinen satır kaldırılır, negatif ağırlık reddedilir", () => {
    const { criteria, errors } = parseExtraCriteriaForm(["a", "b", "yeni"], reader(form));
    expect(criteria.map((c) => c.id)).toEqual(["a", "yeni"]);
    expect(Object.keys(errors)).toEqual(["criterion_yeni_PROGRAMMER"]);
  });
  it("ağırlık toplamına ek kriterler de girer", () => {
    const values: Record<string, string> = {};
    for (const c of ["PROGRAMMER", "DESIGNER"]) for (const k of ["gpa", "github", "portfolio", "experience", "tech", "motivation"]) values[`${c}_${k}`] = k === "gpa" ? "90" : "0";
    const extra = [{ id: "a", label: "Uyum", weights: { PROGRAMMER: 10, DESIGNER: 0 } }];
    expect(Object.keys(parseWeightsForm(reader(values), extra).errors)).toEqual(["DESIGNER_total"]);
  });
  it("puanı 1–5 dışında ya da boş olan kriter hata verir", () => {
    const extra = ["a", "b", "c"].map((id) => ({ id, label: id, weights: { PROGRAMMER: 1, DESIGNER: 1 } }));
    const { scores, errors } = parseExtraScores(extra, reader({ extra_a: "4", extra_b: "6" }));
    expect(scores).toEqual({ a: 4 });
    expect(Object.keys(errors)).toEqual(["extra_b", "extra_c"]);
  });
});

describe("ayrılma ve işlem kaydı kuralları", () => {
  it("ayrılma yarışma bitince ve arşivde kapanır", () => {
    const now = new Date("2026-11-20T12:00:00Z");
    const end = (h: number) => new Date(now.getTime() + h * 3_600_000);
    expect(canWithdraw({ eventStatus: "PUBLISHED", competitionEndsAt: end(1), now })).toBe(true);
    expect(canWithdraw({ eventStatus: "PUBLISHED", competitionEndsAt: end(-1), now })).toBe(false);
    expect(canWithdraw({ eventStatus: "ARCHIVED", competitionEndsAt: null, now })).toBe(false);
  });
  it("bilinmeyen işlem gizlenmez, bilinmeyen konu filtresiz sayılır", () => {
    expect(auditLabel("payout.approved")).toBe("Hakediş onaylandı");
    expect(auditLabel("constructor")).toBe("constructor");
    expect(parseAuditGroup("toString")).toBeNull();
  });
});
