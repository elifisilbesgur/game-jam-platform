"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, FormAlert, SubmitButton, type FormState } from "@/components/form";
import { useKeepValues } from "@/components/use-keep-values";
import { PASSWORD_HINT } from "@/modules/auth/password.schema";
import { activateAccountAction } from "./actions";

const initialState: FormState = {};

export function ActivateForm({ token }: { token: string }) {
  const [state, formAction] = useActionState(activateAccountAction, initialState);
  const keep = useKeepValues(formAction, state);

  if (state.done) {
    return (
      <div className="flex flex-col gap-4">
        <FormAlert tone="success" message={state.message} />
        <Link href="/giris" className="text-sm font-medium hover:underline">
          Giriş sayfasına git →
        </Link>
      </div>
    );
  }

  return (
    <form {...keep} action={formAction} className="flex flex-col gap-4" noValidate>
      <FormAlert message={state.message} />
      <input type="hidden" name="token" value={token} />
      <Field name="newPassword" label="Şifre" type="password" autoComplete="new-password" hint={PASSWORD_HINT} errors={state.fieldErrors?.newPassword} />
      <Field name="confirmPassword" label="Şifre (tekrar)" type="password" autoComplete="new-password" errors={state.fieldErrors?.confirmPassword} />
      <SubmitButton pendingText="Kaydediliyor…">Hesabımı etkinleştir</SubmitButton>
    </form>
  );
}
