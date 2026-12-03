
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signUp } from "../data/api";
import "./Register.css";

function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    agreeToTerms: false,
  });

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [registrationError, setRegistrationError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ---------------------------------------
  // Password strength
  // ---------------------------------------

  const getPasswordStrength = (password) => {
    let score = 0;

    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    return score;
  };

  const passwordStrength = getPasswordStrength(
    formData.password
  );

  const strengthText = [
    "",
    "Weak",
    "Fair",
    "Good",
    "Strong",
  ][passwordStrength];

  // ---------------------------------------
  // Handle changes
  // ---------------------------------------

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

    setSuccessMessage("");
    setRegistrationError("");
  };

  // ---------------------------------------
  // Validation
  // ---------------------------------------

  const validateForm = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Please enter your full name.";
    } else if (formData.fullName.trim().length < 3) {
      newErrors.fullName = "Name must contain at least 3 characters.";
    }

    if (!formData.username.trim()) {
      newErrors.username = "Choose a username.";
    } else if (formData.username.length < 4) {
      newErrors.username =
        "Username must contain at least 4 characters.";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email address is required.";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)
    ) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!formData.password) {
      newErrors.password = "Create a password.";
    } else if (formData.password.length < 8) {
      newErrors.password =
        "Password must contain at least 8 characters.";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword =
        "Please confirm your password.";
    } else if (
      formData.password !== formData.confirmPassword
    ) {
      newErrors.confirmPassword =
        "Passwords do not match.";
    }

    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms =
        "Please accept the terms to continue.";
    }

    return newErrors;
  };

  // ---------------------------------------
  // Submit
  // ---------------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validateForm();

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await signUp({
        fullName: formData.fullName.trim(),
        username: formData.username.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });
      setSuccessMessage("Your account was created. Choose your workspace language to continue.");
      navigate("/language", { replace: true });
    } catch (error) {
      setRegistrationError(error.message || "Could not create your account. Check the API and try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="register-shell">

      {/* Decorative background */}
      <div className="ambient ambient-one"></div>
      <div className="ambient ambient-two"></div>

      <div className="register-grid"></div>


      {/* =====================================
          TOP BRAND
      ====================================== */}

      <header className="register-topbar">

        <a href="/login" className="brand-mark">

          <span className="brand-symbol">
            VBp
          </span>

          <span className="brand-name">
            VERDANTIX BILLING<span>Pro</span>
          </span>

        </a>

        <div className="secure-label">
          <span className="secure-dot"></span>
          Secure workspace
        </div>

      </header>


      {/* =====================================
          MAIN CONTENT
      ====================================== */}

      <section className="register-layout">

        {/* =================================
            LEFT INFORMATION
        ================================== */}

        <div className="register-intro">

          <div className="eyebrow">
            <span></span>
            BILLING OPERATIONS PLATFORM
          </div>

          <h1>
            Build a smarter
            <br />

            <span>business workspace.</span>
          </h1>

          <p className="intro-description">
            One place to control sales, purchases, inventory,
            customers and financial records — designed for
            businesses that want clarity without complexity.
          </p>


          {/* Mini dashboard visual */}

          <div className="mini-dashboard">

            <div className="mini-dashboard-top">

              <div>
                <small>MONTHLY REVENUE</small>
                <strong>₹ 8,42,600</strong>
              </div>

              <div className="growth">
                +18.4%
              </div>

            </div>


            <div className="mini-chart">

              <span style={{ height: "35%" }}></span>
              <span style={{ height: "48%" }}></span>
              <span style={{ height: "42%" }}></span>
              <span style={{ height: "65%" }}></span>
              <span style={{ height: "58%" }}></span>
              <span style={{ height: "78%" }}></span>
              <span style={{ height: "92%" }}></span>

            </div>


            <div className="mini-dashboard-footer">

              <div>
                <b>1,284</b>
                <small>Invoices</small>
              </div>

              <div>
                <b>436</b>
                <small>Customers</small>
              </div>

              <div>
                <b>92%</b>
                <small>Stock health</small>
              </div>

            </div>

          </div>


          <div className="intro-footer">

            <span className="avatar-stack">
              <i>AK</i>
              <i>RS</i>
              <i>PM</i>
              <i>+</i>
            </span>

            <span>
              Built for modern business teams
            </span>

          </div>

        </div>


        {/* =================================
            REGISTRATION PANEL
        ================================== */}

        <div className="register-panel">

          <div className="panel-heading">

            <div>
              <span className="panel-kicker">
                ADMINISTRATOR SETUP
              </span>

              <h2>
                Create your workspace
              </h2>
            </div>

            <div className="step-indicator">
              <span>01</span>
              <small>/ 01</small>
            </div>

          </div>


          <p className="panel-description">
            Start by creating the administrator account
            that will manage your billing system.
          </p>


          {successMessage && (
            <div className="success-banner">
              <span>✓</span>
              <div>
                <strong>Almost there</strong>
                <p>{successMessage}</p>
              </div>
            </div>
          )}

          {registrationError && (
            <p className="field-error" role="alert">{registrationError}</p>
          )}


          <form
            onSubmit={handleSubmit}
            noValidate
          >

            {/* Name + Username */}

            <div className="field-grid">

              <div className="field">

                <label htmlFor="fullName">
                  Full name
                </label>

                <div
                  className={`input-shell ${
                    errors.fullName ? "has-error" : ""
                  }`}
                >
                  <span className="input-icon">
                    ◇
                  </span>

                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    placeholder="e.g. Arun Kumar"
                    value={formData.fullName}
                    onChange={handleChange}
                    autoComplete="name"
                  />
                </div>

                {errors.fullName && (
                  <small className="field-error">
                    {errors.fullName}
                  </small>
                )}

              </div>


              <div className="field">

                <label htmlFor="username">
                  Username
                </label>

                <div
                  className={`input-shell ${
                    errors.username ? "has-error" : ""
                  }`}
                >
                  <span className="input-icon">
                    @
                  </span>

                  <input
                    id="username"
                    name="username"
                    type="text"
                    placeholder="Choose a username"
                    value={formData.username}
                    onChange={handleChange}
                    autoComplete="username"
                  />
                </div>

                {errors.username && (
                  <small className="field-error">
                    {errors.username}
                  </small>
                )}

              </div>

            </div>


            {/* Email */}

            <div className="field">

              <label htmlFor="email">
                Work email
              </label>

              <div
                className={`input-shell ${
                  errors.email ? "has-error" : ""
                }`}
              >
                <span className="input-icon">
                  @
                </span>

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@company.com"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                />
              </div>

              {errors.email && (
                <small className="field-error">
                  {errors.email}
                </small>
              )}

            </div>


            {/* Password */}

            <div className="field">

              <div className="label-row">

                <label htmlFor="password">
                  Password
                </label>

                {formData.password && (
                  <span
                    className={`strength-text strength-${passwordStrength}`}
                  >
                    {strengthText}
                  </span>
                )}

              </div>


              <div
                className={`input-shell ${
                  errors.password ? "has-error" : ""
                }`}
              >

                <span className="input-icon">
                  ◆
                </span>

                <input
                  id="password"
                  name="password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  placeholder="Create a secure password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  className="visibility-button"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>

              </div>


              {/* Strength meter */}

              {formData.password && (
                <div className="strength-meter">

                  {[1, 2, 3, 4].map((level) => (
                    <span
                      key={level}
                      className={
                        passwordStrength >= level
                          ? `active level-${passwordStrength}`
                          : ""
                      }
                    ></span>
                  ))}

                </div>
              )}

              {errors.password && (
                <small className="field-error">
                  {errors.password}
                </small>
              )}

            </div>


            {/* Confirm Password */}

            <div className="field">

              <label htmlFor="confirmPassword">
                Confirm password
              </label>

              <div
                className={`input-shell ${
                  errors.confirmPassword
                    ? "has-error"
                    : ""
                }`}
              >

                <span className="input-icon">
                  ◆
                </span>

                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={
                    showConfirmPassword
                      ? "text"
                      : "password"
                  }
                  placeholder="Repeat your password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  className="visibility-button"
                  onClick={() =>
                    setShowConfirmPassword(
                      !showConfirmPassword
                    )
                  }
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword
                    ? "Hide"
                    : "Show"}
                </button>

              </div>

              {errors.confirmPassword && (
                <small className="field-error">
                  {errors.confirmPassword}
                </small>
              )}

            </div>


            {/* Terms */}

            <div className="terms-area">

              <label className="check-label">

                <input
                  type="checkbox"
                  name="agreeToTerms"
                  checked={formData.agreeToTerms}
                  onChange={handleChange}
                />

                <span className="custom-check"></span>

                <span>
                  I agree to the{" "}
                  <a href="#">
                    Terms of Service
                  </a>{" "}
                  and{" "}
                  <a href="#">
                    Privacy Policy
                  </a>
                </span>

              </label>

              {errors.agreeToTerms && (
                <small className="field-error">
                  {errors.agreeToTerms}
                </small>
              )}

            </div>


            {/* Submit */}

            <button
              type="submit"
              className="create-button"
              disabled={isSubmitting}
            >

              <span>
                {isSubmitting ? "Creating account…" : "Create administrator account"}
              </span>

              <b>→</b>

            </button>

          </form>


          <div className="already-account">

            Already have an account?

            <a href="/login">
              Sign in
            </a>

          </div>


          <div className="panel-security">

            <span>◈</span>

            Your information is protected
            with secure authentication.

          </div>

        </div>

      </section>

    </main>
  );
}

export default Register;

