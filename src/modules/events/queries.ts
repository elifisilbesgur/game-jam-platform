// Etkinlik okuma işlemleri (sunucu).

import { cache } from "react";
import type { EventPhaseType } from "@/generated/prisma/client";
import type { AuthUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { isPhaseOpenAt } from "./phases";

export const getEventBySlug = cache(async (slug: string) => {
  return prisma.event.findUnique({ where: { slug } });
});

/**
 * Bir aşamanın şu an açık olup olmadığı. Başvuru, teslim, oylama gibi işlemler
 * bu kontrolden geçer: isPhaseOpen(eventId, "APPLICATION").
 */
export async function isPhaseOpen(eventId: string, type: EventPhaseType, now: Date = new Date()): Promise<boolean> {
  const phase = await prisma.eventPhase.findUnique({ where: { eventId_type: { eventId, type } } });
  return phase ? isPhaseOpenAt([phase], type, now) : false;
}

/** Yönetim listesinde görünecek etkinlikler: sistem yöneticisine hepsi, diğerlerine organizatör oldukları. */
export async function listManagedEvents(user: AuthUser) {
  return prisma.event.findMany({
    where: user.isSystemAdmin
      ? {}
      : { roleAssignments: { some: { userId: user.id, role: "ORGANIZER" } } },
    orderBy: [{ year: "desc" }, { createdAt: "desc" }],
    select: { id: true, slug: true, name: true, year: true, status: true },
  });
}

/** Herkese açık etkinlik listesi (yayında ve arşivdekiler). */
export async function listPublicEvents() {
  return prisma.event.findMany({
    where: { status: { in: ["PUBLISHED", "ARCHIVED"] } },
    orderBy: [{ year: "desc" }, { createdAt: "desc" }],
    select: { slug: true, name: true, year: true, status: true, description: true },
  });
}

/** Etkinlik ana sayfası için gereken her şey. */
export async function getEventPageData(eventId: string) {
  const [phases, sponsors, faqs, people] = await Promise.all([
    prisma.eventPhase.findMany({ where: { eventId } }),
    prisma.eventSponsor.findMany({ where: { eventId }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] }),
    prisma.eventFaq.findMany({ where: { eventId }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] }),
    prisma.eventRoleAssignment.findMany({
      where: { eventId, role: { in: ["ORGANIZER", "INSTRUCTOR", "ASSISTANT_INSTRUCTOR"] } },
      // Herkese açık sayfada yalnızca ad gösterilir; e-posta gibi kişisel bilgiler seçilmez.
      select: { role: true, user: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  return { phases, sponsors, faqs, people };
}
