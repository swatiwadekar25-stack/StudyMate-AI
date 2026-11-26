import { useEffect, useState } from "react";
import api from "../services/api";

export default function PlannerPage({ defaultHours = 3, onDataChange }) {
  const [subject, setSubject] = useState("JavaScript");
  const [topics, setTopics] = useState("Variables, Functions, Arrays, Objects, Promises");
  const [examDate, setExamDate] = useState(() => {
    const d = new Date(Date.now() + 5 * 86400000);
    return d.toISOString().split("T")[0];
  });
  const [dailyHours, setDailyHours] = useState(defaultHours);
  const [plans, setPlans] = useState([]);
  const [activePlan, setActivePlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [tasks, setTasks] = useState([]);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskSubject, setTaskSubject] = useState("JavaScript");
  const [taskType, setTaskType] = useState("assignment");

  const loadData = async () => {
    const [planRes, taskRes] = await Promise.all([
      api.get("/planner/plans"),
      api.get("/planner/tasks"),
    ]);
    const loadedPlans = planRes.data.plans || [];
    setPlans(loadedPlans);
    setActivePlan((prev) =>
      prev
        ? loadedPlans.find((p) => p._id === prev._id) || loadedPlans[0] || null
        : loadedPlans[0] || null
    );
    setTasks(taskRes.data.tasks || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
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
      setActivePlan(data.plan);
      setStatusMsg(
        "Suggested study schedule created. This timetable is flexible—edit any time block, topic, or session below."
      );
      onDataChange?.();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to generate study schedule");
    } finally {
      setLoading(false);
    }
  };

  const updateSessionField = (dayIdx, sessIdx, field, value) => {
    if (!activePlan) return;
    const updatedDays = activePlan.days.map((day, dI) => {
      if (dI !== dayIdx) return day;
      const updatedSessions = day.sessions.map((sess, sI) => {
        if (sI !== sessIdx) return sess;
        return { ...sess, [field]: value };
      });
      return { ...day, sessions: updatedSessions };
    });
    setActivePlan({ ...activePlan, days: updatedDays, isSuggestedDraft: false });
  };

  const addSession = (dayIdx) => {
    if (!activePlan) return;
    const updatedDays = activePlan.days.map((day, dI) => {
      if (dI !== dayIdx) return day;
      return {
        ...day,
        sessions: [
          ...day.sessions,
          {
            timeBlock: "17:00 - 18:00",
            topic: "Revision & Practice",
            activityType: "practice",
            durationHours: 1,
            completed: false,
          },
        ],
      };
    });
    setActivePlan({ ...activePlan, days: updatedDays, isSuggestedDraft: false });
  };

  const removeSession = (dayIdx, sessIdx) => {
    if (!activePlan) return;
    const updatedDays = activePlan.days.map((day, dI) => {
      if (dI !== dayIdx) return day;
      return {
        ...day,
        sessions: day.sessions.filter((_, sI) => sI !== sessIdx),
      };
    });
    setActivePlan({ ...activePlan, days: updatedDays, isSuggestedDraft: false });
  };

  const handleSavePlan = async () => {
    if (!activePlan) return;
    setSaving(true);
    setStatusMsg("");
    setErrorMsg("");
    try {
      await api.put(`/planner/plans/${activePlan._id}`, {
        days: activePlan.days,
        isSuggestedDraft: false,
      });
      setStatusMsg("Timetable edits saved.");
      await loadData();
      onDataChange?.();
    } catch {
      setErrorMsg("Could not save timetable edits");
    } finally {
      setSaving(false);
    }
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await api.post("/planner/tasks", {
      title: taskTitle,
      subject: taskSubject,
      type: taskType,
    });
    setTaskTitle("");
    await loadData();
    onDataChange?.();
  };

  const handleToggleTask = async (taskId) => {
    await api.patch(`/planner/tasks/${taskId}/toggle`);
    await loadData();
    onDataChange?.();
  };

  return (
    <div className="grid-two">
      <section className="panel">
        <div className="section-head">
          <h3>Personalized Study Schedule</h3>
          <span className="pill subtle">AI Suggestion · User Editable</span>
        </div>
        <p className="muted small">
          Enter your subject, topics, exam date, and daily study hours to generate a suggested
          schedule including learning, practice, and revision sessions.
        </p>

        {errorMsg && <div className="error-box">{errorMsg}</div>}

        <form onSubmit={handleGenerate} className="stack">
          <label>
            Subject
            <input value={subject} onChange={(e) => setSubject(e.target.value)} required />
          </label>

          <label>
            Topics (comma-separated)
            <input value={topics} onChange={(e) => setTopics(e.target.value)} required />
          </label>

          <div className="row">
            <label className="grow">
              Exam Date
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                required
              />
            </label>
            <label>
              Daily Study Time (hrs)
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="16"
                value={dailyHours}
                onChange={(e) => setDailyHours(e.target.value)}
                required
              />
            </label>
          </div>

          <button type="submit" className="primary-btn" disabled={loading}>
            {loading ? "Generating Suggested Schedule..." : "Generate Suggested Schedule"}
          </button>
        </form>

        {plans.length > 0 && (
          <div className="mt">
            <label>
              Switch Saved Schedule
              <select
                value={activePlan?._id || ""}
                onChange={(e) => {
                  const found = plans.find((p) => p._id === e.target.value);
                  setActivePlan(found || null);
                }}
              >
                {plans.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.subject} ({p.days.length}-day schedule)
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        <hr className="divider" />

        <h4>Subjects & Assignments</h4>
        <form onSubmit={handleAddTask} className="task-form">
          <input
            className="grow"
            placeholder="Assignment or task..."
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
          />
          <input
            style={{ width: "120px" }}
            placeholder="Subject"
            value={taskSubject}
            onChange={(e) => setTaskSubject(e.target.value)}
          />
          <select value={taskType} onChange={(e) => setTaskType(e.target.value)}>
            <option value="assignment">Assignment</option>
            <option value="revision">Revision</option>
            <option value="practice">Practice</option>
          </select>
          <button type="submit" className="primary-btn">
            Add
          </button>
        </form>

        <ul className="task-list">
          {tasks.map((t) => (
            <li key={t._id} className={t.completed ? "done" : ""}>
              <label className="inline">
                <input
                  type="checkbox"
                  checked={t.completed}
                  onChange={() => handleToggleTask(t._id)}
                />
                <span>
                  <strong>{t.title}</strong> ·{" "}
                  <span className="muted small">
                    {t.subject} ({t.type})
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <div className="row-between">
          <div>
            <h3>{activePlan ? `${activePlan.subject} Study Timetable` : "Suggested Timetable"}</h3>
            {activePlan && (
              <span className="muted small">
                {activePlan.isSuggestedDraft ? "AI Suggested Draft" : "Customized by You"} ·{" "}
                {activePlan.dailyHours} hrs/day
              </span>
            )}
          </div>
          {activePlan && (
            <button type="button" className="primary-btn" onClick={handleSavePlan} disabled={saving}>
              {saving ? "Saving..." : "Save Timetable"}
            </button>
          )}
        </div>

        {statusMsg && <p className="info-banner mt-xs">{statusMsg}</p>}

        {!activePlan ? (
          <div className="empty-state">
            <p className="muted">
              No active schedule yet. Use the generator on the left to build a suggested multi-day
              plan that you can freely edit.
            </p>
          </div>
        ) : (
          <div className="stack mt">
            {activePlan.days.map((day, dIdx) => (
              <div key={day._id || dIdx} className="day-card">
                <div className="row-between">
                  <strong>
                    Day {day.dayNumber}: {day.focusSummary}
                  </strong>
                  <button type="button" className="small-btn ghost-btn" onClick={() => addSession(dIdx)}>
                    + Add Session
                  </button>
                </div>

                {day.sessions.map((sess, sIdx) => (
                  <div key={sess._id || sIdx} className="session-row">
                    <input
                      type="checkbox"
                      title="Mark session complete"
                      checked={Boolean(sess.completed)}
                      onChange={(e) =>
                        updateSessionField(dIdx, sIdx, "completed", e.target.checked)
                      }
                    />
                    <input
                      className="time-input"
                      value={sess.timeBlock}
                      onChange={(e) =>
                        updateSessionField(dIdx, sIdx, "timeBlock", e.target.value)
                      }
                    />
                    <input
                      className="grow"
                      value={sess.topic}
                      onChange={(e) =>
                        updateSessionField(dIdx, sIdx, "topic", e.target.value)
                      }
                    />
                    <select
                      value={sess.activityType}
                      onChange={(e) =>
                        updateSessionField(dIdx, sIdx, "activityType", e.target.value)
                      }
                    >
                      <option value="learning">learning</option>
                      <option value="practice">practice</option>
                      <option value="revision">revision</option>
                    </select>
                    <button
                      type="button"
                      className="icon-del"
                      title="Remove session"
                      onClick={() => removeSession(dIdx, sIdx)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
