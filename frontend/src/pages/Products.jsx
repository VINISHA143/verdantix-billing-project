import { useEffect, useMemo, useState } from "react";
import {
  getProducts,
  saveProducts,
  subscribeToProducts,
} from "../data/billingStore";
import "./Products.css";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function Products() {
  const [products, setProducts] = useState(getProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [formError, setFormError] = useState("");

  useEffect(() => subscribeToProducts(setProducts), []);

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))].sort(),
    [products],
  );

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch = [
        product.name,
        product.sku,
        product.category,
        product.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesCategory =
        categoryFilter === "All" || product.category === categoryFilter;
      const matchesType = typeFilter === "All" || product.type === typeFilter;
      const matchesStatus =
        statusFilter === "All" || product.status === statusFilter;

      return matchesSearch && matchesCategory && matchesType && matchesStatus;
    });
  }, [products, search, categoryFilter, typeFilter, statusFilter]);

  const activeProducts = products.filter(
    (product) => product.status === "Active",
  );

  const productCount = activeProducts.filter(
    (product) => product.type === "Product",
  ).length;

  const serviceCount = activeProducts.filter(
    (product) => product.type === "Service",
  ).length;

  const lowStockCount = activeProducts.filter(
    (product) =>
      product.type === "Product" &&
      product.stock !== null &&
      Number(product.stock) <= 5,
  ).length;

  const inventoryValue = activeProducts.reduce(
    (total, product) =>
      total +
      (product.type === "Product" && product.stock !== null
        ? Number(product.price) * Number(product.stock)
        : 0),
    0,
  );

  function openCreateForm() {
    setEditingProduct(null);
    setFormError("");
    setShowForm(true);
  }

  function openEditForm(product) {
    setSelectedProduct(null);
    setEditingProduct(product);
    setFormError("");
    setShowForm(true);
  }

  function handleSaveProduct(event) {
    event.preventDefault();
    setFormError("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    const name = String(formData.get("name") || "").trim();
    const sku = String(formData.get("sku") || "").trim().toUpperCase();
    const category = String(formData.get("category") || "").trim();
    const type = String(formData.get("type") || "Product");
    const price = Number(formData.get("price"));
    const taxRate = Number(formData.get("taxRate"));
    const stockValue = String(formData.get("stock") || "");
    const stock = type === "Product" ? Number(stockValue) : null;
    const description = String(formData.get("description") || "").trim();

    if (!name || !sku || !category || !Number.isFinite(price) || price <= 0) {
      setFormError("Enter an item name, unique SKU, category, and valid price.");
      return;
    }

    if (type === "Product" && (!Number.isInteger(stock) || stock < 0)) {
      setFormError("Product stock must be a whole number of zero or more.");
      return;
    }

    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
      setFormError("Tax rate must be between 0 and 100.");
      return;
    }

    const currentProducts = getProducts();
    const duplicateSku = currentProducts.some(
      (product) =>
        product.sku.toLowerCase() === sku.toLowerCase() &&
        product.id !== editingProduct?.id,
    );

    if (duplicateSku) {
      setFormError("That SKU is already in use. Enter a unique SKU.");
      return;
    }

    let updatedProducts;

    if (editingProduct) {
      updatedProducts = currentProducts.map((product) =>
        product.id === editingProduct.id
          ? {
              ...product,
              name,
              sku,
              category,
              type,
              price,
              taxRate,
              stock,
              description,
            }
          : product,
      );
    } else {
      const nextNumber =
        1001 +
        currentProducts.reduce((largest, product) => {
          const itemNumber = Number(product.id.replace("PRD-", ""));
          return Math.max(
            largest,
            Number.isFinite(itemNumber) ? itemNumber - 1000 : 0,
          );
        }, 0);

      const newProduct = {
        id: `PRD-${nextNumber}`,
        name,
        sku,
        category,
        type,
        price,
        taxRate,
        stock,
        status: "Active",
        description,
      };

      updatedProducts = [newProduct, ...currentProducts];
    }

    saveProducts(updatedProducts);
    setProducts(updatedProducts);
    setShowForm(false);
    setEditingProduct(null);
    form.reset();
  }

  function toggleProductStatus(productId) {
    const updatedProducts = getProducts().map((product) =>
      product.id === productId
        ? {
            ...product,
            status: product.status === "Active" ? "Inactive" : "Active",
          }
        : product,
    );

    saveProducts(updatedProducts);
    setProducts(updatedProducts);

    setSelectedProduct((current) =>
      current?.id === productId
        ? {
            ...current,
            status: current.status === "Active" ? "Inactive" : "Active",
          }
        : current,
    );
  }

  return (
    <main className="products-page">
      <header className="products-header">
        <div>
          <p className="products-eyebrow">BILLING · PRODUCT CATALOG</p>
          <h1>Products &amp; Services</h1>
          <p className="products-subtitle">
            Maintain the prices, tax rates, and stock used on customer bills.
          </p>
        </div>

        <button
          className="products-primary-button"
          type="button"
          onClick={openCreateForm}
        >
          <span aria-hidden="true">＋</span> Add item
        </button>
      </header>

      <section className="products-summary" aria-label="Catalog summary">
        <article className="products-summary-card">
          <span className="products-summary-icon green">◇</span>
          <div>
            <p>Active products</p>
            <strong>{productCount}</strong>
            <small>Physical catalog items</small>
          </div>
        </article>

        <article className="products-summary-card">
          <span className="products-summary-icon blue">◈</span>
          <div>
            <p>Active services</p>
            <strong>{serviceCount}</strong>
            <small>Billable services</small>
          </div>
        </article>

        <article className="products-summary-card">
          <span className="products-summary-icon amber">▦</span>
          <div>
            <p>Low-stock items</p>
            <strong>{lowStockCount}</strong>
            <small>Five units or fewer</small>
          </div>
        </article>

        <article className="products-summary-card">
          <span className="products-summary-icon violet">₹</span>
          <div>
            <p>Stock value</p>
            <strong>{currency.format(inventoryValue)}</strong>
            <small>Price multiplied by units</small>
          </div>
        </article>
      </section>

      <section className="products-panel">
        <div className="products-panel-heading">
          <div>
            <h2>Catalog</h2>
            <p>Items available when creating bills and invoices.</p>
          </div>
          <span>{filteredProducts.length} shown</span>
        </div>

        <div className="products-toolbar">
          <label className="products-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search item, SKU, or category"
              aria-label="Search products and services"
            />
          </label>

          <label className="products-filter">
            <span>Category</span>
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option>All</option>
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </label>

          <label className="products-filter">
            <span>Type</span>
            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
            >
              <option>All</option>
              <option>Product</option>
              <option>Service</option>
            </select>
          </label>

          <label className="products-filter">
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

        <div className="products-table-wrap">
          <table className="products-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Type</th>
                <th>Unit price</th>
                <th>Tax</th>
                <th>Stock</th>
                <th>Status</th>
                <th><span className="products-sr-only">Actions</span></th>
              </tr>
            </thead>

            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id}>
                  <td>
                    <strong className="product-name">{product.name}</strong>
                    <small className="product-id">{product.id}</small>
                  </td>
                  <td>{product.sku}</td>
                  <td>{product.category}</td>
                  <td>{product.type}</td>
                  <td className="product-price">
                    {currency.format(Number(product.price))}
                  </td>
                  <td>{product.taxRate}%</td>
                  <td>
                    {product.type === "Service" ? (
                      <span className="product-stock-service">Not tracked</span>
                    ) : (
                      <span
                        className={
                          Number(product.stock) <= 5 ? "product-stock-low" : ""
                        }
                      >
                        {product.stock} units
                      </span>
                    )}
                  </td>
                  <td>
                    <span
                      className={`product-status ${product.status.toLowerCase()}`}
                    >
                      <span></span>
                      {product.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="product-view-button"
                      type="button"
                      onClick={() => setSelectedProduct(product)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredProducts.length === 0 && (
            <div className="products-empty-state">
              <strong>No catalog items found</strong>
              <p>Try another search or adjust the filters.</p>
            </div>
          )}
        </div>
      </section>

      {showForm && (
        <div
          className="product-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
              setEditingProduct(null);
            }
          }}
        >
          <section
            className="product-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-form-title"
          >
            <div className="product-modal-heading">
              <div>
                <p className="products-eyebrow">BILLING CATALOG</p>
                <h2 id="product-form-title">
                  {editingProduct ? "Edit catalog item" : "Add product or service"}
                </h2>
                <p>These details will be used when preparing customer bills.</p>
              </div>

              <button
                className="product-modal-close"
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingProduct(null);
                }}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form className="product-form" onSubmit={handleSaveProduct}>
              <label>
                Item name *
                <input
                  name="name"
                  type="text"
                  defaultValue={editingProduct?.name || ""}
                  placeholder="For example, Office Chair"
                  required
                />
              </label>

              <div className="product-form-row">
                <label>
                  SKU / item code *
                  <input
                    name="sku"
                    type="text"
                    defaultValue={editingProduct?.sku || ""}
                    placeholder="For example, CHR-001"
                    required
                  />
                </label>

                <label>
                  Item type *
                  <select
                    name="type"
                    defaultValue={editingProduct?.type || "Product"}
                  >
                    <option>Product</option>
                    <option>Service</option>
                  </select>
                </label>
              </div>

              <div className="product-form-row">
                <label>
                  Category *
                  <input
                    name="category"
                    type="text"
                    defaultValue={editingProduct?.category || ""}
                    placeholder="For example, Furniture"
                    required
                  />
                </label>

                <label>
                  Unit price (₹) *
                  <input
                    name="price"
                    type="number"
                    min="0.01"
                    step="0.01"
                    defaultValue={editingProduct?.price ?? ""}
                    placeholder="0.00"
                    required
                  />
                </label>
              </div>

              <div className="product-form-row">
                <label>
                  Tax rate (%) *
                  <input
                    name="taxRate"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    defaultValue={editingProduct?.taxRate ?? 18}
                    required
                  />
                </label>

                <label>
                  Stock quantity
                  <input
                    name="stock"
                    type="number"
                    min="0"
                    step="1"
                    defaultValue={editingProduct?.stock ?? 0}
                  />
                </label>
              </div>

              <label>
                Description
                <textarea
                  name="description"
                  rows="3"
                  defaultValue={editingProduct?.description || ""}
                  placeholder="Optional item details"
                />
              </label>

              {formError && (
                <p className="product-form-error" role="alert">
                  {formError}
                </p>
              )}

              <div className="product-form-actions">
                <button
                  className="product-secondary-button"
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingProduct(null);
                  }}
                >
                  Cancel
                </button>
                <button className="products-primary-button" type="submit">
                  {editingProduct ? "Save changes" : "Save catalog item"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedProduct && (
        <div
          className="product-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedProduct(null);
            }
          }}
        >
          <section
            className="product-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-detail-title"
          >
            <div className="product-modal-heading">
              <div>
                <p className="products-eyebrow">
                  CATALOG ITEM · {selectedProduct.id}
                </p>
                <h2 id="product-detail-title">{selectedProduct.name}</h2>
                <p>{selectedProduct.sku} · {selectedProduct.category}</p>
              </div>

              <button
                className="product-modal-close"
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <dl className="product-detail-list">
              <div><dt>Type</dt><dd>{selectedProduct.type}</dd></div>
              <div><dt>Unit price</dt><dd>{currency.format(Number(selectedProduct.price))}</dd></div>
              <div><dt>Tax rate</dt><dd>{selectedProduct.taxRate}%</dd></div>
              <div>
                <dt>Stock</dt>
                <dd>
                  {selectedProduct.type === "Service"
                    ? "Not tracked"
                    : `${selectedProduct.stock} units`}
                </dd>
              </div>
              <div><dt>Status</dt><dd>{selectedProduct.status}</dd></div>
              <div><dt>Description</dt><dd>{selectedProduct.description || "No description"}</dd></div>
            </dl>

            <div className="product-form-actions">
              <button
                className="product-secondary-button"
                type="button"
                onClick={() => openEditForm(selectedProduct)}
              >
                Edit item
              </button>

              <button
                className="product-secondary-button"
                type="button"
                onClick={() => toggleProductStatus(selectedProduct.id)}
              >
                {selectedProduct.status === "Active"
                  ? "Deactivate item"
                  : "Reactivate item"}
              </button>

              <button
                className="product-secondary-button"
                type="button"
                onClick={() => setSelectedProduct(null)}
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

export default Products;