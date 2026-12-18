// İstatistik paneli verisi. Dağılımlar veritabanında gruplanır (groupBy); kişisel veri seçilmez,
// yalnızca sayılar döner. Çağıranın etkinlikte reports.view izni olmalıdır.

import type { EventActor } from "@/lib/authz/permissions";
import { prisma } from "@/lib/db";
import { APPLICATION_STATUS_LABELS } from "@/modules/applications/eligibility";
import { CATEGORY_LABELS } from "@/modules/applications/labels";
import { loadCostReport } from "@/modules/budget/service";
import { GAME_STATUS_LABELS } from "@/modules/games/rules";
import { listPayouts } from "@/modules/payouts/service";
import { attendanceOverview } from "@/modules/trainings/service";
import { applicationFunnel, hoursFromMinutes, ratio, toDistribution, withChange, type YearRow } from "./rules";

const STATUS_ORDER = ["SUBMITTED", "ACCEPTED", "CONFIRMED", "RESERVE", "REJECTED", "DECLINED", "EXPIRED", "WITHDRAWN"];

export async function loadEventStats(actor: EventActor, now: Date = new Date()) {
  const eventId = actor.eventId;
  const [byStatus, byCategory, byFaculty, byGrade, gpa, faculties, attendance, sessions, teams, games, assignments, evaluations, payouts, budget] =
    await Promise.all([
      prisma.application.groupBy({ by: ["status"], where: { eventId }, _count: { _all: true } }),
      prisma.application.groupBy({ by: ["category"], where: { eventId }, _count: { _all: true } }),
      prisma.application.groupBy({ by: ["facultyId"], where: { eventId }, _count: { _all: true } }),
      prisma.application.groupBy({ by: ["grade"], where: { eventId }, _count: { _all: true } }),
      prisma.application.aggregate({ where: { eventId }, _avg: { gpa: true } }),
      prisma.faculty.findMany({ select: { id: true, name: true } }),
      attendanceOverview(eventId, now),
      prisma.trainingSession.findMany({ where: { eventId }, select: { plannedMinutes: true, actualMinutes: true, endsAt: true } }),
      prisma.team.count({ where: { eventId } }),
      prisma.game.groupBy({ by: ["status"], where: { eventId }, _count: { _all: true } }),
      prisma.juryAssignment.count({ where: { game: { eventId } } }),
      prisma.juryEvaluation.count({ where: { game: { eventId }, status: "SUBMITTED" } }),
      listPayouts(actor),
      loadCostReport(actor),
    ]);

  const facultyName = new Map(faculties.map((f) => [f.id, f.name]));
  const statusCounts = Object.fromEntries(byStatus.map((g) => [g.status, g._count._all]));
  const funnel = applicationFunnel(statusCounts);

  // Yoklama: yapılmış her oturum için katılan / sayılan katılımcı oranı.
  const held = attendance.sessions.filter((s) => s.endsAt <= now);
  const participantIds = new Set(attendance.rows.map((r) => r.user.id));
  const perSession = held.map((s) => {
    const recs = attendance.records.filter((r) => r.sessionId === s.id && participantIds.has(r.userId));
    const attended = recs.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
    const excused = recs.filter((r) => r.status === "EXCUSED").length;
    const counted = participantIds.size - excused;
    return { key: s.id, label: s.title, rate: ratio(attended, counted), attended, counted };
  });
  const meeting = attendance.rows.filter((r) => r.summary.meetsThreshold).length;
  const avgRate = attendance.rows.length ? attendance.rows.reduce((s, r) => s + r.summary.rate, 0) / attendance.rows.length : null;
  const trainingMinutes = sessions.filter((s) => s.endsAt <= now).reduce((sum, s) => sum + (s.actualMinutes ?? s.plannedMinutes), 0);

  const gameCounts = Object.fromEntries(games.map((g) => [g.status, g._count._all]));
  const submitted = (gameCounts.FINALIZED ?? 0) + (gameCounts.PUBLISHED ?? 0);

  const approved = payouts.filter((p) => p.status !== "PENDING");
  const payoutTotal = Math.round(approved.reduce((s, p) => s + p.total, 0) * 100) / 100;
  const payoutPaid = Math.round(approved.filter((p) => p.status === "PAID").reduce((s, p) => s + p.total, 0) * 100) / 100;

  return {
    applications: {
      ...funnel,
      averageGpa: gpa._avg.gpa === null ? null : Number(gpa._avg.gpa),
      byStatus: toDistribution(
        byStatus.map((g) => ({ key: g.status, count: g._count._all })),
        (k) => APPLICATION_STATUS_LABELS[k as keyof typeof APPLICATION_STATUS_LABELS] ?? k,
        { keepOrder: STATUS_ORDER },
      ),
      byCategory: toDistribution(
        byCategory.map((g) => ({ key: g.category, count: g._count._all })),
        (k) => CATEGORY_LABELS[k as keyof typeof CATEGORY_LABELS] ?? k,
      ),
      byFaculty: toDistribution(
        byFaculty.map((g) => ({ key: g.facultyId, count: g._count._all })),
        (k) => facultyName.get(k) ?? "Bilinmeyen fakülte",
      ),
      byGrade: toDistribution(
        byGrade.map((g) => ({ key: String(g.grade), count: g._count._all })),
        (k) => (k === "0" ? "Hazırlık" : `${k}. sınıf`),
        { keepOrder: ["0", "1", "2", "3", "4", "5", "6"] },
      ),
    },
    attendance: {
      participants: attendance.rows.length,
      threshold: attendance.threshold,
      meetingThreshold: meeting,
      averageRate: avgRate,
      heldSessions: held.length,
      trainingHours: hoursFromMinutes(trainingMinutes),
      perSession,
    },
    payouts: {
      approvedTotal: payoutTotal,
      paidTotal: payoutPaid,
      pendingCount: payouts.filter((p) => p.status === "PENDING").length,
      approvedMinutes: approved.reduce((s, p) => s + p.minutes, 0),
    },
    jam: {
      teams,
      submitted,
      submissionRate: ratio(submitted, teams),
      byStatus: toDistribution(
        games.map((g) => ({ key: g.status, count: g._count._all })),
        (k) => GAME_STATUS_LABELS[k as keyof typeof GAME_STATUS_LABELS] ?? k,
        { keepOrder: ["DRAFT", "FINALIZED", "PUBLISHED"] },
      ),
      juryAssignments: assignments,
      juryDone: evaluations,
      juryProgress: ratio(evaluations, assignments),
    },
    budget,
  };
}

export type EventStats = Awaited<ReturnType<typeof loadEventStats>>;

/**
 * Yıllar arası karşılaştırma: kullanıcının rapor görebildiği bütün etkinlikler
 * (sistem yöneticisi için tümü, diğerleri için organizatörü olduğu etkinlikler). Taslaklar dahil edilmez.
 */
export async function loadYearComparison(actor: Pick<EventActor, "userId" | "isSystemAdmin">) {
  const events = await prisma.event.findMany({
    where: {
      status: { in: ["PUBLISHED", "ARCHIVED"] },
      ...(actor.isSystemAdmin ? {} : { roleAssignments: { some: { userId: actor.userId, role: "ORGANIZER" } } }),
    },
    select: { id: true, slug: true, name: true, year: true },
  });
  const ids = events.map((e) => e.id);
  if (ids.length === 0) return [];

  const [apps, confirmed, teams, games, sessions, payouts, adjustments, items, meals, equipment] = await Promise.all([
    prisma.application.groupBy({ by: ["eventId"], where: { eventId: { in: ids } }, _count: { _all: true } }),
    prisma.application.groupBy({ by: ["eventId"], where: { eventId: { in: ids }, status: "CONFIRMED" }, _count: { _all: true } }),
    prisma.team.groupBy({ by: ["eventId"], where: { eventId: { in: ids } }, _count: { _all: true } }),
    prisma.game.groupBy({ by: ["eventId"], where: { eventId: { in: ids }, status: "PUBLISHED" }, _count: { _all: true } }),
    prisma.trainingSession.findMany({ where: { eventId: { in: ids } }, select: { eventId: true, plannedMinutes: true, actualMinutes: true, endsAt: true } }),
    prisma.payout.groupBy({ by: ["eventId"], where: { eventId: { in: ids }, status: { not: "PENDING" } }, _sum: { amount: true } }),
    prisma.payoutAdjustment.findMany({ where: { payout: { eventId: { in: ids } } }, select: { amountDelta: true, payout: { select: { eventId: true } } } }),
    prisma.budgetItem.groupBy({ by: ["eventId"], where: { eventId: { in: ids }, kind: "EXPENSE" }, _sum: { amount: true } }),
    prisma.cateringMeal.findMany({ where: { eventId: { in: ids } }, select: { eventId: true, headcount: true, unitCost: true } }),
    prisma.equipmentItem.findMany({ where: { eventId: { in: ids }, unitCost: { not: null } }, select: { eventId: true, quantity: true, unitCost: true } }),
  ]);

  const count = (rows: { eventId: string; _count: { _all: number } }[], id: string) => rows.find((r) => r.eventId === id)?._count._all ?? 0;
  const sumOf = (rows: { eventId: string; _sum: { amount: unknown } }[], id: string) => Number(rows.find((r) => r.eventId === id)?._sum.amount ?? 0);
  const now = new Date();

  const rows: YearRow[] = events.map((e) => {
    const minutes = sessions.filter((s) => s.eventId === e.id && s.endsAt <= now).reduce((s, x) => s + (x.actualMinutes ?? x.plannedMinutes), 0);
    const cents =
      Math.round(sumOf(payouts, e.id) * 100) +
      adjustments.filter((a) => a.payout.eventId === e.id).reduce((s, a) => s + Math.round(Number(a.amountDelta) * 100), 0) +
      Math.round(sumOf(items, e.id) * 100) +
      meals.filter((m) => m.eventId === e.id).reduce((s, m) => s + m.headcount * Math.round(Number(m.unitCost) * 100), 0) +
      equipment.filter((q) => q.eventId === e.id).reduce((s, q) => s + q.quantity * Math.round(Number(q.unitCost) * 100), 0);
    return {
      slug: e.slug,
      name: e.name,
      year: e.year,
      applications: count(apps, e.id),
      confirmed: count(confirmed, e.id),
      teams: count(teams, e.id),
      publishedGames: count(games, e.id),
      trainingHours: hoursFromMinutes(minutes),
      expense: cents / 100,
    };
  });
  return withChange(rows);
}
