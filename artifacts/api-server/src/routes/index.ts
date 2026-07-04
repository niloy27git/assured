import { Router, type IRouter } from "express";
import healthRouter from "./health";
import dashboardRouter from "./dashboard";
import obligationsRouter from "./obligations";
import policiesRouter from "./policies";
import incidentsRouter from "./incidents";
import ratiosRouter from "./ratios";
import recordsRouter from "./records";
import qipRouter from "./qip";
import approvalsRouter from "./approvals";
import auditLogRouter from "./audit-log";

const router: IRouter = Router();

router.use(healthRouter);
router.use(dashboardRouter);
router.use(obligationsRouter);
router.use(policiesRouter);
router.use(incidentsRouter);
router.use(ratiosRouter);
router.use(recordsRouter);
router.use(qipRouter);
router.use(approvalsRouter);
router.use(auditLogRouter);

export default router;
