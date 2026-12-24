import { afterEach, describe, expect, it, vi } from "vitest";
import { backupBuckets } from "../../scripts/backup-common";

function setBuckets(publicName: string, privateName: string, games: string) {
  vi.stubEnv("S3_BUCKET_PUBLIC", publicName);
  vi.stubEnv("S3_BUCKET_PRIVATE", privateName);
  vi.stubEnv("S3_BUCKET_GAMES", games);
}

describe("yedeklenecek kovalar", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("ayrı kovaların hepsini alır", () => {
    setBuckets("a", "b", "c");
    expect(backupBuckets()).toEqual(["a", "b", "c"]);
  });

  it("üçü aynı kovaysa bir kez alır", () => {
    setBuckets("tek", "tek", "tek");
    expect(backupBuckets()).toEqual(["tek"]);
  });
});
