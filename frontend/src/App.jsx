import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import AppLayout from "./Components/AppLayout";
import { getAccessToken } from "./data/api";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Invoices from "./pages/Invoices";
import Customers from "./pages/Customers";
import Products from "./pages/Products";
import Sales from "./pages/Sales";
import Payments from "./pages/Payments";
import Suppliers from "./pages/Suppliers";
import Purchases from "./pages/Purchases";
import Inventory from "./pages/Inventory";
import Reports from "./pages/Reports";
import BillingDetails from "./pages/BillingDetails";
import InvoicePrint from "./pages/InvoicePrint";
import Settings from "./pages/Settings";
import About from "./pages/About";
import Language from "./pages/Language";

function ProtectedAppLayout() {
  return getAccessToken() ? <AppLayout /> : <Navigate to="/login" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public pages */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Admin layout */}
        <Route element={<ProtectedAppLayout />}>

          <Route
            index
            element={<Navigate to="/dashboard" replace />}
          />

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/invoices"
            element={<Invoices />}
          />

          <Route
            path="/customers"
            element={<Customers />}
          />

          <Route
            path="/products"
            element={<Products />}
          />

          <Route
            path="/sales"
            element={<Sales />}
          />

          <Route
            path="/payments"
            element={<Payments />}
          />

          <Route
            path="/suppliers"
            element={<Suppliers />}
          />

          <Route
            path="/purchases"
            element={<Purchases />}
          />

          <Route
            path="/inventory"
            element={<Inventory />}
          />

          <Route
            path="/reports"
            element={<Reports />}
          />

          <Route
            path="/billing-details"
            element={<BillingDetails />}
          />

          <Route
            path="/invoice-print/:invoiceId"
            element={<InvoicePrint />}
          />

          <Route
            path="/settings"
            element={<Settings />}
          />

          <Route
            path="/about"
            element={<About />}
          />

          <Route
            path="/language"
            element={<Language />}
          />

        </Route>

        {/* Unknown route */}
        <Route
          path="*"
          element={<Navigate to="/dashboard" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
