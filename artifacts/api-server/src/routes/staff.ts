import bcrypt from "bcryptjs";
import { Router, type IRouter, type Request, type Response } from "express";
import { db, staffTable } from "@workspace/db";
import { bookingsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

function requireAuth(req: Request, res: Response): boolean {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorised" });
    return false;
  }
  return true;
}

router.get("/staff", async (req: Request, res: Response) => {
  if (!requireAuth(req, res)) return;
  const staff = await db
    .select({
      id: staffTable.id,
      name: staffTable.name,
      email: staffTable.email,
      role: staffTable.role,
      createdAt: staffTable.createdAt,
    })
    .from(staffTable)
    .orderBy(staffTable.createdAt);
  res.json(staff);
});

router.post("/staff", async (req: Request, res: Response) => {
  if (!requireAuth(req, res)) return;
  const { name, email, password, role } = req.body ?? {};

  if (!name || !email || !password) {
    res.status(400).json({ error: "Name, email and password are required" });
    return;
  }

  const passwordHash = await bcrypt.hash(password as string, 12);

  try {
    const [created] = await db
      .insert(staffTable)
      .values({
        name: (name as string).trim(),
        email: (email as string).toLowerCase().trim(),
        passwordHash,
        role: (role as string) === "admin" ? "admin" : "staff",
      })
      .returning({
        id: staffTable.id,
        name: staffTable.name,
        email: staffTable.email,
        role: staffTable.role,
        createdAt: staffTable.createdAt,
      });
    res.status(201).json(created);
  } catch {
    res.status(409).json({ error: "A staff member with that email already exists" });
  }
});

router.patch("/staff/:id/password", async (req: Request, res: Response) => {
  if (!requireAuth(req, res)) return;
  const { id } = req.params;
  const { password } = req.body ?? {};

  if (!password || (password as string).length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters" });
    return;
  }

  const passwordHash = await bcrypt.hash(password as string, 12);
  await db.update(staffTable).set({ passwordHash }).where(eq(staffTable.id, id as string));
  res.json({ ok: true });
});

router.delete("/staff/:id", async (req: Request, res: Response) => {
  if (!requireAuth(req, res)) return;
  const { id } = req.params;

  if (id === req.user?.id) {
    res.status(400).json({ error: "You cannot delete your own account" });
    return;
  }

  await db.delete(staffTable).where(eq(staffTable.id, id as string));
  res.json({ ok: true });
});

router.delete("/admin/clear-bookings", async (req: Request, res: Response) => {
  if (!requireAuth(req, res)) return;
  if (req.user?.role !== "admin") {
    res.status(403).json({ error: "Admin only" });
    return;
  }
  await db.delete(bookingsTable);
  res.json({ ok: true });
});

export default router;
