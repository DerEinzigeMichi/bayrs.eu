import { useState } from "react";

const services = [
  {
    number: "01",
    title: "Digitale Erlebnisse",
    text: "Websites und Shops, die sich genauso gut anfühlen, wie sie aussehen.",
    symbol: "↗",
  },
  {
    number: "02",
    title: "Klare Marken",
    text: "Eine starke Identität, die deine Geschichte auf den Punkt bringt.",
    symbol: "✳",
  },
  {
    number: "03",
    title: "Smarte Produkte",
    text: "Durchdachte digitale Tools, die echte Probleme einfach lösen.",
    symbol: "⌘",
  },
];

function App() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <main>
      <header className="site-header">
        <a className="wordmark" href="#start" aria-label="BAYRS Startseite" onClick={closeMenu}>
          bayrs<span>.</span>
        </a>
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? "Menü schließen" : "Menü öffnen"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span />
          <span />
        </button>
        <nav className={menuOpen ? "main-nav is-open" : "main-nav"} aria-label="Hauptnavigation">
          <a href="#angebot" onClick={closeMenu}>Was wir tun</a>
          <a href="#studio" onClick={closeMenu}>Das Studio</a>
          <a className="nav-cta" href="#kontakt" onClick={closeMenu}>
            Lass uns reden <span aria-hidden="true">↗</span>
          </a>
        </nav>
      </header>

      <section className="hero" id="start">
        <div className="hero-copy">
          <div className="eyebrow"><span className="status-dot" /> DIGITAL STUDIO · EUROPA</div>
          <h1>Ideen, die<br />weiter<span className="highlight">denken.</span></h1>
          <p className="hero-intro">
            Wir verwandeln gute Gedanken in digitale Erlebnisse, die Menschen bewegen und Marken voranbringen.
          </p>
          <a className="round-link" href="#angebot">
            <span>Entdecke, was möglich ist</span>
            <span className="round-arrow" aria-hidden="true">↓</span>
          </a>
        </div>

        <div className="hero-art" aria-label="Abstrakte digitale Komposition" role="img">
          <div className="art-glow" />
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-card">
            <span className="art-card-label">MORGEN BEGINNT</span>
            <span className="art-card-word">JETZT<span>.</span></span>
            <span className="art-card-bottom">BAYRS® — DIGITAL BY NATURE</span>
          </div>
          <span className="art-index">FIG. 001 — IDEAS IN MOTION</span>
          <span className="art-cross cross-one">＋</span>
          <span className="art-cross cross-two">＋</span>
        </div>
        <div className="hero-bottom">
          <span>UNABHÄNGIG DENKEN. GEMEINSAM MACHEN.</span>
          <span>SCROLLEN, UM MEHR ZU ENTDECKEN <span aria-hidden="true">↓</span></span>
        </div>
      </section>

      <section className="intro-section" id="studio">
        <span className="section-label">01 / HALLO, WIR SIND BAYRS</span>
        <div>
          <h2>Das Internet ist voll.<br />Gute Ideen <span>nicht.</span></h2>
          <p>
            Wir sind ein unabhängiges Digitalstudio für Menschen mit einem Blick nach vorn.
            Von der ersten Skizze bis zum letzten Pixel machen wir aus „Was wäre, wenn?“ ein „Wow, das funktioniert.“
          </p>
        </div>
      </section>

      <section className="services-section" id="angebot">
        <div className="services-heading">
          <span className="section-label">02 / WAS WIR TUN</span>
          <h2>Weniger Bla.<br /><span>Mehr Wirkung.</span></h2>
        </div>
        <div className="service-list">
          {services.map((service) => (
            <article className="service-card" key={service.number}>
              <span className="service-number">{service.number}</span>
              <div>
                <h3>{service.title}</h3>
                <p>{service.text}</p>
              </div>
              <span className="service-symbol" aria-hidden="true">{service.symbol}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="contact-section" id="kontakt">
        <span className="section-label">03 / DEIN NÄCHSTER SCHRITT</span>
        <h2>Eine gute Idee<br />fängt mit <span>Hallo</span> an.</h2>
        <a href="mailto:hallo@bayrs.eu" className="contact-link">
          Schreib uns eine Nachricht <span aria-hidden="true">↗</span>
        </a>
        <div className="contact-orb" aria-hidden="true">B.</div>
      </section>

      <footer className="site-footer">
        <a className="wordmark" href="#start">bayrs<span>.</span></a>
        <span>MIT NEUGIER GEMACHT. © {new Date().getFullYear()} BAYRS</span>
        <a href="#start">Zurück nach oben ↑</a>
      </footer>
    </main>
  );
}

export default App;
