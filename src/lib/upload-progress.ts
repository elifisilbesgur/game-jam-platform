// Dosyalı form gönderiminin yüzdesi (tarayıcıda çalışır).
//
// Server action isteğini Next.js `fetch` ile gönderir; `fetch` ise gönderilen miktarı bildirmez. Bu yüzden
// yalnızca dosya taşıyan server action isteği, ilerlemeyi bildiren XMLHttpRequest ile gönderilir ve yanıt
// yine `Response` olarak geri verilir. Adres, başlıklar ve gövde aynıdır; sunucu tarafında bir şey değişmez.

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

function sendWithProgress(request: { url: string; method: string; headers: Headers; body: FormData }, onProgress: (percent: number) => void) {
  return new Promise<Response>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(request.method, request.url);
    xhr.responseType = "arraybuffer";
    request.headers.forEach((value, name) => xhr.setRequestHeader(name, value));
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(uploadPercent(e.loaded, e.total));
    };
    xhr.upload.onload = () => onProgress(100);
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
    return sendWithProgress({ url, method: init?.method ?? "POST", headers, body }, onProgress);
  }
  window.fetch = tracked;
  return stop;
}
