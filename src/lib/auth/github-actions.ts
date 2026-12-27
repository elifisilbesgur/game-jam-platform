// GitHub Actions kimliğinin doğrulanması (OpenID Connect).
//
// "Zamanlanmış işler" akışı her çalıştığında GitHub'dan birkaç dakika geçerli, imzalı bir kimlik alır ve
// Bearer olarak gönderir. İmza GitHub'ın herkese açık anahtarıyla, içerik de aşağıdaki kurallarla denetlenir:
// kimlik yalnızca bu deponun main dalındaki o akıştan gelebilir. Böylece GitHub'da gizli anahtar saklanmaz.

import { createPublicKey, verify, type JsonWebKey } from "node:crypto";

const ISSUER = "https://token.actions.githubusercontent.com";
const REPOSITORY = "elifisilbesgur/game-jam-platform";
/** Depo adı başkasına geçse bile değişmeyen kimlik. */
const REPOSITORY_ID = "1498072984";
const WORKFLOW_REF = `${REPOSITORY}/.github/workflows/zamanlanmis-isler.yml@refs/heads/main`;
/** Sunucu saatleri arasındaki küçük farklar için pay (saniye). */
const CLOCK_SKEW = 60;
const KEYS_TTL_MS = 60 * 60 * 1000;
/** Bilinmeyen anahtarla gelen istekler GitHub'a bundan sık sorgu attıramaz. */
const REFETCH_AFTER_MS = 60 * 1000;

type SigningKey = JsonWebKey & { kid?: string };
export type LoadKeys = () => Promise<SigningKey[]>;

async function fetchKeys(): Promise<SigningKey[]> {
  const res = await fetch(`${ISSUER}/.well-known/jwks`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`GitHub anahtarları alınamadı: ${res.status}`);
  return ((await res.json()) as { keys: SigningKey[] }).keys;
}

let cache: { keys: SigningKey[]; at: number } | null = null;

async function cachedKey(kid: string): Promise<SigningKey | undefined> {
  const age = cache ? Date.now() - cache.at : Infinity;
  const known = cache?.keys.find((k) => k.kid === kid);
  if (known && age < KEYS_TTL_MS) return known;
  if (age < REFETCH_AFTER_MS) return undefined;
  cache = { keys: await fetchKeys(), at: Date.now() };
  return cache.keys.find((k) => k.kid === kid);
}

function decode(part: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
    return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** `audience` uygulamanın adresidir: başka bir site için alınmış kimlik burada geçmez. */
export async function isScheduledWorkflowToken(
  token: string,
  audience: string,
  options: { now?: Date; loadKeys?: LoadKeys } = {},
): Promise<boolean> {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [head, body, signature] = parts;
  const header = decode(head);
  const claims = decode(body);
  if (!header || !claims || header.alg !== "RS256" || typeof header.kid !== "string") return false;

  const now = Math.floor((options.now ?? new Date()).getTime() / 1000);
  const valid =
    claims.iss === ISSUER &&
    claims.aud === audience &&
    claims.repository === REPOSITORY &&
    claims.repository_id === REPOSITORY_ID &&
    claims.workflow_ref === WORKFLOW_REF &&
    typeof claims.exp === "number" &&
    claims.exp > now - CLOCK_SKEW &&
    typeof claims.nbf === "number" &&
    claims.nbf <= now + CLOCK_SKEW;
  if (!valid) return false;

  try {
    const { kid } = header;
    const key = options.loadKeys ? (await options.loadKeys()).find((k) => k.kid === kid) : await cachedKey(kid);
    if (!key) return false;
    return verify("RSA-SHA256", Buffer.from(`${head}.${body}`), createPublicKey({ key, format: "jwk" }), Buffer.from(signature, "base64url"));
  } catch (err) {
    console.error("GitHub kimliği doğrulanamadı:", err);
    return false;
  }
}
