import { PrismaClient } from "@prisma/client";
import { runtimeDatasourceUrl } from "./prisma-connection";

const prismaClientSingleton = () => {
  const datasourceUrl = runtimeDatasourceUrl(process.env.DATABASE_URL);
  return new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined);
};

declare global {
  var prisma: undefined | ReturnType<typeof prismaClientSingleton>;
}

const prisma = global.prisma ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== "production") global.prisma = prisma;
