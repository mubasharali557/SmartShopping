import { PrismaClient } from "@prisma/client";
import { resolveDatabaseUrls } from "./database-url.mjs";

// Reuse one client across hot reloads in development.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const { url } = resolveDatabaseUrls();

export const prisma = globalForPrisma.prisma ?? new PrismaClient(url ? { datasourceUrl: url } : undefined);

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
