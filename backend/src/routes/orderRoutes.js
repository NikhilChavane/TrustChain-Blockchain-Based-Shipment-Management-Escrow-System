import { Router } from "express";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import {
  createOrder,
  getOrderById,
  listProducts,
  notifyDelivered,
  notifyDeposit,
  notifyShipped,
  sellerOrders,
} from "../controllers/orderController.js";

const router = Router();

router.get("/browse", listProducts);
router.get("/mine", authMiddleware, requireRole("SELLER"), sellerOrders);
router.get("/:id", getOrderById);

router.post("/", authMiddleware, requireRole("SELLER"), createOrder);

router.post("/:id/deposit-notify", authMiddleware, requireRole("BUYER"), notifyDeposit);
router.post("/:id/shipped", authMiddleware, requireRole("SELLER"), notifyShipped);
router.post("/:id/delivered", authMiddleware, requireRole("BUYER"), notifyDelivered);

export default router;
