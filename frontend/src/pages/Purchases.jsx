import { useEffect, useMemo, useState } from "react";
import {
  getProducts,
  getPurchases,
  getSuppliers,
  saveProducts,
  savePurchases,
  saveSuppliers,
  subscribeToProducts,
  subscribeToPurchases,
  subscribeToSuppliers,
} from "../data/billingStore";
import "./Purchases.css";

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

function Purchases() {
  const [products, setProducts] = useState(getProducts);
  const [suppliers, setSuppliers] = useState(getSuppliers);
  const [purchases, setPurchases] = useState(getPurchases);

  const [supplierId, setSupplierId] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(todayString());
  const [reference, setReference] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState([]);
  const [amountPaidInput, setAmountPaidInput] = useState("0");
  const [search, setSearch] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmation, setConfirmation] = useState("");

  useEffect(() => {
    const unsubscribeProducts = subscribeToProducts(setProducts);
    const unsubscribeSuppliers = subscribeToSuppliers(setSuppliers);
    const unsubscribePurchases = subscribeToPurchases(setPurchases);

    return () => {
      unsubscribeProducts();
      unsubscribeSuppliers();
      unsubscribePurchases();
    };
  }, []);

  const activeSuppliers = suppliers.filter(
    (supplier) => supplier.status === "Active",
  );

  const activeProducts = products.filter(
    (product) => product.status === "Active",
  );

  const selectedSupplier = activeSuppliers.find(
    (supplier) => supplier.id === supplierId,
  );

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (total, item) => total + item.unitCost * item.quantity,
        0,
      ),
    [cart],
  );

  const taxTotal = useMemo(
    () =>
      cart.reduce(
        (total, item) =>
          total +
          item.unitCost * item.quantity * (item.taxRate / 100),
        0,
      ),
    [cart],
  );

  const grandTotal = subtotal + taxTotal;
  const amountPaid = Math.min(
    Math.max(Number(amountPaidInput) || 0, 0),
    grandTotal,
  );
  const payable = Math.max(0, grandTotal - amountPaid);

  const filteredPurchases = useMemo(() => {
    const query = search.trim().toLowerCase();

    return purchases.filter((purchase) =>
      [
        purchase.id,
        purchase.supplierName,
        purchase.reference,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [purchases, search]);

  const purchaseTotal = purchases.reduce(
    (total, purchase) => total + Number(purchase.total || 0),
    0,
  );

  function addItem() {
    setFormError("");
    setConfirmation("");

    const product = activeProducts.find(
      (item) => item.id === selectedProductId,
    );
    const units = Number(quantity);

    if (!product) {
      setFormError("Select an active product or service to add.");
      return;
    }

    if (!Number.isInteger(units) || units < 1) {
      setFormError("Quantity must be a whole number greater than zero.");
      return;
    }

    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);

      if (existing) {
        return current.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + units }
            : item,
        );
      }

      return [
        ...current,
        {
          id: product.id,
          name: product.name,
          sku: product.sku,
          type: product.type,
          quantity: units,
          unitCost: Number(product.price),
          taxRate: Number(product.taxRate) || 0,
        },
      ];
    });

    setSelectedProductId("");
    setQuantity(1);
  }

  function updateQuantity(productId, value) {
    const units = Number(value);

    if (!Number.isInteger(units) || units < 1) return;

    setCart((current) =>
      current.map((item) =>
        item.id === productId ? { ...item, quantity: units } : item,
      ),
    );
  }

  function updateUnitCost(productId, value) {
    const unitCost = Number(value);

    if (!Number.isFinite(unitCost) || unitCost < 0) return;

    setCart((current) =>
      current.map((item) =>
        item.id === productId ? { ...item, unitCost } : item,
      ),
    );
  }

  function removeItem(productId) {
    setCart((current) => current.filter((item) => item.id !== productId));
  }

  function recordPurchase() {
    setFormError("");
    setConfirmation("");

    if (!selectedSupplier) {
      setFormError("Choose an active supplier.");
      return;
    }

    if (!purchaseDate) {
      setFormError("Enter the purchase date.");
      return;
    }

    if (cart.length === 0) {
      setFormError("Add at least one product or service.");
      return;
    }

    if (amountPaid < 0 || amountPaid > grandTotal) {
      setFormError("Amount paid cannot exceed the purchase total.");
      return;
    }

    const currentPurchases = getPurchases();
    const purchaseNumber =
      1001 +
      currentPurchases.reduce((largest, purchase) => {
        const number = Number(purchase.id.replace("PUR-", ""));
        return Math.max(largest, Number.isFinite(number) ? number - 1000 : 0);
      }, 0);

    const paymentStatus =
      amountPaid >= grandTotal
        ? "Paid"
        : amountPaid > 0
          ? "Partially paid"
          : "Unpaid";

    const purchase = {
      id: `PUR-${purchaseNumber}`,
      supplierId: selectedSupplier.id,
      supplierName: selectedSupplier.name,
      date: purchaseDate,
      reference: reference.trim(),
      items: cart,
      subtotal,
      tax: taxTotal,
      total: grandTotal,
      amountPaid,
      payable,
      paymentStatus,
      status: "Received",
    };

    const updatedPurchases = [purchase, ...currentPurchases];
    savePurchases(updatedPurchases);
    setPurchases(updatedPurchases);

    const updatedProducts = getProducts().map((product) => {
      if (product.type === "Service") return product;

      const purchasedItem = cart.find((item) => item.id === product.id);
      if (!purchasedItem) return product;

      return {
        ...product,
        stock: Number(product.stock || 0) + purchasedItem.quantity,
      };
    });

    saveProducts(updatedProducts);
    setProducts(updatedProducts);

    const updatedSuppliers = getSuppliers().map((supplier) =>
      supplier.id === selectedSupplier.id
        ? {
            ...supplier,
            totalPurchased:
              Number(supplier.totalPurchased || 0) + grandTotal,
            outstanding:
              Number(supplier.outstanding || 0) + payable,
          }
        : supplier,
    );

    saveSuppliers(updatedSuppliers);
    setSuppliers(updatedSuppliers);

    setConfirmation(
      `${purchase.id} recorded. Product stock and supplier balances were updated.`,
    );
    setCart([]);
    setSupplierId("");
    setReference("");
    setPurchaseDate(todayString());
    setAmountPaidInput("0");
  }

  return (
    <main className="purchases-page">
      <header className="purchases-header">
        <div>
          <p className="purchases-eyebrow">PURCHASING · STOCK IN</p>
          <h1>Purchases</h1>
          <p className="purchases-subtitle">
            Record received goods, update stock, and track supplier balances.
          </p>
        </div>

        <span className="purchases-demo-badge">Frontend demo</span>
      </header>

      {confirmation && (
        <div className="purchases-confirmation" role="status">
          <span>✓</span>
          {confirmation}
        </div>
      )}

      <div className="purchases-workspace">
        <section className="purchases-main-column">
          <article className="purchase-card">
            <div className="purchase-card-heading">
              <span className="purchase-step">01</span>
              <div>
                <h2>Supplier and reference</h2>
                <p>Choose the supplier and record the purchase details.</p>
              </div>
            </div>

            <div className="purchase-form-grid">
              <label className="purchase-field">
                Supplier *
                <select
                  value={supplierId}
                  onChange={(event) => setSupplierId(event.target.value)}
                >
                  <option value="">Select an active supplier</option>
                  {activeSuppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name} · {supplier.id}
                    </option>
                  ))}
                </select>
              </label>

              <label className="purchase-field">
                Purchase date *
                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(event) => setPurchaseDate(event.target.value)}
                />
              </label>

              <label className="purchase-field purchase-reference-field">
                Supplier invoice / reference
                <input
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder="Optional supplier reference"
                />
              </label>
            </div>

            {selectedSupplier && (
              <div className="purchase-supplier-hint">
                <span>Payment terms</span>
                <strong>{selectedSupplier.paymentTerms || "Not set"}</strong>
                <span className="purchase-hint-divider"></span>
                <span>Current payable</span>
                <strong>
                  {currency.format(Number(selectedSupplier.outstanding || 0))}
                </strong>
              </div>
            )}
          </article>

          <article className="purchase-card">
            <div className="purchase-card-heading">
              <span className="purchase-step">02</span>
              <div>
                <h2>Purchased items</h2>
                <p>Enter quantities and supplier unit costs.</p>
              </div>
            </div>

            <div className="purchase-add-item">
              <label className="purchase-field">
                Product or service
                <select
                  value={selectedProductId}
                  onChange={(event) => setSelectedProductId(event.target.value)}
                >
                  <option value="">Select a catalog item</option>
                  {activeProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="purchase-field purchase-quantity-field">
                Quantity
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                />
              </label>

              <button
                className="purchase-add-button"
                type="button"
                onClick={addItem}
              >
                Add item
              </button>
            </div>

            <div className="purchase-table-wrap">
              <table className="purchase-items-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Unit cost</th>
                    <th>Qty</th>
                    <th>Tax</th>
                    <th>Line total</th>
                    <th><span className="purchase-sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item) => {
                    const lineSubtotal = item.unitCost * item.quantity;
                    const lineTax = lineSubtotal * (item.taxRate / 100);

                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.name}</strong>
                          <small>{item.sku} · {item.type}</small>
                        </td>
                        <td>
                          <input
                            className="purchase-number-input"
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unitCost}
                            aria-label={`Unit cost for ${item.name}`}
                            onChange={(event) =>
                              updateUnitCost(item.id, event.target.value)
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="purchase-number-input quantity"
                            type="number"
                            min="1"
                            step="1"
                            value={item.quantity}
                            aria-label={`Quantity for ${item.name}`}
                            onChange={(event) =>
                              updateQuantity(item.id, event.target.value)
                            }
                          />
                        </td>
                        <td>{item.taxRate}%</td>
                        <td className="purchase-line-total">
                          {currency.format(lineSubtotal + lineTax)}
                        </td>
                        <td>
                          <button
                            className="purchase-remove-button"
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove ${item.name}`}
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {cart.length === 0 && (
                <div className="purchase-empty-cart">
                  No items added yet. Choose a catalog item above.
                </div>
              )}
            </div>
          </article>

          <article className="purchase-card">
            <div className="purchase-card-heading">
              <span className="purchase-step">03</span>
              <div>
                <h2>Payment made to supplier</h2>
                <p>Enter any amount paid now; the remaining amount becomes payable.</p>
              </div>
            </div>

            <label className="purchase-field purchase-paid-field">
              Amount paid now (₹)
              <input
                type="number"
                min="0"
                max={grandTotal}
                step="0.01"
                value={amountPaidInput}
                onChange={(event) => setAmountPaidInput(event.target.value)}
              />
            </label>
          </article>
        </section>

        <aside className="purchase-summary-card">
          <p className="purchase-summary-eyebrow">PURCHASE SUMMARY</p>
          <h2>Received purchase</h2>

          <div className="purchase-summary-lines">
            <div><span>Subtotal</span><b>{currency.format(subtotal)}</b></div>
            <div><span>Tax</span><b>{currency.format(taxTotal)}</b></div>
            <div className="purchase-summary-total">
              <span>Total purchase</span>
              <b>{currency.format(grandTotal)}</b>
            </div>
            <div><span>Paid now</span><b>{currency.format(amountPaid)}</b></div>
            <div className="purchase-payable-line">
              <span>Payable</span>
              <b>{currency.format(payable)}</b>
            </div>
          </div>

          {formError && (
            <p className="purchase-form-error" role="alert">{formError}</p>
          )}

          <button
            className="purchase-save-button"
            type="button"
            onClick={recordPurchase}
          >
            Record received purchase
          </button>

          <p className="purchase-summary-footnote">
            Recording updates stock quantities and the selected supplier’s
            purchase and payable totals.
          </p>
        </aside>
      </div>

      <section className="purchases-history-panel">
        <div className="purchases-history-heading">
          <div>
            <h2>Purchase history</h2>
            <p>Received purchases recorded in this workspace.</p>
          </div>
          <strong>{currency.format(purchaseTotal)}</strong>
        </div>

        <label className="purchases-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search purchase, supplier, or reference"
            aria-label="Search purchases"
          />
        </label>

        <div className="purchase-table-wrap">
          <table className="purchase-history-table">
            <thead>
              <tr>
                <th>Purchase</th>
                <th>Supplier</th>
                <th>Date</th>
                <th>Reference</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Payable</th>
                <th>Payment status</th>
              </tr>
            </thead>
            <tbody>
              {filteredPurchases.map((purchase) => (
                <tr key={purchase.id}>
                  <td className="purchase-id">{purchase.id}</td>
                  <td>{purchase.supplierName}</td>
                  <td>{formatDate(purchase.date)}</td>
                  <td>{purchase.reference || "—"}</td>
                  <td>{currency.format(purchase.total)}</td>
                  <td>{currency.format(purchase.amountPaid)}</td>
                  <td className="purchase-line-total">
                    {currency.format(purchase.payable)}
                  </td>
                  <td>
                    <span
                      className={`purchase-payment-status ${purchase.paymentStatus.toLowerCase().replaceAll(" ", "-")}`}
                    >
                      {purchase.paymentStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredPurchases.length === 0 && (
            <div className="purchase-empty-history">
              <strong>No purchases recorded yet</strong>
              <p>Record a received purchase and it will appear here.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default Purchases;