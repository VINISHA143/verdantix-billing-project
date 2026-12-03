import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { saveAccessToken } from "../data/api";
import "./AppLayout.css";

const mainLinks = [
  { label: "nav.home", path: "/dashboard", icon: "⌂" },
  { label: "nav.sales", path: "/sales", icon: "↗" },
  { label: "nav.invoices", path: "/invoices", icon: "▤" },
  { label: "nav.customers", path: "/customers", icon: "♧" },
  { label: "nav.products", path: "/products", icon: "◇" },
  { label: "nav.purchases", path: "/purchases", icon: "↙" },
  { label: "nav.suppliers", path: "/suppliers", icon: "♙" },
  { label: "nav.inventory", path: "/inventory", icon: "▦" },
  { label: "nav.payments", path: "/payments", icon: "₹" },
  { label: "nav.reports", path: "/reports", icon: "▥" },
];

function AppLayout() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [accounts, setAccounts] = useState([
    "Verdantix Retail",
    "Verdantix Wholesale",
  ]);
  const [activeAccount, setActiveAccount] = useState("Verdantix Retail");
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [accountName, setAccountName] = useState("");

  function handleAddAccount(event) {
    event.preventDefault();
    const name = accountName.trim();

    if (!name) return;

    setAccounts((current) => [...current, name]);
    setActiveAccount(name);
    setAccountName("");
    setShowAccountForm(false);
  }

  function handleLogout() {
    saveAccessToken("");
    navigate("/login");
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Link className="app-brand" to="/dashboard">
          <span className="app-brand-mark">V</span>
          <span>
            <strong>Verdantix</strong>
            <small>{t("nav.billingWorkspace")}</small>
          </span>
        </Link>

        <div className="workspace-picker">
          <label htmlFor="workspace-select">
            {t("nav.businessAccount")}
          </label>
          <select
            id="workspace-select"
            value={activeAccount}
            onChange={(event) => setActiveAccount(event.target.value)}
          >
            {accounts.map((account) => (
              <option key={account} value={account}>
                {account}
              </option>
            ))}
          </select>

          <button
            className="add-account-button"
            type="button"
            onClick={() => setShowAccountForm(true)}
          >
            {t("nav.addAccount")}
          </button>
        </div>

        <p className="sidebar-section-label">{t("nav.billing")}</p>

        <nav className="sidebar-nav" aria-label={t("nav.billing")}>
          {mainLinks.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `sidebar-link${isActive ? " active" : ""}`
              }
            >
              <span className="sidebar-link-icon" aria-hidden="true">
                {item.icon}
              </span>
              {t(item.label)}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <NavLink className="sidebar-link" to="/billing-details">
            <span className="sidebar-link-icon" aria-hidden="true">
              ▣
            </span>
            {t("nav.billingDetails")}
          </NavLink>

          <NavLink className="sidebar-link" to="/settings">
            <span className="sidebar-link-icon" aria-hidden="true">
              ⚙
            </span>
            {t("nav.settings")}
          </NavLink>

          <NavLink className="sidebar-link" to="/about">
            <span className="sidebar-link-icon" aria-hidden="true">
              ⓘ
            </span>
            {t("nav.about")}
          </NavLink>

          <div className="sidebar-user">
            <span className="user-avatar">A</span>
            <span className="sidebar-user-details">
              <strong>{t("nav.admin")}</strong>
              <small>{activeAccount}</small>
            </span>
            <button
              className="logout-button"
              type="button"
              onClick={handleLogout}
              title={t("nav.logout")}
              aria-label={t("nav.logout")}
            >
              ↪
            </button>
          </div>
        </div>
      </aside>

      <div className="app-content">
        <header className="app-topbar">
          <div className="topbar-context">
            <span className="topbar-status-dot"></span>
            <span>{t("nav.billingWorkspace")}</span>
          </div>

          <div className="topbar-actions">
            <label className="topbar-language">
              <span className="sr-only">{t("nav.language")}</span>
              <select
                value={i18n.resolvedLanguage || i18n.language}
                onChange={(event) => {
                  const nextLanguage = event.target.value;
                  try {
                    localStorage.setItem("verdantix-selected-language", nextLanguage);
                  } catch {
                    // The language still applies for this session if storage is unavailable.
                  }
                  i18n.changeLanguage(nextLanguage);
                }}
                aria-label={t("nav.language")}
              >
                <option value="en-IN">English</option>
                <option value="te-IN">తెలుగు</option>
                <option value="hi-IN">हिन्दी</option>
              </select>
            </label>
            <label className="topbar-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                placeholder={t("nav.search")}
                aria-label={t("nav.search")}
              />
              <kbd>⌘ K</kbd>
            </label>

            <button
              className="topbar-icon-button"
              type="button"
              aria-label={t("nav.notifications")}
              title={t("nav.notifications")}
            >
              ♧
              <span className="notification-dot"></span>
            </button>

            <div className="topbar-profile">
              <span className="user-avatar">A</span>
              <span>
                <strong>{t("nav.admin")}</strong>
                <small>{t("nav.owner")}</small>
              </span>
            </div>
          </div>
        </header>

        <div className="app-page">
          <Outlet />
        </div>
      </div>

      {showAccountForm && (
        <div
          className="account-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowAccountForm(false);
            }
          }}
        >
          <section
            className="account-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-modal-title"
          >
            <div className="account-modal-heading">
              <div>
                <p className="account-modal-eyebrow">{t("nav.accountEyebrow")}</p>
                <h2 id="account-modal-title">{t("nav.accountModalTitle")}</h2>
              </div>
              <button
                type="button"
                className="account-modal-close"
                onClick={() => setShowAccountForm(false)}
                aria-label={t("nav.close")}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddAccount}>
              <label htmlFor="new-account-name">{t("nav.accountBusinessName")}</label>
              <input
                id="new-account-name"
                value={accountName}
                onChange={(event) => setAccountName(event.target.value)}
                placeholder={t("nav.accountNamePlaceholder")}
                required
                autoFocus
              />
              <div className="account-modal-actions">
                <button
                  type="button"
                  className="account-cancel-button"
                  onClick={() => setShowAccountForm(false)}
                >
                  {t("nav.cancel")}
                </button>
                <button className="account-create-button" type="submit">
                  {t("nav.accountAdd")}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default AppLayout;
