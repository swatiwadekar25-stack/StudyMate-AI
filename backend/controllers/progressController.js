import StudyPlan from "../models/StudyPlan.js";
import Note from "../models/Note.js";
import Quiz from "../models/Quiz.js";
import Task from "../models/Task.js";

export const getProgressOverview = async (req, res) => {
  try {
    const userId = req.user._id;
    const [plans, notes, quizzes, tasks] = await Promise.all([
      StudyPlan.find({ userId }),
      Note.find({ userId }),
      Quiz.find({ userId }),
      Task.find({ userId }),
    ]);

    let totalSessions = 0;
    let completedSessions = 0;
    plans.forEach((plan) => {
      plan.days.forEach((day) => {
        day.sessions.forEach((s) => {
          totalSessions += 1;
          if (s.completed) completedSessions += 1;
        });
      });
    });

    const allAttempts = quizzes.flatMap((q) =>
      q.attempts.map((a) => ({
        quizTitle: q.title,
        subject: q.subject,
        score: a.score,
        total: a.total,
        percentage: a.percentage,
        attemptedAt: a.attemptedAt,
      }))
    );

    const avgQuizPercentage =
      allAttempts.length > 0
        ? Math.round(
            allAttempts.reduce((sum, item) => sum + item.percentage, 0) / allAttempts.length
          )
        : 0;

    const completedTasks = tasks.filter((t) => t.completed).length;

    res.json({
      stats: {
        plansCount: plans.length,
        completedSessions,
        totalSessions,
        notesCount: notes.length,
        quizzesCount: quizzes.length,
        attemptsCount: allAttempts.length,
        avgQuizPercentage,
        completedTasks,
        totalTasks: tasks.length,
      },
      recentAttempts: allAttempts.slice(-5).reverse(),
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to load progress", error: err.message });
  }
};
