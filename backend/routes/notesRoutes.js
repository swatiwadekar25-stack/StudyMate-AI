

import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";

import {
  summarizeNote,
  getNotes,
  updateNote,
  togglePinNote,
  toggleArchiveNote,
  toggleNoteStatus,
  deleteNote,
} from "../controllers/notesController.js";

const router = Router();

// All note routes require authentication
router.use(protect);

// Create and fetch notes
router.post("/summarize", summarizeNote);
router.get("/", getNotes);

// Update note
router.patch("/:id", updateNote);

// Pin / Unpin
router.patch("/:id/pin", togglePinNote);

// Archive / Restore
router.patch("/:id/archive", toggleArchiveNote);

// Complete / Pending
router.patch("/:id/status", toggleNoteStatus);

// Delete note
router.delete("/:id", deleteNote);

export default router;
