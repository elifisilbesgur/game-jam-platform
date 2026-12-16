import Link from "next/link";
import { Suspense } from "react";
import { ActionForm, SubmitButton } from "@/components/form";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/datetime";
import { loadManagedEvent } from "@/modules/events/guard";
import { DEFAULT_HOME_LAYOUT, parseHomeLayout } from "@/modules/events/theme";
import { Loading, NoAccess, ReadOnlyNotice, Section } from "../../ui";
import { publishThemeAction, saveThemeAction } from "../actions";
import { ThemeForm } from "./theme-form";

export default function EventThemePage({ params }: PageProps<"/yonetim/etkinlikler/[slug]/tema">) {
  return (
    <Suspense fallback={<Loading />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { event, allowed, canDo } = await loadManagedEvent(slug);
  if (!allowed) return <NoAccess />;
  const canEdit = canDo("event.theme.edit");

  const versions = await prisma.eventTheme.findMany({
    where: { eventId: event.id },
    orderBy: { version: "desc" },
    include: { createdBy: { select: { name: true } } },
  });
  // Formda en son sürüm (taslak da olabilir) açılır; yoksa aktif tema ya da varsayılanlar.
  const latest = versions[0];
  const initial = {
    primaryColor: latest?.primaryColor ?? "#6D28D9",
    secondaryColor: latest?.secondaryColor ?? "#F59E0B",
    fontFamily: latest?.fontFamily ?? "Inter",
    homeLayout: latest ? parseHomeLayout(latest.homeLayout) : DEFAULT_HOME_LAYOUT,
  };
  const hasDraft = versions.some((v) => v.version > (versions.find((x) => x.id === event.activeThemeId)?.version ?? 0));

  return (
    <div className="flex flex-col gap-6">
      <Section
        title="Görsel tema"
        description="Her kayıt yeni bir sürüm oluşturur; eski sürümler silinmez. Taslak sürüm ziyaretçilere görünmez."
      >
        {!canEdit && <ReadOnlyNotice archived={event.status === "ARCHIVED"} />}
        {hasDraft && (
          <p className="text-sm">
            Yayınlanmamış bir taslak var.{" "}
            <Link href={`/etkinlik/${slug}?onizleme=1`} className="font-medium hover:underline">
              Taslağı ön izle →
            </Link>
          </p>
        )}
        <ThemeForm action={saveThemeAction.bind(null, event.id)} initial={initial} disabled={!canEdit} />
      </Section>

      <Section title="Sürüm geçmişi">
        <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {versions.map((v) => {
            const active = v.id === event.activeThemeId;
            return (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="flex items-center gap-3">
                  <span className="inline-block h-5 w-5 rounded" style={{ backgroundColor: v.primaryColor }} />
                  <span className="inline-block h-5 w-5 rounded" style={{ backgroundColor: v.secondaryColor }} />
                  <span>
                    <strong>Sürüm {v.version}</strong> · {formatDateTime(v.createdAt)}
                    {v.createdBy ? ` · ${v.createdBy.name}` : ""}
                  </span>
                </div>
                {active ? (
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-900">Yayında</span>
                ) : (
                  canEdit && (
                    <ActionForm action={publishThemeAction.bind(null, event.id, v.id)} className="flex items-center gap-2">
                      <SubmitButton variant="secondary" pendingText="Yayınlanıyor…">
                        Bu sürümü yayınla
                      </SubmitButton>
                    </ActionForm>
                  )
                )}
              </li>
            );
          })}
        </ul>
      </Section>
    </div>
  );
}
