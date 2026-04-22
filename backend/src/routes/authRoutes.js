import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { login, me, register, updateWallet } from "../controllers/authController.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", authMiddleware, me);
router.patch("/wallet", authMiddleware, updateWallet);

export default router;
