// Katılımcı ayrılınca rolü, takımı ve kontenjandaki yeri birlikte kapanır; sıradaki yedek çağrılır.

import { afterAll, expect, it } from "vitest";
import { application, cleanup, event, hoursFromNow, member, role, team } from "./acceptance/fixtures";
import { db, describeDb } from "./helpers";

afterAll(cleanup);

const APP_URL = "http://test.local";

async function full(phases?: Parameters<typeof event>[0]) {
  const prisma = await db();
  const e = await event({ settings: { programmerQuota: 1 }, ...phases });
  const { actor } = await member(e.id, "ORGANIZER");
  const confirmed = await application(e.id, { status: "CONFIRMED" });
  await role(e.id, confirmed.user.id, "PARTICIPANT");
  await team(e.id, "Takım", [{ userId: confirmed.user.id }]);
  const reserve = await application(e.id, { status: "RESERVE" });
  const statusOf = async (id: string) => (await prisma.application.findUniqueOrThrow({ where: { id } })).status;
  return { prisma, e, actor, confirmed, reserve, statusOf };
}

describeDb("Katılımdan ayrılma", () => {
  it("öğrenci ayrılınca rolü ve takımı kalkar, yedek davet edilir, organizatör bilgilendirilir", async () => {
    const { withdrawOwnApplication } = await import("@/modules/applications/withdraw");
    const { prisma, e, actor, confirmed, reserve, statusOf } = await full();
    expect(await withdrawOwnApplication({ userId: confirmed.user.id, email: confirmed.user.email }, e.id, APP_URL)).toEqual({ reserveInvited: true });
    expect(await statusOf(confirmed.application.id)).toBe("WITHDRAWN");
    expect(await statusOf(reserve.application.id)).toBe("ACCEPTED");
    expect(await prisma.eventRoleAssignment.count({ where: { eventId: e.id, userId: confirmed.user.id, role: "PARTICIPANT" } })).toBe(0);
    expect(await prisma.teamMember.count({ where: { eventId: e.id, userId: confirmed.user.id } })).toBe(0);
    expect(await prisma.notification.count({ where: { userId: actor.userId, eventId: e.id } })).toBe(1);
    await expect(withdrawOwnApplication({ userId: confirmed.user.id, email: confirmed.user.email }, e.id, APP_URL)).rejects.toThrow(/uygun değil/);
  });

  it("organizatör gerekçesiz çıkaramaz; rolü tek başına kaldırmak engellenir", async () => {
    const { removeParticipant } = await import("@/modules/applications/withdraw");
    const { removeRole } = await import("@/modules/events/service");
    const { prisma, e, actor, confirmed, reserve, statusOf } = await full();
    const assignment = await prisma.eventRoleAssignment.findFirstOrThrow({ where: { eventId: e.id, userId: confirmed.user.id, role: "PARTICIPANT" } });
    await expect(removeRole(actor, assignment.id)).rejects.toThrow(/Katılımdan çıkar/);
    await expect(removeParticipant(actor, confirmed.application.id, " ", APP_URL)).rejects.toThrow(/Gerekçe/);
    await removeParticipant(actor, confirmed.application.id, "Sağlık nedeniyle ayrıldı", APP_URL);
    expect(await statusOf(confirmed.application.id)).toBe("WITHDRAWN");
    expect(await statusOf(reserve.application.id)).toBe("ACCEPTED");
  });

  it("başka etkinliğin organizatörü çıkaramaz", async () => {
    const { removeParticipant } = await import("@/modules/applications/withdraw");
    const { confirmed } = await full();
    const other = await event();
    const { actor } = await member(other.id, "ORGANIZER");
    await expect(removeParticipant(actor, confirmed.application.id, "Yetkisiz deneme", APP_URL)).rejects.toThrow(/bulunamadı/);
  });

  it("yarışma başladıysa yedek çağrılmaz, bittiyse ayrılma kapanır", async () => {
    const { withdrawOwnApplication } = await import("@/modules/applications/withdraw");
    const running = await full({ phases: { COMPETITION: [hoursFromNow(-1), hoursFromNow(10)] } });
    expect(await withdrawOwnApplication({ userId: running.confirmed.user.id, email: running.confirmed.user.email }, running.e.id, APP_URL)).toEqual({ reserveInvited: false });
    expect(await running.statusOf(running.reserve.application.id)).toBe("RESERVE");
    const over = await full({ phases: { COMPETITION: [hoursFromNow(-10), hoursFromNow(-1)] } });
    await expect(withdrawOwnApplication({ userId: over.confirmed.user.id, email: over.confirmed.user.email }, over.e.id, APP_URL)).rejects.toThrow(/Yarışma bittiği/);
  });
});
