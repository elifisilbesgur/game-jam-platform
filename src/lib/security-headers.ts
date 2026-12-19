// Bütün sayfa ve API yanıtlarına eklenen güvenlik başlıkları (proxy.ts her istekte uygular).
// Oyun dosyaları (/oyun-dosyasi) bu başlıkları almaz: onların kendi kum havuzu CSP'si vardır (games/html5.ts).
//
// CSP notu: Next.js sayfa içi başlatma betikleri ve tema betiği satır içidir; nonce kullanmak her sayfayı
// dinamik çizmeye zorlayacağından script-src'de 'unsafe-inline' tutulur. Riski azaltan diğer kurallar:
// dış kaynaktan betik yok ('self'), object-src 'none', base-uri 'self', form-action 'self',
// frame-ancestors 'none'. Kullanıcı içeriği React tarafından kaçışlanır; ham HTML basılmaz.

export interface SecurityHeaderOptions {
  /** Oyunların sunulduğu ayrı köken (iframe kaynağı). */
  gamesOrigin: string;
  /** Uygulama https üzerinden mi yayında? (HSTS ve upgrade-insecure-requests yalnızca o zaman.) */
  https: boolean;
  /** Geliştirme sunucusu: React'in hata ayıklama betikleri için eval ve canlı yenileme bağlantısı gerekir. */
  dev: boolean;
}

/** Tanıtım videosu gömme adresi (oyun sayfası). */
export const VIDEO_EMBED_ORIGIN = "https://www.youtube-nocookie.com";

export function contentSecurityPolicy(o: SecurityHeaderOptions): string {
  const directives: [string, string[]][] = [
    ["default-src", ["'self'"]],
    ["script-src", ["'self'", "'unsafe-inline'", ...(o.dev ? ["'unsafe-eval'"] : [])]],
    ["style-src", ["'self'", "'unsafe-inline'"]],
    ["img-src", ["'self'", "data:", "blob:"]],
    ["font-src", ["'self'"]],
    ["media-src", ["'self'", "blob:"]],
    ["connect-src", ["'self'", ...(o.dev ? ["ws:", "wss:"] : [])]],
    ["frame-src", [o.gamesOrigin, VIDEO_EMBED_ORIGIN]],
    ["worker-src", ["'self'", "blob:"]],
    ["manifest-src", ["'self'"]],
    ["object-src", ["'none'"]],
    ["base-uri", ["'self'"]],
    ["form-action", ["'self'"]],
    ["frame-ancestors", ["'none'"]],
  ];
  const parts = directives.map(([name, values]) => `${name} ${[...new Set(values)].join(" ")}`);
  if (o.https) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

export function securityHeaders(o: SecurityHeaderOptions): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Security-Policy": contentSecurityPolicy(o),
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), fullscreen=(self)",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
  // HSTS yalnızca https yayında: tarayıcı 2 yıl boyunca bu alan adına (ve alt alan adlarına) yalnızca https ile gelir.
  if (o.https) headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains";
  return headers;
}
