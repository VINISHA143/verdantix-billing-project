import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  getBusinessSettings,
  getCustomers,
  getInvoices,
  getPayments,
  subscribeToBusinessSettings,
  subscribeToCustomers,
  subscribeToInvoices,
  subscribeToPayments,
} from "../data/billingStore";
import "./Dashboard.css";

function getDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function daysBetween(fromDate, toDate) {
  const from = Date.parse(`${fromDate}T00:00:00Z`);
  const to = Date.parse(`${toDate}T00:00:00Z`);
  return Math.round((to - from) / 86400000);
}

function getInvoiceBalance(invoice) {
  if (invoice.balanceDue !== undefined && invoice.balanceDue !== null) {
    return Math.max(0, Number(invoice.balanceDue) || 0);
  }

  const amount = Number(invoice.amount) || 0;
  const amountPaid = Number(invoice.amountPaid) || 0;

  return Math.max(0, amount - amountPaid);
}

function formatDate(dateString, locale) {
  if (!dateString) return "—";

  const date = new Date(`${dateString.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getDueDescription(invoice, today, t) {
  if (!invoice.dueDate) {
    return t("nav.dashboardDueDateNotSet");
  }

  const daysUntilDue = daysBetween(today, invoice.dueDate.slice(0, 10));

  if (daysUntilDue < 0) {
    return t("nav.dashboardDaysOverdue", {
      count: Math.abs(daysUntilDue),
    });
  }

  if (daysUntilDue === 0) {
    return t("nav.dashboardDueToday");
  }

  if (daysUntilDue === 1) {
    return t("nav.dashboardDueTomorrow");
  }

  return t("nav.dashboardDueInDays", { count: daysUntilDue });
}

function Dashboard() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en-IN";

  const [invoices, setInvoices] = useState(getInvoices);
  const [customers, setCustomers] = useState(getCustomers);
  const [payments, setPayments] = useState(getPayments);
  const [settings, setSettings] = useState(getBusinessSettings);

  useEffect(() => {
    const unsubscribeInvoices = subscribeToInvoices(setInvoices);
    const unsubscribeCustomers = subscribeToCustomers(setCustomers);
    const unsubscribePayments = subscribeToPayments(setPayments);
    const unsubscribeSettings = subscribeToBusinessSettings(setSettings);

    return () => {
      unsubscribeInvoices();
      unsubscribeCustomers();
      unsubscribePayments();
      unsubscribeSettings();
    };
  }, []);

  const currency = useMemo(() => {
    const currencyCode = settings.currency || "INR";

    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currencyCode,
        maximumFractionDigits: 0,
      });
    } catch {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      });
    }
  }, [locale, settings.currency]);

  const today = getDateKey();
  const currentMonth = today.slice(0, 7);

  const activeCustomers = customers.filter(
    (customer) => customer.status === "Active",
  );

  const thisMonthPayments = payments.filter((payment) =>
    String(payment.date || "").startsWith(currentMonth),
  );

  const collectedThisMonth = thisMonthPayments.reduce(
    (total, payment) => total + (Number(payment.amount) || 0),
    0,
  );

  const outstandingInvoices = invoices.filter(
    (invoice) =>
      ["Pending", "Overdue"].includes(invoice.status) &&
      getInvoiceBalance(invoice) > 0,
  );

  const outstandingTotal = outstandingInvoices.reduce(
    (total, invoice) => total + getInvoiceBalance(invoice),
    0,
  );

  const invoicesIssuedThisMonth = invoices.filter((invoice) =>
    String(invoice.issueDate || "").startsWith(currentMonth),
  ).length;

  const metrics = [
    {
      label: t("nav.dashboardCollectedThisMonth"),
      value: currency.format(collectedThisMonth),
      change: thisMonthPayments.length,
      note: t("nav.dashboardPaymentsRecorded", {
        count: thisMonthPayments.length,
      }),
      tone: "positive",
    },
    {
      label: t("nav.dashboardOutstandingAmount"),
      value: currency.format(outstandingTotal),
      change: outstandingInvoices.length,
      note: t("nav.dashboardInvoicesAwaiting", {
        count: outstandingInvoices.length,
      }),
      tone: "warning",
    },
    {
      label: t("nav.dashboardInvoicesIssued"),
      value: invoices.length,
      change: invoicesIssuedThisMonth,
      note: t("nav.dashboardIssuedThisMonth"),
      tone: "positive",
    },
    {
      label: t("nav.dashboardActiveCustomers"),
      value: activeCustomers.length,
      change: customers.length,
      note: t("nav.dashboardCustomerRecords"),
      tone: "neutral",
    },
  ];

  const lastSevenDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));

      return {
        date: getDateKey(date),
        day: new Intl.DateTimeFormat(locale, {
          weekday: "short",
        }).format(date),
        amount: 0,
      };
    });
  }, [locale]);

  const revenue = lastSevenDays.map((day) => {
    const amount = payments
      .filter((payment) => payment.date === day.date)
      .reduce((total, payment) => total + (Number(payment.amount) || 0), 0);

    return { ...day, amount };
  });

  const highestDailyRevenue = Math.max(
    ...revenue.map((item) => item.amount),
    1,
  );

  const lastSevenDaysTotal = revenue.reduce(
    (total, item) => total + item.amount,
    0,
  );

  const followUpInvoices = [...outstandingInvoices]
    .sort((first, second) =>
      String(first.dueDate || "").localeCompare(String(second.dueDate || "")),
    )
    .slice(0, 3);

  const recentInvoices = [...invoices]
    .sort((first, second) =>
      String(second.issueDate || "").localeCompare(String(first.issueDate || "")),
    )
    .slice(0, 4);

  return (
    <main className="billing-dashboard">
      <div className="dashboard-heading">
        <div>
          <p className="dashboard-kicker">
            {t("nav.dashboardOverview")}
          </p>

          <h1>
            {t("nav.dashboardGreeting", {
              name: settings.contactName || t("nav.admin"),
            })}
          </h1>

          <p className="dashboard-description">
            {t("nav.dashboardIntro")}
          </p>
        </div>

        <Link className="dashboard-create-button" to="/invoices">
          <span aria-hidden="true">＋</span>
          {t("nav.dashboardCreateInvoice")}
        </Link>
      </div>

      <section
        className="billing-metrics"
        aria-label={t("nav.dashboardSummary")}
      >
        {metrics.map((metric) => (
          <article className="billing-metric-card" key={metric.label}>
            <div className="metric-card-top">
              <span>{metric.label}</span>
              <span className="metric-card-icon" aria-hidden="true">
                ◈
              </span>
            </div>

            <strong className="metric-value">{metric.value}</strong>

            <p className={`metric-note ${metric.tone}`}>
  {metric.countInNote ? (
    metric.note
  ) : (
    <>
      <b>{metric.change}</b> {metric.note}
    </>
  )}
</p>
          </article>
        ))}
      </section>

      <section className="dashboard-content-grid">
        <article className="dashboard-panel revenue-panel">
          <div className="panel-heading">
            <div>
              <h2>{t("nav.dashboardRevenueCollected")}</h2>
              <p>{t("nav.dashboardPaymentsLast7Days")}</p>
            </div>

            <span className="revenue-change">
              {t("nav.dashboardLast7Days")}
            </span>
          </div>

          <div className="revenue-total">
            <strong>{currency.format(lastSevenDaysTotal)}</strong>
          </div>

          <div
            className="revenue-chart"
            role="img"
            aria-label={t("nav.dashboardChartLabel")}
          >
            {revenue.map((item) => {
              const barHeight =
                item.amount === 0
                  ? 0
                  : Math.max(
                      8,
                      Math.round((item.amount / highestDailyRevenue) * 100),
                    );

              return (
                <div className="chart-column" key={item.date}>
                  <div className="chart-track">
                    <div
                      className="chart-bar"
                      style={{ height: `${barHeight}%` }}
                    />
                  </div>
                  <span>{item.day}</span>
                </div>
              );
            })}
          </div>

          <p className="chart-caption">
            {t("nav.dashboardChartCaption")}
          </p>
        </article>

        <article className="dashboard-panel due-panel">
          <div className="panel-heading">
            <div>
              <h2>{t("nav.dashboardPaymentFollowUp")}</h2>
              <p>{t("nav.dashboardInvoicesNeedAttention")}</p>
            </div>

            <span className="due-count">{outstandingInvoices.length}</span>
          </div>

          <div className="due-summary">
            <span>{t("nav.dashboardTotalToCollect")}</span>
            <strong>{currency.format(outstandingTotal)}</strong>
          </div>

          {followUpInvoices.length > 0 ? (
            followUpInvoices.map((invoice) => {
              const isOverdue =
                invoice.status === "Overdue" ||
                (invoice.dueDate && invoice.dueDate.slice(0, 10) < today);

              return (
                <div className="due-item" key={invoice.id}>
                  <span
                    className={`due-indicator ${
                      isOverdue ? "overdue" : "pending"
                    }`}
                  />

                  <div>
                    <strong>{invoice.customer || t("nav.dashboardCustomer")}</strong>
                    <small>
                      {invoice.id} · {getDueDescription(invoice, today, t)}
                    </small>
                  </div>

                  <b>{currency.format(getInvoiceBalance(invoice))}</b>
                </div>
              );
            })
          ) : (
            <p>{t("nav.dashboardNoFollowUp")}</p>
          )}

          <Link className="panel-text-link" to="/invoices">
            {t("nav.dashboardReviewInvoices")} →
          </Link>
        </article>
      </section>

      <section className="dashboard-panel recent-panel">
        <div className="panel-heading">
          <div>
            <h2>{t("nav.dashboardRecentInvoices")}</h2>
            <p>{t("nav.dashboardLatestActivity")}</p>
          </div>

          <Link className="panel-text-link" to="/invoices">
            {t("nav.dashboardViewAllInvoices")} →
          </Link>
        </div>

        <div className="recent-table-wrap">
          <table className="recent-table">
            <thead>
              <tr>
                <th>{t("nav.dashboardInvoice")}</th>
                <th>{t("nav.dashboardCustomer")}</th>
                <th>{t("nav.dashboardIssueDate")}</th>
                <th>{t("nav.dashboardAmount")}</th>
                <th>{t("nav.dashboardStatus")}</th>
              </tr>
            </thead>

            <tbody>
              {recentInvoices.map((invoice) => {
                const statusKey = {
                  Pending: "nav.dashboardPending",
                  Overdue: "nav.dashboardOverdue",
                  Paid: "nav.dashboardPaid",
                }[invoice.status];

                return (
                  <tr key={invoice.id}>
                    <td className="recent-invoice-id">{invoice.id}</td>
                    <td>{invoice.customer || t("nav.dashboardCustomer")}</td>
                    <td>{formatDate(invoice.issueDate, locale)}</td>
                    <td>{currency.format(Number(invoice.amount) || 0)}</td>
                    <td>
                      <span
                        className={`dashboard-status ${(invoice.status || "pending").toLowerCase()}`}
                      >
                        {statusKey
                          ? t(statusKey)
                          : invoice.status || t("nav.dashboardPending")}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {recentInvoices.length === 0 && (
                <tr>
                  <td colSpan="5">{t("nav.dashboardNoInvoices")}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

export default Dashboard;