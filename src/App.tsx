// Startup shell only. Tejas connects the reviewed core and datasets here.
export default function App() {
  return (
    <main>
      <header>
        <p className="eyebrow">SURAT · MONSOON REPORTS</p>
        <h1>Paani Khabar</h1>
        <p>Local reports. In your language.</p>
      </header>
      <section aria-labelledby="call-heading">
        <span className="badge">Prototype in preparation</span>
        <h2 id="call-heading">A clearer picture of the road ahead</h2>
        <p>Share flooded-street reports and hear recent updates in Gujarati, Hindi, or English.</p>
        <p role="status">Calling and reporting are not available yet. The team is connecting the core modules and landmark data.</p>
        <button disabled>Call unavailable</button>
        <p className="note">No reports are being collected on this screen.</p>
      </section>
      <footer>No recent reports are available here. We can't confirm a road is clear.</footer>
    </main>
  );
}
