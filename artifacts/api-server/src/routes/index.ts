import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import bookingsRouter from "./bookings";
import importRouter from "./import";
import locationsRouter from "./locations";
import statsRouter from "./stats";
import notificationsRouter from "./notifications";
import staffRouter from "./staff";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(importRouter);
router.use(bookingsRouter);
router.use(locationsRouter);
router.use(statsRouter);
router.use(notificationsRouter);
router.use(staffRouter);

export default router;
