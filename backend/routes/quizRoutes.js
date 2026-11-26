import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { generateQuiz, getQuizzes, submitQuizAttempt } from "../controllers/quizController.js";

const router = Router();
router.use(protect);

router.post("/generate", generateQuiz);
router.get("/", getQuizzes);
router.post("/:id/attempt", submitQuizAttempt);

export default router;
