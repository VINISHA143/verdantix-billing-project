function ModulePage({ title, description }) {
  return (
    <main style={{ padding: "42px clamp(18px, 3vw, 42px)" }}>
      <p
        style={{
          margin: "0 0 8px",
          color: "#38845e",
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: "1.2px",
        }}
      >
        VERDANTIX BILLING
      </p>
      <h1 style={{ margin: 0, color: "#16241c", fontSize: 32 }}>{title}</h1>
      <p style={{ color: "#718078", fontSize: 13 }}>{description}</p>
      <section
        style={{
          marginTop: 24,
          padding: 24,
          border: "1px solid #e5ebe7",
          borderRadius: 11,
          background: "#fff",
          color: "#64736a",
        }}
      >
        This billing section is ready for its dedicated tables, forms, and
        actions. We’ll build it as the next frontend step.
      </section>
    </main>
  );
}

export default ModulePage;