import { useEffect, useState } from "react";
import {
  getBusinessSettings,
  saveBusinessSettings,
  subscribeToBusinessSettings,
} from "../data/billingStore";
import "./Settings.css";

const preferencesKey = "verdantix-website-preferences-v1";

const defaultPreferences = {
  theme: "light",
  dateFormat: "DD MMM YYYY",
  invoiceReminders: true,
  paymentNotifications: true,
  lowStockAlerts: true,
};

function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(preferencesKey) || "{}");

    return {
      ...defaultPreferences,
      ...saved,
    };
  } catch {
    return { ...defaultPreferences };
  }
}

function Settings() {
  const [form, setForm] = useState(getBusinessSettings);
  const [preferences, setPreferences] = useState(readPreferences);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const unsubscribe = subscribeToBusinessSettings(setForm);
    return unsubscribe;
  }, []);

  function handleBusinessChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setMessage("");
  }

  function handlePreferenceChange(event) {
    const { name, value, type, checked } = event.target;

    setPreferences((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));

    setMessage("");
  }

  function handleSubmit(event) {
    event.preventDefault();

    const updatedSettings = {
      ...form,
      paymentTerms: Number(form.paymentTerms) || 0,
      defaultTaxRate: Number(form.defaultTaxRate) || 0,
    };

    saveBusinessSettings(updatedSettings);

    try {
      localStorage.setItem(preferencesKey, JSON.stringify(preferences));
      setMessage("Your settings and website preferences were saved.");
    } catch {
      setMessage("Business settings saved, but browser preferences could not be saved.");
    }

    setForm(updatedSettings);
  }

  function handleReset() {
    setForm(getBusinessSettings());
    setPreferences(readPreferences());
    setMessage("Unsaved changes were discarded.");
  }

  return (
    <main className="settings-page">
      <header className="settings-header">
        <div>
          <p className="settings-eyebrow">WORKSPACE · PREFERENCES</p>
          <h1>Settings</h1>
          <p>
            Manage billing defaults and preferences for your Verdantix
            workspace.
          </p>
        </div>
      </header>

      {message && (
        <p className="settings-message" role="status">
          {message}
        </p>
      )}

      <form className="settings-form" onSubmit={handleSubmit}>
        <section className="settings-card">
          <div className="settings-card-heading">
            <h2>Website preferences</h2>
            <p>Choose how information is presented in this frontend preview.</p>
          </div>

          <div className="settings-fields">
            <label>
              Appearance preference
              <select
                name="theme"
                value={preferences.theme}
                onChange={handlePreferenceChange}
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="system">Use device setting</option>
              </select>
            </label>

            <label>
              Date format
              <select
                name="dateFormat"
                value={preferences.dateFormat}
                onChange={handlePreferenceChange}
              >
                <option>DD MMM YYYY</option>
                <option>DD/MM/YYYY</option>
                <option>YYYY-MM-DD</option>
              </select>
            </label>
          </div>

          <div className="settings-preference-list">
            <label className="settings-toggle-row">
              <span>
                <strong>Invoice reminders</strong>
                <small>Preference for reminders about invoices that are due.</small>
              </span>
              <input
                type="checkbox"
                name="invoiceReminders"
                checked={preferences.invoiceReminders}
                onChange={handlePreferenceChange}
              />
            </label>

            <label className="settings-toggle-row">
              <span>
                <strong>Payment notifications</strong>
                <small>Preference for notifications when a payment is recorded.</small>
              </span>
              <input
                type="checkbox"
                name="paymentNotifications"
                checked={preferences.paymentNotifications}
                onChange={handlePreferenceChange}
              />
            </label>

            <label className="settings-toggle-row">
              <span>
                <strong>Low-stock alerts</strong>
                <small>Preference for alerts when product stock is low.</small>
              </span>
              <input
                type="checkbox"
                name="lowStockAlerts"
                checked={preferences.lowStockAlerts}
                onChange={handlePreferenceChange}
              />
            </label>
          </div>

          <p className="settings-preview-note">
            These preferences are saved in this browser. Applying theme changes
            across every page and sending notifications will be connected in a
            later integration step.
          </p>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <h2>Business information</h2>
            <p>These details appear on invoices and billing documents.</p>
          </div>

          <div className="settings-fields">
            <label>
              Business name *
              <input
                name="businessName"
                value={form.businessName || ""}
                onChange={handleBusinessChange}
                required
                maxLength="100"
                placeholder="Your business name"
              />
            </label>

            <label>
              Legal name
              <input
                name="legalName"
                value={form.legalName || ""}
                onChange={handleBusinessChange}
                maxLength="120"
                placeholder="Registered legal name"
              />
            </label>

            <label>
              Contact person
              <input
                name="contactName"
                value={form.contactName || ""}
                onChange={handleBusinessChange}
                maxLength="100"
                placeholder="Administrator"
              />
            </label>

            <label>
              GSTIN
              <input
                name="gstin"
                value={form.gstin || ""}
                onChange={handleBusinessChange}
                maxLength="15"
                placeholder="Optional GSTIN"
              />
            </label>

            <label>
              Business email
              <input
                name="email"
                type="email"
                value={form.email || ""}
                onChange={handleBusinessChange}
                placeholder="accounts@example.com"
              />
            </label>

            <label>
              Phone
              <input
                name="phone"
                type="tel"
                value={form.phone || ""}
                onChange={handleBusinessChange}
                placeholder="+91 98765 43210"
              />
            </label>

            <label className="settings-field-wide">
              Street address
              <input
                name="address"
                value={form.address || ""}
                onChange={handleBusinessChange}
                placeholder="Street address"
              />
            </label>

            <label>
              City
              <input
                name="city"
                value={form.city || ""}
                onChange={handleBusinessChange}
                placeholder="City"
              />
            </label>

            <label>
              State
              <input
                name="state"
                value={form.state || ""}
                onChange={handleBusinessChange}
                placeholder="State"
              />
            </label>

            <label>
              Postal code
              <input
                name="postalCode"
                value={form.postalCode || ""}
                onChange={handleBusinessChange}
                placeholder="Postal code"
              />
            </label>

            <label>
              Country
              <input
                name="country"
                value={form.country || ""}
                onChange={handleBusinessChange}
                placeholder="Country"
              />
            </label>
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <h2>Invoice defaults</h2>
            <p>Starting values for new invoices and billing records.</p>
          </div>

          <div className="settings-fields">
            <label>
              Currency
              <select
                name="currency"
                value={form.currency || "INR"}
                onChange={handleBusinessChange}
              >
                <option value="INR">INR · Indian Rupee</option>
                <option value="USD">USD · US Dollar</option>
                <option value="EUR">EUR · Euro</option>
                <option value="GBP">GBP · British Pound</option>
                <option value="AED">AED · UAE Dirham</option>
                <option value="CAD">CAD · Canadian Dollar</option>
                <option value="AUD">AUD · Australian Dollar</option>
              </select>
            </label>

            <label>
              Invoice number prefix
              <input
                name="invoicePrefix"
                value={form.invoicePrefix || ""}
                onChange={handleBusinessChange}
                maxLength="10"
                placeholder="INV"
              />
            </label>

            <label>
              Default payment terms (days)
              <input
                name="paymentTerms"
                type="number"
                min="0"
                max="365"
                value={form.paymentTerms ?? 14}
                onChange={handleBusinessChange}
              />
            </label>

            <label>
              Default tax rate (%)
              <input
                name="defaultTaxRate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={form.defaultTaxRate ?? 18}
                onChange={handleBusinessChange}
              />
            </label>
          </div>
        </section>

        <div className="settings-actions">
          <button
            className="settings-reset-button"
            type="button"
            onClick={handleReset}
          >
            Discard changes
          </button>
          <button className="settings-save-button" type="submit">
            Save settings
          </button>
        </div>
      </form>
    </main>
  );
}

export default Settings;