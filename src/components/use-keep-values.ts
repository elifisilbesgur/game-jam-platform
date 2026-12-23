"use client";

// React, <form action={...}> işlemi bitince formu kendiliğinden sıfırlar; doğrulama hatasında
// kullanıcının yazdıkları da silinirdi. Bu kanca gönderimi kendisi başlatır: hata olursa alanlar
// (seçilen dosya dahil) olduğu gibi kalır, işlem başarılıysa form başlangıç değerlerine döner.

import { startTransition, useEffect, useRef, type FormEvent } from "react";

export function useKeepValues(formAction: (formData: FormData) => void, state: { done?: boolean }) {
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.done) ref.current?.reset();
  }, [state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Basılan düğmenin adı ve değeri de gönderilsin (aynı formda birden fazla düğme olabilir).
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => formAction(formData));
  }

  return { ref, onSubmit };
}
