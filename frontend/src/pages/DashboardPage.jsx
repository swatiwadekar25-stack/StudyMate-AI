
import { useEffect, useState } from "react";
import api from "../services/api";

export default function DashboardPage({ user, progress, onNavigate }) {
  const [tasks, setTasks] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const [taskRes, planRes] = await Promise.all([
          api.get("/planner/tasks"),
          api.get("/planner/plans"),
        ]);

        setTasks(taskRes.data.tasks || []);
        setPlans(planRes.data.plans || []);
      } catch (error) {
        console.error("Dashboard loading failed:", error);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const stats = progress?.stats || {};

  const completedTasks = stats.completedTasks || 0;
  const totalTasks = stats.totalTasks || 0;
  const completedSessions = stats.completedSessions || 0;
  const totalSessions = stats.totalSessions || 0;

  const sessionPercentage = totalSessions
    ? Math.round((completedSessions / totalSessions) * 100)
    : 0;

  const taskPercentage = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  const pendingTasks = tasks
    .filter((task) => !task.completed)
    .sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });

  const upcomingSessions = plans.flatMap((plan) =>
    (plan.days || []).flatMap((day) =>
      (day.sessions || [])
        .filter((session) => !session.completed)
        .map((session) => ({
          ...session,
          subject: plan.subject,
          day: day.dateLabel || `Day ${day.dayNumber}`,
        }))
    )
  ).slice(0, 4);

  const recentAttempts = progress?.recentAttempts || [];

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });

  return (
    <main className="dashboard-page">

      {/* Welcome Section */}
      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">
            YOUR LEARNING SPACE
          </span>

          <h2>
            Good to see you, {user?.name?.split(" ")[0]}!
          </h2>

          <p>
            Stay focused, keep learning and make today count.
          </p>
        </div>

        <div className="welcome-actions">
          <button
            className="dashboard-primary-btn"
            onClick={() => onNavigate("planner")}
          >
            + Plan Study Session
          </button>
        </div>
      </section>

      {/* Statistics */}
      <section className="dashboard-metrics">

        <div className="metric-card metric-purple">
          <span className="metric-icon">📚</span>
          <p>Study Sessions</p>
          <h3>{completedSessions}/{totalSessions}</h3>
          <span className="metric-subtitle">
            Sessions completed
          </span>
        </div>

        <div className="metric-card metric-blue">
          <span className="metric-icon">✓</span>
          <p>Tasks Completed</p>
          <h3>{completedTasks}/{totalTasks}</h3>
          <span className="metric-subtitle">
            {taskPercentage}% completion
          </span>
        </div>

        <div className="metric-card metric-pink">
          <span className="metric-icon">📝</span>
          <p>Summarized Notes</p>
          <h3>{stats.notesCount || 0}</h3>
          <span className="metric-subtitle">
            Notes created
          </span>
        </div>

        <div className="metric-card metric-orange">
          <span className="metric-icon">🏆</span>
          <p>Average Quiz Score</p>
          <h3>{stats.avgQuizPercentage || 0}%</h3>
          <span className="metric-subtitle">
            {stats.attemptsCount || 0} quiz attempts
          </span>
        </div>

      </section>

      {/* Main Dashboard Grid */}
      <section className="dashboard-layout">

        {/* Left Column */}
        <div className="dashboard-main-column">

          {/* Learning Progress */}
          <div className="dashboard-card">
            <div className="dashboard-card-header">
              <div>
                <h3>Learning Progress</h3>
                <p>Your overall study completion</p>
              </div>
              <span className="dashboard-card-icon">📈</span>
            </div>

            <div className="progress-info">
              <strong>{sessionPercentage}%</strong>
              <span>
                {completedSessions} of {totalSessions} sessions
              </span>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${sessionPercentage}%` }}
              />
            </div>

            <div className="progress-footer">
              <span>Study session completion</span>
              <span>{sessionPercentage}%</span>
            </div>
          </div>

          {/* Upcoming Study Sessions */}
          <div className="dashboard-card">
            <div className="dashboard-card-header">
              <div>
                <h3>Study Schedule</h3>
                <p>Your upcoming planned sessions</p>
              </div>

              <button
                className="dashboard-text-btn"
                onClick={() => onNavigate("planner")}
              >
                View All →
              </button>
            </div>

            {upcomingSessions.length === 0 ? (
              <div className="dashboard-empty">
                <span>📅</span>
                <p>No pending study sessions.</p>
                <button onClick={() => onNavigate("planner")}>
                  Create a study plan
                </button>
              </div>
            ) : (
              <div className="dashboard-list">
                {upcomingSessions.map((session, index) => (
                  <div className="schedule-item" key={session._id || index}>
                    <div className="schedule-marker" />

                    <div className="schedule-details">
                      <strong>{session.topic}</strong>
                      <span>
                        {session.subject} · {session.activityType}
                      </span>
                    </div>

                    <div className="schedule-time">
                      <strong>{session.timeBlock}</strong>
                      <span>{session.day}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Quiz Attempts */}
          <div className="dashboard-card">
            <div className="dashboard-card-header">
              <div>
                <h3>Recent Quiz Attempts</h3>
                <p>Track your quiz performance</p>
              </div>

              <button
                className="dashboard-text-btn"
                onClick={() => onNavigate("quiz")}
              >
                View Quizzes →
              </button>
            </div>

            {recentAttempts.length === 0 ? (
              <p className="dashboard-muted">
                No quiz attempts yet. Start your first quiz!
              </p>
            ) : (
              <div className="dashboard-list">
                {recentAttempts.map((attempt, index) => (
                  <div className="quiz-item" key={index}>
                    <div>
                      <strong>{attempt.quizTitle}</strong>
                      <span>{attempt.subject}</span>
                    </div>

                    <span className="quiz-score">
                      {attempt.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Right Column */}
        <aside className="dashboard-side-column">

          {/* Quick Actions */}
          <div className="dashboard-card">
            <h3>Quick Actions</h3>
            <p className="dashboard-card-description">
              Continue your learning journey
            </p>

            <div className="quick-action-grid">
              <button onClick={() => onNavigate("planner")}>
                <span>📅</span>
                Schedule
              </button>

              <button onClick={() => onNavigate("notes")}>
                <span>🤖</span>
                Notes AI
              </button>

              <button onClick={() => onNavigate("quiz")}>
                <span>🧠</span>
                Take Quiz
              </button>

              <button onClick={() => onNavigate("planner")}>
                <span>✓</span>
                Tasks
              </button>
            </div>
          </div>

          {/* Pending Tasks */}
          <div className="dashboard-card">
            <div className="dashboard-card-header">
              <div>
                <h3>To-do List</h3>
                <p>Your pending tasks</p>
              </div>
              <span className="dashboard-card-icon">📋</span>
            </div>

            {loading ? (
              <p className="dashboard-muted">Loading tasks...</p>
            ) : pendingTasks.length === 0 ? (
              <p className="dashboard-muted">
                All caught up! No pending tasks.
              </p>
            ) : (
              <div className="dashboard-list">
                {pendingTasks.slice(0, 5).map((task) => (
                  <div className="todo-item" key={task._id}>
                    <span className="todo-dot" />

                    <div>
                      <strong>{task.title}</strong>
                      <span>
                        {task.subject}
                        {task.dueDate
                          ? ` · Due ${formatDate(task.dueDate)}`
                          : " · No deadline"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              className="dashboard-secondary-btn"
              onClick={() => onNavigate("planner")}
            >
              Manage All Tasks
            </button>
          </div>

          {/* Study Plans */}
          <div className="dashboard-card">
            <div className="dashboard-card-header">
              <div>
                <h3>My Study Plans</h3>
                <p>Your saved plans</p>
              </div>
              <span className="dashboard-card-icon">🎯</span>
            </div>

            <h2 className="plan-count">{plans.length}</h2>
            <p className="dashboard-muted">Saved study plans</p>

            <button
              className="dashboard-secondary-btn"
              onClick={() => onNavigate("planner")}
            >
              Explore Study Plans
            </button>
          </div>

        </aside>
      </section>

    </main>
  );
}
