
import { useEffect, useRef, useState } from "react";
import api from "../services/api";
import AIResponse from "../components/AIResponse.jsx";
import "../assistant.css";

const prompts = [
  {
    icon: "📅",
    title: "Create a study plan",
    prompt:
      "Create a personalized 7-day study plan for learning MERN stack.",
  },
  {
    icon: "💡",
    title: "Explain a concept",
    prompt:
      "Explain JavaScript promises and async await with examples.",
  },
  {
    icon: "📝",
    title: "Generate practice questions",
    prompt:
      "Generate 10 beginner JavaScript practice questions.",
  },
  {
    icon: "🎯",
    title: "Prepare for interviews",
    prompt:
      "Help me prepare for a full-stack developer interview.",
  },
];

export default function AssistantPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState("Scholar");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  const sendMessage = async (text = input) => {
    const message = text.trim();

    if (!message || loading) return;

    const previousMessages = messages;

    const userMessage = {
      role: "user",
      content: message,
    };

    const updatedMessages = [
      ...previousMessages,
      userMessage,
    ];

    setMessages(updatedMessages);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const { data } = await api.post("/assistant/chat", {
        message,
        history: previousMessages,
        mode,
      });

      setMessages([
        ...updatedMessages,
        {
          role: "assistant",
          content: data.reply,
        },
      ]);
    } catch (err) {
      setMessages(previousMessages);
      setInput(message);

      setError(
        err.response?.data?.message ||
          "Unable to connect with AI."
      );
    } finally {
      setLoading(false);
    }
  };

  const startNewChat = () => {
    if (loading) return;

    setMessages([]);
    setInput("");
    setError("");
  };

  return (
    <div className="ai-assistant-page">
      <aside className="ai-assistant-sidebar">
        <div className="ai-sidebar-heading">
          <div className="ai-logo">✦</div>

          <div>
            <h2>StudyMate AI</h2>
            <p>Your Learning Companion</p>
          </div>
        </div>

        <button
          className="ai-new-chat"
          onClick={startNewChat}
          disabled={loading}
        >
          + New Conversation
        </button>

        <div className="ai-sidebar-section">
          <span>YOUR LEARNING ASSISTANT</span>

          <div className="ai-sidebar-item active">
            ✦ AI Study Assistant
          </div>

          <div className="ai-sidebar-item">
            📚 Learning Support
          </div>

          <div className="ai-sidebar-item">
            🎯 Study Guidance
          </div>
        </div>

        <div className="ai-sidebar-bottom">
          <div className="ai-status-dot" />
          AI Assistant Ready
        </div>
      </aside>

      <main className="ai-assistant-main">
        <header className="ai-assistant-topbar">
          <div>
            <h2>AI Study Assistant</h2>
            <p>
              Your personal AI-powered learning companion
            </p>
          </div>

          <button
            className="ai-reset-button"
            onClick={startNewChat}
            disabled={loading}
          >
            ↻ New Chat
          </button>
        </header>

        <div className="ai-chat-area">
          {messages.length === 0 ? (
            <div className="ai-welcome">
              <div className="ai-welcome-icon">✦</div>

              <h1>Hi! I'm your AI Study Buddy.</h1>

              <p>
                Ask questions, understand difficult concepts,
                practice coding and improve your learning.
              </p>

              <div className="ai-quick-prompts">
                <h3>
                  What would you like to work on today?
                </h3>

                <div className="ai-prompt-grid">
                  {prompts.map((item) => (
                    <button
                      key={item.title}
                      className="ai-prompt-card"
                      onClick={() => sendMessage(item.prompt)}
                      disabled={loading}
                    >
                      <span>{item.icon}</span>
                      <strong>{item.title}</strong>
                      <small>{item.prompt}</small>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="ai-messages">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`ai-message-row ${
                    message.role === "user"
                      ? "user-row"
                      : "assistant-row"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="ai-message-avatar">
                      ✦
                    </div>
                  )}

                  <div
                    className={`ai-message-bubble ${
                      message.role === "user"
                        ? "user-bubble"
                        : "assistant-bubble"
                    }`}
                  >
                    {message.role === "assistant" ? (
                      <AIResponse content={message.content} />
                    ) : (
                      <div className="ai-user-message">
                        {message.content}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="ai-message-row assistant-row">
                  <div className="ai-message-avatar">
                    ✦
                  </div>

                  <div className="ai-message-bubble assistant-bubble">
                    AI is thinking...
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="ai-input-section">
          <label
            style={{
              display: "block",
              marginBottom: 10,
            }}
          >
            <span
              style={{
                fontSize: 11,
                color: "#aeb3cc",
              }}
            >
              Learning Mode:{" "}
            </span>

            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              disabled={loading}
              style={{
                background: "#191b31",
                color: "white",
                border: "1px solid #393654",
                borderRadius: 7,
                padding: 7,
              }}
            >
              <option>Scholar</option>
              <option>Coach</option>
              <option>Zen</option>
              <option>Genius</option>
            </select>
          </label>

          {error && (
            <div className="ai-error-message">
              {error}
            </div>
          )}

          <form
            className="ai-input-form"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me anything about studying, programming or learning..."
              rows={2}
              disabled={loading}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey
                ) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />

            <button
              type="submit"
              className="ai-send-button"
              disabled={loading || !input.trim()}
            >
              {loading ? "..." : "➤"}
            </button>
          </form>

          <p className="ai-input-hint">
            Enter to send · Shift + Enter for new line
          </p>
        </div>
      </main>
    </div>
  );
}
