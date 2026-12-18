// Arşiv sorguları. Yalnızca herkese açık alanlar seçilir; kişisel veri (öğrenci no, telefon, e-posta,
// transkript, not ortalaması, ücretler) hiçbir zaman okunmaz. Seçim nesneleri birim testte denetlenir.

import { prisma } from "@/lib/db";
import { ARCHIVE_DETAIL_SELECT, ARCHIVE_LIST_SELECT } from "./selects";

export function listArchivedEvents(filter: { year?: number; q?: string }) {
  return prisma.event.findMany({
    where: {
      status: "ARCHIVED",
      ...(filter.year ? { year: filter.year } : {}),
      ...(filter.q ? { OR: [{ name: { contains: filter.q, mode: "insensitive" } }, { description: { contains: filter.q, mode: "insensitive" } }] } : {}),
    },
    select: ARCHIVE_LIST_SELECT,
    orderBy: [{ year: "desc" }, { name: "asc" }],
  });
}

export async function archiveYears(): Promise<number[]> {
  const rows = await prisma.event.groupBy({ by: ["year"], where: { status: "ARCHIVED" }, orderBy: { year: "desc" } });
  return rows.map((r) => r.year);
}

export function archiveDetail(slug: string) {
  return prisma.event.findFirst({ where: { slug, status: "ARCHIVED" }, select: ARCHIVE_DETAIL_SELECT });
}

/** İstatistikler veritabanında toplu sayımlarla hesaplanır. */
export async function archiveStats(eventId: string) {
  const [applications, participants, teams, games, training] = await Promise.all([
    prisma.application.count({ where: { eventId } }),
    prisma.eventRoleAssignment.count({ where: { eventId, role: "PARTICIPANT" } }),
    prisma.team.count({ where: { eventId } }),
    prisma.game.count({ where: { eventId, versions: { some: {} } } }),
    prisma.trainingSession.aggregate({ where: { eventId }, _sum: { plannedMinutes: true } }),
  ]);
  return { applications, participants, teams, games, trainingHours: Math.round((training._sum.plannedMinutes ?? 0) / 60) };
}
