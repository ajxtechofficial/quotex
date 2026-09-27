import { PrismaClient, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const ownerId = process.env.LEGACY_OWNER_USER_ID;

  if (!ownerId) {
    throw new Error(
      "LEGACY_OWNER_USER_ID is required; refusing to assign legacy records implicitly."
    );
  }

  const owner = await prisma.user.findUnique({
    where: { id: ownerId },
    select: { id: true, role: true },
  });

  if (!owner) {
    throw new Error(`Legacy owner ${ownerId} does not exist.`);
  }

  if (owner.role !== UserRole.ADMIN) {
    throw new Error(`Legacy owner ${ownerId} must have the ADMIN role.`);
  }

  const [trades, payments] = await prisma.$transaction([
    prisma.$executeRaw`UPDATE "Trade" SET "userId" = ${owner.id} WHERE "userId" IS NULL`,
    prisma.$executeRaw`UPDATE "Payment" SET "userId" = ${owner.id} WHERE "userId" IS NULL`,
  ]);

  console.log(
    `Assigned ${trades} legacy trades and ${payments} legacy payments to admin ${owner.id}.`
  );
}

main()
  .catch((error) => {
    console.error("Legacy owner backfill failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
