/**
 * Recovery tool for a forgotten admin password. Run on the server:
 *
 *   npm run admin:reset-password -- <username> [newPassword]
 *
 * Without newPassword a random one is generated and printed. All existing sessions are signed out.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

async function main() {
  const [username, given] = process.argv.slice(2);
  if (!username) {
    const admins = await prisma.admin.findMany({ select: { username: true } });
    console.log("Usage: npm run admin:reset-password -- <username> [newPassword]");
    console.log("Admins:", admins.map((a) => a.username).join(", ") || "(none - run npm run db:seed)");
    process.exit(1);
  }
  const password = given || `${crypto.randomBytes(12).toString("base64url")}9a`;
  if (password.length < 8) throw new Error("Password must be at least 8 characters.");
  const admin = await prisma.admin.update({
    where: { username: username.toLowerCase() },
    data: { passwordHash: await bcrypt.hash(password, 12), sessionVersion: { increment: 1 }, passwordChangedAt: null },
  });
  console.log(`Password reset for "${admin.username}".`);
  if (!given) console.log(`New password: ${password}`);
}

main()
  .catch((err) => {
    console.error(err.code === "P2025" ? "No admin with that username." : err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
