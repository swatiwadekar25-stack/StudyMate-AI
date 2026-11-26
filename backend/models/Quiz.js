import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctIndex: { type: Number, required: true },
    explanation: { type: String, default: "" },
  },
  { _id: false }
);

const attemptSchema = new mongoose.Schema(
  {
    score: { type: Number, required: true },
    total: { type: Number, required: true },
    percentage: { type: Number, required: true },
    answers: [{ type: Number }],
    attemptedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const quizSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    noteId: { type: mongoose.Schema.Types.ObjectId, ref: "Note", default: null },
    title: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    questions: [questionSchema],
    attempts: [attemptSchema],
  },
  { timestamps: true }
);

export default mongoose.model("Quiz", quizSchema);
