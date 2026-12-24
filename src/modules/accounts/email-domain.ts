// E-posta alan adı kontrolü (saf fonksiyonlar).

export function emailDomain(email: string): string {
  const at = email.lastIndexOf("@");
  return at === -1 ? "" : email.slice(at + 1).trim().toLowerCase();
}

/** Etkinlik ayarındaki virgülle ayrılmış alan adları (ör. "ogr.balikesir.edu.tr, balikesir.edu.tr"). */
export function parseDomains(value: string | null | undefined): string[] {
  return [...new Set((value ?? "").toLowerCase().split(",").map((d) => d.trim()).filter(Boolean))];
}

/** Kullanıcıya gösterilen biçim: "@a.edu.tr ya da @b.edu.tr". */
export function domainsLabel(domains: readonly string[]): string {
  return domains.map((d) => `@${d}`).join(" ya da ");
}

/**
 * Alan adı tam olarak eşleşmeli. "ogr.balikesir.edu.tr" izinliyse
 * "kotu-ogr.balikesir.edu.tr" ya da "ogr.balikesir.edu.tr.kotu.com" kabul edilmez.
 */
export function isAllowedStudentEmail(email: string, allowedDomains: readonly string[]): boolean {
  const domain = emailDomain(email);
  return domain !== "" && allowedDomains.some((d) => d.toLowerCase() === domain);
}
