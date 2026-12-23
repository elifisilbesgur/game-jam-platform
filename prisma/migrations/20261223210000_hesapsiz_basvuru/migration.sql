-- Hesap kabulden sonra açılır: başvuru, hesap olmadan doğrulanmış e-postayla yapılabilir.

ALTER TABLE "Application" ADD COLUMN "email" TEXT;
UPDATE "Application" a SET "email" = lower(u."email") FROM "User" u WHERE u."id" = a."userId";
ALTER TABLE "Application" ALTER COLUMN "email" SET NOT NULL;
ALTER TABLE "Application" ALTER COLUMN "userId" DROP NOT NULL;

CREATE UNIQUE INDEX "Application_eventId_email_key" ON "Application"("eventId", "email");
CREATE UNIQUE INDEX "Application_eventId_studentNumber_key" ON "Application"("eventId", "studentNumber");

CREATE TYPE "ApplicantTokenType" AS ENUM ('CODE', 'SESSION', 'LINK');

CREATE TABLE "ApplicantToken" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "type" "ApplicantTokenType" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApplicantToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ApplicantToken_tokenHash_key" ON "ApplicantToken"("tokenHash");
CREATE INDEX "ApplicantToken_eventId_email_type_idx" ON "ApplicantToken"("eventId", "email", "type");
ALTER TABLE "ApplicantToken" ADD CONSTRAINT "ApplicantToken_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
