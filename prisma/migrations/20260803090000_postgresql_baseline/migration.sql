-- PostgreSQL baseline for the hosted WoundSight AI application.
CREATE TABLE "Assessment" (
    "id" TEXT NOT NULL,
    "possibleWoundType" TEXT NOT NULL,
    "imageClassification" TEXT NOT NULL DEFAULT 'wound_visible',
    "severity" TEXT NOT NULL,
    "confidence" INTEGER NOT NULL,
    "confidenceExplanation" TEXT NOT NULL,
    "imageQuality" TEXT NOT NULL,
    "visibleObservationsJson" TEXT NOT NULL,
    "followUpQuestionsJson" TEXT NOT NULL,
    "redFlagsJson" TEXT NOT NULL,
    "recommendedAction" TEXT NOT NULL,
    "notDiagnosis" TEXT NOT NULL,
    "imageSha256" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Assessment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Assessment_createdAt_idx" ON "Assessment"("createdAt");
CREATE INDEX "Assessment_imageSha256_idx" ON "Assessment"("imageSha256");
