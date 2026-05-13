import { Router, type IRouter } from "express";
import { db, locationsTable } from "@workspace/db";
import { ListLocationsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/locations", async (req, res): Promise<void> => {
  const locations = await db.select().from(locationsTable).orderBy(locationsTable.id);
  res.json(ListLocationsResponse.parse(locations));
});

export default router;
