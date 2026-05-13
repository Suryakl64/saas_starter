import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

/** Supabase transaction pooler does not support Prisma's default prepared statements. */
function assertPgbouncerParamIfPooler(url: string) {
  if (!/pooler\.supabase\.com/i.test(url)) return;
  if (/[?&]pgbouncer=true(?:&|$)/i.test(url)) return;
  console.warn(
    "[db] DATABASE_URL points at Supabase PgBouncer but is missing `pgbouncer=true`. " +
      "Append ?pgbouncer=true (or &pgbouncer=true) to avoid Postgres error 26000 " +
      '("prepared statement \\"s0\\" does not exist").',
  );
}

assertPgbouncerParamIfPooler(process.env.DATABASE_URL ?? "");

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
