-- AlterTable
ALTER TABLE "cities" ADD COLUMN     "photo_id" UUID;

-- AlterTable
ALTER TABLE "places" ADD COLUMN     "photo_id" UUID;

-- CreateIndex
CREATE INDEX "cities_photo_id_idx" ON "cities"("photo_id");

-- CreateIndex
CREATE INDEX "places_photo_id_idx" ON "places"("photo_id");

-- AddForeignKey
ALTER TABLE "cities" ADD CONSTRAINT "cities_photo_id_fkey" FOREIGN KEY ("photo_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "places" ADD CONSTRAINT "places_photo_id_fkey" FOREIGN KEY ("photo_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
