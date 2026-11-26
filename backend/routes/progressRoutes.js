import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getProgressOverview } from "../controllers/progressController.js";

const router = Router();
router.use(protect);

router.get("/", getProgressOverview);

export default router;
