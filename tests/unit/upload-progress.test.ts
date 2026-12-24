import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../../next.config";
import { MAX_FORM_FILES_BYTES, parseResponseHeaders, totalFileBytes, trackNextUpload, uploadPercent } from "@/lib/upload-progress";
import { UPLOAD_RULES } from "@/lib/storage/validate";

const MB = 1024 * 1024;
const withFile = (size: number) => {
  const data = new FormData();
  data.set("caption", "açılış");
  data.set("file", new File([new Uint8Array(size)], "video.mp4"));
  return data;
};

describe("yükleme yüzdesi", () => {
  it("yalnızca dosyaların boyutunu toplar", () => {
    expect(totalFileBytes(withFile(1200))).toBe(1200);
    expect(totalFileBytes(new FormData())).toBe(0);
  });

  it("bitmeden %100 göstermez, sınırların dışına çıkmaz", () => {
    expect(uploadPercent(0, 1000)).toBe(0);
    expect(uploadPercent(999, 1000)).toBe(99);
    expect(uploadPercent(1000, 1000)).toBe(100);
    expect(uploadPercent(5, 0)).toBe(0);
  });

  it("yanıt başlıklarını ayırır", () => {
    const headers = parseResponseHeaders("content-type: text/x-component\r\nx-action-redirect: /panel;push\r\n");
    expect(headers.get("content-type")).toBe("text/x-component");
    expect(headers.get("x-action-redirect")).toBe("/panel;push");
  });

  it("sunucu ve proxy sınırları eşittir; en büyük dosya türü ikisine de sığar", () => {
    expect(nextConfig.experimental?.serverActions?.bodySizeLimit).toBe("30mb");
    expect(nextConfig.experimental?.proxyClientMaxBodySize).toBe("30mb");
    expect(MAX_FORM_FILES_BYTES).toBeLessThan(30 * MB);
    expect(Math.max(...Object.values(UPLOAD_RULES).map((r) => r.maxBytes))).toBeLessThanOrEqual(MAX_FORM_FILES_BYTES);
  });
});

describe("isteğin izlenmesi", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("dosyasız istekler olduğu gibi geçer, bırakılınca fetch eski hâline döner", async () => {
    const original = vi.fn(async () => new Response("tamam"));
    const win = { fetch: original as unknown as typeof fetch };
    vi.stubGlobal("window", win);
    const stop = trackNextUpload(() => {});
    expect(win.fetch).not.toBe(original);
    await win.fetch("/sayfa", { method: "POST", headers: { "next-action": "x" }, body: new FormData() });
    await win.fetch("/sayfa", { method: "POST", body: withFile(10) });
    expect(original).toHaveBeenCalledTimes(2);
    stop();
    expect(win.fetch).toBe(original);
  });
});
