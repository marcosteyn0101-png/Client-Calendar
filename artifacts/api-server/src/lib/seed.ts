import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { staffTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

const ADMIN_EMAIL = "admin@theweddingcollective.co.za";
const ADMIN_PASSWORD = "TWC2025!";

export async function seedAdminIfNeeded() {
  const existing = await db
    .select({ id: staffTable.id })
    .from(staffTable)
    .where(eq(staffTable.email, ADMIN_EMAIL))
    .limit(1);

  if (existing.length > 0) return;

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await db.insert(staffTable).values({
    name: "Admin",
    email: ADMIN_EMAIL,
    passwordHash,
    role: "admin",
  });

  logger.info({ email: ADMIN_EMAIL }, "Admin account seeded");
}
