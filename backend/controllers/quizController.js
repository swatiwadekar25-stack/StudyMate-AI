import { ai, GEMINI_MODEL } from "../config/gemini.js";
import Note from "../models/Note.js";
import Quiz from "../models/Quiz.js";

const extractJsonObject = (text) => {
  const cleaned = text.replace(/```json|```/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("Could not parse quiz JSON from model response");
  }
  return JSON.parse(cleaned.slice(start, end + 1));
};

export const generateQuiz = async (req, res) => {
  try {
    const { noteId, subject, content, questionCount = 5 } = req.body;
    let sourceText = content || "";
    let quizSubject = subject || "General";
    let linkedNoteId = null;

    if (noteId) {
      const note = await Note.findOne({ _id: noteId, userId: req.user._id });
      if (!note) return res.status(404).json({ message: "Note not found" });
      sourceText = note.summary || note.rawContent;
      quizSubject = note.subject;
      linkedNoteId = note._id;
    }

    if (!sourceText.trim()) {
      return res.status(400).json({ message: "Provide notes or select a saved note to generate a quiz" });
    }

    const count = Math.max(3, Math.min(10, Number(questionCount) || 5));
    const prompt = `Create ${count} multiple-choice practice questions based on the study material below.
Subject: ${quizSubject}
Material:
${sourceText.slice(0, 6000)}

Return ONLY valid JSON in this exact shape:
{
  "title": "${quizSubject} Practice Quiz",
  "questions": [
    {
      "question": "Question text?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Brief reason why this answer is right"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: { temperature: 0.4 },
    });

    const parsed = extractJsonObject(response.text || "{}");
    const questions = Array.isArray(parsed.questions) ? parsed.questions : [];
    if (questions.length === 0) {
      return res.status(500).json({ message: "No questions generated" });
    }

    const quiz = await Quiz.create({
      userId: req.user._id,
      noteId: linkedNoteId,
      title: parsed.title || `${quizSubject} Quiz`,
      subject: quizSubject,
      questions,
    });

    res.status(201).json({ quiz });
  } catch (err) {
    res.status(500).json({ message: "Failed to generate quiz", error: err.message });
  }
};

export const getQuizzes = async (req, res) => {
  try {
    const quizzes = await Quiz.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ quizzes });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch quizzes", error: err.message });
  }
};

export const submitQuizAttempt = async (req, res) => {
  try {
    const { answers } = req.body;
    const quiz = await Quiz.findOne({ _id: req.params.id, userId: req.user._id });
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    let score = 0;
    const total = quiz.questions.length;
    quiz.questions.forEach((q, idx) => {
      if (Array.isArray(answers) && answers[idx] === q.correctIndex) {
        score += 1;
      }
    });

    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
    const attempt = {
      score,
      total,
      percentage,
      answers: Array.isArray(answers) ? answers : [],
      attemptedAt: new Date(),
    };

    quiz.attempts.push(attempt);
    await quiz.save();

    res.json({ attempt, quiz });
  } catch (err) {
    res.status(500).json({ message: "Failed to submit quiz attempt", error: err.message });
  }
};
