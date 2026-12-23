import { Suspense } from "react";
import { ActionForm, Field, SubmitButton, TextArea } from "@/components/form";
import { prisma } from "@/lib/db";
import { CATEGORY_LABELS, CRITERION_LABELS } from "@/modules/applications/labels";
import { CRITERIA } from "@/modules/applications/scoring/types";
import { dictionaryFromSettings, scoringConfigFromSettings } from "@/modules/applications/selection";
import { loadManagedEvent } from "@/modules/events/guard";
import { Loading, NoAccess, ReadOnlyNotice, Section } from "../../ui";
import { saveScoringAction } from "../basvurular/actions";

export default function ScoringPage({ params }: PageProps<"/yonetim/etkinlikler/[slug]/puanlama">) {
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
  const canEdit = canDo("event.edit");

  const settings = await prisma.eventSettings.findUniqueOrThrow({ where: { eventId: event.id } });
  const config = scoringConfigFromSettings(settings);
  const dict = dictionaryFromSettings(settings.gameKeywords);

  return (
    <ActionForm action={saveScoringAction.bind(null, event.id)} className="flex flex-col gap-6">
      {!canEdit && <ReadOnlyNotice archived={event.status === "ARCHIVED"} />}
      {(["PROGRAMMER", "DESIGNER"] as const).map((category) => (
        <Section key={category} title={`${CATEGORY_LABELS[category]} ağırlıkları`} description="Aşağıdaki ek kriterlerle birlikte toplam 100 olmalı; değilse kaydedilmez. Kullanmak istemediğiniz kritere 0 verin.">
          <div className="grid gap-4 sm:grid-cols-3">
            {CRITERIA.map((key) => (
              <Field
                key={key}
                name={`${category}_${key}`}
                label={CRITERION_LABELS[key]}
                type="number"
                min={0}
                max={100}
                defaultValue={config.weights[category][key]}
                disabled={!canEdit}
              />
            ))}
          </div>
        </Section>
      ))}

      <Section
        title="Ek kriterler"
        description="Kendi kriterinizi ekleyin; organizatörler onu da 1–5 arası puanlar. Bir kriteri kaldırmak için adını silin. Kriter eklenmeden önce verilen puanlarda kalan kriterler 100'e tamamlanır."
      >
        {[...(config.extra ?? []), ...(canEdit ? [{ id: "yeni", label: "", weights: { PROGRAMMER: "", DESIGNER: "" } }] : [])].map((c) => (
          <div key={c.id} className="grid gap-4 sm:grid-cols-3">
            <Field
              name={`criterion_${c.id}_label`}
              label={c.id === "yeni" ? "Yeni kriter (isteğe bağlı)" : "Kriter adı"}
              required={false}
              defaultValue={c.label}
              disabled={!canEdit}
            />
            {(["PROGRAMMER", "DESIGNER"] as const).map((category) => (
              <Field
                key={category}
                name={`criterion_${c.id}_${category}`}
                label={`${CATEGORY_LABELS[category]} ağırlığı`}
                type="number"
                min={0}
                max={100}
                required={false}
                defaultValue={c.weights[category]}
                disabled={!canEdit}
              />
            ))}
          </div>
        ))}
      </Section>

      <Section
        title="Oyun sözlüğü"
        description="GitHub depolarının adı, açıklaması, etiketleri ve dili bu kelimelerle taranır. Güçlü kelime 3, zayıf kelime 1 puan; 3 puana ulaşan depo oyun deposu sayılır."
      >
        <TextArea name="strong" label="Güçlü kelimeler (virgülle)" rows={3} defaultValue={dict.strong.join(", ")} disabled={!canEdit} />
        <TextArea name="weak" label="Zayıf kelimeler (virgülle)" rows={3} defaultValue={dict.weak.join(", ")} disabled={!canEdit} />
      </Section>

      {canEdit && <SubmitButton>Puanlama ayarlarını kaydet</SubmitButton>}
    </ActionForm>
  );
}
