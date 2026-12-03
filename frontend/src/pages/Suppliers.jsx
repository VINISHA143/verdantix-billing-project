import { useEffect, useMemo, useState } from "react";
import {
  getSuppliers,
  saveSuppliers,
  subscribeToSuppliers,
} from "../data/billingStore";
import "./Suppliers.css";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function Suppliers() {
  const [suppliers, setSuppliers] = useState(getSuppliers);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [formError, setFormError] = useState("");

  useEffect(() => subscribeToSuppliers(setSuppliers), []);

  const filteredSuppliers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return suppliers.filter((supplier) => {
      const matchesSearch = [
        supplier.name,
        supplier.contact,
        supplier.email,
        supplier.phone,
        supplier.gstin,
        supplier.city,
        supplier.id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesStatus =
        statusFilter === "All" || supplier.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [suppliers, search, statusFilter]);

  const activeCount = suppliers.filter(
    (supplier) => supplier.status === "Active",
  ).length;

  const payableTotal = suppliers.reduce(
    (total, supplier) => total + Number(supplier.outstanding || 0),
    0,
  );

  const purchasedTotal = suppliers.reduce(
    (total, supplier) => total + Number(supplier.totalPurchased || 0),
    0,
  );

  function openCreateForm() {
    setEditingSupplier(null);
    setFormError("");
    setShowForm(true);
  }

  function openEditForm(supplier) {
    setSelectedSupplier(null);
    setEditingSupplier(supplier);
    setFormError("");
    setShowForm(true);
  }

  function handleSaveSupplier(event) {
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
    const paymentTerms = String(formData.get("paymentTerms") || "30 days");

    if (!name || !contact || !email || !phone) {
      setFormError(
        "Supplier name, contact person, email, and phone are required.",
      );
      return;
    }

    if (
      gstin &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i.test(gstin)
    ) {
      setFormError("Enter a valid GSTIN or leave the field blank.");
      return;
    }

    const currentSuppliers = getSuppliers();
    let updatedSuppliers;

    if (editingSupplier) {
      updatedSuppliers = currentSuppliers.map((supplier) =>
        supplier.id === editingSupplier.id
          ? {
              ...supplier,
              name,
              contact,
              email,
              phone,
              gstin,
              city,
              paymentTerms,
            }
          : supplier,
      );
    } else {
      const nextNumber =
        1001 +
        currentSuppliers.reduce((largest, supplier) => {
          const number = Number(supplier.id.replace("SUP-", ""));
          return Math.max(largest, Number.isFinite(number) ? number - 1000 : 0);
        }, 0);

      const newSupplier = {
        id: `SUP-${nextNumber}`,
        name,
        contact,
        email,
        phone,
        gstin,
        city,
        paymentTerms,
        totalPurchased: 0,
        outstanding: 0,
        status: "Active",
      };

      updatedSuppliers = [newSupplier, ...currentSuppliers];
    }

    saveSuppliers(updatedSuppliers);
    setSuppliers(updatedSuppliers);
    setShowForm(false);
    setEditingSupplier(null);
    form.reset();
  }

  function toggleSupplierStatus(supplierId) {
    const updatedSuppliers = getSuppliers().map((supplier) =>
      supplier.id === supplierId
        ? {
            ...supplier,
            status: supplier.status === "Active" ? "Inactive" : "Active",
          }
        : supplier,
    );

    saveSuppliers(updatedSuppliers);
    setSuppliers(updatedSuppliers);

    setSelectedSupplier((current) =>
      current?.id === supplierId
        ? {
            ...current,
            status: current.status === "Active" ? "Inactive" : "Active",
          }
        : current,
    );
  }

  return (
    <main className="suppliers-page">
      <header className="suppliers-header">
        <div>
          <p className="suppliers-eyebrow">PURCHASING · SUPPLIER ACCOUNTS</p>
          <h1>Suppliers</h1>
          <p className="suppliers-subtitle">
            Manage supplier contacts, payment terms, and amounts payable.
          </p>
        </div>

        <button
          className="suppliers-primary-button"
          type="button"
          onClick={openCreateForm}
        >
          <span aria-hidden="true">＋</span>
          Add supplier
        </button>
      </header>

      <section className="suppliers-summary" aria-label="Supplier summary">
        <article className="suppliers-summary-card">
          <span className="suppliers-summary-icon green">♙</span>
          <div>
            <p>Total suppliers</p>
            <strong>{suppliers.length}</strong>
            <small>Supplier accounts</small>
          </div>
        </article>

        <article className="suppliers-summary-card">
          <span className="suppliers-summary-icon blue">✓</span>
          <div>
            <p>Active suppliers</p>
            <strong>{activeCount}</strong>
            <small>Available for purchasing</small>
          </div>
        </article>

        <article className="suppliers-summary-card">
          <span className="suppliers-summary-icon amber">₹</span>
          <div>
            <p>Outstanding payable</p>
            <strong>{currency.format(payableTotal)}</strong>
            <small>Recorded supplier balances</small>
          </div>
        </article>

        <article className="suppliers-summary-card">
          <span className="suppliers-summary-icon violet">↙</span>
          <div>
            <p>Total purchased</p>
            <strong>{currency.format(purchasedTotal)}</strong>
            <small>Recorded purchase value</small>
          </div>
        </article>
      </section>

      <section className="suppliers-panel">
        <div className="suppliers-panel-heading">
          <div>
            <h2>Supplier directory</h2>
            <p>Supplier details and purchasing balances.</p>
          </div>
          <span>{filteredSuppliers.length} shown</span>
        </div>

        <div className="suppliers-toolbar">
          <label className="suppliers-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search supplier, contact, email, or GSTIN"
              aria-label="Search suppliers"
            />
          </label>

          <label className="suppliers-filter">
            <span>Status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option>All</option>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </label>
        </div>

        <div className="suppliers-table-wrap">
          <table className="suppliers-table">
            <thead>
              <tr>
                <th>Supplier</th>
                <th>Contact</th>
                <th>Payment terms</th>
                <th>Total purchased</th>
                <th>Outstanding</th>
                <th>Status</th>
                <th><span className="suppliers-sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {filteredSuppliers.map((supplier) => (
                <tr key={supplier.id}>
                  <td>
                    <div className="supplier-name-cell">
                      <span className="supplier-avatar">
                        {getInitials(supplier.name)}
                      </span>
                      <span>
                        <strong>{supplier.name}</strong>
                        <small>
                          {supplier.id} · {supplier.city || "City not set"}
                        </small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <strong className="supplier-contact-name">
                      {supplier.contact}
                    </strong>
                    <small className="supplier-contact-detail">
                      {supplier.email}
                    </small>
                  </td>
                  <td>{supplier.paymentTerms}</td>
                  <td>{currency.format(Number(supplier.totalPurchased || 0))}</td>
                  <td className="supplier-outstanding">
                    {currency.format(Number(supplier.outstanding || 0))}
                  </td>
                  <td>
                    <span className={`supplier-status ${supplier.status.toLowerCase()}`}>
                      <span></span>
                      {supplier.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="supplier-view-button"
                      type="button"
                      onClick={() => setSelectedSupplier(supplier)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredSuppliers.length === 0 && (
            <div className="suppliers-empty-state">
              <strong>No suppliers found</strong>
              <p>Try another search or change the account status filter.</p>
            </div>
          )}
        </div>
      </section>

      {showForm && (
        <div
          className="supplier-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
              setEditingSupplier(null);
            }
          }}
        >
          <section
            className="supplier-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="supplier-form-title"
          >
            <div className="supplier-modal-heading">
              <div>
                <p className="suppliers-eyebrow">SUPPLIER ACCOUNT</p>
                <h2 id="supplier-form-title">
                  {editingSupplier ? "Edit supplier" : "Add supplier"}
                </h2>
                <p>Save supplier contacts and purchasing terms.</p>
              </div>
              <button
                className="supplier-modal-close"
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingSupplier(null);
                }}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form className="supplier-form" onSubmit={handleSaveSupplier}>
              <label>
                Supplier business name *
                <input
                  name="name"
                  type="text"
                  defaultValue={editingSupplier?.name || ""}
                  placeholder="For example, Metro Office Supplies"
                  required
                />
              </label>

              <label>
                Contact person *
                <input
                  name="contact"
                  type="text"
                  defaultValue={editingSupplier?.contact || ""}
                  placeholder="Full name"
                  required
                />
              </label>

              <div className="supplier-form-row">
                <label>
                  Email *
                  <input
                    name="email"
                    type="email"
                    defaultValue={editingSupplier?.email || ""}
                    placeholder="orders@example.com"
                    required
                  />
                </label>
                <label>
                  Phone *
                  <input
                    name="phone"
                    type="tel"
                    defaultValue={editingSupplier?.phone || ""}
                    placeholder="+91 98765 43210"
                    required
                  />
                </label>
              </div>

              <div className="supplier-form-row">
                <label>
                  GSTIN
                  <input
                    name="gstin"
                    type="text"
                    defaultValue={editingSupplier?.gstin || ""}
                    placeholder="15-character GSTIN"
                    maxLength="15"
                  />
                </label>
                <label>
                  City
                  <input
                    name="city"
                    type="text"
                    defaultValue={editingSupplier?.city || ""}
                    placeholder="City"
                  />
                </label>
              </div>

              <label>
                Payment terms
                <select
                  name="paymentTerms"
                  defaultValue={editingSupplier?.paymentTerms || "30 days"}
                >
                  <option>Due on receipt</option>
                  <option>7 days</option>
                  <option>15 days</option>
                  <option>30 days</option>
                  <option>45 days</option>
                  <option>60 days</option>
                </select>
              </label>

              {formError && (
                <p className="supplier-form-error" role="alert">
                  {formError}
                </p>
              )}

              <div className="supplier-form-actions">
                <button
                  className="supplier-secondary-button"
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingSupplier(null);
                  }}
                >
                  Cancel
                </button>
                <button className="suppliers-primary-button" type="submit">
                  {editingSupplier ? "Save changes" : "Save supplier"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedSupplier && (
        <div
          className="supplier-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedSupplier(null);
            }
          }}
        >
          <section
            className="supplier-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="supplier-detail-title"
          >
            <div className="supplier-modal-heading">
              <div>
                <p className="suppliers-eyebrow">
                  SUPPLIER ACCOUNT · {selectedSupplier.id}
                </p>
                <h2 id="supplier-detail-title">{selectedSupplier.name}</h2>
                <p>{selectedSupplier.city || "City not set"}</p>
              </div>
              <button
                className="supplier-modal-close"
                type="button"
                onClick={() => setSelectedSupplier(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <dl className="supplier-detail-list">
              <div><dt>Contact person</dt><dd>{selectedSupplier.contact}</dd></div>
              <div><dt>Email</dt><dd>{selectedSupplier.email}</dd></div>
              <div><dt>Phone</dt><dd>{selectedSupplier.phone}</dd></div>
              <div><dt>GSTIN</dt><dd>{selectedSupplier.gstin || "Not provided"}</dd></div>
              <div><dt>Payment terms</dt><dd>{selectedSupplier.paymentTerms}</dd></div>
              <div><dt>Total purchased</dt><dd>{currency.format(Number(selectedSupplier.totalPurchased || 0))}</dd></div>
              <div><dt>Outstanding payable</dt><dd>{currency.format(Number(selectedSupplier.outstanding || 0))}</dd></div>
              <div><dt>Account status</dt><dd>{selectedSupplier.status}</dd></div>
            </dl>

            <div className="supplier-form-actions">
              <button
                className="supplier-secondary-button"
                type="button"
                onClick={() => openEditForm(selectedSupplier)}
              >
                Edit supplier
              </button>
              <button
                className="supplier-secondary-button"
                type="button"
                onClick={() => toggleSupplierStatus(selectedSupplier.id)}
              >
                {selectedSupplier.status === "Active" ? "Deactivate" : "Reactivate"}
              </button>
              <button
                className="supplier-secondary-button"
                type="button"
                onClick={() => setSelectedSupplier(null)}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default Suppliers;