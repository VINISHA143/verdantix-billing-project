import { useEffect, useMemo, useState } from "react";
import {
  getInventoryAdjustments,
  getProducts,
  getPurchases,
  saveInventoryAdjustments,
  saveProducts,
  subscribeToInventoryAdjustments,
  subscribeToProducts,
  subscribeToPurchases,
} from "../data/billingStore";
import "./Inventory.css";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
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

function Inventory() {
  const [products, setProducts] = useState(getProducts);
  const [purchases, setPurchases] = useState(getPurchases);
  const [adjustments, setAdjustments] = useState(getInventoryAdjustments);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("All stock");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [direction, setDirection] = useState("IN");
  const [reason, setReason] = useState("Stock count correction");
  const [reference, setReference] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmation, setConfirmation] = useState("");

  useEffect(() => {
    const unsubscribeProducts = subscribeToProducts(setProducts);
    const unsubscribePurchases = subscribeToPurchases(setPurchases);
    const unsubscribeAdjustments =
      subscribeToInventoryAdjustments(setAdjustments);

    return () => {
      unsubscribeProducts();
      unsubscribePurchases();
      unsubscribeAdjustments();
    };
  }, []);

  const trackedProducts = products.filter(
    (product) => product.type === "Product",
  );

  const activeProducts = trackedProducts.filter(
    (product) => product.status === "Active",
  );

  const unitsOnHand = activeProducts.reduce(
    (total, product) => total + Number(product.stock || 0),
    0,
  );

  const lowStockCount = activeProducts.filter(
    (product) =>
      Number(product.stock || 0) > 0 && Number(product.stock || 0) <= 5,
  ).length;

  const outOfStockCount = activeProducts.filter(
    (product) => Number(product.stock || 0) === 0,
  ).length;

  const catalogValue = activeProducts.reduce(
    (total, product) =>
      total + Number(product.price || 0) * Number(product.stock || 0),
    0,
  );

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return trackedProducts.filter((product) => {
      const matchesSearch = [
        product.name,
        product.sku,
        product.category,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);

      const stock = Number(product.stock || 0);
      const matchesStock =
        stockFilter === "All stock" ||
        (stockFilter === "Low stock" && stock > 0 && stock <= 5) ||
        (stockFilter === "Out of stock" && stock === 0) ||
        (stockFilter === "In stock" && stock > 5);

      return matchesSearch && matchesStock;
    });
  }, [trackedProducts, search, stockFilter]);

  const stockMovements = useMemo(() => {
    const purchaseMovements = purchases.flatMap((purchase) =>
      (purchase.items || [])
        .filter((item) => item.type === "Product")
        .map((item) => ({
          id: `${purchase.id}-${item.id}`,
          date: purchase.date,
          productName: item.name,
          direction: "IN",
          quantity: item.quantity,
          reference: purchase.id,
          reason: `Received from ${purchase.supplierName}`,
        })),
    );

    return [...adjustments, ...purchaseMovements].sort((a, b) =>
      String(b.date).localeCompare(String(a.date)),
    );
  }, [adjustments, purchases]);

  function openAdjustment(product) {
    setSelectedProduct(product);
    setQuantity(1);
    setDirection("IN");
    setReason("Stock count correction");
    setReference("");
    setFormError("");
    setConfirmation("");
  }

  function saveAdjustment(event) {
    event.preventDefault();
    setFormError("");

    if (!selectedProduct) {
      setFormError("Select a product.");
      return;
    }

    const units = Number(quantity);

    if (!Number.isInteger(units) || units < 1) {
      setFormError("Enter a whole-number quantity greater than zero.");
      return;
    }

    const currentProducts = getProducts();
    const product = currentProducts.find(
      (item) => item.id === selectedProduct.id,
    );

    if (!product) {
      setFormError("This catalog item could not be found.");
      return;
    }

    const currentStock = Number(product.stock || 0);

    if (direction === "OUT" && units > currentStock) {
      setFormError(`Only ${currentStock} units are currently in stock.`);
      return;
    }

    const newStock =
      direction === "IN" ? currentStock + units : currentStock - units;

    const updatedProducts = currentProducts.map((item) =>
      item.id === product.id ? { ...item, stock: newStock } : item,
    );

    saveProducts(updatedProducts);
    setProducts(updatedProducts);

    const currentAdjustments = getInventoryAdjustments();
    const nextNumber =
      1001 +
      currentAdjustments.reduce((largest, movement) => {
        const movementNumber = Number(movement.id.replace("ADJ-", ""));
        return Math.max(
          largest,
          Number.isFinite(movementNumber) ? movementNumber - 1000 : 0,
        );
      }, 0);

    const adjustment = {
      id: `ADJ-${nextNumber}`,
      date: todayString(),
      productId: product.id,
      productName: product.name,
      direction,
      quantity: units,
      reference: reference.trim() || `ADJ-${nextNumber}`,
      reason,
      stockBefore: currentStock,
      stockAfter: newStock,
    };

    const updatedAdjustments = [adjustment, ...currentAdjustments];
    saveInventoryAdjustments(updatedAdjustments);
    setAdjustments(updatedAdjustments);

    setConfirmation(
      `${product.name} stock updated from ${currentStock} to ${newStock} units.`,
    );
    setSelectedProduct(null);
  }

  return (
    <main className="inventory-page">
      <header className="inventory-header">
        <div>
          <p className="inventory-eyebrow">PURCHASING · STOCK CONTROL</p>
          <h1>Inventory</h1>
          <p className="inventory-subtitle">
            Monitor product quantities and keep a record of stock movement.
          </p>
        </div>
      </header>

      {confirmation && (
        <div className="inventory-confirmation" role="status">
          <span>✓</span>
          {confirmation}
        </div>
      )}

      <section className="inventory-summary" aria-label="Inventory summary">
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon green">▦</span>
          <div>
            <p>Units on hand</p>
            <strong>{unitsOnHand.toLocaleString("en-IN")}</strong>
            <small>Across active products</small>
          </div>
        </article>

        <article className="inventory-summary-card">
          <span className="inventory-summary-icon amber">◷</span>
          <div>
            <p>Low stock</p>
            <strong>{lowStockCount}</strong>
            <small>Five units or fewer</small>
          </div>
        </article>

        <article className="inventory-summary-card">
          <span className="inventory-summary-icon red">!</span>
          <div>
            <p>Out of stock</p>
            <strong>{outOfStockCount}</strong>
            <small>Needs replenishment</small>
          </div>
        </article>

        <article className="inventory-summary-card">
          <span className="inventory-summary-icon blue">₹</span>
          <div>
            <p>Catalog value</p>
            <strong>{currency.format(catalogValue)}</strong>
            <small>Catalog price × stock quantity</small>
          </div>
        </article>
      </section>

      <section className="inventory-panel">
        <div className="inventory-panel-heading">
          <div>
            <h2>Stock on hand</h2>
            <p>Product quantities from purchases, sales, and adjustments.</p>
          </div>
          <span>{filteredProducts.length} products</span>
        </div>

        <div className="inventory-toolbar">
          <label className="inventory-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search product, SKU, or category"
              aria-label="Search inventory"
            />
          </label>

          <label className="inventory-filter">
            <span>Stock level</span>
            <select
              value={stockFilter}
              onChange={(event) => setStockFilter(event.target.value)}
            >
              <option>All stock</option>
              <option>In stock</option>
              <option>Low stock</option>
              <option>Out of stock</option>
            </select>
          </label>
        </div>

        <div className="inventory-table-wrap">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>On hand</th>
                <th>Catalog price</th>
                <th>Catalog value</th>
                <th>Stock level</th>
                <th><span className="inventory-sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => {
                const stock = Number(product.stock || 0);
                const level =
                  stock === 0 ? "Out of stock" : stock <= 5 ? "Low stock" : "In stock";

                return (
                  <tr key={product.id}>
                    <td>
                      <strong className="inventory-product-name">
                        {product.name}
                      </strong>
                      <small className="inventory-product-id">{product.id}</small>
                    </td>
                    <td>{product.sku}</td>
                    <td>{product.category}</td>
                    <td className="inventory-quantity">{stock} units</td>
                    <td>{currency.format(Number(product.price || 0))}</td>
                    <td>
                      {currency.format(Number(product.price || 0) * stock)}
                    </td>
                    <td>
                      <span className={`inventory-level ${level.toLowerCase().replaceAll(" ", "-")}`}>
                        <span></span>
                        {level}
                      </span>
                    </td>
                    <td>
                      <button
                        className="inventory-adjust-button"
                        type="button"
                        onClick={() => openAdjustment(product)}
                      >
                        Adjust
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredProducts.length === 0 && (
            <div className="inventory-empty">
              <strong>No products found</strong>
              <p>Try another search or stock-level filter.</p>
            </div>
          )}
        </div>
      </section>

      <section className="inventory-panel inventory-movement-panel">
        <div className="inventory-panel-heading">
          <div>
            <h2>Recent stock movements</h2>
            <p>Received purchases and manual inventory adjustments.</p>
          </div>
          <span>{stockMovements.length} movements</span>
        </div>

        <div className="inventory-table-wrap">
          <table className="inventory-table movement-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Product</th>
                <th>Movement</th>
                <th>Quantity</th>
                <th>Reference</th>
                <th>Reason / source</th>
              </tr>
            </thead>
            <tbody>
              {stockMovements.slice(0, 12).map((movement) => (
                <tr key={movement.id}>
                  <td>{formatDate(movement.date)}</td>
                  <td>{movement.productName}</td>
                  <td>
                    <span className={`movement-direction ${movement.direction.toLowerCase()}`}>
                      {movement.direction === "IN" ? "Stock in" : "Stock out"}
                    </span>
                  </td>
                  <td className="inventory-quantity">
                    {movement.direction === "IN" ? "+" : "−"}
                    {movement.quantity}
                  </td>
                  <td>{movement.reference || "—"}</td>
                  <td>{movement.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {stockMovements.length === 0 && (
            <div className="inventory-empty">
              <strong>No stock movements yet</strong>
              <p>Received purchases and manual adjustments will appear here.</p>
            </div>
          )}
        </div>
      </section>

      {selectedProduct && (
        <div
          className="inventory-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedProduct(null);
            }
          }}
        >
          <section
            className="inventory-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="adjust-stock-title"
          >
            <div className="inventory-modal-heading">
              <div>
                <p className="inventory-eyebrow">STOCK CONTROL</p>
                <h2 id="adjust-stock-title">Adjust stock</h2>
                <p>
                  {selectedProduct.name} · Current stock: {selectedProduct.stock} units
                </p>
              </div>
              <button
                className="inventory-modal-close"
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form className="inventory-form" onSubmit={saveAdjustment}>
              <label>
                Adjustment type
                <select
                  value={direction}
                  onChange={(event) => setDirection(event.target.value)}
                >
                  <option value="IN">Add stock</option>
                  <option value="OUT">Remove stock</option>
                </select>
              </label>

              <label>
                Quantity *
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  required
                />
              </label>

              <label>
                Reason
                <select
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                >
                  <option>Stock count correction</option>
                  <option>Damaged goods</option>
                  <option>Customer return</option>
                  <option>Internal use</option>
                  <option>Other</option>
                </select>
              </label>

              <label>
                Reference or note
                <input
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder="Optional reference"
                />
              </label>

              {formError && (
                <p className="inventory-form-error" role="alert">
                  {formError}
                </p>
              )}

              <div className="inventory-form-actions">
                <button
                  className="inventory-secondary-button"
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                >
                  Cancel
                </button>
                <button className="inventory-primary-button" type="submit">
                  Save adjustment
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default Inventory;