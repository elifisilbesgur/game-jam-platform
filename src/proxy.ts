// Korumalı sayfalara gelen isteklerin ön kontrolü.
// Burada yalnızca oturum çerezinin VAR olup olmadığına bakılır; çerezin geçerli
// olup olmadığı sayfada (requireUser) veritabanından doğrulanır.
// Bu sayede çerezi olmayan ziyaretçi sayfa hiç çizilmeden giriş sayfasına gider.

import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/constants";

export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL("/giris", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/panel/:path*", "/sifre-degistir", "/yonetim/:path*"],
};
