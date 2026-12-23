// Panelden ayarlanan başvuru alanları ve aday kriterleri, düzenlenebilir sonuç e-postaları ve etkinlik kopyalama.

import { afterAll, expect, it } from "vitest";
import { application, cleanup, event, member, user } from "./acceptance/fixtures";
import { db, describeDb } from "./helpers";

afterAll(cleanup);

const APP_URL = "http://test.local";
const RUBRIC = { portfolio: 5, experience: 5, tech: 5, motivation: 5, githubOverride: 100, githubOverrideReason: "Elle bakıldı", privateNote: "" };
const EXTRA = [{ id: "k1", label: "Takım uyumu", weights: { PROGRAMMER: 20, DESIGNER: 0 } }];

async function weightsWithExtra() {
  const { DEFAULT_SCORING_CONFIG } = await import("@/modules/applications/scoring/types");
  const { PROGRAMMER, DESIGNER } = DEFAULT_SCORING_CONFIG.weights;
  return { PROGRAMMER: { ...PROGRAMMER, portfolio: 0 }, DESIGNER };
}

describeDb("Eklenen aday kriteri", () => {
  it("puana ağırlığıyla katılır; kriterden önceki puan cezalandırılmaz", async () => {
    const { loadEvaluation, saveReview } = await import("@/modules/applications/evaluation");
    const e = await event({ settings: { scoringWeights: await weightsWithExtra(), extraCriteria: EXTRA } });
    const { actor } = await member(e.id, "ORGANIZER");
    const low = await application(e.id, { gpa: 4 });
    const old = await application(e.id, { gpa: 4 });
    await saveReview(actor, low.application.id, RUBRIC, { k1: 1 });
    await saveReview(actor, old.application.id, RUBRIC);
    const { rows } = await loadEvaluation(e.id);
    const score = (id: string) => rows.find((r) => r.application.id === id)!.score.baseScore;
    expect(score(low.application.id)).toBe(80);
    expect(score(old.application.id)).toBe(100);
  });
});

describeDb("Düzenlenen kabul e-postası", () => {
  it("özel metin gönderilir, bağlantısız metin kaydedilemez, adaya bildirim düşer", async () => {
    const { manualDecision } = await import("@/modules/applications/selection-service");
    const { saveTemplate } = await import("@/modules/notify/service");
    const prisma = await db();
    const e = await event();
    const { actor } = await member(e.id, "ORGANIZER");
    await expect(saveTemplate(actor, "application.accepted", { subject: "Kabul", body: "Tebrikler {{ad}}" })).rejects.toThrow(/baglanti/);
    await saveTemplate(actor, "application.accepted", { subject: "Aramıza hoş geldin", body: "Selam {{ad}} <b>: {{baglanti}}" });
    const a = await application(e.id);
    await manualDecision(actor, a.application.id, "ACCEPT", "Test için elle kabul", APP_URL);
    const mail = await prisma.emailMessage.findFirstOrThrow({ where: { eventId: e.id, kind: "application.accepted" } });
    expect(mail.subject).toBe("Aramıza hoş geldin");
    expect(mail.html).toContain("&lt;b&gt;");
    expect(mail.html).toContain(`<a href="${APP_URL}/davet?token=`);
    const notification = await prisma.notification.findFirstOrThrow({ where: { userId: a.user.id, eventId: e.id } });
    expect(notification.title).toContain("kabul edildiniz");
    expect(notification.body + notification.link).not.toContain("token=");
  });
});

describeDb("Etkinlik kopyalama", () => {
  it("jüri kriterleri, eşitlik kuralı, girdi türleri, şablonlar ve bütün kurallar yeni etkinliğe geçer", async () => {
    const { createEvent } = await import("@/modules/events/service");
    const { createEventSchema } = await import("@/modules/events/event.schema");
    const prisma = await db();
    const source = await event({
      settings: { maxTeamSize: 6, certificateRequiresSubmission: false, requiredApplicationFields: ["githubUrl"], extraCriteria: EXTRA, scoringWeights: await weightsWithExtra() },
    });
    const criterion = await prisma.juryCriterion.create({ data: { eventId: source.id, name: "Eğlence", minScore: 1, maxScore: 10, weight: 100 } });
    await prisma.eventSettings.update({ where: { eventId: source.id }, data: { tieBreakCriterionId: criterion.id } });
    await prisma.creativeInputType.create({ data: { eventId: source.id, kind: "COLOR", label: "Renk", count: 3 } });
    await prisma.emailTemplate.create({ data: { eventId: source.id, key: "announcement", subject: "Özel", body: "{{mesaj}}" } });
    await prisma.eventSponsor.create({ data: { eventId: source.id, name: "Sponsor", amount: 5000 } });

    const admin = await user({ isSystemAdmin: true });
    const { slug } = await createEvent({ userId: admin.id, isSystemAdmin: true }, createEventSchema.parse({ name: `${source.name} kopya`, year: "2028", copyFromId: source.id }));
    const copy = await prisma.event.findUniqueOrThrow({
      where: { slug },
      include: { settings: true, juryCriteria: true, creativeTypes: true, emailTemplates: true, sponsors: true },
    });
    try {
      expect(copy.settings).toMatchObject({ maxTeamSize: 6, certificateRequiresSubmission: false, requiredApplicationFields: ["githubUrl"], extraCriteria: EXTRA });
      expect(copy.juryCriteria).toHaveLength(1);
      expect(copy.settings!.tieBreakCriterionId).toBe(copy.juryCriteria[0].id);
      expect(copy.creativeTypes[0]).toMatchObject({ label: "Renk", count: 3 });
      expect(copy.emailTemplates[0].subject).toBe("Özel");
      expect(copy.sponsors[0].amount).toBeNull();
    } finally {
      await prisma.event.delete({ where: { id: copy.id } });
    }
  });
});

describeDb("İşlem kayıtları", () => {
  it("etkinlik listesi başka etkinliğin kaydını göstermez, konuya göre süzer", async () => {
    const { listAuditLogs } = await import("@/modules/audit/service");
    const { audit } = await import("@/lib/audit");
    const [a, b] = [await event(), await event()];
    const { actor } = await member(a.id, "ORGANIZER");
    const base = { actorId: actor.userId, entityType: "Test", entityId: actor.userId };
    await audit({ ...base, eventId: a.id, action: "event.updated" });
    await audit({ ...base, eventId: a.id, action: "payout.approved" });
    await audit({ ...base, eventId: b.id, action: "event.updated" });
    expect((await listAuditLogs({ eventId: a.id, group: null, page: 1 })).total).toBe(2);
    expect((await listAuditLogs({ eventId: a.id, group: "hakedis", page: 1 })).rows.map((r) => r.action)).toEqual(["payout.approved"]);
  });
});
