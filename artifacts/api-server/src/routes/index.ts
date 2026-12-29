import { Router, type IRouter } from "express";
import adminRouter from "./admin";
import healthRouter from "./health";
import tasksRouter from "./tasks";

const router: IRouter = Router();

router.use(healthRouter);
router.use(tasksRouter);
router.use(adminRouter);

export default router;
