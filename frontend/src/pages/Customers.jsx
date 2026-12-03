import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  getCustomers,
  saveCustomers,
  subscribeToCustomers,
} from "../data/billingStore";
import "./Customers.css";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function Customers() {
  const { t, i18n } = useTranslation();
  const currency = new Intl.NumberFormat(i18n.resolvedLanguage || "en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
  const [customers, setCustomers] = useState(getCustomers);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [formError, setFormError] = useState("");

  useEffect(() => subscribeToCustomers(setCustomers), []);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return customers.filter((customer) => {
      const searchableFields = [
        customer.name,
        customer.contact,
        customer.email,
        customer.phone,
        customer.gstin,
        customer.city,
        customer.id,
      ];

      const matchesSearch = searchableFields
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesStatus =
        statusFilter === "All" || customer.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [customers, search, statusFilter]);

  const activeCount = customers.filter(
    (customer) => customer.status === "Active",
  ).length;

  const outstandingTotal = customers.reduce(
    (total, customer) => total + Number(customer.outstanding || 0),
    0,
  );

  const billedTotal = customers.reduce(
    (total, customer) => total + Number(customer.totalBilled || 0),
    0,
  );

  function openCreateForm() {
    setEditingCustomer(null);
    setFormError("");
    setShowForm(true);
  }

  function openEditForm(customer) {
    setSelectedCustomer(null);
    setEditingCustomer(customer);
    setFormError("");
    setShowForm(true);
  }

  function handleSaveCustomer(event) {
    event.preventDefault();
    setFormError("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    const name = String(formData.get("name") || "").trim();
    const contact = String(formData.get("contact") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const gstin = String(formData.get("gstin") || "").trim().toUpperCase();
    const city = String(formData.get("city") || "").trim();
    const address = String(formData.get("address") || "").trim();

    if (!name || !contact || !email || !phone) {
      setFormError(t("nav.customerErrorRequired"));
      return;
    }

    if (gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i.test(gstin)) {
      setFormError(t("nav.customerErrorGstin"));
      return;
    }

    const currentCustomers = getCustomers();

    if (editingCustomer) {
      const updatedCustomers = currentCustomers.map((customer) =>
        customer.id === editingCustomer.id
          ? {
              ...customer,
              name,
              contact,
              email,
              phone,
              gstin,
              city,
              address,
            }
          : customer,
      );

      saveCustomers(updatedCustomers);
      setCustomers(updatedCustomers);
    } else {
      const nextNumber =
        1001 +
        currentCustomers.reduce((largest, customer) => {
          const customerNumber = Number(customer.id.replace("CUS-", ""));
          return Math.max(
            largest,
            Number.isFinite(customerNumber) ? customerNumber - 1000 : 0,
          );
        }, 0);

      const newCustomer = {
        id: `CUS-${nextNumber}`,
        name,
        contact,
        email,
        phone,
        gstin,
        city,
        address,
        totalBilled: 0,
        outstanding: 0,
        status: "Active",
      };

      const updatedCustomers = [newCustomer, ...currentCustomers];
      saveCustomers(updatedCustomers);
      setCustomers(updatedCustomers);
    }

    setShowForm(false);
    setEditingCustomer(null);
    form.reset();
  }

  function toggleCustomerStatus(customerId) {
    const updatedCustomers = getCustomers().map((customer) =>
      customer.id === customerId
        ? {
            ...customer,
            status: customer.status === "Active" ? "Inactive" : "Active",
          }
        : customer,
    );

    saveCustomers(updatedCustomers);
    setCustomers(updatedCustomers);

    setSelectedCustomer((current) =>
      current?.id === customerId
        ? {
            ...current,
            status: current.status === "Active" ? "Inactive" : "Active",
          }
        : current,
    );
  }

  return (
    <main className="customers-page">
      <header className="customers-header">
        <div>
          <p className="customers-eyebrow">{t("nav.customerEyebrow")}</p>
          <h1>{t("nav.customerHeading")}</h1>
          <p className="customers-subtitle">
            {t("nav.customerSubtitle")}
          </p>
        </div>

        <button
          className="customers-primary-button"
          type="button"
          onClick={openCreateForm}
        >
          <span aria-hidden="true">＋</span>
          {t("nav.customerAdd")}
        </button>
      </header>

      <section className="customers-summary" aria-label={t("nav.customerSummary")}>
        <article className="customers-summary-card">
          <span className="customers-summary-icon green" aria-hidden="true">
            ♧
          </span>
          <div>
            <p>{t("nav.customerTotal")}</p>
            <strong>{customers.length}</strong>
            <small>{t("nav.customerWorkspaceNote")}</small>
          </div>
        </article>

        <article className="customers-summary-card">
          <span className="customers-summary-icon blue" aria-hidden="true">
            ✓
          </span>
          <div>
            <p>{t("nav.customerActive")}</p>
            <strong>{activeCount}</strong>
            <small>{t("nav.customerActiveNote")}</small>
          </div>
        </article>

        <article className="customers-summary-card">
          <span className="customers-summary-icon amber" aria-hidden="true">
            ₹
          </span>
          <div>
            <p>{t("nav.customerOutstanding")}</p>
            <strong>{currency.format(outstandingTotal)}</strong>
            <small>{t("nav.customerOutstandingNote")}</small>
          </div>
        </article>

        <article className="customers-summary-card">
          <span className="customers-summary-icon violet" aria-hidden="true">
            ↗
          </span>
          <div>
            <p>{t("nav.customerBilled")}</p>
            <strong>{currency.format(billedTotal)}</strong>
            <small>{t("nav.customerBilledNote")}</small>
          </div>
        </article>
      </section>

      <section className="customers-panel">
        <div className="customers-panel-heading">
          <div>
            <h2>{t("nav.customerDirectory")}</h2>
            <p>{t("nav.customerDirectoryDescription")}</p>
          </div>
          <span>{t("nav.customerShown", { count: filteredCustomers.length })}</span>
        </div>

        <div className="customers-toolbar">
          <label className="customers-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("nav.customerSearchPlaceholder")}
              aria-label={t("nav.customerSearchLabel")}
            />
          </label>

          <label className="customers-filter">
            <span>{t("nav.customerStatus")}</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">{t("nav.customerAll")}</option>
              <option value="Active">{t("nav.customerActiveStatus")}</option>
              <option value="Inactive">{t("nav.customerInactive")}</option>
            </select>
          </label>
        </div>

        <div className="customers-table-wrap">
          <table className="customers-table">
            <thead>
              <tr>
                <th>{t("nav.customerColumn")}</th>
                <th>{t("nav.customerBillingContact")}</th>
                <th>{t("nav.customerGstin")}</th>
                <th>{t("nav.customerTotalBilled")}</th>
                <th>{t("nav.customerOutstandingColumn")}</th>
                <th>{t("nav.customerStatus")}</th>
                <th>
                  <span className="customers-sr-only">{t("nav.customerActions")}</span>
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td>
                    <div className="customer-name-cell">
                      <span className="customer-avatar">
                        {getInitials(customer.name)}
                      </span>
                      <span>
                        <strong>{customer.name}</strong>
                        <small>
                          {customer.id} · {customer.city || t("nav.customerCityNotSet")}
                        </small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <strong className="customer-contact-name">
                      {customer.contact}
                    </strong>
                    <small className="customer-contact-detail">
                      {customer.email}
                    </small>
                  </td>
                  <td>{customer.gstin || "—"}</td>
                  <td>{currency.format(Number(customer.totalBilled || 0))}</td>
                  <td className="customer-outstanding">
                    {currency.format(Number(customer.outstanding || 0))}
                  </td>
                  <td>
                    <span
                      className={`customer-status ${customer.status.toLowerCase()}`}
                    >
                      <span></span>
                      {customer.status === "Active" ? t("nav.customerActiveStatus") : t("nav.customerInactive")}
                    </span>
                  </td>
                  <td>
                    <button
                      className="customer-view-button"
                      type="button"
                      onClick={() => setSelectedCustomer(customer)}
                    >
                      {t("nav.customerView")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredCustomers.length === 0 && (
            <div className="customers-empty-state">
              <strong>{t("nav.customerNoResults")}</strong>
              <p>{t("nav.customerTrySearch")}</p>
            </div>
          )}
        </div>
      </section>

      {showForm && (
        <div
          className="customer-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
              setEditingCustomer(null);
            }
          }}
        >
          <section
            className="customer-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-form-title"
          >
            <div className="customer-modal-heading">
              <div>
                <p className="customers-eyebrow">{t("nav.customerProfile")}</p>
                <h2 id="customer-form-title">
                  {editingCustomer ? t("nav.customerEditTitle") : t("nav.customerAddTitle")}
                </h2>
                <p>
                  {t("nav.customerFormDescription")}
                </p>
              </div>

              <button
                className="customer-modal-close"
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingCustomer(null);
                }}
                aria-label={t("nav.customerClose")}
              >
                ×
              </button>
            </div>

            <form className="customer-form" onSubmit={handleSaveCustomer}>
              <label>
                {t("nav.customerName")} *
                <input
                  name="name"
                  type="text"
                  defaultValue={editingCustomer?.name || ""}
                  placeholder={t("nav.customerNamePlaceholder")}
                  required
                />
              </label>

              <label>
                {t("nav.customerContactPerson")} *
                <input
                  name="contact"
                  type="text"
                  defaultValue={editingCustomer?.contact || ""}
                  placeholder={t("nav.customerContactPerson")}
                  required
                />
              </label>

              <div className="customer-form-row">
                <label>
                  {t("nav.customerEmail")} *
                  <input
                    name="email"
                    type="email"
                    defaultValue={editingCustomer?.email || ""}
                    placeholder="accounts@example.com"
                    required
                  />
                </label>

                <label>
                  {t("nav.customerPhone")} *
                  <input
                    name="phone"
                    type="tel"
                    defaultValue={editingCustomer?.phone || ""}
                    placeholder={t("nav.customerPhonePlaceholder")}
                    required
                  />
                </label>
              </div>

              <div className="customer-form-row">
                <label>
                  {t("nav.customerGstin")}
                  <input
                    name="gstin"
                    type="text"
                    defaultValue={editingCustomer?.gstin || ""}
                    placeholder={t("nav.customerGstinPlaceholder")}
                    maxLength="15"
                  />
                </label>

                <label>
                  {t("nav.customerCity")}
                  <input
                    name="city"
                    type="text"
                    defaultValue={editingCustomer?.city || ""}
                    placeholder={t("nav.customerCity")}
                  />
                </label>
              </div>

              <label>
                {t("nav.customerAddress")}
                <input
                  name="address"
                  type="text"
                  defaultValue={editingCustomer?.address || ""}
                  placeholder={t("nav.customerAddressPlaceholder")}
                />
              </label>

              {formError && (
                <p className="customer-form-error" role="alert">
                  {formError}
                </p>
              )}

              <div className="customer-form-actions">
                <button
                  className="customer-secondary-button"
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingCustomer(null);
                  }}
                >
                  {t("nav.customerCancel")}
                </button>
                <button className="customers-primary-button" type="submit">
                  {editingCustomer ? t("nav.customerSaveChanges") : t("nav.customerSave")}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedCustomer && (
        <div
          className="customer-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedCustomer(null);
            }
          }}
        >
          <section
            className="customer-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-detail-title"
          >
            <div className="customer-modal-heading">
              <div>
                <p className="customers-eyebrow">
                  {t("nav.customerAccount")} · {selectedCustomer.id}
                </p>
                <h2 id="customer-detail-title">{selectedCustomer.name}</h2>
                <p>{selectedCustomer.city || t("nav.customerCityNotSet")}</p>
              </div>

              <button
                className="customer-modal-close"
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label={t("nav.customerClose")}
              >
                ×
              </button>
            </div>

            <dl className="customer-detail-list">
              <div>
                <dt>{t("nav.customerContactPerson")}</dt>
                <dd>{selectedCustomer.contact}</dd>
              </div>
              <div>
                <dt>{t("nav.customerEmail")}</dt>
                <dd>{selectedCustomer.email}</dd>
              </div>
              <div>
                <dt>{t("nav.customerPhone")}</dt>
                <dd>{selectedCustomer.phone}</dd>
              </div>
              <div>
                <dt>{t("nav.customerGstin")}</dt>
                <dd>{selectedCustomer.gstin || t("nav.customerNotProvided")}</dd>
              </div>
              <div>
                <dt>{t("nav.customerAddress")}</dt>
                <dd>{selectedCustomer.address || t("nav.customerNotProvided")}</dd>
              </div>
              <div>
                <dt>{t("nav.customerTotalBilled")}</dt>
                <dd>{currency.format(Number(selectedCustomer.totalBilled || 0))}</dd>
              </div>
              <div>
                <dt>{t("nav.customerOutstandingColumn")}</dt>
                <dd>{currency.format(Number(selectedCustomer.outstanding || 0))}</dd>
              </div>
              <div>
                <dt>{t("nav.customerAccountStatus")}</dt>
                <dd>{selectedCustomer.status === "Active" ? t("nav.customerActiveStatus") : t("nav.customerInactive")}</dd>
              </div>
            </dl>

            <div className="customer-form-actions">
              <Link
                className="customers-primary-button"
                to="/sales"
                onClick={() => setSelectedCustomer(null)}
              >
                {t("nav.customerCreateSale")}
              </Link>

              <button
                className="customer-secondary-button"
                type="button"
                onClick={() => openEditForm(selectedCustomer)}
              >
                {t("nav.customerEdit")}
              </button>

              <button
                className="customer-secondary-button"
                type="button"
                onClick={() => toggleCustomerStatus(selectedCustomer.id)}
              >
                {selectedCustomer.status === "Active"
                  ? t("nav.customerDeactivate")
                  : t("nav.customerReactivate")}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default Customers;
