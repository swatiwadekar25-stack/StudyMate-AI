import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    timeBlock: { type: String, required: true },
    topic: { type: String, required: true },
    activityType: {
      type: String,
      enum: ["learning", "practice", "revision"],
      default: "learning",
    },
    durationHours: { type: Number, default: 1 },
    completed: { type: Boolean, default: false },
  },
  { _id: true }
);

const dayPlanSchema = new mongoose.Schema(
  {
    dayNumber: { type: Number, required: true },
    dateLabel: { type: String, required: true },
    focusSummary: { type: String, default: "" },
    sessions: [sessionSchema],
  },
  { _id: true }
);

const studyPlanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    subject: { type: String, required: true, trim: true },
    topics: [{ type: String, trim: true }],
    examDate: { type: Date, required: true },
    dailyHours: { type: Number, required: true, min: 0.5, max: 16 },
    isSuggestedDraft: { type: Boolean, default: true },
    days: [dayPlanSchema],
  },
  { timestamps: true }
);

export default mongoose.model("StudyPlan", studyPlanSchema);
