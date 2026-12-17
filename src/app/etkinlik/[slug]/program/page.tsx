import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { AttendanceStatus } from "@/generated/prisma/client";
import { formatDate, formatDateTime } from "@/lib/datetime";
import { prisma } from "@/lib/db";
import { loadEventMember } from "@/modules/trainings/guard";
import { dayKey, summarizeAttendance } from "@/modules/trainings/rules";
import { listSessions } from "@/modules/trainings/service";

export const metadata: Metadata = { title: "Eğitim programı" };

const MY_STATUS: Record<AttendanceStatus, string> = {
  PRESENT: "Katıldınız",
  LATE: "Geç",
  EXCUSED: "Mazeretli",
  ABSENT: "Katılmadınız",
};

export default function ProgramPage({ params }: PageProps<"/etkinlik/[slug]/program">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <Suspense fallback={<p className="text-sm text-zinc-500">Yükleniyor…</p>}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { event, actor, allowed } = await loadEventMember(slug, "trainings.view");
  if (!allowed) return <p className="text-sm">Eğitim programını görme yetkiniz yok.</p>;

  const now = new Date();
  const sessions = await listSessions(event.id);
  const isParticipant = actor.roles.includes("PARTICIPANT");
  const settings = await prisma.eventSettings.findUnique({
    where: { eventId: event.id },
    select: { attendanceThreshold: true },
  });
  const myRecords: { sessionId: string; status: AttendanceStatus }[] = isParticipant
    ? await prisma.attendanceRecord.findMany({
        where: { userId: actor.userId, session: { eventId: event.id } },
        select: { sessionId: true, status: true },
      })
    : [];
  const threshold = settings ? Number(settings.attendanceThreshold) : 0.7;
  const summary = isParticipant ? summarizeAttendance(sessions, myRecords, threshold, now) : null;

  const days = new Map<string, typeof sessions>();
  for (const s of sessions) {
    const key = dayKey(s.startsAt);
    days.set(key, [...(days.get(key) ?? []), s]);
  }

  return (
    <>
      <div>
        <Link href={`/etkinlik/${slug}`} className="text-sm text-zinc-500 hover:underline">
          ← {event.name}
        </Link>
        <h1 className="text-2xl font-semibold">Eğitim programı</h1>
      </div>

      {summary && (
        <div
          className={`rounded-md border px-4 py-3 text-sm ${
            !summary.meetsThreshold
              ? "border-red-300 bg-red-50 text-red-900"
              : summary.nearThreshold
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : "border-emerald-300 bg-emerald-50 text-emerald-900"
          }`}
        >
          <p>
            Devam durumunuz: <strong>%{Math.round(summary.rate * 100)}</strong> ({summary.attended}/{summary.held - summary.excused} oturum) ·
            Yarışmaya katılmak için gereken: %{Math.round(threshold * 100)}
          </p>
          {!summary.meetsThreshold && <p>Devam eşiğinin altındasınız. Kalan oturumlara katılmanız gerekiyor.</p>}
          {summary.nearThreshold && <p>Eşiğe yaklaşıyorsunuz; bir sonraki devamsızlık sizi eşiğin altına düşürebilir.</p>}
        </div>
      )}

      {sessions.length === 0 && <p className="text-sm text-zinc-500">Henüz eğitim oturumu planlanmadı.</p>}

      {[...days.entries()].map(([key, list]) => (
        <section key={key} className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-zinc-500">{formatDate(list[0].startsAt)}</h2>
          <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {list.map((s) => {
              const live = s.startsAt <= now && now <= s.endsAt;
              const record = myRecords.find((r) => r.sessionId === s.id);
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <Link href={`/etkinlik/${slug}/program/${s.id}`} className="font-medium hover:underline">
                      {s.title}
                    </Link>
                    <p className="text-xs text-zinc-500">
                      {formatDateTime(s.startsAt)} – {formatDateTime(s.endsAt).split(" ").pop()}
                      {s.location ? ` · ${s.location}` : ""}
                      {s.staff.length > 0 ? ` · ${s.staff.map((st) => st.user.name).join(", ")}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    {live && <span className="rounded bg-red-100 px-2 py-0.5 font-medium text-red-800">Şu an</span>}
                    {isParticipant && s.endsAt <= now && (
                      <span className="rounded bg-zinc-100 px-2 py-0.5 dark:bg-zinc-800">
                        {record ? MY_STATUS[record.status] : "Kayıt yok"}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
