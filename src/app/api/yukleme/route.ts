// Büyük dosyaların parça parça yüklenmesi (docs/file-security.md).
//   POST { size }                       → { token }   yüklemeyi başlatır; giriş ya da doğrulanmış başvuru gerekir
//   PUT  ?parca=N, X-Yukleme: <token>   → 204         tek parçayı yazar
// Parçalar kimseye sunulmaz; dosya ancak form gönderilince birleşir ve bütün yükleme denetimlerinden geçer.

import { NextResponse } from "next/server";
import { z } from "zod";
import { hasApplicantAccess } from "@/lib/auth/applicant";
import { getCurrentSession } from "@/lib/auth/server";
import { AppError, toHttpError } from "@/lib/errors";
import { getClientIp } from "@/lib/http/client-ip";
import { consumeRateLimit } from "@/lib/rate-limit";
import { MAX_PARTED_FILE_BYTES } from "@/lib/storage/part-token";
import { savePart, startPartedUpload } from "@/lib/storage/parts";
import { PART_BYTES } from "@/lib/upload-parts";

const headers = { "Cache-Control": "no-store" };
const error = (status: number, code: string, message: string) => NextResponse.json({ error: { code, message } }, { status, headers });

const startSchema = z.object({ size: z.number().int().positive().max(MAX_PARTED_FILE_BYTES) });

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session && !(await hasApplicantAccess())) return error(401, "UNAUTHORIZED", "Giriş yapmalısınız.");
  const body = startSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return error(400, "VALIDATION", "Dosya en fazla 25 MB olabilir.");
  try {
    const who = session ? session.user.id : `ip:${getClientIp(request.headers) ?? "bilinmiyor"}`;
    await consumeRateLimit(`upload-parts:${who}`, { limit: 60, windowMs: 60 * 60 * 1000 });
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    const { status, body: problem } = toHttpError(err);
    return NextResponse.json(problem, { status, headers });
  }
  return NextResponse.json({ token: startPartedUpload(body.data.size) }, { headers });
}

export async function PUT(request: Request) {
  const invalid = () => error(400, "VALIDATION", "Geçersiz parça.");
  if (Number(request.headers.get("content-length") ?? 0) > PART_BYTES) return invalid();
  const index = Number(new URL(request.url).searchParams.get("parca") ?? NaN);
  const bytes = new Uint8Array(await request.arrayBuffer());
  const saved = await savePart(request.headers.get("x-yukleme") ?? "", index, bytes);
  return saved ? new NextResponse(null, { status: 204, headers }) : invalid();
}
