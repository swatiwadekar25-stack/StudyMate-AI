export default function Navbar({ userName, activeTab, onTabChange, onLogout }) {
  return (
    <header className="topbar">
      <div>
        <h1 className="brand">StudyMate AI</h1>
        <span className="muted small">Welcome, {userName}</span>
      </div>

      <nav className="nav-tabs">
        <button
          className={activeTab === "dashboard" ? "active" : ""}
          onClick={() => onTabChange("dashboard")}
        >
          Dashboard
        </button>
        <button
          className={activeTab === "planner" ? "active" : ""}
          onClick={() => onTabChange("planner")}
        >
          Schedule & Tasks
        </button>
        <button
          className={activeTab === "notes" ? "active" : ""}
          onClick={() => onTabChange("notes")}
        >
          Notes AI
        </button>
        <button
          className={activeTab === "quiz" ? "active" : ""}
          onClick={() => onTabChange("quiz")}
        >
          Quizzes
        </button>
        <button className="ghost-btn" onClick={onLogout}>
          Logout
        </button>
      </nav>
    </header>
  );
}
