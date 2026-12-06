BEGIN;

-- Keep application tables private from Supabase Data API roles.
-- Prisma connects as the server-side table owner and enforces application roles.
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Trade" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Payment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AccessRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Strategy" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VipVideo" ENABLE ROW LEVEL SECURITY;

-- External IDs deduplicate within each member's ledger.
CREATE UNIQUE INDEX "Trade_userId_quotexId_key" ON "Trade"("userId", "quotexId");
CREATE UNIQUE INDEX "Payment_userId_transactionId_key" ON "Payment"("userId", "transactionId");
DROP INDEX "Trade_quotexId_key";
DROP INDEX "Payment_transactionId_key";

COMMIT;
