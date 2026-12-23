import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { jobsInterval, startJobsTimer } from "@/lib/jobs-timer";

describe("uygulama içi zamanlayıcı", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("yalnızca 1–1440 arası tam sayı dakika kabul edilir", () => {
    expect(jobsInterval("20")).toBe(20);
    for (const v of [undefined, "", " ", "0", "-5", "1.5", "abc", "1441"]) expect(jobsInterval(v)).toBeNull();
  });

  it("aralık ya da gizli anahtar yoksa hiç başlamaz", () => {
    expect(startJobsTimer({ CRON_SECRET: "s" })).toBe(false);
    expect(startJobsTimer({ JOBS_INTERVAL_MINUTES: "20" })).toBe(false);
  });

  it("her aralıkta işleri anahtarla çağırır; önceki tur sürüyorsa yenisi atlanır, hata zamanlayıcıyı durdurmaz", async () => {
    let finish: (r: Response) => void = () => {};
    const fetchMock = vi.fn(() => new Promise<Response>((resolve) => void (finish = resolve)));
    vi.stubGlobal("fetch", fetchMock);
    expect(startJobsTimer({ JOBS_INTERVAL_MINUTES: "20", CRON_SECRET: "s", PORT: "8080" })).toBe(true);

    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith("http://127.0.0.1:8080/api/cron/jobs", {
      method: "POST",
      headers: { authorization: "Bearer s" },
    });
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    finish(new Response(null, { status: 200 }));
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    vi.spyOn(console, "error").mockImplementation(() => {});
    finish(new Response(null, { status: 500 }));
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
