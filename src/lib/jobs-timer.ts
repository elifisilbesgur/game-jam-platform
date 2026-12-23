// Uygulamanın kendi zamanlayıcısı: barındırma servisinde zamanlanmış iş özelliği yoksa kullanılır.
// JOBS_INTERVAL_MINUTES verilirse sunucu, kendi /api/cron/jobs ucunu bu aralıkla çağırır. İş, dışarıdan
// tetiklenmiş gibi aynı anahtar kontrolünden geçer. Sunucunun uyumaması gerekir (Azure'da "Always On").

/** Geçerli aralık (dakika) ya da kapalıysa null. */
export function jobsInterval(value: string | undefined): number | null {
  const minutes = Number(value);
  return value?.trim() && Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440 ? minutes : null;
}

export function startJobsTimer(source: Record<string, string | undefined> = process.env): boolean {
  const minutes = jobsInterval(source.JOBS_INTERVAL_MINUTES);
  const secret = source.CRON_SECRET;
  if (!minutes || !secret) return false;

  const url = `http://127.0.0.1:${source.PORT ?? "3000"}/api/cron/jobs`;
  let running = false;
  const timer = setInterval(async () => {
    // Önceki çalıştırma bitmediyse bu tur atlanır.
    if (running) return;
    running = true;
    try {
      const res = await fetch(url, { method: "POST", headers: { authorization: `Bearer ${secret}` } });
      if (!res.ok) console.error("Zamanlanmış işler başarısız:", res.status);
    } catch (err) {
      console.error("Zamanlanmış işler çalıştırılamadı:", err);
    } finally {
      running = false;
    }
  }, minutes * 60_000);
  timer.unref();
  return true;
}
