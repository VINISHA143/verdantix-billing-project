import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  getCustomers,
  getInventoryAdjustments,
  getInvoices,
  getPayments,
  getProducts,
  saveInventoryAdjustments,
  saveInvoices,
  savePayments,
  saveProducts,
  subscribeToCustomers,
  subscribeToProducts,
} from "../data/billingStore";
import "./Sales.css";

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function Sales() {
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

  const [customers, setCustomers] = useState(getCustomers);
  const [products, setProducts] = useState(getProducts);
  const [customerId, setCustomerId] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState([]);
  const [discountInput, setDiscountInput] = useState("0");
  const [paymentStatus, setPaymentStatus] = useState("Pending");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [formError, setFormError] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [sales, setSales] = useState([]);

  useEffect(() => {
    const unsubscribeCustomers = subscribeToCustomers(setCustomers);
    const unsubscribeProducts = subscribeToProducts(setProducts);

    return () => {
      unsubscribeCustomers();
      unsubscribeProducts();
    };
  }, []);

  const activeCustomers = customers.filter(
    (customer) => customer.status === "Active",
  );

  const activeProducts = products.filter(
    (product) => product.status === "Active",
  );

  const selectedCustomer = activeCustomers.find(
    (customer) => customer.id === customerId,
  );

  const subtotal = useMemo(
    () =>
      cart.reduce((total, item) => total + item.price * item.quantity, 0),
    [cart],
  );

  const discount = Math.min(
    Math.max(Number(discountInput) || 0, 0),
    subtotal,
  );

  const taxTotal = useMemo(() => {
    if (subtotal <= 0) return 0;

    return cart.reduce((total, item) => {
      const lineSubtotal = item.price * item.quantity;
      const lineDiscount = discount * (lineSubtotal / subtotal);
      const taxableAmount = lineSubtotal - lineDiscount;

      return total + taxableAmount * (item.taxRate / 100);
    }, 0);
  }, [cart, discount, subtotal]);

  const grandTotal = Math.max(0, subtotal - discount + taxTotal);

  const paymentMethods = [
    { value: "UPI", label: t("nav.salesUPI") },
    { value: "Cash", label: t("nav.salesCash") },
    { value: "Bank transfer", label: t("nav.salesBankTransfer") },
    { value: "Card", label: t("nav.salesCard") },
    { value: "Credit", label: t("nav.salesCredit") },
  ];

  function addItem() {
    setFormError("");
    setConfirmation("");

    const product = activeProducts.find(
      (item) => item.id === selectedProductId,
    );
    const units = Number(quantity);

    if (!product) {
      setFormError(t("nav.salesChooseActiveItemError"));
      return;
    }

    if (!Number.isInteger(units) || units < 1) {
      setFormError(t("nav.salesQuantityError"));
      return;
    }

    const alreadyInCart =
      cart.find((item) => item.id === product.id)?.quantity || 0;

    if (
      product.type === "Product" &&
      alreadyInCart + units > Number(product.stock || 0)
    ) {
      setFormError(
        t("nav.salesStockError", {
          stock: product.stock || 0,
          name: product.name,
        }),
      );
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
          price: Number(product.price),
          taxRate: Number(product.taxRate) || 0,
          quantity: units,
        },
      ];
    });

    setSelectedProductId("");
    setQuantity(1);
  }

  function updateQuantity(productId, value) {
    const units = Number(value);

    if (!Number.isInteger(units) || units < 1) return;

    const product = products.find((item) => item.id === productId);

    if (product?.type === "Product" && units > Number(product.stock || 0)) {
      setFormError(
        t("nav.salesStockError", {
          stock: product.stock || 0,
          name: product.name,
        }),
      );
      return;
    }

    setFormError("");
    setCart((current) =>
      current.map((item) =>
        item.id === productId ? { ...item, quantity: units } : item,
      ),
    );
  }

  function removeItem(productId) {
    setCart((current) => current.filter((item) => item.id !== productId));
    setFormError("");
  }

  function saveSale() {
    setFormError("");
    setConfirmation("");

    if (!selectedCustomer) {
      setFormError(t("nav.salesSelectCustomerError"));
      return;
    }

    if (cart.length === 0) {
      setFormError(t("nav.salesEmptyInvoiceError"));
      return;
    }

    const currentProducts = getProducts();

    const unavailableItem = cart.find((cartItem) => {
      const product = currentProducts.find(
        (item) => item.id === cartItem.id,
      );

      return (
        !product ||
        product.status !== "Active" ||
        (product.type === "Product" &&
          Number(product.stock || 0) < cartItem.quantity)
      );
    });

    if (unavailableItem) {
      setFormError(
        t("nav.salesUnavailableError", { name: unavailableItem.name }),
      );
      return;
    }

    const currentInvoices = getInvoices();

    const largestInvoiceNumber = currentInvoices.reduce(
      (largest, invoice) => {
        const number = Number(invoice.id.replace("INV-", ""));
        return Math.max(largest, Number.isFinite(number) ? number : 0);
      },
      1048,
    );

    const invoiceId = `INV-${largestInvoiceNumber + 1}`;
    const issueDate = todayString();

    const dueDateValue = new Date();
    dueDateValue.setDate(dueDateValue.getDate() + 14);

    const dueDate = dueDateValue.toISOString().slice(0, 10);
    const amountPaid = paymentStatus === "Paid" ? grandTotal : 0;

    const newInvoice = {
      id: invoiceId,
      customer: selectedCustomer.name,
      email: selectedCustomer.email || "",
      issueDate,
      dueDate,
      amount: grandTotal,
      amountPaid,
      balanceDue: grandTotal - amountPaid,
      status: paymentStatus,
      notes: `Created from Sales. Payment method: ${paymentMethod}.`,
      items: cart,
      subtotal,
      discount,
      tax: taxTotal,
    };

    saveInvoices([newInvoice, ...currentInvoices]);

    // Reduce stock for physical products. Services do not use inventory.
    const updatedProducts = getProducts().map((product) => {
      if (product.type !== "Product") return product;

      const soldItem = cart.find((item) => item.id === product.id);
      if (!soldItem) return product;

      return {
        ...product,
        stock: Number(product.stock || 0) - soldItem.quantity,
      };
    });

    saveProducts(updatedProducts);
    setProducts(updatedProducts);

    // Record stock-out movements for the Inventory page.
    const currentMovements = getInventoryAdjustments();

    const largestMovementNumber = currentMovements.reduce(
      (largest, movement) => {
        const number = Number(String(movement.id).replace("ADJ-", ""));
        return Math.max(largest, Number.isFinite(number) ? number : 0);
      },
      1000,
    );

    let nextMovementNumber = largestMovementNumber + 1;

    const saleMovements = cart
      .filter((item) => item.type === "Product")
      .map((item) => {
        const updatedProduct = updatedProducts.find(
          (product) => product.id === item.id,
        );
        const stockAfter = Number(updatedProduct?.stock || 0);

        return {
          id: `ADJ-${nextMovementNumber++}`,
          date: issueDate,
          productId: item.id,
          productName: item.name,
          direction: "OUT",
          quantity: item.quantity,
          reference: invoiceId,
          reason: "Customer sale",
          stockAfter,
          stockBefore: stockAfter + item.quantity,
        };
      });

    if (saleMovements.length > 0) {
      saveInventoryAdjustments([
        ...saleMovements,
        ...currentMovements,
      ]);
    }

    // Paid sales are also added to the Payments ledger.
    if (paymentStatus === "Paid") {
      const currentPayments = getPayments();

      const largestPaymentNumber = currentPayments.reduce(
        (largest, payment) => {
          const number = Number(payment.id.replace("PAY-", ""));
          return Math.max(largest, Number.isFinite(number) ? number : 0);
        },
        1000,
      );

      savePayments([
        {
          id: `PAY-${largestPaymentNumber + 1}`,
          invoiceId,
          customer: selectedCustomer.name,
          date: issueDate,
          amount: grandTotal,
          method: paymentMethod,
          reference: invoiceId,
        },
        ...currentPayments,
      ]);
    }

    const saleNumber = largestInvoiceNumber + 1;

    setSales((current) => [
      {
        id: `SAL-${saleNumber}`,
        invoice: invoiceId,
        customer: selectedCustomer.name,
        date: issueDate,
        total: grandTotal,
        status: paymentStatus,
        paymentMethod,
      },
      ...current,
    ]);

    setCart([]);
    setCustomerId("");
    setDiscountInput("0");
    setPaymentStatus("Pending");
    setPaymentMethod("UPI");
    setConfirmation(t("nav.salesCreatedConfirmation", { invoiceId }));
  }

  function getPaymentMethodLabel(value) {
    return paymentMethods.find((method) => method.value === value)?.label || value;
  }

  function getPaymentStatusLabel(value) {
    return value === "Paid" ? t("nav.salesPaid") : t("nav.salesPending");
  }

  return (
    <main className="sales-page">
      <header className="sales-header">
        <div>
          <p className="sales-eyebrow">{t("nav.salesEyebrow")}</p>
          <h1>{t("nav.salesCreateBill")}</h1>
          <p className="sales-subtitle">{t("nav.salesSubtitle")}</p>
        </div>
        <span className="sales-draft-badge">{t("nav.salesDemoBadge")}</span>
      </header>

      {confirmation && (
        <div className="sales-confirmation" role="status">
          <span aria-hidden="true">✓</span>
          {confirmation}
        </div>
      )}

      <div className="sales-workspace">
        <section className="sales-main-column">
          <article className="sales-card">
            <div className="sales-card-heading">
              <span className="sales-step">01</span>
              <div>
                <h2>{t("nav.salesCustomer")}</h2>
                <p>{t("nav.salesCustomerDescription")}</p>
              </div>
            </div>

            <label className="sales-field">
              {t("nav.salesCustomerAccount")}
              <select
                value={customerId}
                onChange={(event) => setCustomerId(event.target.value)}
              >
                <option value="">{t("nav.salesSelectCustomer")}</option>
                {activeCustomers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name} · {customer.id}
                  </option>
                ))}
              </select>
            </label>
          </article>

          <article className="sales-card">
            <div className="sales-card-heading">
              <span className="sales-step">02</span>
              <div>
                <h2>{t("nav.salesItems")}</h2>
                <p>{t("nav.salesItemsDescription")}</p>
              </div>
            </div>

            <div className="sales-add-item">
              <label className="sales-field">
                {t("nav.salesProductOrService")}
                <select
                  value={selectedProductId}
                  onChange={(event) =>
                    setSelectedProductId(event.target.value)
                  }
                >
                  <option value="">{t("nav.salesChooseItem")}</option>
                  {activeProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                      {product.type === "Product"
                        ? ` · ${product.stock} ${t("nav.salesInStock")}`
                        : ` · ${currency.format(product.price)}`}
                    </option>
                  ))}
                </select>
              </label>

              <label className="sales-field sales-quantity-field">
                {t("nav.salesQty")}
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                />
              </label>

              <button
                className="sales-add-button"
                type="button"
                onClick={addItem}
              >
                {t("nav.salesAddItem")}
              </button>
            </div>

            <div className="sales-cart-wrap">
              <table className="sales-cart-table">
                <thead>
                  <tr>
                    <th>{t("nav.salesItem")}</th>
                    <th>{t("nav.salesUnitPrice")}</th>
                    <th>{t("nav.salesQty")}</th>
                    <th>{t("nav.salesTax")}</th>
                    <th>{t("nav.salesTotal")}</th>
                    <th>
                      <span className="sales-sr-only">
                        {t("nav.salesRemove")}
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.name}</strong>
                        <small>{item.sku}</small>
                      </td>
                      <td>{currency.format(item.price)}</td>
                      <td>
                        <input
                          className="sales-qty-input"
                          type="number"
                          min="1"
                          step="1"
                          value={item.quantity}
                          aria-label={t("nav.salesQuantityFor", {
                            name: item.name,
                          })}
                          onChange={(event) =>
                            updateQuantity(item.id, event.target.value)
                          }
                        />
                      </td>
                      <td>{item.taxRate}%</td>
                      <td className="sales-line-total">
                        {currency.format(item.price * item.quantity)}
                      </td>
                      <td>
                        <button
                          className="sales-remove-button"
                          type="button"
                          aria-label={t("nav.salesRemoveItem", {
                            name: item.name,
                          })}
                          onClick={() => removeItem(item.id)}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {cart.length === 0 && (
                <div className="sales-cart-empty">
                  {t("nav.salesCartEmpty")}
                </div>
              )}
            </div>
          </article>

          <article className="sales-card">
            <div className="sales-card-heading">
              <span className="sales-step">03</span>
              <div>
                <h2>{t("nav.salesPayment")}</h2>
                <p>{t("nav.salesPaymentDescription")}</p>
              </div>
            </div>

            <div className="sales-payment-fields">
              <label className="sales-field">
                {t("nav.salesPaymentStatus")}
                <select
                  value={paymentStatus}
                  onChange={(event) => setPaymentStatus(event.target.value)}
                >
                  <option value="Pending">{t("nav.salesPending")}</option>
                  <option value="Paid">{t("nav.salesPaid")}</option>
                </select>
              </label>

              <label className="sales-field">
                {t("nav.salesPaymentMethod")}
                <select
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                >
                  {paymentMethods.map((method) => (
                    <option key={method.value} value={method.value}>
                      {method.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </article>
        </section>

        <aside className="sales-summary-card">
          <p className="sales-summary-eyebrow">
            {t("nav.salesInvoiceSummary")}
          </p>
          <h2>{t("nav.salesAmountDue")}</h2>
          <strong className="sales-grand-total">
            {currency.format(grandTotal)}
          </strong>

          <div className="sales-summary-lines">
            <div>
              <span>{t("nav.salesSubtotal")}</span>
              <b>{currency.format(subtotal)}</b>
            </div>

            <label className="sales-discount-line">
              <span>{t("nav.salesDiscount")}</span>
              <span className="sales-discount-input-wrap">
                <span>₹</span>
                <input
                  type="number"
                  min="0"
                  max={subtotal}
                  step="0.01"
                  value={discountInput}
                  onChange={(event) => setDiscountInput(event.target.value)}
                  aria-label={t("nav.salesDiscountAmount")}
                />
              </span>
            </label>

            <div>
              <span>{t("nav.salesTax")}</span>
              <b>{currency.format(taxTotal)}</b>
            </div>

            <div className="sales-total-line">
              <span>{t("nav.salesTotal")}</span>
              <b>{currency.format(grandTotal)}</b>
            </div>
          </div>

          {selectedCustomer && (
            <div className="sales-selected-customer">
              <small>{t("nav.salesBillingTo")}</small>
              <strong>{selectedCustomer.name}</strong>
              <span>{selectedCustomer.id}</span>
            </div>
          )}

          {formError && (
            <p className="sales-form-error" role="alert">
              {formError}
            </p>
          )}

          <button
            className="sales-save-button"
            type="button"
            onClick={saveSale}
          >
            {t("nav.salesCreateInvoice")}
          </button>

          <p className="sales-summary-footnote">
            {t("nav.salesTaxDiscountNote")}
          </p>
        </aside>
      </div>

      <section className="sales-recent-card">
        <div className="sales-recent-heading">
          <div>
            <h2>{t("nav.salesSessionTitle")}</h2>
            <p>{t("nav.salesSessionDescription")}</p>
          </div>
          <span>
            {t("nav.salesSessionCount", { count: sales.length })}
          </span>
        </div>

        {sales.length === 0 ? (
          <p className="sales-no-records">{t("nav.salesNoRecords")}</p>
        ) : (
          <div className="sales-cart-wrap">
            <table className="sales-recent-table">
              <thead>
                <tr>
                  <th>{t("nav.salesSale")}</th>
                  <th>{t("nav.salesInvoice")}</th>
                  <th>{t("nav.salesCustomer")}</th>
                  <th>{t("nav.salesDate")}</th>
                  <th>{t("nav.salesAmount")}</th>
                  <th>{t("nav.salesPayment")}</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.id}>
                    <td>{sale.id}</td>
                    <td>{sale.invoice}</td>
                    <td>{sale.customer}</td>
                    <td>{sale.date}</td>
                    <td>{currency.format(sale.total)}</td>
                    <td>
                      <span
                        className={`sales-payment-status ${sale.status.toLowerCase()}`}
                      >
                        {getPaymentStatusLabel(sale.status)} ·{" "}
                        {getPaymentMethodLabel(sale.paymentMethod)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default Sales;