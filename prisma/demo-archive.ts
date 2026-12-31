// Arşivdeki örnek etkinliğin (İlk Kıvılcım Jam 2025) başvuruları, eksik takım üyesi ve fotoğrafları.
// Kaç kez çalıştırılırsa çalıştırılsın aynı kayıtları ikinci kez eklemez.

import { createHash } from "node:crypto";
import type { PrismaClient } from "../src/generated/prisma/client";
import { putObject } from "../src/lib/storage/s3";
import { ARCHIVE_PHOTOS, renderDemoPhoto } from "./demo-photos";

const DAY = 24 * 60 * 60 * 1000;
const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

/** O yılın katılımcıları; her birinin onaylanmış bir başvurusu olur. */
const PARTICIPANTS = [
  { email: "katilimci@ogr.gamejam.local", category: "PROGRAMMER", grade: 2, gpa: 3.1 },
  { email: "jam1@ogr.gamejam.local", category: "DESIGNER", grade: 3, gpa: 2.9 },
  { email: "jam2@ogr.gamejam.local", category: "PROGRAMMER", grade: 2, gpa: 3.3 },
  { email: "jam8@ogr.gamejam.local", category: "DESIGNER", grade: 1, gpa: 3.5 },
] as const;

export async function seedArchiveApplications(prisma: PrismaClient, eventId: string, organizerId: string, transcript: Uint8Array) {
  const phase = await prisma.eventPhase.findUniqueOrThrow({ where: { eventId_type: { eventId, type: "APPLICATION" } } });
  const departments = await prisma.department.findMany({ orderBy: { name: "asc" } });

  for (const [i, p] of PARTICIPANTS.entries()) {
    const user = await prisma.user.findUnique({ where: { email: p.email } });
    if (!user) continue;
    const exists = await prisma.application.count({ where: { eventId, OR: [{ userId: user.id }, { email: p.email }] } });
    if (exists) continue;
    const storageKey = `transcript/demo/arsiv-${i + 1}-${Date.now()}.pdf`;
    await putObject("PRIVATE", storageKey, transcript, "application/pdf");
    const department = departments[i % departments.length];
    await prisma.application.create({
      data: {
        event: { connect: { id: eventId } },
        user: { connect: { id: user.id } },
        email: p.email,
        category: p.category,
        status: "CONFIRMED",
        fullName: user.name,
        studentNumber: `2025001${String(i + 1).padStart(2, "0")}`,
        phone: `055500020${String(i + 1).padStart(2, "0")}`,
        faculty: { connect: { id: department.facultyId } },
        department: { connect: { id: department.id } },
        grade: p.grade,
        gpa: p.gpa,
        motivation: "İlk oyunumu bir takımla bitirmek istiyorum.",
        submittedAt: new Date(phase.startsAt.getTime() + (i + 1) * DAY),
        decidedAt: new Date(phase.endsAt.getTime() + DAY),
        decidedBy: { connect: { id: organizerId } },
        transcriptFile: {
          create: {
            bucket: "PRIVATE",
            storageKey,
            originalName: "ornek-transkript.pdf",
            mimeType: "application/pdf",
            sizeBytes: transcript.length,
            sha256: sha256(transcript),
            uploadedById: user.id,
            eventId,
          },
        },
      },
    });
  }

  // Takımsız kalan katılımcı, tek kişilik takıma katılır.
  const loner = await prisma.eventRoleAssignment.findFirst({
    where: { eventId, role: "PARTICIPANT", user: { email: { in: PARTICIPANTS.map((p) => p.email) }, teamMemberships: { none: { eventId } } } },
  });
  const team = await prisma.team.findFirst({ where: { eventId, name: "Kum Saati" }, include: { members: true } });
  if (loner && team?.members.length === 1) {
    await prisma.teamMember.create({ data: { eventId, teamId: team.id, userId: loner.userId, category: "DESIGNER" } });
  }
}

export async function seedArchivePhotos(prisma: PrismaClient, eventId: string, authorId: string) {
  // Sayfa en yeni paylaşımı önce gösterir; kupa karesi en son eklenir.
  for (const photo of [...ARCHIVE_PHOTOS].reverse()) {
    if (await prisma.mediaPost.count({ where: { eventId, caption: photo.title } })) continue;
    const bytes = await renderDemoPhoto(photo);
    const storageKey = `image/demo/${sha256(bytes).slice(0, 16)}-${Date.now()}.jpg`;
    await putObject("PRIVATE", storageKey, bytes, "image/jpeg");
    const file = await prisma.fileObject.create({
      data: { bucket: "PRIVATE", storageKey, originalName: "foto.jpg", mimeType: "image/jpeg", sizeBytes: bytes.length, sha256: sha256(bytes), uploadedById: authorId, eventId },
    });
    await prisma.mediaPost.create({ data: { eventId, authorId, kind: "IMAGE", fileId: file.id, caption: photo.title, visibility: "PUBLIC" } });
  }
}
