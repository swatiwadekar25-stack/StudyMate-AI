import { ai, GEMINI_MODEL } from "../config/gemini.js";
import StudyPlan from "../models/StudyPlan.js";
import Task from "../models/Task.js";

const extractJsonObject = (text) => {
  const cleaned = text.replace(/```json|```/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("Model did not return valid JSON");
  }
  return JSON.parse(cleaned.slice(start, end + 1));
};

export const generateStudyPlan = async (req, res) => {
  try {
    const { subject, topics, examDate, dailyHours } = req.body;
    const topicList = Array.isArray(topics)
      ? topics.map((t) => t.trim()).filter(Boolean)
      : String(topics || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);

    if (!subject || topicList.length === 0 || !examDate) {
      return res.status(400).json({ message: "Subject, topics, and examDate are required" });
    }

    const hoursPerDay = Number(dailyHours) || req.user.dailyStudyHours || 3;
    const now = new Date();
    const target = new Date(examDate);
    const msPerDay = 1000 * 60 * 60 * 24;
    const totalDays = Math.max(1, Math.min(30, Math.ceil((target - now) / msPerDay) || 5));

    const prompt = `Create a ${totalDays}-day study schedule for a student.
Subject: ${subject}
Topics: ${topicList.join(", ")}
Daily study budget: ${hoursPerDay} hours/day
Exam date: ${target.toISOString().split("T")[0]}

Include structured learning, hands-on practice, and revision sessions across the days.
Return ONLY a valid JSON object matching this exact schema (no markdown outside JSON):
{
  "days": [
    {
      "dayNumber": 1,
      "dateLabel": "Day 1",
      "focusSummary": "Short summary of day's goal",
      "sessions": [
        {
          "timeBlock": "09:00 - 10:30",
          "topic": "Topic name",
          "activityType": "learning",
          "durationHours": 1.5,
          "completed": false
        }
      ]
    }
  ]
}
Allowed activityType values: "learning", "practice", "revision".`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: { temperature: 0.4 },
    });

    const parsed = extractJsonObject(response.text || "{}");
    const days = Array.isArray(parsed.days) && parsed.days.length > 0 ? parsed.days : [];

    const plan = await StudyPlan.create({
      userId: req.user._id,
      subject: subject.trim(),
      topics: topicList,
      examDate: target,
      dailyHours: hoursPerDay,
      isSuggestedDraft: true,
      days,
    });

    res.status(201).json({ plan });
  } catch (err) {
    res.status(500).json({ message: "Failed to generate study plan", error: err.message });
  }
};

export const getStudyPlans = async (req, res) => {
  try {
    const plans = await StudyPlan.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ plans });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch study plans", error: err.message });
  }
};

export const updateStudyPlan = async (req, res) => {
  try {
    const plan = await StudyPlan.findOne({ _id: req.params.id, userId: req.user._id });
    if (!plan) {
      return res.status(404).json({ message: "Study plan not found" });
    }

    if (req.body.days) plan.days = req.body.days;
    if (typeof req.body.isSuggestedDraft === "boolean") {
      plan.isSuggestedDraft = req.body.isSuggestedDraft;
    }
    if (req.body.subject) plan.subject = req.body.subject;

    await plan.save();
    res.json({ plan });
  } catch (err) {
    res.status(500).json({ message: "Failed to update study plan", error: err.message });
  }
};

export const deleteStudyPlan = async (req, res) => {
  try {
    const deleted = await StudyPlan.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) return res.status(404).json({ message: "Study plan not found" });
    res.json({ message: "Deleted study plan" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete study plan", error: err.message });
  }
};

export const getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ tasks });
  } catch (err) {
    res.status(500).json({ message: "Failed to load tasks", error: err.message });
  }
};

export const createTask = async (req, res) => {
  try {
    const { title, subject, type, dueDate } = req.body;
    const task = await Task.create({
      userId: req.user._id,
      title,
      subject,
      type: type || "assignment",
      dueDate: dueDate ? new Date(dueDate) : undefined,
    });
    res.status(201).json({ task });
  } catch (err) {
    res.status(500).json({ message: "Failed to create task", error: err.message });
  }
};

export const toggleTask = async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
    if (!task) return res.status(404).json({ message: "Task not found" });
    task.completed = !task.completed;
    await task.save();
    res.json({ task });
  } catch (err) {
    res.status(500).json({ message: "Failed to update task", error: err.message });
  }
};
