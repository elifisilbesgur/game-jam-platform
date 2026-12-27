// Parça parça yüklemenin tarayıcı ve sunucunun ortak bildiği kuralları.

/** Bir parçanın boyutu. Vercel'in 4,5 MB'lık istek sınırının altındadır. */
export const PART_BYTES = 4_000_000;

/** Formdaki dosyalar toplamda bunu geçerse parça parça gönderilir; kalan pay diğer form alanlarınındır. */
export const DIRECT_FORM_BYTES = 4_000_000;

const PREFIX = "parcali-dosya:";

/** Formda dosyanın yerine konan metin. `token` boşsa yükleme başarısız olmuştur; sunucu anlaşılır hata gösterir. */
export function partedValue(token: string, fileName: string): string {
  return `${PREFIX}${token}:${encodeURIComponent(fileName)}`;
}

export function parsePartedValue(value: string): { token: string; fileName: string } | null {
  if (!value.startsWith(PREFIX)) return null;
  const [token, name = ""] = value.slice(PREFIX.length).split(":");
  try {
    return { token, fileName: decodeURIComponent(name) };
  } catch {
    return { token: "", fileName: "" };
  }
}
