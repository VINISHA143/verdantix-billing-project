import { useEffect, useMemo, useState } from "react";
import {
  getInvoices,
  getPayments,
  saveInvoices,
  savePayments,
  subscribeToInvoices,
  subscribeToPayments,
} from "../data/billingStore";
import "./Payments.css";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(dateString) {
  if (!dateString) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${dateString}T00:00:00`));
}

function getPaidAmount(invoice) {
  if (Number.isFinite(Number(invoice.amountPaid))) {
    return Number(invoice.amountPaid);
  }

  return invoice.status === "Paid" ? Number(invoice.amount) : 0;
}

function getBalance(invoice) {
  return Math.max(0, Number(invoice.amount) - getPaidAmount(invoice));
}

function Payments() {
  const [invoices, setInvoices] = useState(getInvoices);
  const [payments, setPayments] = useState(getPayments);
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmation, setConfirmation] = useState("");

  useEffect(() => {
    const unsubscribeInvoices = subscribeToInvoices(setInvoices);
    const unsubscribePayments = subscribeToPayments(setPayments);

    return () => {
      unsubscribeInvoices();
      unsubscribePayments();
    };
  }, []);

  const outstandingInvoices = invoices.filter(
    (invoice) => getBalance(invoice) > 0,
  );

  const totalReceived = payments.reduce(
    (total, payment) => total + Number(payment.amount || 0),
    0,
  );

  const totalOutstanding = outstandingInvoices.reduce(
    (total, invoice) => total + getBalance(invoice),
    0,
  );

  const overdueCount = outstandingInvoices.filter(
    (invoice) => invoice.status === "Overdue",
  ).length;

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const matchesSearch = [
        payment.id,
        payment.invoiceId,
        payment.customer,
        payment.reference,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesMethod =
        methodFilter === "All" || payment.method === methodFilter;

      return matchesSearch && matchesMethod;
    });
  }, [payments, search, methodFilter]);

  const selectedInvoice = invoices.find(
    (invoice) => invoice.id === selectedInvoiceId,
  );

  function openPaymentForm() {
    const firstUnpaid = outstandingInvoices[0];

    setFormError("");
    setConfirmation("");
    setSelectedInvoiceId(firstUnpaid?.id || "");
    setPaymentAmount(
      firstUnpaid ? String(getBalance(firstUnpaid).toFixed(2)) : "",
    );
    setShowForm(true);
  }

  function handleInvoiceChange(invoiceId) {
    setSelectedInvoiceId(invoiceId);

    const invoice = invoices.find((item) => item.id === invoiceId);
    setPaymentAmount(invoice ? String(getBalance(invoice).toFixed(2)) : "");
  }

  function handleRecordPayment(event) {
    event.preventDefault();
    setFormError("");
    setConfirmation("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    const invoice = getInvoices().find(
      (item) => item.id === selectedInvoiceId,
    );
    const amount = Number(paymentAmount);
    const method = String(formData.get("method") || "");
    const date = String(formData.get("date") || "");
    const reference = String(formData.get("reference") || "").trim();

    if (!invoice) {
      setFormError("Select an invoice for this payment.");
      return;
    }

    const balance = getBalance(invoice);

    if (!Number.isFinite(amount) || amount <= 0 || amount > balance) {
      setFormError(
        `Enter an amount greater than zero and no more than ${currency.format(balance)}.`,
      );
      return;
    }

    if (!date || !method) {
      setFormError("Enter the payment date and method.");
      return;
    }

    const currentPayments = getPayments();
    const nextPaymentNumber =
      1001 +
      currentPayments.reduce((largest, payment) => {
        const number = Number(payment.id.replace("PAY-", ""));
        return Math.max(largest, Number.isFinite(number) ? number - 1000 : 0);
      }, 0);

    const payment = {
      id: `PAY-${nextPaymentNumber}`,
      invoiceId: invoice.id,
      customer: invoice.customer,
      date,
      amount,
      method,
      reference,
    };

    const updatedPayments = [payment, ...currentPayments];
    savePayments(updatedPayments);
    setPayments(updatedPayments);

    const updatedInvoices = getInvoices().map((item) => {
      if (item.id !== invoice.id) return item;

      const amountPaid = getPaidAmount(item) + amount;
      const balanceDue = Math.max(0, Number(item.amount) - amountPaid);
      const status =
        balanceDue <= 0
          ? "Paid"
          : item.dueDate < todayString()
            ? "Overdue"
            : "Pending";

      return {
        ...item,
        amountPaid,
        balanceDue,
        status,
      };
    });

    saveInvoices(updatedInvoices);
    setInvoices(updatedInvoices);

    setShowForm(false);
    setConfirmation(
      `${currency.format(amount)} payment recorded for ${invoice.id}.`,
    );
    form.reset();
  }

  return (
    <main className="payments-page">
      <header className="payments-header">
        <div>
          <p className="payments-eyebrow">BILLING · COLLECTIONS</p>
          <h1>Payments</h1>
          <p className="payments-subtitle">
            Record customer payments and track invoice balances.
          </p>
        </div>

        <button
          className="payments-primary-button"
          type="button"
          onClick={openPaymentForm}
        >
          <span aria-hidden="true">＋</span>
          Record payment
        </button>
      </header>

      {confirmation && (
        <div className="payments-confirmation" role="status">
          <span>✓</span>
          {confirmation}
        </div>
      )}

      <section className="payments-summary" aria-label="Payment summary">
        <article className="payments-summary-card">
          <span className="payments-summary-icon green">₹</span>
          <div>
            <p>Total received</p>
            <strong>{currency.format(totalReceived)}</strong>
            <small>Recorded payments</small>
          </div>
        </article>

        <article className="payments-summary-card">
          <span className="payments-summary-icon amber">◷</span>
          <div>
            <p>Outstanding</p>
            <strong>{currency.format(totalOutstanding)}</strong>
            <small>Balance on open invoices</small>
          </div>
        </article>

        <article className="payments-summary-card">
          <span className="payments-summary-icon red">!</span>
          <div>
            <p>Overdue invoices</p>
            <strong>{overdueCount}</strong>
            <small>Need collection follow-up</small>
          </div>
        </article>

        <article className="payments-summary-card">
          <span className="payments-summary-icon blue">↔</span>
          <div>
            <p>Transactions</p>
            <strong>{payments.length}</strong>
            <small>In this workspace</small>
          </div>
        </article>
      </section>

      <section className="payments-panel">
        <div className="payments-panel-heading">
          <div>
            <h2>Payment history</h2>
            <p>Payments recorded against customer invoices.</p>
          </div>
          <span>{filteredPayments.length} shown</span>
        </div>

        <div className="payments-toolbar">
          <label className="payments-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search payment, invoice, or customer"
              aria-label="Search payments"
            />
          </label>

          <label className="payments-filter">
            <span>Method</span>
            <select
              value={methodFilter}
              onChange={(event) => setMethodFilter(event.target.value)}
            >
              <option>All</option>
              <option>UPI</option>
              <option>Cash</option>
              <option>Bank transfer</option>
              <option>Card</option>
              <option>Credit</option>
            </select>
          </label>
        </div>

        <div className="payments-table-wrap">
          <table className="payments-table">
            <thead>
              <tr>
                <th>Payment</th>
                <th>Invoice</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Method</th>
                <th>Reference</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map((payment) => (
                <tr key={payment.id}>
                  <td className="payment-id">{payment.id}</td>
                  <td>{payment.invoiceId}</td>
                  <td>{payment.customer}</td>
                  <td>{formatDate(payment.date)}</td>
                  <td>{payment.method}</td>
                  <td>{payment.reference || "—"}</td>
                  <td className="payment-amount">
                    {currency.format(Number(payment.amount))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredPayments.length === 0 && (
            <div className="payments-empty">
              <strong>No payments found</strong>
              <p>Try another search or change the payment method filter.</p>
            </div>
          )}
        </div>
      </section>

      <section className="payments-panel open-invoices-panel">
        <div className="payments-panel-heading">
          <div>
            <h2>Open invoice balances</h2>
            <p>Remaining balances after recorded payments.</p>
          </div>
          <span>{outstandingInvoices.length} open</span>
        </div>

        <div className="payments-table-wrap">
          <table className="payments-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Customer</th>
                <th>Invoice total</th>
                <th>Paid</th>
                <th>Balance due</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {outstandingInvoices.map((invoice) => (
                <tr key={invoice.id}>
                  <td className="payment-id">{invoice.id}</td>
                  <td>{invoice.customer}</td>
                  <td>{currency.format(Number(invoice.amount))}</td>
                  <td>{currency.format(getPaidAmount(invoice))}</td>
                  <td className="payment-amount">
                    {currency.format(getBalance(invoice))}
                  </td>
                  <td>
                    <span className={`payment-invoice-status ${invoice.status.toLowerCase()}`}>
                      {invoice.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {outstandingInvoices.length === 0 && (
            <div className="payments-empty">
              <strong>All invoices are settled</strong>
              <p>There are no outstanding invoice balances.</p>
            </div>
          )}
        </div>
      </section>

      {showForm && (
        <div
          className="payment-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
            }
          }}
        >
          <section
            className="payment-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="record-payment-title"
          >
            <div className="payment-modal-heading">
              <div>
                <p className="payments-eyebrow">CUSTOMER COLLECTION</p>
                <h2 id="record-payment-title">Record payment</h2>
                <p>Apply a payment to an open invoice.</p>
              </div>

              <button
                className="payment-modal-close"
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form className="payment-form" onSubmit={handleRecordPayment}>
              <label>
                Open invoice *
                <select
                  value={selectedInvoiceId}
                  onChange={(event) => handleInvoiceChange(event.target.value)}
                  required
                >
                  <option value="">Select an open invoice</option>
                  {outstandingInvoices.map((invoice) => (
                    <option key={invoice.id} value={invoice.id}>
                      {invoice.id} · {invoice.customer} · Due{" "}
                      {currency.format(getBalance(invoice))}
                    </option>
                  ))}
                </select>
              </label>

              {selectedInvoice && (
                <div className="payment-balance-hint">
                  <span>Current balance due</span>
                  <strong>{currency.format(getBalance(selectedInvoice))}</strong>
                </div>
              )}

              <label>
                Payment amount (₹) *
                <input
                  type="number"
                  min="0.01"
                  max={selectedInvoice ? getBalance(selectedInvoice) : undefined}
                  step="0.01"
                  value={paymentAmount}
                  onChange={(event) => setPaymentAmount(event.target.value)}
                  required
                />
              </label>

              <div className="payment-form-row">
                <label>
                  Payment date *
                  <input
                    name="date"
                    type="date"
                    defaultValue={todayString()}
                    required
                  />
                </label>

                <label>
                  Payment method *
                  <select name="method" defaultValue="UPI" required>
                    <option>UPI</option>
                    <option>Cash</option>
                    <option>Bank transfer</option>
                    <option>Card</option>
                    <option>Credit</option>
                  </select>
                </label>
              </div>

              <label>
                Reference number
                <input
                  name="reference"
                  type="text"
                  placeholder="Transaction or receipt reference"
                />
              </label>

              {formError && (
                <p className="payment-form-error" role="alert">
                  {formError}
                </p>
              )}

              <div className="payment-form-actions">
                <button
                  className="payment-secondary-button"
                  type="button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button className="payments-primary-button" type="submit">
                  Save payment
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default Payments;