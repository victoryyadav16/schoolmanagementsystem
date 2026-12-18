import "server-only";

import { PrismaClient } from "@prisma/client";

const globalForAuthPrisma = globalThis as unknown as {
  authPrisma: PrismaClient | undefined;
};

function createAuthPrisma() {
  const url =
    process.env.DATABASE_URL ??
    process.env.AUTH_DATABASE_URL ??
    "postgresql://placeholder:placeholder@localhost:5432/sms";

  return new PrismaClient({
    datasources: {
      db: { url },
    },
  });
}

export const authPrisma =
  globalForAuthPrisma.authPrisma ?? createAuthPrisma();

if (process.env.NODE_ENV !== "production") {
  globalForAuthPrisma.authPrisma = authPrisma;
}
