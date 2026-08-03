-- Original SQLite migration retained for reference only.
ALTER TABLE "Assessment"
ADD COLUMN "imageClassification" TEXT NOT NULL DEFAULT 'wound_visible';
