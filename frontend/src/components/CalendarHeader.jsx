
export default function CalendarHeader({
  currentDate,
  onPrevious,
  onNext,
  onToday,
  activeView,
  onViewChange,
  onAddSession,
  onGenerateAI,
  generating,
}) {
  const formatDateRange = () => {
    const start = new Date(currentDate);
    const end = new Date(currentDate);

    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    end.setDate(start.getDate() + 6);

    const options = { month: "short", day: "numeric" };

    return `${start.toLocaleDateString("en-US", options)} - ${end.toLocaleDateString("en-US", {
      ...options,
      year: "numeric",
    })}`;
  };

  return (
    <div className="calendar-header">
      <div className="calendar-heading">
        <div>
          <span className="calendar-eyebrow">YOUR LEARNING WORKSPACE</span>
          <h2>Smart Study Planner</h2>
          <p>Organize your learning, one session at a time.</p>
        </div>
      </div>

      <div className="calendar-toolbar">
        <div className="calendar-date-controls">
          <button onClick={onToday}>Today</button>
          <button onClick={onPrevious} aria-label="Previous week">‹</button>
          <button onClick={onNext} aria-label="Next week">›</button>
          <strong>{formatDateRange()}</strong>
        </div>

        <div className="calendar-actions">
          <div className="calendar-view-switch">
            {["week", "day"].map((view) => (
              <button
                key={view}
                className={activeView === view ? "active" : ""}
                onClick={() => onViewChange(view)}
              >
                {view.charAt(0).toUpperCase() + view.slice(1)}
              </button>
            ))}
          </div>

          <button
            className="calendar-ai-btn"
            onClick={onGenerateAI}
            disabled={generating}
          >
            {generating ? "Generating..." : "✦ Generate with AI"}
          </button>

          <button className="calendar-add-btn" onClick={onAddSession}>
            + Add Session
          </button>
        </div>
      </div>
    </div>
  );
}
