/**
 * Neon'un havuzlu adresini (…-pooler.…) doğrudan adrese çevirir: migrasyon kilidi havuz üzerinden güvenilir
 * çalışmaz. Diğer adresler olduğu gibi kalır.
 */
export function directDatabaseUrl(url: string): string {
  return url.replace(/(@[^/?]*?)-pooler(\.[^/?]*\.neon\.tech)/, "$1$2");
}
