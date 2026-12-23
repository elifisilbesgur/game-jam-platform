// İşlem kayıtlarının listelenmesi (salt okunur). Yetki kontrolü çağıran sayfadadır.

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { pageWindow } from "@/lib/pagination";
import { AUDIT_GROUPS, type AuditGroup } from "./labels";

export const AUDIT_PAGE_SIZE = 30;

/** eventId verilirse yalnızca o etkinliğin, verilmezse bütün sistemin kayıtları. */
export async function listAuditLogs(filter: { eventId?: string; group: AuditGroup | null; page: number }) {
  const where: Prisma.AuditLogWhereInput = {
    ...(filter.eventId ? { eventId: filter.eventId } : {}),
    ...(filter.group ? { OR: AUDIT_GROUPS[filter.group].prefixes.map((prefix) => ({ action: { startsWith: prefix } })) } : {}),
  };
  const total = await prisma.auditLog.count({ where });
  const win = pageWindow(total, filter.page, AUDIT_PAGE_SIZE);
  const rows = await prisma.auditLog.findMany({
    where,
    select: {
      id: true,
      action: true,
      entityType: true,
      before: true,
      after: true,
      createdAt: true,
      actor: { select: { name: true } },
      event: { select: { name: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: win.skip,
    take: win.take,
  });
  return { rows, total, page: win.current, pages: win.pages };
}
