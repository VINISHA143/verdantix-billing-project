import { useEffect, useState } from "react";
import {
  getBusinessSettings,
  saveBusinessSettings,
  subscribeToBusinessSettings,
} from "../data/billingStore";
import "./BillingDetails.css";

function BillingDetails() {
  const [settings, setSettings] = useState(getBusinessSettings);
  const [savedMessage, setSavedMessage] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => subscribeToBusinessSettings(setSettings), []);

  function handleChange(event) {
    const { name, value } = event.target;
    setSettings((current) => ({ ...current, [name]: value }));
    setSavedMessage("");
    setFormError("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setSavedMessage("");

    const formData = new FormData(event.currentTarget);
    const updatedSettings = {
      businessName: String(formData.get("businessName") || "").trim(),
      legalName: String(formData.get("legalName") || "").trim(),
      contactName: String(formData.get("contactName") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      phone: String(formData.get("phone") || "").trim(),
      gstin: String(formData.get("gstin") || "").trim().toUpperCase(),
      address: String(formData.get("address") || "").trim(),
      city: String(formData.get("city") || "").trim(),
      state: String(formData.get("state") || "").trim(),
      postalCode: String(formData.get("postalCode") || "").trim(),
      country: String(formData.get("country") || "").trim(),
      currency: String(formData.get("currency") || "INR"),
      invoicePrefix: String(formData.get("invoicePrefix") || "")
        .trim()
        .toUpperCase(),
      paymentTerms: Number(formData.get("paymentTerms")),
      defaultTaxRate: Number(formData.get("defaultTaxRate")),
    };

    if (!updatedSettings.businessName) {
      setFormError("Enter your business name.");
      return;
    }

    if (
      updatedSettings.gstin &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i.test(
        updatedSettings.gstin,
      )
    ) {
      setFormError("Enter a valid GSTIN or leave the field blank.");
      return;
    }

    if (
      !/^[A-Z0-9-]{1,10}$/.test(updatedSettings.invoicePrefix)
    ) {
      setFormError("Invoice prefix can use up to 10 letters, numbers, or hyphens.");
      return;
    }

    if (
      !Number.isFinite(updatedSettings.paymentTerms) ||
      updatedSettings.paymentTerms < 0 ||
      updatedSettings.paymentTerms > 120
    ) {
      setFormError("Payment terms must be between 0 and 120 days.");
      return;
    }

    if (
      !Number.isFinite(updatedSettings.defaultTaxRate) ||
      updatedSettings.defaultTaxRate < 0 ||
      updatedSettings.defaultTaxRate > 100
    ) {
      setFormError("Default tax rate must be between 0 and 100.");
      return;
    }

    saveBusinessSettings(updatedSettings);
    setSettings(updatedSettings);
    setSavedMessage("Billing details saved in this browser.");
  }

  return (
    <main className="billing-details-page">
      <header className="billing-details-header">
        <div>
          <p className="billing-details-eyebrow">WORKSPACE · BUSINESS PROFILE</p>
          <h1>Billing details</h1>
          <p>
            Maintain the business information and defaults used for billing.
          </p>
        </div>
      </header>

      <div className="billing-details-layout">
        <form className="billing-details-form" onSubmit={handleSubmit}>
          <section className="billing-settings-card">
            <div className="billing-settings-heading">
              <div>
                <h2>Business information</h2>
                <p>These details identify your business on customer documents.</p>
              </div>
              <span className="billing-settings-icon">▣</span>
            </div>

            <div className="billing-fields-grid">
              <label>
                Business display name *
                <input
                  name="businessName"
                  value={settings.businessName}
                  onChange={handleChange}
                  placeholder="Your business name"
                  required
                />
              </label>

              <label>
                Legal business name
                <input
                  name="legalName"
                  value={settings.legalName}
                  onChange={handleChange}
                  placeholder="Registered legal name"
                />
              </label>

              <label>
                Main contact
                <input
                  name="contactName"
                  value={settings.contactName}
                  onChange={handleChange}
                  placeholder="Contact person"
                />
              </label>

              <label>
                Business email
                <input
                  name="email"
                  type="email"
                  value={settings.email}
                  onChange={handleChange}
                  placeholder="billing@example.com"
                />
              </label>

              <label>
                Business phone
                <input
                  name="phone"
                  type="tel"
                  value={settings.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                />
              </label>

              <label>
                GSTIN
                <input
                  name="gstin"
                  value={settings.gstin}
                  onChange={handleChange}
                  placeholder="15-character GSTIN"
                  maxLength="15"
                />
              </label>

              <label className="billing-field-wide">
                Business address
                <input
                  name="address"
                  value={settings.address}
                  onChange={handleChange}
                  placeholder="Street address and area"
                />
              </label>

              <label>
                City
                <input
                  name="city"
                  value={settings.city}
                  onChange={handleChange}
                  placeholder="City"
                />
              </label>

              <label>
                State
                <input
                  name="state"
                  value={settings.state}
                  onChange={handleChange}
                  placeholder="State"
                />
              </label>

              <label>
                Postal code
                <input
                  name="postalCode"
                  value={settings.postalCode}
                  onChange={handleChange}
                  placeholder="Postal code"
                />
              </label>

              <label>
                Country
                <input
                  name="country"
                  value={settings.country}
                  onChange={handleChange}
                  placeholder="Country"
                />
              </label>
            </div>
          </section>

          <section className="billing-settings-card">
            <div className="billing-settings-heading">
              <div>
                <h2>Invoice defaults</h2>
                <p>Set the starting preferences for new billing records.</p>
              </div>
              <span className="billing-settings-icon">▤</span>
            </div>

            <div className="billing-fields-grid">
              <label>
                Invoice number prefix
                <input
                  name="invoicePrefix"
                  value={settings.invoicePrefix}
                  onChange={handleChange}
                  maxLength="10"
                  placeholder="INV"
                  required
                />
              </label>

              <label>
                Default payment terms (days)
                <input
                  name="paymentTerms"
                  type="number"
                  min="0"
                  max="120"
                  value={settings.paymentTerms}
                  onChange={handleChange}
                  required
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
                  value={settings.defaultTaxRate}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Currency
                <select
                  name="currency"
                  value={settings.currency}
                  onChange={handleChange}
                >
                  <option value="INR">Indian Rupee (INR ₹)</option>
                  <option value="USD">US Dollar (USD $)</option>
                  <option value="EUR">Euro (EUR €)</option>
                  <option value="GBP">Pound Sterling (GBP £)</option>
                </select>
              </label>
            </div>
          </section>

          {formError && (
            <p className="billing-details-error" role="alert">
              {formError}
            </p>
          )}

          {savedMessage && (
            <p className="billing-details-success" role="status">
              ✓ {savedMessage}
            </p>
          )}

          <div className="billing-details-actions">
            <button className="billing-save-button" type="submit">
              Save billing details
            </button>
          </div>
        </form>

        <aside className="billing-preview-card">
          <p className="billing-preview-eyebrow">DOCUMENT PREVIEW</p>
          <h2>Invoice identity</h2>
          <p className="billing-preview-caption">
            How your business information will be presented.
          </p>

          <div className="billing-preview-document">
            <div className="billing-preview-top">
              <span className="billing-preview-logo">V</span>
              <span className="billing-preview-invoice">
                {settings.invoicePrefix || "INV"}-XXXX
              </span>
            </div>

            <h3>{settings.businessName || "Your business name"}</h3>

            {settings.legalName && (
              <p>{settings.legalName}</p>
            )}

            <div className="billing-preview-rule"></div>

            <p>{settings.address || "Business address"}</p>
            <p>
              {[settings.city, settings.state, settings.postalCode]
                .filter(Boolean)
                .join(", ") || "City, state, postal code"}
            </p>
            <p>{settings.country}</p>

            {settings.email && <p>{settings.email}</p>}
            {settings.phone && <p>{settings.phone}</p>}
            {settings.gstin && <p>GSTIN: {settings.gstin}</p>}

            <div className="billing-preview-rule"></div>

            <div className="billing-preview-footer">
              <span>Payment terms</span>
              <strong>{settings.paymentTerms} days</strong>
            </div>
            <div className="billing-preview-footer">
              <span>Default tax</span>
              <strong>{settings.defaultTaxRate}%</strong>
            </div>
          </div>

          <p className="billing-preview-note">
            Preview only. Your settings are saved in this browser until the
            backend is connected.
          </p>
        </aside>
      </div>
    </main>
  );
}

export default BillingDetails;