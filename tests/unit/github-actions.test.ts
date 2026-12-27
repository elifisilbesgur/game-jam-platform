import { generateKeyPairSync, sign } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isScheduledWorkflowToken } from "@/lib/auth/github-actions";

const AUDIENCE = "https://site.ornek.com";
const now = new Date("2027-01-01T12:00:00Z");
const seconds = now.getTime() / 1000;
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const other = generateKeyPairSync("rsa", { modulusLength: 2048 });
const loadKeys = async () => [{ ...publicKey.export({ format: "jwk" }), kid: "k1" }];

const claims = {
  iss: "https://token.actions.githubusercontent.com",
  aud: AUDIENCE,
  repository: "elifisilbesgur/game-jam-platform",
  repository_id: "1498072984",
  workflow_ref: "elifisilbesgur/game-jam-platform/.github/workflows/zamanlanmis-isler.yml@refs/heads/main",
  nbf: seconds - 10,
  exp: seconds + 300,
};

function token(changes: Record<string, unknown> = {}, header: Record<string, unknown> = {}, key = privateKey) {
  const encode = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const content = `${encode({ alg: "RS256", kid: "k1", ...header })}.${encode({ ...claims, ...changes })}`;
  return `${content}.${sign("RSA-SHA256", Buffer.from(content), key).toString("base64url")}`;
}
const check = (value: string) => isScheduledWorkflowToken(value, AUDIENCE, { now, loadKeys });

describe("zamanlayıcının GitHub kimliği", () => {
  it("bu deponun main dalındaki zamanlayıcı akışını kabul eder", async () => {
    expect(await check(token())).toBe(true);
  });

  it.each([
    ["başka depo", { repository: "biri/game-jam-platform" }],
    ["aynı adla yeniden açılmış depo", { repository_id: "1" }],
    ["başka dal", { workflow_ref: claims.workflow_ref.replace("heads/main", "heads/deneme") }],
    ["başka akış", { workflow_ref: claims.workflow_ref.replace("zamanlanmis-isler", "ci") }],
    ["başka site için alınmış", { aud: "https://baska.ornek.com" }],
    ["başka yayıncı", { iss: "https://ornek.com" }],
    ["süresi dolmuş", { exp: seconds - 120 }],
    ["henüz başlamamış", { nbf: seconds + 120 }],
    ["süresi olmayan", { exp: undefined }],
  ])("reddeder: %s", async (_name, changes) => {
    expect(await check(token(changes))).toBe(false);
  });

  it("imzası tutmayan, imzasız ya da bozuk kimliği reddeder", async () => {
    expect(await check(token({}, {}, other.privateKey))).toBe(false);
    expect(await check(token({}, { alg: "none" }))).toBe(false);
    expect(await check(token({}, { kid: "k2" }))).toBe(false);
    expect(await check("a.b.c")).toBe(false);
    expect(await check("")).toBe(false);
  });
});
