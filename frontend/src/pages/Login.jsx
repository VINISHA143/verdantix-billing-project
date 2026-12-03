import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signIn } from "../data/api";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: "",
    password: "",
    rememberMe: false,
  });

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    setLoginError("");
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.username.trim()) {
      newErrors.username = "Username is required.";
    }

    if (!formData.password) {
      newErrors.password = "Password is required.";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must contain at least 6 characters.";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validateForm();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await signIn({ username: formData.username.trim(), password: formData.password });
      navigate("/language", { replace: true });
    } catch (error) {
      setLoginError(error.message || "Could not sign in. Check the API and your account details.");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-orb login-orb-one"></div>
      <div className="login-orb login-orb-two"></div>
      <div className="login-grid"></div>

      <header className="login-topbar">
        <a href="/login" className="login-brand">
          <span className="login-logo">VB</span>
          <span className="login-brand-name">VERDANTIX BILLING</span>
        </a>

        <a href="/register" className="login-create-link">
          Create account
          <span>→</span>
        </a>
      </header>

      <section className="login-container">
        <div className="login-card">
          <div className="login-card-header">
            <div className="login-status">
              <span></span>
              ADMIN PORTAL
            </div>

            <h1>
              Welcome
              <br />
              <span>back.</span>
            </h1>

            <p>
              Sign in to continue managing your business workspace.
            </p>
          </div>

          {loginError && <p className="login-error" role="alert">{loginError}</p>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="login-field">
              <label htmlFor="username">Username</label>

              <div
                className={`login-input ${
                  errors.username ? "login-input-error" : ""
                }`}
              >
                <span className="login-input-icon">@</span>
                <input
                  id="username"
                  name="username"
                  type="text"
                  placeholder="Enter your username"
                  value={formData.username}
                  onChange={handleChange}
                  autoComplete="username"
                />
              </div>

              {errors.username && (
                <small className="login-error">{errors.username}</small>
              )}
            </div>

            <div className="login-field">
              <div className="login-label-row">
                <label htmlFor="password">Password</label>
                <a href="#">Forgot password?</a>
              </div>

              <div
                className={`login-input ${
                  errors.password ? "login-input-error" : ""
                }`}
              >
                <span className="login-input-icon">◆</span>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="login-show-button"
                  onClick={() => setShowPassword((shown) => !shown)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              {errors.password && (
                <small className="login-error">{errors.password}</small>
              )}
            </div>

            <label className="login-remember">
              <input
                type="checkbox"
                name="rememberMe"
                checked={formData.rememberMe}
                onChange={handleChange}
              />
              <span className="login-checkbox"></span>
              <span>Keep me signed in</span>
            </label>

            <button type="submit" className="login-submit" disabled={isSubmitting}>
              <span>{isSubmitting ? "Signing in…" : "Sign in to Verdantix"}</span>
              <b>→</b>
            </button>
          </form>

          <div className="login-divider">
            <span></span>
            <small>SECURE ACCESS</small>
            <span></span>
          </div>

          <div className="login-register">
            <span>New to Verdantix?</span>
            <a href="/register">Create an administrator account</a>
          </div>

          <div className="login-security">
            <span>◇</span>
            Protected workspace · Secure authentication
          </div>
        </div>

        <aside className="login-side">
          <div className="side-number">01</div>
          <div className="side-line"></div>

          <div className="side-content">
            <span>YOUR BUSINESS.</span>

            <h2>
              One clear view.
              <br />
              <em>More control.</em>
            </h2>

            <p>
              Keep sales, inventory, purchases, customers and billing
              connected in one organized workspace.
            </p>
          </div>

          <div className="side-metrics">
            <div>
              <strong>01</strong>
              <span>Workspace</span>
            </div>

            <div>
              <strong>24/7</strong>
              <span>Access</span>
            </div>

            <div>
              <strong>∞</strong>
              <span>Possibilities</span>
            </div>
          </div>
        </aside>
      </section>

      <footer className="login-footer">
        <span>© 2026 Verdantix</span>
        <span>Business Management System</span>
      </footer>
    </main>
  );
}

export default Login;
