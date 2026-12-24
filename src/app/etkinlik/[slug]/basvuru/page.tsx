import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm, Checkbox, Field, FileField, Select, SubmitButton, TextArea } from "@/components/form";
import { getApplicant } from "@/lib/auth/applicant";
import { formatDateTime } from "@/lib/datetime";
import { prisma } from "@/lib/db";
import { fileUrl } from "@/lib/storage/files";
import { domainsLabel, parseDomains } from "@/modules/accounts/email-domain";
import { CATEGORY_OPTIONS } from "@/modules/applications/application.schema";
import { fieldName, type DynamicField } from "@/modules/applications/dynamic-fields";
import { APPLICATION_STATUS_LABELS, canWithdraw, WITHDRAWABLE } from "@/modules/applications/eligibility";
import { OPTIONAL_FIELDS, type OptionalField } from "@/modules/applications/optional-fields";
import { loadApplyContext } from "@/modules/applications/service";
import { getEventBySlug, isPhaseOpen } from "@/modules/events/queries";
import { leaveApplicationAction, submitApplicationAction, withdrawApplicationAction } from "./actions";
import { VerifyEmail } from "./verify-email";

export const metadata: Metadata = { title: "Başvuru" };

export default function ApplyPage({ params, searchParams }: PageProps<"/etkinlik/[slug]/basvuru">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-10">
      <Suspense fallback={<p className="text-sm text-zinc-500">Yükleniyor…</p>}>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/etkinlik/[slug]/basvuru">, "params" | "searchParams">) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event || event.status === "DRAFT") notFound();

  const header = (
    <div className="flex flex-col gap-1">
      <Link href={`/etkinlik/${slug}`} className="text-sm text-zinc-500 hover:underline">
        ← {event.name}
      </Link>
      <h1 className="text-2xl font-semibold">Başvuru formu</h1>
    </div>
  );

  const applicant = await getApplicant(event.id);
  if (!applicant) {
    const [settings, open] = await Promise.all([
      prisma.eventSettings.findUnique({ where: { eventId: event.id }, select: { allowedEmailDomain: true } }),
      isPhaseOpen(event.id, "APPLICATION"),
    ]);
    return (
      <>
        {header}
        <p className="text-sm">
          {open
            ? "Başvurmak için hesap gerekmez. Öğrenci e-postanıza gelen kodu yazınca form açılır. Kabul edilirseniz hesabınız kendiliğinden açılır. Daha önce başvurduysanız aynı yolla başvurunuzu görürsünüz."
            : "Başvuru dönemi açık değil. Daha önce başvurduysanız, öğrenci e-postanıza gelen kodla başvurunuzun durumunu görebilirsiniz. Başvurusu olmayan adrese kod gönderilmez."}
        </p>
        <VerifyEmail eventId={event.id} domains={domainsLabel(parseDomains(settings?.allowedEmailDomain))} />
        <p className="text-sm">
          Hesabınız varsa{" "}
          <Link href="/giris" className="font-medium underline">
            giriş yapın
          </Link>
          .
        </p>
      </>
    );
  }

  const ctx = await loadApplyContext(event.id, applicant);
  const existing = ctx.existing;
  const competition = ctx.event.phases[0];
  const withdrawable =
    existing &&
    WITHDRAWABLE.includes(existing.status) &&
    canWithdraw({ eventStatus: event.status, competitionEndsAt: competition?.endsAt ?? null, now: new Date() });
  const optional = (key: OptionalField) => {
    const required = Boolean(ctx.event.settings?.requiredApplicationFields.includes(key));
    return { required, label: required ? OPTIONAL_FIELDS[key] : `${OPTIONAL_FIELDS[key]} (isteğe bağlı)` };
  };
  // Ana sayfadaki karakter seçiminden gelen kategori forma işlenir; öğrenci isterse değiştirir.
  const { kategori } = await searchParams;
  const chosen = CATEGORY_OPTIONS.find((c) => c.value === kategori);
  const answerOf = (fieldId: string) => existing?.answers.find((a) => a.fieldId === fieldId)?.value;

  return (
    <>
      {header}

      {!applicant.userId && (
        <form action={leaveApplicationAction} className="flex flex-wrap items-center gap-3 text-sm">
          <span>
            Doğrulanan e-posta: <strong>{applicant.email}</strong>
          </span>
          <button type="submit" className="font-medium underline">
            Bu sayfadan çık
          </button>
        </form>
      )}

      {existing && (
        <div className="rounded-md border border-zinc-200 px-4 py-3 text-sm dark:border-zinc-800">
          <p>
            Durum: <strong>{APPLICATION_STATUS_LABELS[existing.status]}</strong>
          </p>
          <p className="text-zinc-500">
            Gönderildi: {formatDateTime(existing.submittedAt)} · Son güncelleme: {formatDateTime(existing.updatedAt)}
          </p>
          <p>
            Transkript:{" "}
            {applicant.userId ? (
              <a href={fileUrl(existing.transcriptFile.id)} className="underline" target="_blank" rel="noopener noreferrer">
                {existing.transcriptFile.originalName}
              </a>
            ) : (
              existing.transcriptFile.originalName
            )}
          </p>
        </div>
      )}

      {ctx.blocker && (
        <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {ctx.blocker}
          {existing ? " Başvurunuz bu haliyle değerlendirilecek." : ""}
        </p>
      )}

      {ctx.editable && (
        <ActionForm action={submitApplicationAction.bind(null, event.id)}>
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-2 font-medium">Kişisel bilgiler</legend>
            <Field name="fullName" label="Ad soyad" defaultValue={existing?.fullName ?? (ctx.linkedUserId || applicant.userId ? ctx.account?.name : null) ?? ""} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                name="studentNumber"
                label="Öğrenci numarası"
                inputMode="numeric"
                defaultValue={existing?.studentNumber ?? (ctx.linkedUserId ? ctx.account?.studentNumber : null) ?? ""}
              />
              <Field name="phone" label="Telefon" type="tel" autoComplete="tel" defaultValue={existing?.phone ?? ""} />
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">E-posta: {applicant.email}</p>
          </fieldset>

          <fieldset className="flex flex-col gap-4">
            <legend className="mb-2 font-medium">Öğrenim bilgileri</legend>
            <Select
              name="departmentId"
              label="Fakülte / bölüm"
              defaultValue={existing?.departmentId ?? ""}
              options={[
                { value: "", label: "Seçin" },
                ...ctx.departments.map((d) => ({ value: d.id, label: `${d.faculty.name} — ${d.name}` })),
              ]}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <Select
                name="grade"
                label="Sınıf"
                defaultValue={existing ? String(existing.grade) : ""}
                options={[{ value: "", label: "Seçin" }, ...[1, 2, 3, 4, 5, 6].map((g) => ({ value: String(g), label: `${g}. sınıf` }))]}
              />
              <Field
                name="gpa"
                label="Genel not ortalaması"
                inputMode="decimal"
                hint="4'lük sistemde, ör. 3,25"
                defaultValue={existing ? String(existing.gpa) : ""}
              />
              <Select
                name="category"
                label="Kategori"
                defaultValue={existing?.category ?? chosen?.value ?? ""}
                options={[{ value: "", label: "Seçin" }, ...CATEGORY_OPTIONS]}
              />
            </div>
            <FileField
              name="transcript"
              label={existing ? "Yeni transkript (değiştirmek istemiyorsanız boş bırakın)" : "Transkript"}
              accept="application/pdf"
              hint="PDF, en fazla 10 MB. Yalnızca siz ve etkinlik organizatörleri görebilir."
              required={!existing}
            />
          </fieldset>

          <fieldset className="flex flex-col gap-4">
            <legend className="mb-2 font-medium">Deneyim</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field name="githubUrl" {...optional("githubUrl")} hint="Kullanıcı adı ya da github.com adresi" defaultValue={existing?.githubUrl ?? ""} />
              <Field name="portfolioUrl" type="url" {...optional("portfolioUrl")} defaultValue={existing?.portfolioUrl ?? ""} />
            </div>
            <TextArea name="experience" {...optional("experience")} defaultValue={existing?.experience} />
            <TextArea name="technologies" {...optional("technologies")} rows={3} defaultValue={existing?.technologies} />
            <TextArea name="motivation" {...optional("motivation")} defaultValue={existing?.motivation} />
          </fieldset>

          {ctx.fields.length > 0 && (
            <fieldset className="flex flex-col gap-4">
              <legend className="mb-2 font-medium">Ek sorular</legend>
              {ctx.fields.map((f) => (
                <DynamicInput key={f.id} field={f} value={answerOf(f.id)} />
              ))}
            </fieldset>
          )}

          <SubmitButton pendingText="Gönderiliyor…">{existing ? "Başvurumu güncelle" : "Başvuruyu gönder"}</SubmitButton>
        </ActionForm>
      )}

      {withdrawable && (
        <details className="rounded-md border border-zinc-200 px-4 py-3 text-sm dark:border-zinc-800">
          <summary className="cursor-pointer font-medium">
            {existing.status === "CONFIRMED" ? "Katılımdan ayrıl" : "Başvurumu geri çek"}
          </summary>
          <ActionForm action={withdrawApplicationAction.bind(null, event.id)} className="mt-3 flex flex-col gap-3">
            <p className="text-zinc-600 dark:text-zinc-400">
              Bu işlem geri alınamaz ve bu etkinliğe yeniden başvuramazsınız. Yeriniz varsa boşalır, takımdaysanız takımdan çıkarılırsınız.
            </p>
            <Checkbox name="confirm" label="Anladım, ayrılmak istiyorum" />
            <SubmitButton variant="danger" pendingText="İşleniyor…">
              {existing.status === "CONFIRMED" ? "Katılımdan ayrıl" : "Başvurumu geri çek"}
            </SubmitButton>
          </ActionForm>
        </details>
      )}
    </>
  );
}

function DynamicInput({ field, value }: { field: DynamicField; value?: string }) {
  const name = fieldName(field.id);
  const label = field.required ? field.label : `${field.label} (isteğe bağlı)`;
  switch (field.type) {
    case "TEXTAREA":
      return <TextArea name={name} label={label} defaultValue={value} required={field.required} />;
    case "SELECT":
      return (
        <Select
          name={name}
          label={label}
          defaultValue={value ?? ""}
          options={[{ value: "", label: "Seçin" }, ...field.options.map((o) => ({ value: o, label: o }))]}
        />
      );
    case "CHECKBOX":
      return <Checkbox name={name} label={field.label} defaultChecked={value === "Evet"} />;
    case "NUMBER":
      return <Field name={name} label={label} inputMode="decimal" defaultValue={value} required={field.required} />;
    case "URL":
      return <Field name={name} label={label} type="url" defaultValue={value} required={field.required} />;
    default:
      return <Field name={name} label={label} defaultValue={value} required={field.required} />;
  }
}
