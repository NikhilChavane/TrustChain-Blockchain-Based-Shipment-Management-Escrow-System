import { Router } from "express";
import { getTrackingByOrderId } from "../controllers/trackingController.js";

const router = Router();

router.get("/:orderId", getTrackingByOrderId);

export default router;
