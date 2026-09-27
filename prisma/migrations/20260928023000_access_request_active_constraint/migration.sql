-- Keep request history while allowing only one active request per user.
CREATE INDEX "AccessRequest_createdAt_idx" ON "AccessRequest"("createdAt");

CREATE UNIQUE INDEX "AccessRequest_one_pending_per_user_key"
ON "AccessRequest"("userId")
WHERE "status" = 'PENDING';
