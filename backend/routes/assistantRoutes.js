
import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { chatWithAssistant } from "../controllers/assistantController.js";

const router = Router();

router.use(protect);

router.post("/chat", chatWithAssistant);

export default router;

