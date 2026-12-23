"use client";

import { useActionState } from "react";
import { Field, FormAlert, SubmitButton, type FormState } from "@/components/form";
import { useKeepValues } from "@/components/use-keep-values";
import { PASSWORD_HINT } from "@/modules/auth/password.schema";
import { changePasswordAction } from "./actions";

const initialState: FormState = {};

export function ChangePasswordForm() {
  const [state, formAction] = useActionState(changePasswordAction, initialState);
  const keep = useKeepValues(formAction, state);
  return (
    <form {...keep} action={formAction} className="flex flex-col gap-4" noValidate>
      <FormAlert message={state.message} />
      <Field
        name="currentPassword"
        label="Mevcut şifre"
        type="password"
        autoComplete="current-password"
        errors={state.fieldErrors?.currentPassword}
      />
      <Field
        name="newPassword"
        label="Yeni şifre"
        type="password"
        autoComplete="new-password"
        hint={PASSWORD_HINT}
        errors={state.fieldErrors?.newPassword}
      />
      <Field
        name="confirmPassword"
        label="Yeni şifre (tekrar)"
        type="password"
        autoComplete="new-password"
        errors={state.fieldErrors?.confirmPassword}
      />
      <SubmitButton pendingText="Kaydediliyor…">Şifreyi değiştir</SubmitButton>
    </form>
  );
}
