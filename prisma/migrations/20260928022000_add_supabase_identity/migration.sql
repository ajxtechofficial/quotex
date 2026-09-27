-- Add the stable Supabase Auth identity mapping without changing existing users.
ALTER TABLE "User" ADD COLUMN "supabaseId" TEXT;

CREATE UNIQUE INDEX "User_supabaseId_key" ON "User"("supabaseId");
