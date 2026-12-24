"use client";

// Dosyalı formda yükleme yüzdesi ve gönderim öncesi toplam boyut kontrolü (bkz. lib/upload-progress.ts).

import { useEffect, useRef, useState } from "react";
import { MAX_FORM_FILES_BYTES, totalFileBytes, trackNextUpload } from "@/lib/upload-progress";

export interface UploadState {
  bytes: number;
  percent: number;
}

export function useUploadProgress(pending: boolean) {
  const [upload, setUpload] = useState<UploadState | null>(null);
  const [tooLarge, setTooLarge] = useState(false);
  const stop = useRef<(() => void) | null>(null);

  // İşlem bitince ya da form ekrandan kalkınca izleme bırakılır.
  useEffect(() => {
    if (!pending) return;
    return () => {
      stop.current?.();
      stop.current = null;
    };
  }, [pending]);

  /** Gönderimden hemen önce çağrılır; dosyalar sunucunun kabul edeceğinden büyükse false döner. */
  function begin(formData: FormData): boolean {
    const bytes = totalFileBytes(formData);
    const ok = bytes <= MAX_FORM_FILES_BYTES;
    setTooLarge(!ok);
    setUpload(ok && bytes > 0 ? { bytes, percent: 0 } : null);
    stop.current?.();
    stop.current = ok && bytes > 0 ? trackNextUpload((percent) => setUpload({ bytes, percent })) : null;
    return ok;
  }

  return { upload: pending ? upload : null, tooLarge, begin };
}
