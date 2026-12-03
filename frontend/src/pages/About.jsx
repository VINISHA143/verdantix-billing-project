import { Link } from "react-router-dom";
import "./About.css";

const capabilities = [
  {
    number: "01",
    title: "Sales and invoicing",
    description:
      "Create customer bills, review invoice status, and prepare invoices for printing.",
    link: "/sales",
    linkText: "Open Sales",
  },
  {
    number: "02",
    title: "Products and inventory",
    description:
      "Maintain your catalog, track stock, and record stock coming in or going out.",
    link: "/products",
    linkText: "Open Products",
  },
  {
    number: "03",
    title: "Customers and suppliers",
    description:
      "Keep billing contacts and supplier records organized in one workspace.",
    link: "/customers",
    linkText: "View Customers",
  },
  {
    number: "04",
    title: "Payments and reports",
    description:
      "Record collections, follow outstanding balances, and review billing summaries.",
    link: "/payments",
    linkText: "View Payments",
  },
];

function About() {
  return (
    <main className="about-page">
      <section className="about-hero">
        <div className="about-brand-mark" aria-hidden="true">
          V
        </div>

        <p className="about-eyebrow">ABOUT THE BILLING WORKSPACE</p>
        <h1>Verdantix Billing</h1>
        <p className="about-intro">
          A clear workspace for customer billing, invoices, payments, and
          inventory—designed to keep everyday billing work organized.
        </p>

        <span className="about-preview-badge">
          <span aria-hidden="true"></span>
          Frontend preview
        </span>
      </section>

      <section className="about-section">
        <div className="about-section-heading">
          <div>
            <p className="about-section-kicker">WHAT YOU CAN MANAGE</p>
            <h2>Billing work, connected</h2>
          </div>
          <p>
            Use the workspace navigation to move between the main parts of your
            billing process.
          </p>
        </div>

        <div className="about-capability-grid">
          {capabilities.map((item) => (
            <article className="about-capability-card" key={item.number}>
              <span className="about-capability-number">{item.number}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <Link to={item.link}>{item.linkText} →</Link>
            </article>
          ))}
        </div>
      </section>

      <section className="about-workflow">
        <div>
          <p className="about-section-kicker">A SIMPLE WORKFLOW</p>
          <h2>From catalog to collection</h2>
          <p>
            Select a customer and catalog items, create an invoice, then record
            payments and review what remains due.
          </p>
        </div>

        <ol className="about-workflow-steps">
          <li>
            <span>1</span>
            <div>
              <strong>Prepare</strong>
              <small>Keep customers and products up to date.</small>
            </div>
          </li>
          <li>
            <span>2</span>
            <div>
              <strong>Bill</strong>
              <small>Create invoices from a sale.</small>
            </div>
          </li>
          <li>
            <span>3</span>
            <div>
              <strong>Track</strong>
              <small>Record payments and review reports.</small>
            </div>
          </li>
        </ol>
      </section>

      <section className="about-notice">
        <div>
          <strong>About this project version</strong>
          <p>
            This frontend currently uses sample records saved in your browser.
            The FastAPI backend and database connection will be added in the
            next project phase.
          </p>
        </div>
        <Link to="/settings">Review workspace settings →</Link>
      </section>
    </main>
  );
}

export default About;