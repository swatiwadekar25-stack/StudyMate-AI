
import { useEffect, useState } from "react";
import api from "./services/api";

import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import PlannerPage from "./pages/PlannerPage";
import NotesPage from "./pages/NotesPage";
import QuizPage from "./pages/QuizPage";
import AssistantPage from "./pages/AssistantPage";

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedNoteForQuiz, setSelectedNoteForQuiz] = useState(null);
  const [progress, setProgress] = useState(null);

  // Load student progress
  const loadProgress = async () => {
    try {
      const { data } = await api.get("/progress");
      setProgress(data);
    } catch (error) {
      console.error("Failed to load progress:", error);
    }
  };

  // Check authentication
  useEffect(() => {
    const token = localStorage.getItem("studymate_token");

    if (!token) {
      setCheckingAuth(false);
      return;
    }

    api
      .get("/auth/me")
      .then(async (res) => {
        setUser(res.data.user);
        await loadProgress();
      })
      .catch(() => {
        localStorage.removeItem("studymate_token");
      })
      .finally(() => {
        setCheckingAuth(false);
      });
  }, []);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("studymate_token");
    setUser(null);
    setProgress(null);
    setSelectedNoteForQuiz(null);
    setActiveTab("dashboard");
  };

  // Loading screen
  if (checkingAuth) {
    return (
      <div className="centered muted">
        Loading StudyMate AI...
      </div>
    );
  }

  // Authentication screen
  if (!user) {
    return (
      <div className="app-shell">
        <AuthPage
          onAuthSuccess={(loggedInUser) => {
            setUser(loggedInUser);
            loadProgress();
            setActiveTab("dashboard");
          }}
        />
      </div>
    );
  }

  return (
    <div className="app-shell">

      {/* Navigation Header */}
      <header className="topbar">
        <div>
          <h1 className="brand">StudyMate AI</h1>
          <span className="muted small">
            Welcome, {user.name}
          </span>
        </div>

        <nav className="nav-tabs">
          <button
            className={activeTab === "dashboard" ? "active" : ""}
            onClick={() => {
              setActiveTab("dashboard");
              loadProgress();
            }}
          >
            Dashboard
          </button>

          <button
            className={activeTab === "planner" ? "active" : ""}
            onClick={() => setActiveTab("planner")}
          >
            Smart Study Planner
          </button>

          <button
            className={activeTab === "notes" ? "active" : ""}
            onClick={() => setActiveTab("notes")}
          >
            Notes AI
          </button>

          <button
            className={activeTab === "quiz" ? "active" : ""}
            onClick={() => setActiveTab("quiz")}
          >
            Quizzes
          </button>

          <button
            className={activeTab === "assistant" ? "active" : ""}
            onClick={() => setActiveTab("assistant")}
          >
            AI Assistant
          </button>

          <button
            className="ghost-btn"
            onClick={handleLogout}
          >
            Logout
          </button>
        </nav>
      </header>

      {/* Dashboard */}
      {activeTab === "dashboard" && (
        <DashboardPage
          user={user}
          progress={progress}
          onNavigate={setActiveTab}
        />
      )}

      {/* Smart Study Planner */}
      {activeTab === "planner" && (
        <PlannerPage
          defaultHours={user.dailyStudyHours}
          onDataChange={loadProgress}
        />
      )}

      {/* Notes AI */}
      {activeTab === "notes" && (
        <NotesPage
          onDataChange={loadProgress}
          onOpenQuizForNote={(note) => {
            setSelectedNoteForQuiz(note);
            setActiveTab("quiz");
          }}
        />
      )}

      {/* Quizzes */}
      {activeTab === "quiz" && (
        <QuizPage
          initialNote={selectedNoteForQuiz}
          onDataChange={loadProgress}
        />
      )}

      {/* AI Learning Assistant */}
      {activeTab === "assistant" && (
        <AssistantPage />
      )}

    </div>
  );
}
