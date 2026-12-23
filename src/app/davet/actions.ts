"use server";

import { appUrl } from "@/lib/app-url";
import { errorToFormState, type FormState } from "@/lib/form-state";
import { flushEmailsAfterResponse } from "@/lib/mail/dispatch";
import { respondToInvitation } from "@/modules/applications/selection-service";

export async function respondAction(token: string, accept: boolean): Promise<FormState> {
  try {
    await respondToInvitation(token, accept, appUrl());
  } catch (err) {
    return errorToFormState(err);
  }
  flushEmailsAfterResponse();
  return {
    done: true,
    message: accept
      ? "Katılımınız onaylandı. Etkinlikte görüşmek üzere! Hesabınız yeni açıldıysa şifrenizi, ayrıca gelen e-postadaki bağlantıdan belirleyin; programı panelinizden takip edebilirsiniz."
      : "Cevabınız kaydedildi. Yeriniz yedek listedeki adaya verilecek.",
  };
}
