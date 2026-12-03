import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getBusinessSettings,
  getInvoices,
  subscribeToBusinessSettings,
  subscribeToInvoices,
} from "../data/billingStore";
import "./InvoicePrint.css";

function formatDate(dateString) {
  if (!dateString) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(`${dateString}T00:00:00`));
}

function getPaidAmount(invoice) {
  if (Number.isFinite(Number(invoice.amountPaid))) {
    return Number(invoice.amountPaid);
  }

  return invoice.status === "Paid" ? Number(invoice.amount || 0) : 0;
}

function InvoicePrint() {
  const { invoiceId } = useParams();
  const [invoices, setInvoices] = useState(getInvoices);
  const [settings, setSettings] = useState(getBusinessSettings);

  useEffect(() => {
    const unsubscribeInvoices = subscribeToInvoices(setInvoices);
    const unsubscribeSettings =
      subscribeToBusinessSettings(setSettings);

    return () => {
      unsubscribeInvoices();
      unsubscribeSettings();
    };
  }, []);

  const invoice = useMemo(
    () => invoices.find((item) => item.id === invoiceId),
    [invoices, invoiceId],
  );

  const currency = useMemo(
    () =>
      new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: settings.currency || "INR",
        maximumFractionDigits: 2,
      }),
    [settings.currency],
  );

  if (!invoice) {
    return (
      <main className="invoice-print-page">
        <div className="invoice-print-not-found">
          <h1>Invoice not found</h1>
          <p>This invoice may have been removed or is not in this workspace.</p>
          <Link to="/invoices">Back to invoices</Link>
        </div>
      </main>
    );
  }

  const items =
    Array.isArray(invoice.items) && invoice.items.length > 0
      ? invoice.items
      : [
          {
            id: "invoice-charge",
            name: invoice.notes || "Billing charges",
            quantity: 1,
            price: Number(invoice.amount || 0),
            taxRate: 0,
          },
        ];

  const subtotal = Number.isFinite(Number(invoice.subtotal))
    ? Number(invoice.subtotal)
    : items.reduce(
        (total, item) =>
          total + Number(item.price || 0) * Number(item.quantity || 1),
        0,
      );

  const discount = Number(invoice.discount || 0);
  const tax = Number(invoice.tax || 0);
  const total = Number(invoice.amount || 0);
  const amountPaid = getPaidAmount(invoice);
  const balanceDue = Math.max(
    0,
    Number.isFinite(Number(invoice.balanceDue))
      ? Number(invoice.balanceDue)
      : total - amountPaid,
  );

  return (
    <main className="invoice-print-page">
      <div className="invoice-print-toolbar">
        <Link className="invoice-print-back" to="/invoices">
          ← Back to invoices
        </Link>

        <button
          className="invoice-print-button"
          type="button"
          onClick={() => window.print()}
        >
          Print / Save as PDF
        </button>
      </div>

      <article className="invoice-document">
        <header className="print-invoice-header">
          <div className="print-business">
            <span className="print-business-mark">
              {(settings.businessName || "V").charAt(0).toUpperCase()}
            </span>

            <div>
              <h1>{settings.businessName || "Your business"}</h1>
              {settings.legalName && <p>{settings.legalName}</p>}
            </div>
          </div>

          <div className="print-invoice-title">
            <p>INVOICE</p>
            <strong>{invoice.id}</strong>
            <span className={`print-status ${invoice.status.toLowerCase()}`}>
              {invoice.status}
            </span>
          </div>
        </header>

        <div className="print-divider"></div>

        <section className="print-parties">
          <div>
            <p className="print-section-label">FROM</p>
            <strong>{settings.businessName || "Your business"}</strong>
            {settings.address && <span>{settings.address}</span>}
            <span>
              {[settings.city, settings.state, settings.postalCode]
                .filter(Boolean)
                .join(", ")}
            </span>
            {settings.country && <span>{settings.country}</span>}
            {settings.email && <span>{settings.email}</span>}
            {settings.phone && <span>{settings.phone}</span>}
            {settings.gstin && <span>GSTIN: {settings.gstin}</span>}
          </div>

          <div>
            <p className="print-section-label">BILL TO</p>
            <strong>{invoice.customer}</strong>
            {invoice.email && <span>{invoice.email}</span>}
          </div>

          <div className="print-invoice-dates">
            <p className="print-section-label">INVOICE DETAILS</p>
            <span>
              <small>Issue date</small>
              <strong>{formatDate(invoice.issueDate)}</strong>
            </span>
            <span>
              <small>Due date</small>
              <strong>{formatDate(invoice.dueDate)}</strong>
            </span>
          </div>
        </section>

        <table className="print-items-table">
          <thead>
            <tr>
              <th>Description</th>
              <th>Qty</th>
              <th>Unit price</th>
              <th>Tax</th>
              <th className="print-number-cell">Amount</th>
            </tr>
          </thead>

          <tbody>
            {items.map((item, index) => {
              const quantity = Number(item.quantity || 1);
              const unitPrice = Number(item.price || 0);
              const lineAmount = quantity * unitPrice;

              return (
                <tr key={item.id || `${item.name}-${index}`}>
                  <td>
                    <strong>{item.name || "Billing item"}</strong>
                    {item.sku && <small>{item.sku}</small>}
                  </td>
                  <td>{quantity}</td>
                  <td>{currency.format(unitPrice)}</td>
                  <td>{Number(item.taxRate || 0)}%</td>
                  <td className="print-number-cell">
                    {currency.format(lineAmount)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <section className="print-bottom">
          <div className="print-notes">
            <p className="print-section-label">NOTES</p>
            <p>{invoice.notes || "Thank you for your business."}</p>
            {settings.paymentTerms !== undefined && (
              <p>Payment terms: {settings.paymentTerms} days</p>
            )}
          </div>

          <div className="print-totals">
            <div>
              <span>Subtotal</span>
              <strong>{currency.format(subtotal)}</strong>
            </div>
            {discount > 0 && (
              <div>
                <span>Discount</span>
                <strong>− {currency.format(discount)}</strong>
              </div>
            )}
            <div>
              <span>Tax</span>
              <strong>{currency.format(tax)}</strong>
            </div>
            <div className="print-grand-total">
              <span>Invoice total</span>
              <strong>{currency.format(total)}</strong>
            </div>
            {amountPaid > 0 && (
              <div>
                <span>Amount paid</span>
                <strong>{currency.format(amountPaid)}</strong>
              </div>
            )}
            <div className="print-balance-due">
              <span>Balance due</span>
              <strong>{currency.format(balanceDue)}</strong>
            </div>
          </div>
        </section>

        <footer className="print-invoice-footer">
          <span>{settings.businessName || "Your business"}</span>
          <span>{invoice.id}</span>
        </footer>
      </article>
    </main>
  );
}

export default InvoicePrint;