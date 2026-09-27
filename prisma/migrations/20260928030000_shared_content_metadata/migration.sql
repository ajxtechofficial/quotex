ALTER TABLE "Strategy" ADD COLUMN "youtubeVideoId" TEXT;
ALTER TABLE "Strategy" ADD COLUMN "authorId" TEXT;
ALTER TABLE "Strategy" ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "VipVideo" ADD COLUMN "youtubeVideoId" TEXT;
ALTER TABLE "VipVideo" ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "Strategy_published_sortOrder_idx" ON "Strategy"("published", "sortOrder");
CREATE INDEX "VipVideo_published_sortOrder_idx" ON "VipVideo"("published", "sortOrder");

ALTER TABLE "Strategy"
ADD CONSTRAINT "Strategy_authorId_fkey"
FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
