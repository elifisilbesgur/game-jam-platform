// Dosyalı form gönderiminin yüzdesi (tarayıcıda çalışır).
//
// Server action isteğini Next.js `fetch` ile gönderir; `fetch` ise gönderilen miktarı bildirmez. Bu yüzden
// yalnızca dosya taşıyan server action isteği, ilerlemeyi bildiren XMLHttpRequest ile gönderilir ve yanıt
// yine `Response` olarak geri verilir. Adres ve başlıklar aynıdır.
//
// Dosyalar toplam 4 MB'ı geçerse önce parça parça /api/yukleme adresine gönderilir, formda yerlerine
// birer anahtar konur (Vercel tek istekte en fazla 4,5 MB kabul eder; bkz. lib/storage/part-token.ts).

import { DIRECT_FORM_BYTES, PART_BYTES, partedValue } from "./upload-parts";

/**
 * Bir formda gönderilebilecek en büyük toplam dosya boyutu. Sunucu en fazla 30 MB'lık istek kabul eder
 * (next.config.ts); kalan 1 MB diğer form alanlarının payıdır.
 */
export const MAX_FORM_FILES_BYTES = 29 * 1024 * 1024;

/** Formdaki seçilmiş dosyaların toplam boyutu (bayt). */
export function totalFileBytes(formData: FormData): number {
  let total = 0;
  for (const value of formData.values()) if (typeof value !== "string") total += value.size;
  return total;
}

/** Gönderilen bayttan yüzde. Yükleme sürerken %100 yazmaması için aşağı yuvarlanır. */
export function uploadPercent(loaded: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.floor((loaded / total) * 100));
}

/** XMLHttpRequest'in tek metin olarak verdiği yanıt başlıklarını ayırır. */
export function parseResponseHeaders(raw: string): Headers {
  const headers = new Headers();
  for (const line of raw.split(/\r?\n/)) {
    const colon = line.indexOf(":");
    if (colon > 0) headers.append(line.slice(0, colon).trim(), line.slice(colon + 1).trim());
  }
  return headers;
}

function sendWithProgress(request: { url: string; method: string; headers: Headers; body: FormData | Blob }, onLoaded: (loaded: number, total: number) => void) {
  return new Promise<Response>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(request.method, request.url);
    xhr.responseType = "arraybuffer";
    request.headers.forEach((value, name) => xhr.setRequestHeader(name, value));
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onLoaded(e.loaded, e.total);
    };
    xhr.upload.onload = () => onLoaded(1, 1);
    xhr.onload = () => {
      const empty = xhr.status === 204 || xhr.status === 205 || xhr.status === 304;
      resolve(
        new Response(empty ? null : xhr.response, {
          status: xhr.status,
          statusText: xhr.statusText,
          headers: parseResponseHeaders(xhr.getAllResponseHeaders()),
        }),
      );
    };
    // fetch de bağlantı hatasında TypeError fırlatır.
    xhr.onerror = xhr.onabort = () => reject(new TypeError("Bağlantı kesildi."));
    xhr.send(request.body);
  });
}

const PART_ATTEMPTS = 3;

/** Dosyayı parça parça gönderir ve anahtarını döndürür. Bağlantı koparsa yalnızca o parça yeniden denenir. */
async function sendInParts(file: File, onSent: (bytes: number) => void): Promise<string> {
  const started = await fetch("/api/yukleme", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ size: file.size }),
  });
  if (!started.ok) throw new Error(`Yükleme başlatılamadı: ${started.status}`);
  const { token } = (await started.json()) as { token: string };
  for (let index = 0; index * PART_BYTES < file.size; index += 1) {
    const offset = index * PART_BYTES;
    const body = file.slice(offset, offset + PART_BYTES);
    for (let attempt = 1; ; attempt += 1) {
      const request = { url: `/api/yukleme?parca=${index}`, method: "PUT", headers: new Headers({ "X-Yukleme": token }), body };
      const response = await sendWithProgress(request, (loaded, total) => onSent(offset + body.size * (loaded / total))).catch(() => null);
      if (response?.ok) break;
      if (attempt === PART_ATTEMPTS) throw new Error(`Parça gönderilemedi: ${response?.status ?? "bağlantı yok"}`);
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  }
  return token;
}

/** Formun kopyası; dosyaların yerinde anahtarları vardır. Yükleme olmazsa anahtar boş kalır, hatayı sunucu gösterir. */
async function replaceFiles(body: FormData, onProgress: (percent: number) => void): Promise<FormData> {
  const total = totalFileBytes(body);
  const result = new FormData();
  let done = 0;
  let failed = false;
  for (const [name, value] of body.entries()) {
    if (typeof value === "string" || value.size === 0) {
      result.append(name, value);
      continue;
    }
    let token = "";
    if (!failed) {
      try {
        token = await sendInParts(value, (sent) => onProgress(uploadPercent(done + sent, total)));
      } catch (err) {
        console.error(err);
        failed = true;
      }
    }
    done += value.size;
    result.append(name, partedValue(token, value.name));
  }
  return result;
}

/**
 * Bundan sonraki ilk dosyalı server action isteğinin ilerlemesini bildirir; diğer istekler olduğu gibi geçer.
 * Döndürdüğü fonksiyon izlemeyi bırakır (istek hiç gönderilmediyse de çağrılmalıdır).
 */
export function trackNextUpload(onProgress: (percent: number) => void): () => void {
  const original = window.fetch;
  const stop = () => {
    if (window.fetch === tracked) window.fetch = original;
  };
  function tracked(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const headers = new Headers(init?.headers);
    const body = init?.body;
    if (!headers.has("next-action") || !(body instanceof FormData) || totalFileBytes(body) === 0) {
      return original.call(window, input, init);
    }
    stop();
    const url = input instanceof Request ? input.url : String(input);
    if (totalFileBytes(body) > DIRECT_FORM_BYTES) {
      return replaceFiles(body, onProgress).then((small) => original.call(window, input, { ...init, body: small }));
    }
    return sendWithProgress({ url, method: init?.method ?? "POST", headers, body }, (loaded, sum) => onProgress(uploadPercent(loaded, sum)));
  }
  window.fetch = tracked;
  return stop;
}
