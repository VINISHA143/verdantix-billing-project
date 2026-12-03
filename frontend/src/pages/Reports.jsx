import { useEffect, useMemo, useState } from "react";
import {
  getCustomers,
  getInvoices,
  getPayments,
  getProducts,
  getPurchases,
  subscribeToCustomers,
  subscribeToInvoices,
  subscribeToPayments,
  subscribeToProducts,
  subscribeToPurchases,
} from "../data/billingStore";
import "./Reports.css";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function dateFromString(value) {
  if (!value) return null;
  return new Date(`${value}T00:00:00`);
}

function formatDate(value) {
  const date = dateFromString(value);
  if (!date) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getPaidAmount(invoice) {
  if (Number.isFinite(Number(invoice.amountPaid))) {
    return Number(invoice.amountPaid);
  }

  return invoice.status === "Paid" ? Number(invoice.amount || 0) : 0;
}

function getOutstanding(invoice) {
  if (Number.isFinite(Number(invoice.balanceDue))) {
    return Number(invoice.balanceDue);
  }

  return Math.max(0, Number(invoice.amount || 0) - getPaidAmount(invoice));
}

function getPeriodStart(period) {
  const now = new Date();

  if (period === "month") {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }

  if (period === "sixMonths") {
    return new Date(now.getFullYear(), now.getMonth() - 5, 1);
  }

  return null;
}

function isInPeriod(dateString, period) {
  if (period === "all") return true;

  const date = dateFromString(dateString);
  if (!date) return false;

  const start = getPeriodStart(period);
  return date >= start;
}

function Reports() {
  const [invoices, setInvoices] = useState(getInvoices);
  const [payments, setPayments] = useState(getPayments);
  const [purchases, setPurchases] = useState(getPurchases);
  const [customers, setCustomers] = useState(getCustomers);
  const [products, setProducts] = useState(getProducts);
  const [period, setPeriod] = useState("sixMonths");

  useEffect(() => {
    const unsubscribeInvoices = subscribeToInvoices(setInvoices);
    const unsubscribePayments = subscribeToPayments(setPayments);
    const unsubscribePurchases = subscribeToPurchases(setPurchases);
    const unsubscribeCustomers = subscribeToCustomers(setCustomers);
    const unsubscribeProducts = subscribeToProducts(setProducts);

    return () => {
      unsubscribeInvoices();
      unsubscribePayments();
      unsubscribePurchases();
      unsubscribeCustomers();
      unsubscribeProducts();
    };
  }, []);

  const periodInvoices = useMemo(
    () => invoices.filter((invoice) => isInPeriod(invoice.issueDate, period)),
    [invoices, period],
  );

  const periodPayments = useMemo(
    () => payments.filter((payment) => isInPeriod(payment.date, period)),
    [payments, period],
  );

  const periodPurchases = useMemo(
    () => purchases.filter((purchase) => isInPeriod(purchase.date, period)),
    [purchases, period],
  );

  const billedTotal = periodInvoices.reduce(
    (total, invoice) => total + Number(invoice.amount || 0),
    0,
  );

  const collectedTotal = periodPayments.reduce(
    (total, payment) => total + Number(payment.amount || 0),
    0,
  );

  const outstandingTotal = invoices.reduce(
    (total, invoice) => total + getOutstanding(invoice),
    0,
  );

  const purchaseTotal = periodPurchases.reduce(
    (total, purchase) => total + Number(purchase.total || 0),
    0,
  );

  const customerRanking = useMemo(() => {
    const totals = new Map();

    periodInvoices.forEach((invoice) => {
      const existing = totals.get(invoice.customer) || {
        customer: invoice.customer,
        invoiceCount: 0,
        billed: 0,
        outstanding: 0,
      };

      existing.invoiceCount += 1;
      existing.billed += Number(invoice.amount || 0);
      existing.outstanding += getOutstanding(invoice);
      totals.set(invoice.customer, existing);
    });

    return [...totals.values()]
      .sort((a, b) => b.billed - a.billed)
      .slice(0, 5);
  }, [periodInvoices]);

  const monthlyBilling = useMemo(() => {
    const now = new Date();

    const buckets = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

      return {
        key,
        label: new Intl.DateTimeFormat("en-IN", { month: "short" }).format(date),
        amount: 0,
      };
    });

    invoices.forEach((invoice) => {
      const date = dateFromString(invoice.issueDate);
      if (!date) return;

      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const bucket = buckets.find((item) => item.key === key);
      if (bucket) bucket.amount += Number(invoice.amount || 0);
    });

    return buckets;
  }, [invoices]);

  const maxMonthlyBilling = Math.max(
    1,
    ...monthlyBilling.map((item) => item.amount),
  );

  const lowStockProducts = products.filter(
    (product) =>
      product.status === "Active" &&
      product.type === "Product" &&
      Number(product.stock || 0) <= 5,
  );

  function exportInvoicesCsv() {
    const rows = [
      ["Invoice", "Customer", "Issue date", "Due date", "Amount", "Paid", "Outstanding", "Status"],
      ...periodInvoices.map((invoice) => [
        invoice.id,
        invoice.customer,
        invoice.issueDate,
        invoice.dueDate,
        invoice.amount,
        getPaidAmount(invoice),
        getOutstanding(invoice),
        invoice.status,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "verdantix-invoice-report.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <main className="reports-page">
      <header className="reports-header">
        <div>
          <p className="reports-eyebrow">BILLING · BUSINESS INSIGHTS</p>
          <h1>Reports</h1>
          <p className="reports-subtitle">
            Review invoices, collections, purchases, and stock at a glance.
          </p>
        </div>

        <div className="reports-header-actions">
          <label className="reports-period">
            <span>Period</span>
            <select
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
            >
              <option value="month">This month</option>
              <option value="sixMonths">Last 6 months</option>
              <option value="all">All time</option>
            </select>
          </label>

          <button
            className="reports-export-button"
            type="button"
            onClick={exportInvoicesCsv}
          >
            ↓ Export invoices
          </button>
        </div>
      </header>

      <section className="reports-metrics" aria-label="Billing report summary">
        <article className="reports-metric-card">
          <span className="reports-metric-icon green">▤</span>
          <div>
            <p>Billed in period</p>
            <strong>{currency.format(billedTotal)}</strong>
            <small>{periodInvoices.length} invoices issued</small>
          </div>
        </article>

        <article className="reports-metric-card">
          <span className="reports-metric-icon blue">₹</span>
          <div>
            <p>Payments received</p>
            <strong>{currency.format(collectedTotal)}</strong>
            <small>{periodPayments.length} recorded payments</small>
          </div>
        </article>

        <article className="reports-metric-card">
          <span className="reports-metric-icon amber">◷</span>
          <div>
            <p>Open receivables</p>
            <strong>{currency.format(outstandingTotal)}</strong>
            <small>Current unpaid invoice balances</small>
          </div>
        </article>

        <article className="reports-metric-card">
          <span className="reports-metric-icon violet">↙</span>
          <div>
            <p>Purchases in period</p>
            <strong>{currency.format(purchaseTotal)}</strong>
            <small>{periodPurchases.length} received purchases</small>
          </div>
        </article>
      </section>

      <section className="reports-main-grid">
        <article className="reports-panel billing-chart-panel">
          <div className="reports-panel-heading">
            <div>
              <h2>Monthly billing</h2>
              <p>Invoice totals by issue month · last six months</p>
            </div>
          </div>

          <div className="reports-chart-total">
            <strong>{currency.format(billedTotal)}</strong>
            <span>In selected period</span>
          </div>

          <div
            className="reports-chart"
            role="img"
            aria-label="Monthly invoice totals for the last six months"
          >
            {monthlyBilling.map((month) => {
              const height =
                month.amount === 0
                  ? 4
                  : Math.max(8, (month.amount / maxMonthlyBilling) * 100);

              return (
                <div className="reports-chart-column" key={month.key}>
                  <div className="reports-chart-track">
                    <div
                      className="reports-chart-bar"
                      style={{ height: `${height}%` }}
                      title={`${month.label}: ${currency.format(month.amount)}`}
                    />
                  </div>
                  <span>{month.label}</span>
                </div>
              );
            })}
          </div>
          <p className="reports-chart-note">
            Based on invoice issue dates. Values are sample frontend records.
          </p>
        </article>

        <article className="reports-panel report-context-panel">
          <div className="reports-panel-heading">
            <div>
              <h2>Workspace snapshot</h2>
              <p>Current billing records</p>
            </div>
          </div>

          <div className="reports-context-row">
            <span>Customer accounts</span>
            <strong>{customers.length}</strong>
          </div>
          <div className="reports-context-row">
            <span>Catalog items</span>
            <strong>{products.length}</strong>
          </div>
          <div className="reports-context-row">
            <span>Payment transactions</span>
            <strong>{payments.length}</strong>
          </div>
          <div className="reports-context-row">
            <span>Purchase records</span>
            <strong>{purchases.length}</strong>
          </div>

          <div className="reports-stock-alert">
            <strong>{lowStockProducts.length} low-stock items</strong>
            <span>Review inventory before creating more sales.</span>
          </div>
        </article>
      </section>

      <section className="reports-lower-grid">
        <article className="reports-panel">
          <div className="reports-panel-heading">
            <div>
              <h2>Top customers</h2>
              <p>Ranked by invoiced value in the selected period.</p>
            </div>
          </div>

          {customerRanking.length > 0 ? (
            <div className="reports-table-wrap">
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Invoices</th>
                    <th>Billed</th>
                    <th>Outstanding</th>
                  </tr>
                </thead>
                <tbody>
                  {customerRanking.map((customer) => (
                    <tr key={customer.customer}>
                      <td className="reports-customer-name">{customer.customer}</td>
                      <td>{customer.invoiceCount}</td>
                      <td>{currency.format(customer.billed)}</td>
                      <td>{currency.format(customer.outstanding)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="reports-empty">
              No invoices are recorded in this period yet.
            </p>
          )}
        </article>

        <article className="reports-panel">
          <div className="reports-panel-heading">
            <div>
              <h2>Stock watch</h2>
              <p>Active products with five units or fewer.</p>
            </div>
          </div>

          {lowStockProducts.length > 0 ? (
            <div className="reports-stock-list">
              {lowStockProducts.slice(0, 5).map((product) => (
                <div className="reports-stock-item" key={product.id}>
                  <span>
                    <strong>{product.name}</strong>
                    <small>{product.sku}</small>
                  </span>
                  <b>{product.stock} left</b>
                </div>
              ))}
            </div>
          ) : (
            <p className="reports-empty">
              No active products are currently at low stock.
            </p>
          )}
        </article>
      </section>

      <p className="reports-footnote">
        Reports use frontend sample records stored in this browser. They are for
        project demonstration and aren’t accounting statements.
      </p>
    </main>
  );
}

export default Reports;