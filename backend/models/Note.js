
import mongoose from "mongoose";

const noteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
    },

    rawContent: {
      type: String,
      required: true,
    },

    summary: {
      type: String,
      default: "",
    },

    keyTakeaways: [{ type: String }],

    category: {
      type: String,
      enum: ["Memo", "To-Do", "Reminder"],
      default: "Memo",
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },

    isPinned: {
      type: Boolean,
      default: false,
    },

    isArchived: {
      type: Boolean,
      default: false,
    },

    isCompleted: {
      type: Boolean,
      default: false,
    },

    reminderDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

noteSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model("Note", noteSchema);
