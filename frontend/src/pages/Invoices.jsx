import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  getInvoices,
  saveInvoices,
  subscribeToInvoices,
} from "../data/billingStore";
import "./Invoices.css";

function formatDate(dateString, locale) {
  if (!dateString) return "—";

  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${dateString}T00:00:00`));
}

function getNextInvoiceId(invoices) {
  const largestNumber = invoices.reduce((largest, invoice) => {
    const invoiceNumber = Number(invoice.id.replace("INV-", ""));
    return Math.max(largest, Number.isFinite(invoiceNumber) ? invoiceNumber : 0);
  }, 1048);

  return `INV-${largestNumber + 1}`;
}

function getTranslatedStatus(status, t) {
  const statusKeys = {
    Paid: "nav.invoicePaid",
    Pending: "nav.invoicePending",
    Overdue: "nav.invoiceOverdueStatus",
  };

  return statusKeys[status] ? t(statusKeys[status]) : status;
}

function Invoices() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en-IN";

  const currency = useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      }),
    [locale],
  );

  const [invoices, setInvoices] = useState(getInvoices);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [formError, setFormError] = useState("");

  useEffect(() => subscribeToInvoices(setInvoices), []);

  const filteredInvoices = useMemo(() => {
    const query = search.trim().toLowerCase();

    return invoices.filter((invoice) => {
      const matchesSearch =
        invoice.id.toLowerCase().includes(query) ||
        invoice.customer.toLowerCase().includes(query) ||
        (invoice.email || "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" || invoice.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [invoices, search, statusFilter]);

  const paidTotal = invoices
    .filter((invoice) => invoice.status === "Paid")
    .reduce((total, invoice) => total + Number(invoice.amount || 0), 0);

  const outstandingTotal = invoices
    .filter(
      (invoice) =>
        invoice.status === "Pending" || invoice.status === "Overdue",
    )
    .reduce((total, invoice) => total + Number(invoice.amount || 0), 0);

  const overdueCount = invoices.filter(
    (invoice) => invoice.status === "Overdue",
  ).length;

  function handleCreateInvoice(event) {
    event.preventDefault();
    setFormError("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    const customer = String(formData.get("customer") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const issueDate = String(formData.get("issueDate") || "");
    const dueDate = String(formData.get("dueDate") || "");
    const amount = Number(formData.get("amount"));
    const notes = String(formData.get("notes") || "").trim();

    if (
      !customer ||
      !issueDate ||
      !dueDate ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setFormError(t("nav.invoiceErrorRequired"));
      return;
    }

    if (dueDate < issueDate) {
      setFormError(t("nav.invoiceErrorDueDate"));
      return;
    }

    const currentInvoices = getInvoices();

    const newInvoice = {
      id: getNextInvoiceId(currentInvoices),
      customer,
      email,
      issueDate,
      dueDate,
      amount,
      status: "Pending",
      notes,
    };

    const updatedInvoices = [newInvoice, ...currentInvoices];

    saveInvoices(updatedInvoices);
    setInvoices(updatedInvoices);
    setSearch("");
    setStatusFilter("All");
    setShowCreateForm(false);
    form.reset();
  }

  function markInvoicePaid(invoiceId) {
    const updatedInvoices = getInvoices().map((invoice) =>
      invoice.id === invoiceId ? { ...invoice, status: "Paid" } : invoice,
    );

    saveInvoices(updatedInvoices);
    setInvoices(updatedInvoices);

    setSelectedInvoice((current) =>
      current?.id === invoiceId ? { ...current, status: "Paid" } : current,
    );
  }

  return (
    <main className="invoice-page">
      <header className="invoice-page-header">
        <div>
          <p className="invoice-eyebrow">{t("nav.invoiceEyebrow")}</p>
          <h1>{t("nav.invoiceHeading")}</h1>
          <p className="invoice-page-description">
            {t("nav.invoiceDescription")}
          </p>
        </div>

        <button
          className="invoice-primary-button"
          type="button"
          onClick={() => {
            setFormError("");
            setShowCreateForm(true);
          }}
        >
          <span aria-hidden="true">＋</span>
          {t("nav.invoiceCreate")}
        </button>
      </header>

      <section
        className="invoice-summary"
        aria-label={t("nav.invoiceHeading")}
      >
        <article className="invoice-summary-card">
          <span className="invoice-summary-icon green" aria-hidden="true">
            ₹
          </span>
          <div>
            <p>{t("nav.invoiceCollected")}</p>
            <strong>{currency.format(paidTotal)}</strong>
            <small>{t("nav.invoicePaidNote")}</small>
          </div>
        </article>

        <article className="invoice-summary-card">
          <span className="invoice-summary-icon amber" aria-hidden="true">
            ◷
          </span>
          <div>
            <p>{t("nav.invoiceOutstanding")}</p>
            <strong>{currency.format(outstandingTotal)}</strong>
            <small>{t("nav.invoiceOutstandingNote")}</small>
          </div>
        </article>

        <article className="invoice-summary-card">
          <span className="invoice-summary-icon red" aria-hidden="true">
            !
          </span>
          <div>
            <p>{t("nav.invoiceOverdue")}</p>
            <strong>{overdueCount}</strong>
            <small>{t("nav.invoiceFollowUp")}</small>
          </div>
        </article>

        <article className="invoice-summary-card">
          <span className="invoice-summary-icon blue" aria-hidden="true">
            ▤
          </span>
          <div>
            <p>{t("nav.invoiceTotal")}</p>
            <strong>{invoices.length}</strong>
            <small>{t("nav.invoiceWorkspaceNote")}</small>
          </div>
        </article>
      </section>

      <section className="invoice-list-panel">
        <div className="invoice-list-heading">
          <div>
            <h2>{t("nav.invoiceRegister")}</h2>
            <p>{t("nav.invoiceRegisterDescription")}</p>
          </div>

          <span className="invoice-result-count">
            {t("nav.invoiceShown", { count: filteredInvoices.length })}
          </span>
        </div>

        <div className="invoice-toolbar">
          <label className="invoice-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("nav.invoiceSearchPlaceholder")}
              aria-label={t("nav.invoiceSearchLabel")}
            />
          </label>

          <label className="invoice-filter">
            <span>{t("nav.invoiceStatus")}</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">{t("nav.invoiceAll")}</option>
              <option value="Paid">{t("nav.invoicePaid")}</option>
              <option value="Pending">{t("nav.invoicePending")}</option>
              <option value="Overdue">
                {t("nav.invoiceOverdueStatus")}
              </option>
            </select>
          </label>
        </div>

        <div className="invoice-table-wrap">
          <table className="invoice-table">
            <thead>
              <tr>
                <th>{t("nav.invoiceNumber")}</th>
                <th>{t("nav.invoiceCustomer")}</th>
                <th>{t("nav.invoiceIssueDate")}</th>
                <th>{t("nav.invoiceDueDate")}</th>
                <th>{t("nav.invoiceAmount")}</th>
                <th>{t("nav.invoiceStatus")}</th>
                <th>
                  <span className="invoice-sr-only">
                    {t("nav.invoiceActions")}
                  </span>
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredInvoices.map((invoice) => (
                <tr key={invoice.id}>
                  <td>
                    <strong className="invoice-table-id">{invoice.id}</strong>
                  </td>
                  <td>
                    <strong className="invoice-customer-name">
                      {invoice.customer}
                    </strong>
                    <small className="invoice-customer-email">
                      {invoice.email || t("nav.invoiceEmailNotProvided")}
                    </small>
                  </td>
                  <td>{formatDate(invoice.issueDate, locale)}</td>
                  <td>{formatDate(invoice.dueDate, locale)}</td>
                  <td className="invoice-amount">
                    {currency.format(Number(invoice.amount || 0))}
                  </td>
                  <td>
                    <span
                      className={`invoice-status ${invoice.status.toLowerCase()}`}
                    >
                      <span></span>
                      {getTranslatedStatus(invoice.status, t)}
                    </span>
                  </td>
                  <td>
                    <button
                      className="invoice-view-button"
                      type="button"
                      onClick={() => setSelectedInvoice(invoice)}
                    >
                      {t("nav.invoiceView")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredInvoices.length === 0 && (
            <div className="invoice-empty-state">
              <strong>{t("nav.invoiceNoResults")}</strong>
              <p>{t("nav.invoiceTrySearch")}</p>
            </div>
          )}
        </div>
      </section>

      {showCreateForm && (
        <div
          className="invoice-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowCreateForm(false);
            }
          }}
        >
          <section
            className="invoice-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-invoice-title"
          >
            <div className="invoice-modal-heading">
              <div>
                <p className="invoice-eyebrow">
                  {t("nav.invoiceCreateEyebrow")}
                </p>
                <h2 id="create-invoice-title">
                  {t("nav.invoiceCreateTitle")}
                </h2>
                <p>{t("nav.invoiceCreateDescription")}</p>
              </div>

              <button
                className="invoice-modal-close"
                type="button"
                onClick={() => setShowCreateForm(false)}
                aria-label={t("nav.invoiceClose")}
              >
                ×
              </button>
            </div>

            <form className="invoice-form" onSubmit={handleCreateInvoice}>
              <label>
                {t("nav.invoiceCustomerName")} *
                <input
                  name="customer"
                  type="text"
                  placeholder={t("nav.invoiceCustomerNamePlaceholder")}
                  required
                />
              </label>

              <label>
                {t("nav.invoiceCustomerEmail")}
                <input
                  name="email"
                  type="email"
                  placeholder={t("nav.invoiceEmailPlaceholder")}
                />
              </label>

              <div className="invoice-form-row">
                <label>
                  {t("nav.invoiceIssueDateLabel")} *
                  <input
                    name="issueDate"
                    type="date"
                    defaultValue={new Date().toISOString().slice(0, 10)}
                    required
                  />
                </label>

                <label>
                  {t("nav.invoiceDueDateLabel")} *
                  <input name="dueDate" type="date" required />
                </label>
              </div>

              <label>
                {t("nav.invoiceAmountLabel")} *
                <input
                  name="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  required
                />
              </label>

              <label>
                {t("nav.invoiceNotesLabel")}
                <textarea
                  name="notes"
                  rows="3"
                  placeholder={t("nav.invoiceNotesPlaceholder")}
                />
              </label>

              {formError && (
                <p className="invoice-form-error" role="alert">
                  {formError}
                </p>
              )}

              <div className="invoice-form-actions">
                <button
                  className="invoice-secondary-button"
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                >
                  {t("nav.invoiceCancel")}
                </button>
                <button className="invoice-primary-button" type="submit">
                  {t("nav.invoiceSave")}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedInvoice && (
        <div
          className="invoice-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedInvoice(null);
            }
          }}
        >
          <section
            className="invoice-modal invoice-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invoice-detail-title"
          >
            <div className="invoice-modal-heading">
              <div>
                <p className="invoice-eyebrow">
                  {t("nav.invoiceDetails")}
                </p>
                <h2 id="invoice-detail-title">{selectedInvoice.id}</h2>
                <p>{selectedInvoice.customer}</p>
              </div>

              <button
                className="invoice-modal-close"
                type="button"
                onClick={() => setSelectedInvoice(null)}
                aria-label={t("nav.invoiceClose")}
              >
                ×
              </button>
            </div>

            <dl className="invoice-detail-list">
              <div>
                <dt>{t("nav.invoiceCustomerEmail")}</dt>
                <dd>{selectedInvoice.email || t("nav.invoiceNotProvided")}</dd>
              </div>
              <div>
                <dt>{t("nav.invoiceIssueDateLabel")}</dt>
                <dd>{formatDate(selectedInvoice.issueDate, locale)}</dd>
              </div>
              <div>
                <dt>{t("nav.invoiceDueDateLabel")}</dt>
                <dd>{formatDate(selectedInvoice.dueDate, locale)}</dd>
              </div>
              <div>
                <dt>{t("nav.invoiceAmount")}</dt>
                <dd>
                  {currency.format(Number(selectedInvoice.amount || 0))}
                </dd>
              </div>
              <div>
                <dt>{t("nav.invoiceStatus")}</dt>
                <dd>{getTranslatedStatus(selectedInvoice.status, t)}</dd>
              </div>
              <div>
                <dt>{t("nav.invoiceNotesLabel")}</dt>
                <dd>{selectedInvoice.notes || t("nav.invoiceNoNotes")}</dd>
              </div>
            </dl>

            <div className="invoice-form-actions">
              {selectedInvoice.status !== "Paid" && (
                <button
                  className="invoice-primary-button"
                  type="button"
                  onClick={() => markInvoicePaid(selectedInvoice.id)}
                >
                  {t("nav.invoiceMarkPaid")}
                </button>
              )}

              <button
                className="invoice-secondary-button"
                type="button"
                onClick={() =>
                  navigate(`/invoices/${selectedInvoice.id}/print`)
                }
              >
                {t("nav.invoicePrintPreview")}
              </button>

              <button
                className="invoice-secondary-button"
                type="button"
                onClick={() => setSelectedInvoice(null)}
              >
                {t("nav.invoiceClose")}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default Invoices;