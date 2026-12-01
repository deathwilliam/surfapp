-- AlterTable
ALTER TABLE "instructor_profiles" ADD COLUMN     "levels" "StudentLevel"[] DEFAULT ARRAY[]::"StudentLevel"[];

-- CreateTable
CREATE TABLE "rate_limits" (
    "key" VARCHAR(255) NOT NULL,
    "window_start" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "rate_limits_window_start_idx" ON "rate_limits"("window_start");

-- Backfill: only where the free-text specialty says the level explicitly.
-- Everything else stays empty and is set by each instructor in their profile.
UPDATE "instructor_profiles"
SET "levels" = array_append("levels", 'beginner'::"StudentLevel")
WHERE "specialties" ?| ARRAY['Principiantes', 'Niños', 'Familias'];

UPDATE "instructor_profiles"
SET "levels" = array_append("levels", 'advanced'::"StudentLevel")
WHERE "specialties" ?| ARRAY['Surf avanzado', 'Técnica avanzada', 'Competición', 'Surf de olas grandes'];
