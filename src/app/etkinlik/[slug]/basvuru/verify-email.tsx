"use client";

import { useActionState, useState } from "react";
import { ActionForm, Field, FormAlert, SubmitButton, type FormState } from "@/components/form";
import { useKeepValues } from "@/components/use-keep-values";
import { requestCodeAction, verifyCodeAction } from "./actions";

interface CodeState extends FormState {
  /** Kodun en son gönderildiği adres. */
  sentTo?: string;
}

/** Hesapsız başvurunun ilk adımı: öğrenci e-postası, sonra adrese gelen kod. */
export function VerifyEmail({ eventId, domains }: { eventId: string; domains: string }) {
  const [changing, setChanging] = useState(false);
  const [state, action] = useActionState(async (previous: CodeState, formData: FormData): Promise<CodeState> => {
    const result = await requestCodeAction(eventId, {}, formData);
    if (result.done) setChanging(false);
    return { ...result, sentTo: result.done ? String(formData.get("email")).trim() : previous.sentTo };
  }, {});
  const keep = useKeepValues(action, state);
  const sentTo = changing ? undefined : state.sentTo;

  return (
    <div className="flex max-w-md flex-col gap-6">
      {sentTo && (
        <ActionForm action={verifyCodeAction.bind(null, eventId)}>
          <input type="hidden" name="email" value={sentTo} />
          <p className="text-sm">
            Kodun gönderildiği adres: <strong>{sentTo}</strong>
          </p>
          <Field name="code" label="Doğrulama kodu" inputMode="numeric" autoComplete="one-time-code" hint="E-postanıza gelen 6 haneli kod" />
          <SubmitButton pendingText="Doğrulanıyor…">Devam et</SubmitButton>
        </ActionForm>
      )}

      <form {...keep} action={action} className="flex flex-col gap-4" noValidate>
        <FormAlert message={state.message} tone={state.done ? "success" : "error"} />
        {sentTo ? (
          <>
            <input type="hidden" name="email" value={sentTo} />
            <div className="flex flex-wrap items-center gap-4">
              <SubmitButton variant="secondary" pendingText="Gönderiliyor…">
                Kodu yeniden gönder
              </SubmitButton>
              <button type="button" className="text-sm font-medium underline" onClick={() => setChanging(true)}>
                Adresi değiştir
              </button>
            </div>
          </>
        ) : (
          <>
            <Field
              name="email"
              label="Öğrenci e-postası"
              type="email"
              autoComplete="email"
              hint={domains ? `${domains} uzantılı adresiniz` : undefined}
              errors={state.fieldErrors?.email}
            />
            <SubmitButton pendingText="Gönderiliyor…">Kod gönder</SubmitButton>
          </>
        )}
      </form>
    </div>
  );
}
