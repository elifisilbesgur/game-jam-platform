import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Sunucu yazılımını yanıt başlığında ilan etme.
  poweredByHeader: false,
  partialPrefetching: true,
  agentRules: false,
  // Belge PDF'lerinin yazı tipleri çalışırken okunur; Vercel'de sunucu paketine açıkça eklenmeleri gerekir.
  outputFileTracingIncludes: { "/**": ["./assets/fonts/**"] },
  experimental: {
    agentUpgrade: false,
    // En büyük yükleme eğitim materyali (25 MB); form alanlarıyla birlikte sınır 30 MB.
    serverActions: {
      bodySizeLimit: "30mb",
    },
    // proxy.ts isteği sunucuya aktarırken gövdeyi varsayılan olarak 10 MB'ta keser; bu sınır da aynı olmalı,
    // yoksa 10 MB'ı aşan video, materyal ve oyun yüklemeleri yarım ulaşır ve hata verir.
    proxyClientMaxBodySize: "30mb",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
