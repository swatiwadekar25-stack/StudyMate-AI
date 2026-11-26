
import { useState } from "react";
import api from "../services/api";

export default function AuthPage({ onAuthSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHint, setShowForgotHint] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    dailyStudyHours: 3,
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const email = form.email.trim().toLowerCase();
      const password = form.password;

      let endpoint;
      let payload;

      if (isRegister) {
        endpoint = "/auth/register";

        payload = {
          name: form.name.trim(),
          email,
          password,
          dailyStudyHours: Number(form.dailyStudyHours),
        };

        if (!payload.name) {
          throw new Error("Please enter your full name");
        }

        if (!email) {
          throw new Error("Please enter your email address");
        }

        if (password.length < 6) {
          throw new Error("Password must be at least 6 characters");
        }

        if (
          !Number.isFinite(payload.dailyStudyHours) ||
          payload.dailyStudyHours < 0.5 ||
          payload.dailyStudyHours > 16
        ) {
          throw new Error(
            "Daily study hours must be between 0.5 and 16"
          );
        }
      } else {
        endpoint = "/auth/login";

        payload = {
          email,
          password,
        };
      }

      const { data } = await api.post(endpoint, payload);

      if (!data?.token || !data?.user) {
        throw new Error(
          data?.message || "Invalid response from server"
        );
      }

      localStorage.setItem("studymate_token", data.token);

      if (typeof onAuthSuccess === "function") {
        onAuthSuccess(data.user);
      }
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Authentication failed";

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAuthSwitch = () => {
    setIsRegister((prev) => !prev);
    setError("");
    setShowForgotHint(false);
    setShowPassword(false);

    setForm({
      name: "",
      email: "",
      password: "",
      dailyStudyHours: 3,
    });
  };

  return (
    <div className="auth-page-bg">
      <div className="auth-split-box">

        {/* Left: Login / Register Pane */}
        <div className="auth-left-pane">
          <div className="auth-form-container">

            <div className="auth-brand-row">
              <span className="auth-brand-dot" />
              <span>StudyMate AI</span>
            </div>

            <h2 className="auth-heading">
              {isRegister ? "Register" : "Login"}
            </h2>

            <p className="auth-caption">
              {isRegister
                ? "Create your student account details"
                : "Enter your account details"}
            </p>

            {error && (
              <div className="auth-msg auth-msg-err">
                {error}
              </div>
            )}

            {showForgotHint && !isRegister && (
              <div className="auth-msg auth-msg-info">
                Check your registered email credentials or
                click Sign up to create a student account.
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="auth-form-stack"
            >
              {/* Full Name */}
              {isRegister && (
                <div className="auth-input-group">
                  <label htmlFor="sm-name">
                    Full Name
                  </label>

                  <input
                    id="sm-name"
                    name="name"
                    type="text"
                    required
                    value={form.name}
                    onChange={handleInputChange}
                    placeholder="Your full name"
                    autoComplete="name"
                  />
                </div>
              )}

              {/* Email */}
              <div className="auth-input-group">
                <label htmlFor="sm-email">
                  Email Address
                </label>

                <input
                  id="sm-email"
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={handleInputChange}
                  placeholder="student@college.edu"
                  autoComplete="email"
                />
              </div>

              {/* Password */}
              <div className="auth-input-group">
                <label htmlFor="sm-password">
                  Password
                </label>

                <div className="auth-pass-row">
                  <input
                    id="sm-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={form.password}
                    onChange={handleInputChange}
                    placeholder="Enter your password"
                    autoComplete={
                      isRegister
                        ? "new-password"
                        : "current-password"
                    }
                  />

                  <button
                    type="button"
                    className="auth-toggle-btn"
                    onClick={() =>
                      setShowPassword((prev) => !prev)
                    }
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {/* Daily Study Hours */}
              {isRegister && (
                <div className="auth-input-group">
                  <label htmlFor="sm-hours">
                    Daily Study Hours
                  </label>

                  <input
                    id="sm-hours"
                    name="dailyStudyHours"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="16"
                    required
                    value={form.dailyStudyHours}
                    onChange={handleInputChange}
                  />
                </div>
              )}

              {/* Forgot Password */}
              {!isRegister && (
                <div className="auth-forgot-line">
                  <button
                    type="button"
                    className="auth-forgot-link"
                    onClick={() =>
                      setShowForgotHint((prev) => !prev)
                    }
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                className="auth-submit-btn"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : isRegister
                    ? "Create Account"
                    : "Login"}
              </button>
            </form>

            {/* Login / Register Switch */}
            <div className="auth-switch-bar">
              <span>
                {isRegister
                  ? "Already have an account?"
                  : "Don't have an account?"}
              </span>

              <button
                type="button"
                className="auth-switch-btn"
                onClick={handleAuthSwitch}
                disabled={loading}
              >
                {isRegister ? "Login" : "Sign up"}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Welcome Pane */}
        <div className="auth-right-pane">
          <div className="auth-shape auth-shape-one" />
          <div className="auth-shape auth-shape-two" />

          <div className="auth-welcome-top">
            <span className="auth-tag">
              AI-Powered Student Productivity Platform
            </span>

            <h1 className="auth-welcome-title">
              Welcome to
              <br />
              student portal
            </h1>

            <p className="auth-welcome-sub">
              Study smarter. Stay organized. Achieve more.
            </p>

            <div className="auth-cards-row">
              <div className="auth-mini-card">
                <div className="auth-mini-title">
                  AI Study Schedules
                </div>

                <div className="auth-mini-desc">
                  Editable multi-day plans for exams
                </div>
              </div>

              <div className="auth-mini-card">
                <div className="auth-mini-title">
                  Notes & Quiz Hub
                </div>

                <div className="auth-mini-desc">
                  Summarize notes & track scores
                </div>
              </div>
            </div>
          </div>

          {/* Welcome Illustration */}
          <svg
            className="auth-scene-svg"
            viewBox="0 0 440 170"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect
              x="165"
              y="84"
              width="170"
              height="68"
              rx="10"
              fill="#FAF5FF"
              stroke="#181526"
              strokeWidth="2.5"
            />

            <circle
              cx="196"
              cy="118"
              r="15"
              stroke="#181526"
              strokeWidth="2.5"
            />

            <circle
              cx="196"
              cy="118"
              r="6"
              fill="#7C3AED"
            />

            <line
              x1="222"
              y1="104"
              x2="310"
              y2="104"
              stroke="#181526"
              strokeWidth="3"
              strokeLinecap="round"
            />

            <line
              x1="222"
              y1="118"
              x2="294"
              y2="118"
              stroke="#7C3AED"
              strokeWidth="3"
              strokeLinecap="round"
            />

            <line
              x1="222"
              y1="132"
              x2="274"
              y2="132"
              stroke="#181526"
              strokeWidth="3"
              strokeLinecap="round"
            />

            <circle
              cx="112"
              cy="44"
              r="12"
              fill="#FAF5FF"
              stroke="#181526"
              strokeWidth="2.5"
            />

            <path
              d="M98 62C98 58 126 58 126 62L131 106H93L98 62Z"
              fill="#EDE9FE"
              stroke="#181526"
              strokeWidth="2.5"
            />

            <path
              d="M101 106L97 156M122 106L127 156"
              stroke="#181526"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            <circle
              cx="284"
              cy="32"
              r="11"
              fill="#FAF5FF"
              stroke="#181526"
              strokeWidth="2.5"
            />

            <path
              d="M271 50C271 46 297 46 297 50L302 86H266L271 50Z"
              fill="#DDD6FE"
              stroke="#181526"
              strokeWidth="2.5"
            />

            <path
              d="M271 86L242 98L235 120"
              stroke="#181526"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
