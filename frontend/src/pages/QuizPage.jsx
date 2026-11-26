
import { useEffect, useState } from "react";
import api from "../services/api";
import "../quiz.css";

export default function QuizPage({ initialNote, onDataChange }) {
  const [notes, setNotes] = useState([]);
  const [selectedNoteId, setSelectedNoteId] = useState(
    initialNote?._id || ""
  );
  const [subject, setSubject] = useState(
    initialNote?.subject || "JavaScript"
  );
  const [content, setContent] = useState("");
  const [questionCount, setQuestionCount] = useState(5);

  const [quizzes, setQuizzes] = useState([]);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadQuizzesAndNotes = async () => {
    try {
      const [qRes, nRes] = await Promise.all([
        api.get("/quiz"),
        api.get("/notes"),
      ]);

      const qList = qRes.data.quizzes || [];
      setQuizzes(qList);
      setNotes(nRes.data.notes || []);

      return qList;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load quizzes and saved notes."
      );
      return null;
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    const initialize = async () => {
      const qList = await loadQuizzesAndNotes();

      if (qList?.length > 0) {
        setActiveQuiz(qList[0]);
        setAnswers(new Array(qList[0].questions.length).fill(null));
      }
    };

    initialize();
  }, []);

  useEffect(() => {
    if (initialNote) {
      setSelectedNoteId(initialNote._id);
      setSubject(initialNote.subject || "JavaScript");
    }
  }, [initialNote]);

  const handleGenerateQuiz = async (e) => {
    e.preventDefault();

    if (!subject.trim()) {
      setError("Please enter a subject.");
      return;
    }

    if (!selectedNoteId && !content.trim()) {
      setError("Please enter a topic or study material.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const { data } = await api.post("/quiz/generate", {
        noteId: selectedNoteId || undefined,
        subject: subject.trim(),
        content: content.trim(),
        questionCount: Number(questionCount),
      });

      if (!data.quiz) {
        throw new Error("The server did not return a generated quiz.");
      }

      const generatedQuiz = data.quiz;

      setActiveQuiz(generatedQuiz);
      setAnswers(
        new Array(generatedQuiz.questions.length).fill(null)
      );

      await loadQuizzesAndNotes();
      onDataChange?.();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to generate quiz. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const selectQuiz = (quiz) => {
    setActiveQuiz(quiz);
    setAnswers(new Array(quiz.questions.length).fill(null));
    setResult(null);
    setError("");
  };

  const handleAnswerChange = (questionIndex, optionIndex) => {
    if (result) return;

    setAnswers((previous) => {
      const next = [...previous];
      next[questionIndex] = optionIndex;
      return next;
    });
  };

  const handleSubmitAttempt = async () => {
    if (!activeQuiz || submitting || result) return;

    const unanswered = answers.filter((answer) => answer === null).length;

    if (unanswered > 0) {
      setError(
        `Please answer all questions. ${unanswered} question(s) remaining.`
      );
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const { data } = await api.post(
        `/quiz/${activeQuiz._id}/attempt`,
        { answers }
      );

      setResult(data.attempt);
      await loadQuizzesAndNotes();
      onDataChange?.();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to submit your quiz. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const totalQuestions = activeQuiz?.questions?.length || 0;
  const answeredCount = answers.filter(
    (answer) => answer !== null
  ).length;

  const progress = totalQuestions
    ? (answeredCount / totalQuestions) * 100
    : 0;

  return (
    <div className="quiz-page">

      {/* LEFT: QUIZ GENERATOR */}

      <section className="quiz-panel">
        <div className="quiz-panel-header">
          <div className="quiz-header-icon">✦</div>
          <div>
            <h2>Create a Practice Quiz</h2>
            <p>
              Turn your study material into an interactive learning
              experience.
            </p>
          </div>
        </div>

        <form className="quiz-form" onSubmit={handleGenerateQuiz}>

          <div className="quiz-field">
            <label htmlFor="quiz-note">
              Choose Saved Notes
            </label>

            <select
              id="quiz-note"
              value={selectedNoteId}
              onChange={(e) => setSelectedNoteId(e.target.value)}
              disabled={loading}
            >
              <option value="">
                Custom Subject / Pasted Topic
              </option>

              {notes.map((note) => (
                <option key={note._id} value={note._id}>
                  {note.title} ({note.subject})
                </option>
              ))}
            </select>

            <span className="quiz-field-hint">
              Select an existing note or create a quiz from your own
              material.
            </span>
          </div>

          <div className="quiz-field">
            <label htmlFor="quiz-subject">
              Subject
            </label>

            <input
              id="quiz-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. JavaScript, React, DBMS"
              required
              disabled={loading}
            />
          </div>

          {!selectedNoteId && (
            <div className="quiz-field">
              <label htmlFor="quiz-content">
                Topic / Study Material
              </label>

              <textarea
                id="quiz-content"
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Enter your topic details or paste your study notes here..."
                disabled={loading}
              />

              <span className="quiz-field-hint">
                Add details so AI can generate relevant questions.
              </span>
            </div>
          )}

          <div className="quiz-field">
            <label htmlFor="quiz-count">
              Number of Questions
            </label>

            <input
              id="quiz-count"
              type="number"
              min="3"
              max="10"
              value={questionCount}
              onChange={(e) => setQuestionCount(e.target.value)}
              required
              disabled={loading}
            />

            <span className="quiz-field-hint">
              Choose between 3 and 10 questions.
            </span>
          </div>

          <button
            className="quiz-primary-button"
            type="submit"
            disabled={
              loading ||
              !subject.trim() ||
              (!selectedNoteId && !content.trim())
            }
          >
            {loading ? "Generating Your Quiz..." : "✦ Generate Practice Quiz"}
          </button>
        </form>

        {/* QUIZ LIBRARY */}

        <div className="quiz-library">
          <div className="quiz-library-heading">
            <h3>My Quiz Library</h3>
            <span className="quiz-count">
              {quizzes.length} Quizzes
            </span>
          </div>

          {loadingData ? (
            <div className="quiz-loading">Loading your quizzes...</div>
          ) : quizzes.length === 0 ? (
            <div className="quiz-empty-library">
              <div style={{ fontSize: 25, marginBottom: 8 }}>📚</div>
              Your quiz library is empty.
              <br />
              Generate your first practice quiz to get started.
            </div>
          ) : (
            <div className="quiz-library-list">
              {quizzes.map((quiz) => (
                <button
                  key={quiz._id}
                  type="button"
                  className={`quiz-library-item ${
                    activeQuiz?._id === quiz._id ? "active" : ""
                  }`}
                  onClick={() => selectQuiz(quiz)}
                >
                  <div className="quiz-library-icon">📝</div>

                  <div className="quiz-library-info">
                    <strong>{quiz.title}</strong>
                    <span>
                      {quiz.questions.length} Questions ·{" "}
                      {quiz.attempts?.length || 0} Attempts
                    </span>
                  </div>

                  <span className="quiz-library-arrow">›</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* RIGHT: QUIZ ATTEMPT */}

      <section className="quiz-panel quiz-attempt-panel">

        {activeQuiz ? (
          <>
            <div className="quiz-attempt-header">
              <div>
                <h2>{activeQuiz.title}</h2>
                <p>
                  Choose the correct answer for each question.
                </p>
              </div>

              <span className="quiz-attempt-badge">
                {result ? "Completed" : "Practice Mode"}
              </span>
            </div>

            {/* PROGRESS */}

            <div className="quiz-progress-info">
              <span>Your Progress</span>
              <strong>
                {answeredCount} / {totalQuestions} Answered
              </strong>
            </div>

            <div
              className="quiz-progress-track"
              role="progressbar"
              aria-valuenow={answeredCount}
              aria-valuemin={0}
              aria-valuemax={totalQuestions}
            >
              <div
                className="quiz-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* RESULT */}

            {result && (
              <div className="quiz-score-banner">
                <div className="quiz-score-icon">🏆</div>

                <div>
                  <h3>Quiz Completed!</h3>
                  <p>
                    You scored {result.score} out of {result.total}
                  </p>
                </div>

                <div className="quiz-score-percentage">
                  {result.percentage}%
                </div>
              </div>
            )}

            {/* QUESTIONS */}

            <div className="quiz-question-list">
              {activeQuiz.questions.map((question, qIndex) => (
                <div
                  key={qIndex}
                  className={`quiz-question-card ${
                    answers[qIndex] !== null ? "answered" : ""
                  }`}
                >
                  <div className="quiz-question-top">
                    <span className="quiz-question-number">
                      QUESTION {String(qIndex + 1).padStart(2, "0")}
                    </span>

                    <span className="quiz-question-status">
                      {answers[qIndex] !== null
                        ? "✓ Answered"
                        : "Not answered"}
                    </span>
                  </div>

                  <h3>{question.question}</h3>

                  <div className="quiz-options">
                    {question.options.map((option, optionIndex) => {
                      const isSelected = answers[qIndex] === optionIndex;
                      const isCorrect =
                        result && question.correctIndex === optionIndex;
                      const isIncorrect =
                        result &&
                        isSelected &&
                        question.correctIndex !== optionIndex;

                      return (
                        <label
                          key={optionIndex}
                          className={`quiz-option ${
                            isSelected ? "selected" : ""
                          } ${isCorrect ? "correct" : ""} ${
                            isIncorrect ? "incorrect" : ""
                          }`}
                        >
                          <input
                            type="radio"
                            name={`quiz-question-${qIndex}`}
                            checked={isSelected}
                            disabled={!!result}
                            onChange={() =>
                              handleAnswerChange(qIndex, optionIndex)
                            }
                          />

                          <span>{option}</span>
                        </label>
                      );
                    })}
                  </div>

                  {result && (
                    <div className="quiz-explanation">
                      <strong>
                        Correct Answer:{" "}
                        {question.options[question.correctIndex]}
                      </strong>

                      {question.explanation && (
                        <div>{question.explanation}</div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* SUBMIT */}

            {!result ? (
              <div className="quiz-submit-area">
                <p className="quiz-submit-summary">
                  {answeredCount === totalQuestions
                    ? "All questions answered. You are ready to submit!"
                    : `${totalQuestions - answeredCount} question(s) remaining.`}
                </p>

                <button
                  type="button"
                  className="quiz-primary-button"
                  onClick={handleSubmitAttempt}
                  disabled={
                    submitting ||
                    answeredCount !== totalQuestions ||
                    totalQuestions === 0
                  }
                >
                  {submitting
                    ? "Submitting Your Answers..."
                    : "Submit Quiz & View Score"}
                </button>
              </div>
            ) : (
              <div className="quiz-submit-area">
                <p className="quiz-submit-summary">
                  Review the correct answers and explanations above.
                </p>

                <button
                  type="button"
                  className="quiz-primary-button"
                  onClick={() => selectQuiz(activeQuiz)}
                >
                  ↻ Retake This Quiz
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="quiz-empty-state">
            <div className="quiz-empty-icon">📝</div>

            <h3>Your Learning Challenge Starts Here</h3>

            <p>
              Generate a practice quiz using your saved notes or
              custom study material. Your questions will appear here.
            </p>
          </div>
        )}
      </section>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="quiz-error" role="alert" style={{ gridColumn: "1 / -1" }}>
          {error}
        </div>
      )}
    </div>
  );
}
