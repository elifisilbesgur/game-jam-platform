// İstemcinin IP adresi. Uygulama bir ters vekil sunucunun (reverse proxy) arkasında
// çalıştığında gerçek adres X-Forwarded-For başlığının ilk değeridir.
// Not: Bu başlık istemci tarafından da gönderilebilir; canlı ortamda vekil sunucu
// başlığı kendisi yazmalı ve dışarıdan geleni silmelidir.

export function getClientIp(headers: Pick<Headers, "get">): string | null {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = headers.get("x-real-ip")?.trim();
  return real ? real : null;
}
