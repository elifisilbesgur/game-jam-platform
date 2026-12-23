// Next.js sunucusu açılırken bir kez çalışır.

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startJobsTimer } = await import("@/lib/jobs-timer");
  startJobsTimer();
}
