-- Hazır başvuru alanlarının zorunluluğu ve organizatörün eklediği aday kriterleri panelden ayarlanır.
ALTER TABLE "EventSettings"
  ADD COLUMN "requiredApplicationFields" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "extraCriteria" JSONB;

-- Eklenen kriterlere verilen 1-5 puanlar: { "kriter kimliği": puan }
ALTER TABLE "ApplicationReview" ADD COLUMN "extraScores" JSONB;
