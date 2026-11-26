

import { ai, GEMINI_MODEL } from "../config/gemini.js";
import Note from "../models/Note.js";

// Extract JSON safely from Gemini response
const extractJsonObject = (text) => {
  try {
    const cleaned = text.replace(/```json|```/gi, "").trim();
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start === -1 || end === -1) return null;

    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
};

// Generate AI summary and save note
export const summarizeNote = async (req, res) => {
  try {
    const { title, subject, rawContent } = req.body;

    if (!rawContent?.trim()) {
      return res.status(400).json({
        message: "Note content is required",
      });
    }

    const prompt = `
You are an expert study assistant.

Simplify the following study notes for students.

Subject: ${subject || "General"}

Notes:
${rawContent}

Return ONLY valid JSON:
{
  "summary": "Detailed simplified explanation",
  "keyTakeaways": ["Point 1", "Point 2", "Point 3"]
}
`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: { temperature: 0.3 },
    });

    const parsed = extractJsonObject(response.text || "");

    const summary =
      parsed?.summary || response.text?.trim() || "Summary unavailable";

    const keyTakeaways = Array.isArray(parsed?.keyTakeaways)
      ? parsed.keyTakeaways
      : [];

    const note = await Note.create({
      userId: req.user._id,
      title: title?.trim() || `${subject || "Study"} Notes`,
      subject: subject?.trim() || "General",
      rawContent,
      summary,
      keyTakeaways,
    });

    res.status(201).json({
      success: true,
      message: "Note created successfully",
      note,
    });
  } catch (error) {
    console.error("Summarize Note Error:", error.message);

    res.status(500).json({
      message: "Failed to generate summary",
    });
  }
};

// Get all notes
export const getNotes = async (req, res) => {
  try {
    const {
      search,
      subject,
      status,
      priority,
      pinned,
      archived,
      sort = "newest",
    } = req.query;

    const filter = {
      userId: req.user._id,
    };

    if (subject && subject !== "All") {
      filter.subject = subject;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    if (pinned !== undefined) {
      filter.isPinned = pinned === "true";
    }

    if (archived !== undefined) {
      filter.isArchived = archived === "true";
    }

    if (search?.trim()) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { subject: { $regex: search, $options: "i" } },
        { rawContent: { $regex: search, $options: "i" } },
        { summary: { $regex: search, $options: "i" } },
      ];
    }

    const sortOptions = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      alphabetical: { title: 1 },
      updated: { updatedAt: -1 },
    };

    const notes = await Note.find(filter).sort(
      sortOptions[sort] || sortOptions.newest
    );

    res.json({
      success: true,
      count: notes.length,
      notes,
    });
  } catch (error) {
    console.error("Get Notes Error:", error.message);

    res.status(500).json({
      message: "Failed to fetch notes",
    });
  }
};

// Update note
export const updateNote = async (req, res) => {
  try {
    const allowedFields = [
      "title",
      "subject",
      "rawContent",
      "summary",
      "keyTakeaways",
      "priority",
      "status",
      "tags",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (
      updates.rawContent !== undefined &&
      !updates.rawContent.trim()
    ) {
      return res.status(400).json({
        message: "Note content cannot be empty",
      });
    }

    const note = await Note.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user._id,
      },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!note) {
      return res.status(404).json({
        message: "Note not found",
      });
    }

    res.json({
      success: true,
      message: "Note updated successfully",
      note,
    });
  } catch (error) {
    console.error("Update Note Error:", error.message);

    res.status(500).json({
      message: "Failed to update note",
    });
  }
};

// Pin / Unpin note
export const togglePinNote = async (req, res) => {
  try {
    const note = await Note.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!note) {
      return res.status(404).json({
        message: "Note not found",
      });
    }

    note.isPinned = !note.isPinned;
    await note.save();

    res.json({
      success: true,
      message: note.isPinned ? "Note pinned" : "Note unpinned",
      note,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update pin status",
    });
  }
};

// Archive / Restore note
export const toggleArchiveNote = async (req, res) => {
  try {
    const note = await Note.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!note) {
      return res.status(404).json({
        message: "Note not found",
      });
    }

    note.isArchived = !note.isArchived;
    await note.save();

    res.json({
      success: true,
      message: note.isArchived ? "Note archived" : "Note restored",
      note,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update archive status",
    });
  }
};

// Mark note completed / pending
export const toggleNoteStatus = async (req, res) => {
  try {
    const note = await Note.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!note) {
      return res.status(404).json({
        message: "Note not found",
      });
    }

    note.status =
      note.status === "completed" ? "pending" : "completed";

    await note.save();

    res.json({
      success: true,
      message: "Note status updated",
      note,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update note status",
    });
  }
};

// Delete note
export const deleteNote = async (req, res) => {
  try {
    const deleted = await Note.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({
        message: "Note not found",
      });
    }

    res.json({
      success: true,
      message: "Note deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete note",
    });
  }
};
