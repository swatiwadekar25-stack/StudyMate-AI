import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  generateStudyPlan,
  getStudyPlans,
  updateStudyPlan,
  deleteStudyPlan,
  getTasks,
  createTask,
  toggleTask,
} from "../controllers/plannerController.js";

const router = Router();
router.use(protect);

router.post("/generate", generateStudyPlan);
router.get("/plans", getStudyPlans);
router.put("/plans/:id", updateStudyPlan);
router.delete("/plans/:id", deleteStudyPlan);

router.get("/tasks", getTasks);
router.post("/tasks", createTask);
router.patch("/tasks/:id/toggle", toggleTask);

export default router;
