-- Existing records predate explicit classification and use the original wound flow.
ALTER TABLE "Assessment"
ADD COLUMN "imageClassification" TEXT NOT NULL DEFAULT 'wound_visible';
