
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";

const activityColors = {
  learning: "learning",
  practice: "practice",
  revision: "revision",
};

const emptySession = {
  timeBlock: "17:00 - 18:00",
  topic: "",
  activityType: "learning",
  durationHours: 1,
  completed: false,
};

export default function PlannerPage({
  defaultHours = 3,
  onDataChange,
}) {
  const [subject, setSubject] = useState("JavaScript");
  const [topics, setTopics] = useState(
    "Variables, Functions, Arrays, Objects, Promises"
  );

  const [examDate, setExamDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 5);
    return date.toISOString().split("T")[0];
  });

  const [dailyHours, setDailyHours] = useState(defaultHours);
  const [plans, setPlans] = useState([]);
  const [activePlan, setActivePlan] = useState(null);
  const [tasks, setTasks] = useState([]);

  const [view, setView] = useState("week");
  const [selectedDay, setSelectedDay] = useState(0);
  const [showGenerator, setShowGenerator] = useState(false);
  const [showAddSession, setShowAddSession] = useState(false);
  const [newSession, setNewSession] = useState(emptySession);

  const [taskTitle, setTaskTitle] = useState("");
  const [taskSubject, setTaskSubject] = useState("JavaScript");
  const [taskType, setTaskType] = useState("assignment");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const days = activePlan?.days || [];

  const loadData = async () => {
    const [planRes, taskRes] = await Promise.all([
      api.get("/planner/plans"),
      api.get("/planner/tasks"),
    ]);

    const loadedPlans = planRes.data.plans || [];

    setPlans(loadedPlans);
    setTasks(taskRes.data.tasks || []);

    setActivePlan((previous) => {
      if (previous) {
        return (
          loadedPlans.find((p) => p._id === previous._id) ||
          loadedPlans[0] ||
          null
        );
      }

      return loadedPlans[0] || null;
    });
  };

  useEffect(() => {
    const initialize = async () => {
      try {
        await loadData();
      } catch (error) {
        setErrorMsg(
          error.response?.data?.message ||
          "Unable to load study planner data."
        );
      } finally {
        setInitialLoading(false);
      }
    };

    initialize();
  }, []);

  const statistics = useMemo(() => {
    const sessions = days.flatMap((day) => day.sessions || []);

    const completed = sessions.filter(
      (session) => session.completed
    ).length;

    const totalHours = sessions.reduce(
      (sum, session) =>
        sum + Number(session.durationHours || 0),
      0
    );

    const completedHours = sessions.reduce(
      (sum, session) =>
        sum +
        (session.completed
          ? Number(session.durationHours || 0)
          : 0),
      0
    );

    return {
      totalSessions: sessions.length,
      completed,
      totalHours,
      completedHours,
      percentage: sessions.length
        ? Math.round((completed / sessions.length) * 100)
        : 0,
    };
  }, [days]);

  const handleGenerate = async (event) => {
    event.preventDefault();

    setLoading(true);
    setStatusMsg("");
    setErrorMsg("");

    try {
      const { data } = await api.post("/planner/generate", {
        subject,
        topics,
        examDate,
        dailyHours,
      });

      await loadData();

      if (data.plan) {
        setActivePlan(data.plan);
        setSelectedDay(0);
      }

      setShowGenerator(false);
      setStatusMsg("Your AI study timetable has been generated.");
      onDataChange?.();
    } catch (error) {
      setErrorMsg(
        error.response?.data?.message ||
        "Failed to generate study schedule."
      );
    } finally {
      setLoading(false);
    }
  };

  const updateSession = (dayIndex, sessionIndex, field, value) => {
    setActivePlan((previous) => {
      if (!previous) return previous;

      const updatedDays = previous.days.map((day, dIndex) => {
        if (dIndex !== dayIndex) return day;

        return {
          ...day,
          sessions: day.sessions.map((session, sIndex) =>
            sIndex === sessionIndex
              ? { ...session, [field]: value }
              : session
          ),
        };
      });

      return {
        ...previous,
        days: updatedDays,
        isSuggestedDraft: false,
      };
    });
  };

  const addSession = (dayIndex) => {
    if (!activePlan || !newSession.topic.trim()) {
      setErrorMsg("Please enter a session topic.");
      return;
    }

    setActivePlan((previous) => ({
      ...previous,
      isSuggestedDraft: false,
      days: previous.days.map((day, index) =>
        index === dayIndex
          ? {
              ...day,
              sessions: [
                ...(day.sessions || []),
                { ...newSession },
              ],
            }
          : day
      ),
    }));

    setNewSession(emptySession);
    setShowAddSession(false);
    setErrorMsg("");
    setStatusMsg("Session added. Save your timetable to keep changes.");
  };

  const removeSession = (dayIndex, sessionIndex) => {
    setActivePlan((previous) => ({
      ...previous,
      isSuggestedDraft: false,
      days: previous.days.map((day, index) =>
        index === dayIndex
          ? {
              ...day,
              sessions: day.sessions.filter(
                (_, i) => i !== sessionIndex
              ),
            }
          : day
      ),
    }));
  };

  const handleSavePlan = async () => {
    if (!activePlan?._id) return;

    setSaving(true);
    setErrorMsg("");
    setStatusMsg("");

    try {
      await api.put(`/planner/plans/${activePlan._id}`, {
        days: activePlan.days,
        isSuggestedDraft: false,
      });

      await loadData();
      setStatusMsg("Your timetable has been saved successfully.");
      onDataChange?.();
    } catch (error) {
      setErrorMsg(
        error.response?.data?.message ||
        "Could not save your timetable."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddTask = async (event) => {
    event.preventDefault();

    if (!taskTitle.trim()) return;

    try {
      await api.post("/planner/tasks", {
        title: taskTitle,
        subject: taskSubject,
        type: taskType,
      });

      setTaskTitle("");
      await loadData();
      onDataChange?.();
    } catch (error) {
      setErrorMsg(
        error.response?.data?.message ||
        "Could not add assignment."
      );
    }
  };

  const handleToggleTask = async (taskId) => {
    try {
      await api.patch(`/planner/tasks/${taskId}/toggle`);
      await loadData();
      onDataChange?.();
    } catch (error) {
      setErrorMsg("Could not update assignment.");
    }
  };

  const visibleDays =
    view === "day"
      ? days.filter((_, index) => index === selectedDay)
      : days;

  const getDayIndex = (day) => days.indexOf(day);

  if (initialLoading) {
    return (
      <div className="planner-loading">
        Loading your study planner...
      </div>
    );
  }

  return (
    <div className="planner-page">

      {/* Page heading */}
      <div className="planner-heading">
        <div>
          <span className="planner-eyebrow">
            YOUR PERSONAL LEARNING SPACE
          </span>
          <h2>Study Planner</h2>
          <p>
            Organize your learning, track progress and stay consistent.
          </p>
        </div>

        <button
          className="planner-primary-btn"
          onClick={() => {
            setShowGenerator(!showGenerator);
            setErrorMsg("");
          }}
        >
          ✦ AI Generate Plan
        </button>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="planner-alert error">
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div className="planner-alert success">
          {statusMsg}
        </div>
      )}

      {/* AI Generator */}
      {showGenerator && (
        <section className="planner-generator">
          <div className="planner-section-heading">
            <div>
              <span className="planner-eyebrow">POWERED BY GEMINI</span>
              <h3>Generate Your Study Plan</h3>
            </div>

            <button
              className="planner-icon-btn"
              onClick={() => setShowGenerator(false)}
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleGenerate}>
            <div className="planner-form-grid">
              <label>
                Subject
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </label>

              <label>
                Topics
                <input
                  value={topics}
                  onChange={(e) => setTopics(e.target.value)}
                  required
                />
              </label>

              <label>
                Exam Date
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                  required
                />
              </label>

              <label>
                Daily Study Hours
                <input
                  type="number"
                  min="0.5"
                  max="16"
                  step="0.5"
                  value={dailyHours}
                  onChange={(e) => setDailyHours(e.target.value)}
                  required
                />
              </label>
            </div>

            <button
              className="planner-primary-btn"
              type="submit"
              disabled={loading}
            >
              {loading ? "Generating..." : "✦ Generate Schedule"}
            </button>
          </form>
        </section>
      )}

      {/* Statistics */}
      <section className="planner-stats">
        <div className="planner-stat-card">
          <span>Total Study Hours</span>
          <strong>{statistics.totalHours}h</strong>
          <small>Planned learning time</small>
        </div>

        <div className="planner-stat-card">
          <span>Completed Hours</span>
          <strong>{statistics.completedHours}h</strong>
          <small>Time successfully completed</small>
        </div>

        <div className="planner-stat-card">
          <span>Total Sessions</span>
          <strong>{statistics.totalSessions}</strong>
          <small>{statistics.completed} completed</small>
        </div>

        <div className="planner-stat-card">
          <span>Overall Progress</span>
          <strong>{statistics.percentage}%</strong>
          <div className="planner-progress-track">
            <div
              style={{ width: `${statistics.percentage}%` }}
            />
          </div>
        </div>
      </section>

      {/* Calendar */}
      <section className="planner-calendar">

        <div className="planner-calendar-header">
          <div>
            <span className="planner-eyebrow">YOUR SCHEDULE</span>
            <h3>
              {activePlan
                ? `${activePlan.subject} Study Calendar`
                : "Weekly Study Calendar"}
            </h3>

            <p>
              {activePlan
                ? `${days.length} study days · ${activePlan.dailyHours} hours/day`
                : "Generate an AI plan or create your first study schedule."}
            </p>
          </div>

          <div className="planner-calendar-actions">
            {plans.length > 0 && (
              <select
                value={activePlan?._id || ""}
                onChange={(e) => {
                  const selected = plans.find(
                    (plan) => plan._id === e.target.value
                  );

                  setActivePlan(selected || null);
                  setSelectedDay(0);
                  setStatusMsg("");
                }}
              >
                {plans.map((plan) => (
                  <option key={plan._id} value={plan._id}>
                    {plan.subject}
                  </option>
                ))}
              </select>
            )}

            <div className="planner-view-switch">
              <button
                className={view === "week" ? "active" : ""}
                onClick={() => setView("week")}
              >
                Week
              </button>

              <button
                className={view === "day" ? "active" : ""}
                onClick={() => setView("day")}
              >
                Day
              </button>
            </div>

            {activePlan && (
              <button
                className="planner-save-btn"
                onClick={handleSavePlan}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            )}
          </div>
        </div>

        {!activePlan ? (
          <div className="planner-empty">
            <div className="planner-empty-icon">▦</div>
            <h3>No study schedule yet</h3>
            <p>
              Generate your personalized timetable with Gemini AI
              to get started.
            </p>

            <button
              className="planner-primary-btn"
              onClick={() => setShowGenerator(true)}
            >
              Generate My Schedule
            </button>
          </div>
        ) : (
          <>
            {view === "day" && (
              <div className="planner-day-selector">
                {days.map((day, index) => (
                  <button
                    key={day._id || index}
                    className={selectedDay === index ? "active" : ""}
                    onClick={() => setSelectedDay(index)}
                  >
                    Day {day.dayNumber || index + 1}
                  </button>
                ))}
              </div>
            )}

            <div
              className={`planner-days-grid ${
                view === "day" ? "single-day" : ""
              }`}
            >
              {visibleDays.map((day) => {
                const dayIndex = getDayIndex(day);
                const sessions = [...(day.sessions || [])].sort(
                  (a, b) =>
                    String(a.timeBlock).localeCompare(
                      String(b.timeBlock)
                    )
                );

                return (
                  <article
                    className="planner-day-column"
                    key={day._id || dayIndex}
                  >
                    <div className="planner-day-heading">
                      <div>
                        <span>
                          DAY {day.dayNumber || dayIndex + 1}
                        </span>
                        <h4>
                          {day.focusSummary || "Study Sessions"}
                        </h4>
                      </div>

                      <button
                        className="planner-add-btn"
                        onClick={() => {
                          setSelectedDay(dayIndex);
                          setShowAddSession(true);
                          setNewSession(emptySession);
                        }}
                      >
                        +
                      </button>
                    </div>

                    <div className="planner-session-list">
                      {sessions.length === 0 && (
                        <p className="planner-no-session">
                          No sessions planned.
                        </p>
                      )}

                      {sessions.map((session) => {
                        const sessionIndex = day.sessions.indexOf(session);
                        const color =
                          activityColors[session.activityType] ||
                          "learning";

                        return (
                          <div
                            className={`planner-session ${color} ${
                              session.completed ? "completed" : ""
                            }`}
                            key={session._id || sessionIndex}
                          >
                            <div className="planner-session-top">
                              <span className="planner-session-time">
                                {session.timeBlock}
                              </span>

                              <button
                                className="planner-delete-btn"
                                title="Delete session"
                                onClick={() =>
                                  removeSession(dayIndex, sessionIndex)
                                }
                              >
                                ×
                              </button>
                            </div>

                            <input
                              className="planner-session-topic"
                              value={session.topic}
                              onChange={(e) =>
                                updateSession(
                                  dayIndex,
                                  sessionIndex,
                                  "topic",
                                  e.target.value
                                )
                              }
                              aria-label="Session topic"
                            />

                            <div className="planner-session-bottom">
                              <select
                                value={session.activityType}
                                onChange={(e) =>
                                  updateSession(
                                    dayIndex,
                                    sessionIndex,
                                    "activityType",
                                    e.target.value
                                  )
                                }
                                aria-label="Activity type"
                              >
                                <option value="learning">Learning</option>
                                <option value="practice">Practice</option>
                                <option value="revision">Revision</option>
                              </select>

                              <label className="planner-complete">
                                <input
                                  type="checkbox"
                                  checked={Boolean(session.completed)}
                                  onChange={(e) =>
                                    updateSession(
                                      dayIndex,
                                      sessionIndex,
                                      "completed",
                                      e.target.checked
                                    )
                                  }
                                />
                                Done
                              </label>
                            </div>

                            <input
                              className="planner-time-edit"
                              value={session.timeBlock}
                              onChange={(e) =>
                                updateSession(
                                  dayIndex,
                                  sessionIndex,
                                  "timeBlock",
                                  e.target.value
                                )
                              }
                              aria-label="Session time"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Add Session */}
      {showAddSession && activePlan && (
        <section className="planner-generator">
          <h3>Add Study Session — Day {selectedDay + 1}</h3>

          <div className="planner-form-grid">
            <label>
              Topic
              <input
                value={newSession.topic}
                onChange={(e) =>
                  setNewSession({
                    ...newSession,
                    topic: e.target.value,
                  })
                }
                placeholder="e.g. JavaScript Arrays"
              />
            </label>

            <label>
              Time
              <input
                value={newSession.timeBlock}
                onChange={(e) =>
                  setNewSession({
                    ...newSession,
                    timeBlock: e.target.value,
                  })
                }
                placeholder="17:00 - 18:00"
              />
            </label>

            <label>
              Activity
              <select
                value={newSession.activityType}
                onChange={(e) =>
                  setNewSession({
                    ...newSession,
                    activityType: e.target.value,
                  })
                }
              >
                <option value="learning">Learning</option>
                <option value="practice">Practice</option>
                <option value="revision">Revision</option>
              </select>
            </label>

            <label>
              Duration (hours)
              <input
                type="number"
                min="0.5"
                max="16"
                step="0.5"
                value={newSession.durationHours}
                onChange={(e) =>
                  setNewSession({
                    ...newSession,
                    durationHours: Number(e.target.value),
                  })
                }
              />
            </label>
          </div>

          <div className="planner-inline-actions">
            <button
              className="planner-primary-btn"
              onClick={() => addSession(selectedDay)}
            >
              Add Session
            </button>

            <button
              className="planner-cancel-btn"
              onClick={() => setShowAddSession(false)}
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* Assignments */}
      <section className="planner-tasks">
        <div className="planner-section-heading">
          <div>
            <span className="planner-eyebrow">STAY ORGANIZED</span>
            <h3>Subjects & Assignments</h3>
          </div>
        </div>

        <form
          className="planner-task-form"
          onSubmit={handleAddTask}
        >
          <input
            placeholder="Enter assignment or task..."
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            required
          />

          <input
            placeholder="Subject"
            value={taskSubject}
            onChange={(e) => setTaskSubject(e.target.value)}
          />

          <select
            value={taskType}
            onChange={(e) => setTaskType(e.target.value)}
          >
            <option value="assignment">Assignment</option>
            <option value="revision">Revision</option>
            <option value="practice">Practice</option>
          </select>

          <button className="planner-primary-btn" type="submit">
            + Add Task
          </button>
        </form>

        <div className="planner-task-list">
          {tasks.length === 0 && (
            <p className="planner-no-session">
              No assignments added yet.
            </p>
          )}

          {tasks.map((task) => (
            <div
              className={`planner-task-item ${
                task.completed ? "completed" : ""
              }`}
              key={task._id}
            >
              <input
                type="checkbox"
                checked={Boolean(task.completed)}
                onChange={() => handleToggleTask(task._id)}
              />

              <div>
                <strong>{task.title}</strong>
                <span>
                  {task.subject} · {task.type}
                </span>
              </div>

              <span className="planner-task-status">
                {task.completed ? "Completed" : "Pending"}
              </span>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
