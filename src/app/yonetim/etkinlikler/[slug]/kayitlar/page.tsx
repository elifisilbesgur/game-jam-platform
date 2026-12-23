import { Suspense } from "react";
import { AuditLogList } from "@/components/audit-log";
import { loadManagedEvent } from "@/modules/events/guard";
import { Loading, NoAccess, Section } from "../../ui";

export default function EventAuditPage(props: PageProps<"/yonetim/etkinlikler/[slug]/kayitlar">) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: PageProps<"/yonetim/etkinlikler/[slug]/kayitlar">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { event, canDo } = await loadManagedEvent(slug);
  if (!canDo("audit.view")) return <NoAccess />;
  return (
    <Section title="İşlem kayıtları" description="Bu etkinlikte kimin, ne zaman, neyi değiştirdiği. Bu sayfa salt okunurdur.">
      <AuditLogList eventId={event.id} path={`/yonetim/etkinlikler/${slug}/kayitlar`} query={query} />
    </Section>
  );
}
