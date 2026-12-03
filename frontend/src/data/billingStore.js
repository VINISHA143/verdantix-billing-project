import { apiRequest, getAccessToken, getWorkspaceCacheKey } from "./api";

const INVOICES_KEY = "verdantix-invoices-v1";
const CUSTOMERS_KEY = "verdantix-customers-v1";
const PRODUCTS_KEY = "verdantix-products-v1";
const BUSINESS_SETTINGS_KEY = "verdantix-business-settings-v1";
const BUSINESS_SETTINGS_EVENT = "verdantix-business-settings-updated";

const INVOICES_EVENT = "verdantix-invoices-updated";
const CUSTOMERS_EVENT = "verdantix-customers-updated";
const PRODUCTS_EVENT = "verdantix-products-updated";
const PAYMENTS_KEY = "verdantix-payments-v1";
const PAYMENTS_EVENT = "verdantix-payments-updated";
const SUPPLIERS_KEY = "verdantix-suppliers-v1";
const SUPPLIERS_EVENT = "verdantix-suppliers-updated";
const PURCHASES_KEY = "verdantix-purchases-v1";
const PURCHASES_EVENT = "verdantix-purchases-updated";
const INVENTORY_ADJUSTMENTS_KEY = "verdantix-inventory-adjustments-v1";
const INVENTORY_ADJUSTMENTS_EVENT = "verdantix-inventory-adjustments-updated";
const defaultBusinessSettings = {
  businessName: "Verdantix",
  legalName: "",
  contactName: "Administrator",
  email: "",
  phone: "",
  gstin: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  currency: "INR",
  invoicePrefix: "INV",
  paymentTerms: 14,
  defaultTaxRate: 18,
};
const API_RESOURCES = {
  [INVOICES_KEY]: "invoices",
  [CUSTOMERS_KEY]: "customers",
  [PRODUCTS_KEY]: "products",
  [PAYMENTS_KEY]: "payments",
  [SUPPLIERS_KEY]: "suppliers",
  [PURCHASES_KEY]: "purchases",
  [INVENTORY_ADJUSTMENTS_KEY]: "inventory-adjustments",
  [BUSINESS_SETTINGS_KEY]: "business-settings",
};
const sampleInventoryAdjustments = [];
const samplePurchases = [];
const sampleSuppliers = [
  {
    id: "SUP-1001",
    name: "Metro Office Supplies",
    contact: "Karan Mehta",
    email: "sales@metrooffice.example",
    phone: "+91 98111 22334",
    gstin: "27AABCM1234R1Z5",
    city: "Mumbai",
    paymentTerms: "30 days",
    totalPurchased: 245000,
    outstanding: 28500,
    status: "Active",
  },
  {
    id: "SUP-1002",
    name: "Bright Paper Distributors",
    contact: "Nisha Rao",
    email: "orders@brightpaper.example",
    phone: "+91 98222 33445",
    gstin: "29AABCB1234R1Z8",
    city: "Bengaluru",
    paymentTerms: "15 days",
    totalPurchased: 86200,
    outstanding: 12400,
    status: "Active",
  },
  {
    id: "SUP-1003",
    name: "Techline Wholesale",
    contact: "Dev Shah",
    email: "accounts@techline.example",
    phone: "+91 98333 44556",
    gstin: "24AABCT1234R1Z2",
    city: "Ahmedabad",
    paymentTerms: "30 days",
    totalPurchased: 192500,
    outstanding: 0,
    status: "Active",
  },
];
const samplePayments = [
  {
    id: "PAY-1001",
    invoiceId: "INV-1048",
    customer: "Aarav Traders",
    date: "2026-09-28",
    amount: 18500,
    method: "UPI",
    reference: "UPI-280926",
  },
  {
    id: "PAY-1002",
    invoiceId: "INV-1045",
    customer: "Greenfield Market",
    date: "2026-09-25",
    amount: 12600,
    method: "Bank transfer",
    reference: "NEFT-250926",
  },
];

const sampleInvoices = [
  {
    id: "INV-1048",
    customer: "Aarav Traders",
    email: "accounts@aaravtraders.example",
    issueDate: "2026-09-28",
    dueDate: "2026-10-12",
    amount: 18500,
    status: "Paid",
    notes: "September supply order",
  },
  {
    id: "INV-1047",
    customer: "Meera Stores",
    email: "billing@meerastores.example",
    issueDate: "2026-09-27",
    dueDate: "2026-10-04",
    amount: 9200,
    status: "Pending",
    notes: "",
  },
  {
    id: "INV-1046",
    customer: "Northstar Supplies",
    email: "finance@northstar.example",
    issueDate: "2026-09-20",
    dueDate: "2026-09-25",
    amount: 24750,
    status: "Overdue",
    notes: "Payment follow-up required",
  },
  {
    id: "INV-1045",
    customer: "Greenfield Market",
    email: "accounts@greenfield.example",
    issueDate: "2026-09-18",
    dueDate: "2026-10-02",
    amount: 12600,
    status: "Paid",
    notes: "",
  },
];

const sampleCustomers = [
  {
    id: "CUS-1001",
    name: "Aarav Traders",
    contact: "Ravi Sharma",
    email: "accounts@aaravtraders.example",
    phone: "+91 98765 43210",
    gstin: "27AABCU9603R1ZM",
    city: "Mumbai",
    totalBilled: 185000,
    outstanding: 18500,
    status: "Active",
  },
  {
    id: "CUS-1002",
    name: "Meera Stores",
    contact: "Meera Patel",
    email: "billing@meerastores.example",
    phone: "+91 98765 12340",
    gstin: "24AACCM9910P1Z5",
    city: "Ahmedabad",
    totalBilled: 92400,
    outstanding: 9200,
    status: "Active",
  },
  {
    id: "CUS-1003",
    name: "Northstar Supplies",
    contact: "Anil Kumar",
    email: "finance@northstar.example",
    phone: "+91 91234 56780",
    gstin: "29AAFCN4491D1ZT",
    city: "Bengaluru",
    totalBilled: 247500,
    outstanding: 24750,
    status: "Active",
  },
  {
    id: "CUS-1004",
    name: "Greenfield Market",
    contact: "Sana Iyer",
    email: "accounts@greenfield.example",
    phone: "+91 99887 76655",
    gstin: "33AAKFG2265D1ZQ",
    city: "Chennai",
    totalBilled: 138600,
    outstanding: 0,
    status: "Active",
  },
];

const sampleProducts = [
  {
    id: "PRD-1001",
    name: "Ergonomic Office Chair",
    sku: "CHR-ERG-01",
    category: "Furniture",
    type: "Product",
    price: 4500,
    taxRate: 18,
    stock: 25,
    status: "Active",
    description: "Adjustable office chair with lumbar support.",
  },
  {
    id: "PRD-1002",
    name: "A4 Copier Paper",
    sku: "PAP-A4-500",
    category: "Stationery",
    type: "Product",
    price: 320,
    taxRate: 12,
    stock: 8,
    status: "Active",
    description: "500-sheet pack of A4 copier paper.",
  },
  {
    id: "PRD-1003",
    name: "Annual Maintenance Service",
    sku: "SVC-MAINT-01",
    category: "Services",
    type: "Service",
    price: 12000,
    taxRate: 18,
    stock: null,
    status: "Active",
    description: "Annual equipment inspection and maintenance.",
  },
  {
    id: "PRD-1004",
    name: "Wireless Mouse",
    sku: "ACC-MOU-02",
    category: "Accessories",
    type: "Product",
    price: 850,
    taxRate: 18,
    stock: 3,
    status: "Active",
    description: "Wireless optical mouse with USB receiver.",
  },
];

function readCollection(key, fallback) {
  try {
    const saved = localStorage.getItem(getWorkspaceCacheKey(key));

    if (!saved) return fallback;

    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeCollection(key, eventName, items) {
  try {
    localStorage.setItem(getWorkspaceCacheKey(key), JSON.stringify(items));
    window.dispatchEvent(new Event(eventName));
  } catch {
    // Browser storage can be unavailable in some settings.
  }

  const resource = API_RESOURCES[key];
  if (resource && getAccessToken()) {
    apiRequest(`/records/${resource}`, {
      method: "PUT",
      body: JSON.stringify(items),
    }).catch((error) => {
      console.error(`Could not sync ${resource} with the API:`, error.message);
    });
  }
}

async function refreshCollectionFromApi(key, eventName, fallback) {
  const resource = API_RESOURCES[key];
  if (!resource || !getAccessToken()) return;

  try {
    const remote = await apiRequest(`/records/${resource}`);
    const remoteIsEmpty = Array.isArray(remote)
      ? remote.length === 0
      : !remote || Object.keys(remote).length === 0;

    if (remoteIsEmpty) {
      let hasSavedLocalValue = false;
      try {
        hasSavedLocalValue = localStorage.getItem(getWorkspaceCacheKey(key)) !== null;
      } catch {
        // Use the in-memory defaults when browser storage is unavailable.
      }
      const localValue = resource === "business-settings"
        ? getBusinessSettings()
        : readCollection(key, fallback);
      const value = hasSavedLocalValue ? localValue : fallback;
      const shouldSeed = Array.isArray(value) ? value.length > 0 : Object.keys(value).length > 0;
      if (shouldSeed) {
        await apiRequest(`/records/${resource}`, {
          method: "PUT",
          body: JSON.stringify(value),
        });
      }
      localStorage.setItem(getWorkspaceCacheKey(key), JSON.stringify(value));
    } else {
      localStorage.setItem(getWorkspaceCacheKey(key), JSON.stringify(remote));
    }
    window.dispatchEvent(new Event(eventName));
  } catch (error) {
    console.error(`Could not load ${resource} from the API:`, error.message);
  }
}

function subscribeToCollection(key, eventName, onChange, fallback) {
  const refresh = (event) => {
    if (!event.key || event.key === getWorkspaceCacheKey(key) || event.key === key) {
      onChange(readCollection(key, []));
    }
  };

  window.addEventListener(eventName, refresh);
  window.addEventListener("storage", refresh);
  refreshCollectionFromApi(key, eventName, fallback);

  return () => {
    window.removeEventListener(eventName, refresh);
    window.removeEventListener("storage", refresh);
  };
}

export const getInvoices = () => readCollection(INVOICES_KEY, sampleInvoices);
export const saveInvoices = (items) =>
  writeCollection(INVOICES_KEY, INVOICES_EVENT, items);
export const subscribeToInvoices = (onChange) =>
  subscribeToCollection(INVOICES_KEY, INVOICES_EVENT, onChange, sampleInvoices);

export const getCustomers = () => readCollection(CUSTOMERS_KEY, sampleCustomers);
export const saveCustomers = (items) =>
  writeCollection(CUSTOMERS_KEY, CUSTOMERS_EVENT, items);
export const subscribeToCustomers = (onChange) =>
  subscribeToCollection(CUSTOMERS_KEY, CUSTOMERS_EVENT, onChange, sampleCustomers);

export const getProducts = () => readCollection(PRODUCTS_KEY, sampleProducts);
export const saveProducts = (items) =>
  writeCollection(PRODUCTS_KEY, PRODUCTS_EVENT, items);
export const subscribeToProducts = (onChange) =>
  subscribeToCollection(PRODUCTS_KEY, PRODUCTS_EVENT, onChange, sampleProducts);

export const getPayments = () =>
  readCollection(PAYMENTS_KEY, samplePayments);

export const savePayments = (items) =>
  writeCollection(PAYMENTS_KEY, PAYMENTS_EVENT, items);

export const subscribeToPayments = (onChange) =>
  subscribeToCollection(PAYMENTS_KEY, PAYMENTS_EVENT, onChange, samplePayments);

export const getSuppliers = () =>
  readCollection(SUPPLIERS_KEY, sampleSuppliers);

export const saveSuppliers = (items) =>
  writeCollection(SUPPLIERS_KEY, SUPPLIERS_EVENT, items);

export const subscribeToSuppliers = (onChange) =>
  subscribeToCollection(SUPPLIERS_KEY, SUPPLIERS_EVENT, onChange, sampleSuppliers);

export const getPurchases = () =>
  readCollection(PURCHASES_KEY, samplePurchases);

export const savePurchases = (items) =>
  writeCollection(PURCHASES_KEY, PURCHASES_EVENT, items);

export const subscribeToPurchases = (onChange) =>
  subscribeToCollection(PURCHASES_KEY, PURCHASES_EVENT, onChange, samplePurchases);

export const getInventoryAdjustments = () =>
  readCollection(INVENTORY_ADJUSTMENTS_KEY, sampleInventoryAdjustments);

export const saveInventoryAdjustments = (items) =>
  writeCollection(INVENTORY_ADJUSTMENTS_KEY, INVENTORY_ADJUSTMENTS_EVENT, items);

export const subscribeToInventoryAdjustments = (onChange) =>
  subscribeToCollection(
    INVENTORY_ADJUSTMENTS_KEY,
    INVENTORY_ADJUSTMENTS_EVENT,
    onChange,
    sampleInventoryAdjustments,
  );
  export function getBusinessSettings() {
  try {
    const saved = localStorage.getItem(getWorkspaceCacheKey(BUSINESS_SETTINGS_KEY));

    if (!saved) return defaultBusinessSettings;

    const parsed = JSON.parse(saved);

    return parsed && typeof parsed === "object"
      ? { ...defaultBusinessSettings, ...parsed }
      : defaultBusinessSettings;
  } catch {
    return defaultBusinessSettings;
  }
}

export function saveBusinessSettings(settings) {
  try {
    localStorage.setItem(getWorkspaceCacheKey(BUSINESS_SETTINGS_KEY), JSON.stringify(settings));
    window.dispatchEvent(new Event(BUSINESS_SETTINGS_EVENT));
  } catch {
    // Browser storage can be unavailable in some settings.
  }
}

export function subscribeToBusinessSettings(onChange) {
  const refresh = (event) => {
    if (!event.key || event.key === getWorkspaceCacheKey(BUSINESS_SETTINGS_KEY) || event.key === BUSINESS_SETTINGS_KEY) {
      onChange(getBusinessSettings());
    }
  };

  window.addEventListener(BUSINESS_SETTINGS_EVENT, refresh);
  window.addEventListener("storage", refresh);
  refreshCollectionFromApi(
    BUSINESS_SETTINGS_KEY,
    BUSINESS_SETTINGS_EVENT,
    defaultBusinessSettings,
  );

  return () => {
    window.removeEventListener(BUSINESS_SETTINGS_EVENT, refresh);
    window.removeEventListener("storage", refresh);
  };
}

