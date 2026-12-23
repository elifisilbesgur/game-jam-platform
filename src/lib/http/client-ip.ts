// İstemcinin IP adresi (giriş denemesi sınırı, şifre sıfırlama kaydı, halk oyu).
//
// X-Forwarded-For başlığını istemci de gönderebilir; vekil sunucu (Vercel, Nginx) gerçek adresi listenin
// SONUNA ekler. Bu yüzden ilk değer değil, en sağdaki değer alınır: istemcinin uydurduğu adresler solda
// kalır ve hız sınırı her denemede farklı adres yazılarak atlatılamaz. Tek bir güvenilir vekil varsayılır
// (birden çok vekil zincirinde vekil sunucu başlığı kendisi yazmalı ve dışarıdan geleni silmelidir).
// Hız sınırı katmanı (proxy.ts, request-limit.ts) aynı fonksiyonu kullanır.

/** Azure App Service adresi kapı numarasıyla yazar ("203.0.113.7:50123"); kapı her bağlantıda değiştiği için atılır. */
export function stripPort(address: string): string {
  const ipv4 = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/.exec(address);
  const ipv6 = /^\[([^\]]+)\](?::\d+)?$/.exec(address);
  return ipv4?.[1] ?? ipv6?.[1] ?? address;
}

export function getClientIp(headers: Pick<Headers, "get">): string | null {
  const forwarded = headers.get("x-forwarded-for");
  const last = forwarded
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .at(-1);
  if (last) return stripPort(last);
  const real = headers.get("x-real-ip")?.trim();
  return real ? real : null;
}
