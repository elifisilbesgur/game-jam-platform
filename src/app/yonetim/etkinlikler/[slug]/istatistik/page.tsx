import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { HBarChart, RateLineChart, VBarChart, YearCompareChart } from "@/components/charts";
import { loadManagedEvent } from "@/modules/events/guard";
import { formatMinutes, formatMoney } from "@/modules/payouts/rules";
import { formatChange, formatPercent, type DistributionRow } from "@/modules/reports/rules";
import { loadEventStats, loadYearComparison } from "@/modules/reports/service";
import { Loading, NoAccess, Section } from "../../ui";

export default function StatsPage({ params }: PageProps<"/yonetim/etkinlikler/[slug]/istatistik">) {
  return (
    <Suspense fallback={<Loading />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { event, actor, canDo } = await loadManagedEvent(slug);
  if (!canDo("reports.view")) return <NoAccess />;

  const [stats, years] = await Promise.all([loadEventStats(actor), loadYearComparison(actor)]);
  const { applications: a, attendance: at, jam, payouts, budget } = stats;
  const base = `/yonetim/etkinlikler/${slug}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Sayılar anlıktır; yalnızca toplamlar gösterilir, kişisel veri yoktur.</p>
        <div className="flex gap-2">
          <a href={`${base}/istatistik/disa-aktar`} className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900">
            CSV indir
          </a>
          <a href={`${base}/istatistik/pdf`} className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900">
            PDF indir
          </a>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Başvuru" value={a.total.toLocaleString("tr-TR")} hint={`${a.reserve} yedek`} />
        <Tile label="Kabul oranı" value={formatPercent(a.acceptanceRate)} hint={`${a.accepted} kabul`} />
        <Tile label="Onaylı katılımcı" value={a.confirmed.toLocaleString("tr-TR")} hint={`onay oranı ${formatPercent(a.confirmationRate)}`} />
        <Tile label="Ortalama devam" value={formatPercent(at.averageRate)} hint={`eşik ${formatPercent(at.threshold, 0)}`} />
        <Tile label="Eğitim saati" value={at.trainingHours.toLocaleString("tr-TR")} hint={`${at.heldSessions} oturum yapıldı`} />
        <Tile label="Teslim oranı" value={formatPercent(jam.submissionRate)} hint={`${jam.submitted} / ${jam.teams} takım`} />
        <Tile label="Jüri ilerlemesi" value={formatPercent(jam.juryProgress)} hint={`${jam.juryDone} / ${jam.juryAssignments} değerlendirme`} />
        <Tile
          label={budget.net < 0 ? "Bütçe açığı" : "Kalan bütçe"}
          value={formatMoney(budget.net)}
          hint={`gider ${formatMoney(budget.totalExpense)}`}
          tone={budget.net < 0 ? "bad" : undefined}
        />
      </dl>

      <Section title="Başvurular" description={a.averageGpa === null ? undefined : `Başvuranların not ortalaması ortalaması: ${a.averageGpa.toFixed(2)}`}>
        <div className="grid gap-6 lg:grid-cols-2">
          <Chart title="Duruma göre" rows={a.byStatus}>
            <HBarChart data={a.byStatus.map((r) => ({ label: r.label, value: r.count }))} />
          </Chart>
          <Chart title="Fakülteye göre" rows={a.byFaculty}>
            <HBarChart data={a.byFaculty.map((r) => ({ label: r.label, value: r.count }))} />
          </Chart>
          <Chart title="Sınıfa göre" rows={a.byGrade}>
            <VBarChart data={a.byGrade.map((r) => ({ label: r.label, value: r.count }))} />
          </Chart>
          <Chart title="Alana göre" rows={a.byCategory}>
            <VBarChart data={a.byCategory.map((r) => ({ label: r.label, value: r.count }))} />
          </Chart>
        </div>
      </Section>

      <Section
        title="Eğitim ve devam"
        description={`${at.participants} katılımcıdan ${at.meetingThreshold} kişi sertifika eşiğini (${formatPercent(at.threshold, 0)}) karşılıyor.`}
      >
        {at.perSession.length === 0 ? (
          <Empty>Henüz yapılmış eğitim oturumu yok.</Empty>
        ) : (
          <>
            <RateLineChart
              data={at.perSession.map((s) => ({ label: s.label, value: s.rate === null ? null : Math.round(s.rate * 1000) / 10 }))}
              threshold={Math.round(at.threshold * 100)}
            />
            <DataTable
              caption="Oturumlara göre devam"
              head={["Oturum", "Katılan", "Sayılan", "Oran"]}
              rows={at.perSession.map((s) => [s.label, s.attended, s.counted, formatPercent(s.rate)])}
            />
          </>
        )}
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Game Jam">
          {jam.byStatus.length === 0 ? (
            <Empty>Henüz oyun kaydı yok.</Empty>
          ) : (
            <Chart title="Oyunların durumu" rows={jam.byStatus}>
              <VBarChart data={jam.byStatus.map((r) => ({ label: r.label, value: r.count }))} />
            </Chart>
          )}
        </Section>
        <Section title="Hakediş">
          <dl className="grid grid-cols-2 gap-3">
            <Tile label="Onaylı hakediş" value={formatMoney(payouts.approvedTotal)} />
            <Tile label="Ödenen" value={formatMoney(payouts.paidTotal)} />
            <Tile label="Onaylı süre" value={formatMinutes(payouts.approvedMinutes)} />
            <Tile label="Onay bekleyen" value={String(payouts.pendingCount)} hint="hakediş" />
          </dl>
          <Link href={`${base}/hakedis`} className="text-sm underline">
            Hakediş ayrıntıları
          </Link>
        </Section>
      </div>

      <Section title="Yıllar arası karşılaştırma" description="Yönetimine eriştiğiniz yayındaki ve arşivlenmiş etkinlikler. Değişim, bir önceki etkinliğe göredir.">
        {years.length < 2 ? (
          <Empty>Karşılaştırma için en az iki etkinlik gerekir.</Empty>
        ) : (
          <>
            <YearCompareChart data={years.map((y) => ({ label: `${y.year}`, applications: y.applications, confirmed: y.confirmed }))} />
            <DataTable
              caption="Yıllara göre"
              head={["Etkinlik", "Yıl", "Başvuru", "Değişim", "Onaylı", "Takım", "Yayınlanan oyun", "Eğitim saati", "Gider"]}
              rows={years.map((y) => [
                y.name,
                y.year,
                y.applications,
                formatChange(y.change.applications),
                y.confirmed,
                y.teams,
                y.publishedGames,
                y.trainingHours.toLocaleString("tr-TR"),
                formatMoney(y.expense),
              ])}
              highlight={years.findIndex((y) => y.slug === event.slug)}
            />
          </>
        )}
      </Section>
    </div>
  );
}

function Tile({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "bad" }) {
  return (
    <div className="rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800">
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className={`text-2xl font-semibold tabular-nums ${tone === "bad" ? "text-rose-700 dark:text-rose-300" : ""}`}>{value}</dd>
      {hint && <dd className="text-xs text-zinc-500">{hint}</dd>}
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-zinc-500">{children}</p>;
}

/** Grafik + aynı verinin açılır tablosu (renge bağlı kalmadan okunabilsin diye). */
function Chart({ title, rows, children }: { title: string; rows: DistributionRow[]; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">{title}</h3>
      {rows.length === 0 ? (
        <Empty>Veri yok.</Empty>
      ) : (
        <>
          {children}
          <DataTable caption={title} head={["", "Sayı", "Pay"]} rows={rows.map((r) => [r.label, r.count, `%${r.percent.toLocaleString("tr-TR")}`])} collapsed />
        </>
      )}
    </div>
  );
}

function DataTable({
  caption,
  head,
  rows,
  collapsed = false,
  highlight = -1,
}: {
  caption: string;
  head: string[];
  rows: (string | number)[][];
  collapsed?: boolean;
  highlight?: number;
}) {
  const table = (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="text-xs text-zinc-500">
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className={`py-1 pr-3 ${i > 0 ? "text-right" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
          {rows.map((r, ri) => (
            <tr key={ri} className={ri === highlight ? "bg-violet-50 font-medium dark:bg-violet-500/10" : undefined}>
              {r.map((c, ci) => (
                <td key={ci} className={`py-1.5 pr-3 ${ci > 0 ? "text-right tabular-nums" : ""}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  if (!collapsed) return table;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-xs text-zinc-500">Tablo olarak göster</summary>
      <div className="mt-2">{table}</div>
    </details>
  );
}
