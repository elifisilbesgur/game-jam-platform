// İşlem kayıtları listesi: konu filtresi, eski/yeni değer ve sayfalama. Etkinlik ve sistem sayfaları ortak kullanır.

import { Pager } from "@/components/pager";
import { formatDateTime } from "@/lib/datetime";
import { PAGE_PARAM, pageHref, parsePage } from "@/lib/pagination";
import { AUDIT_GROUPS, auditLabel, parseAuditGroup } from "@/modules/audit/labels";
import { listAuditLogs } from "@/modules/audit/service";

export async function AuditLogList({
  eventId,
  path,
  query,
}: {
  eventId?: string;
  path: string;
  query: Record<string, string | string[] | undefined>;
}) {
  const group = parseAuditGroup(query.konu);
  const { rows, total, page, pages } = await listAuditLogs({ eventId, group, page: parsePage(query[PAGE_PARAM]) });
  return (
    <div className="flex flex-col gap-4">
      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="konu" className="text-sm font-medium">
            Konu
          </label>
          <select
            id="konu"
            name="konu"
            defaultValue={group ?? ""}
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
          >
            <option value="">Tümü</option>
            {Object.entries(AUDIT_GROUPS).map(([key, g]) => (
              <option key={key} value={key}>
                {g.label}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="rounded-md bg-lime-300 px-4 py-2 font-semibold text-zinc-950 hover:bg-lime-200">
          Listele
        </button>
      </form>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{total.toLocaleString("tr-TR")} kayıt</p>
      {rows.length === 0 ? (
        <p className="text-sm text-zinc-500">Bu konuda kayıt yok.</p>
      ) : (
        <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 text-sm dark:divide-zinc-800 dark:border-zinc-800">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-1 px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">{auditLabel(r.action)}</span>
                <span className="text-xs text-zinc-500">{formatDateTime(r.createdAt)}</span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                {r.actor?.name ?? "Sistem"}
                {!eventId && r.event ? ` · ${r.event.name}` : ""}
              </p>
              {(r.before !== null || r.after !== null) && (
                <details>
                  <summary className="cursor-pointer text-xs text-zinc-500">Eski ve yeni değer</summary>
                  <div className="mt-2 grid gap-3 sm:grid-cols-2">
                    <Value title="Eski" value={r.before} />
                    <Value title="Yeni" value={r.after} />
                  </div>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} pages={pages} prevHref={pageHref(path, query, page - 1)} nextHref={pageHref(path, query, page + 1)} />
    </div>
  );
}

function Value({ title, value }: { title: string; value: unknown }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium">{title}</p>
      <pre tabIndex={0} className="max-h-60 overflow-auto rounded-md bg-zinc-100 p-2 text-xs whitespace-pre-wrap dark:bg-zinc-900">
        {value === null ? "–" : JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}
