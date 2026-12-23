"use client";

import { useActionState } from "react";
import { Field, FormAlert, SubmitButton, type FormState } from "@/components/form";
import { useKeepValues } from "@/components/use-keep-values";
import { forgotPasswordAction } from "./actions";

const initialState: FormState = {};

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(forgotPasswordAction, initialState);
  const keep = useKeepValues(formAction, state);

  if (state.done) return <FormAlert tone="success" message={state.message} />;

  return (
    <form {...keep} action={formAction} className="flex flex-col gap-4" noValidate>
      <FormAlert message={state.message} />
      <Field name="email" label="E-posta" type="email" autoComplete="email" errors={state.fieldErrors?.email} />
      <SubmitButton pendingText="Gönderiliyor…">Sıfırlama bağlantısı gönder</SubmitButton>
    </form>
  );
}
