import { useEffect, useRef, useState } from "react";
import michaelPortrait from "./assets/michael-bayr.jpg";

const interests = [
  {
    number: "01",
    title: "Digitale Erlebnisse",
    text: "Mich interessiert, wie aus einer Idee eine klare und angenehme digitale Erfahrung wird.",
    symbol: "↗",
  },
  {
    number: "02",
    title: "Design & Marken",
    text: "Ich entdecke gern, wie Gestaltung und eine gute visuelle Sprache zusammenwirken.",
    symbol: "✳",
  },
  {
    number: "03",
    title: "Neue Technologien",
    text: "Ausprobieren, verstehen und Schritt für Schritt dazulernen.",
    symbol: "⌘",
  },
];

function Header({ currentPage }: { currentPage: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const links = [
    { href: "./", label: "Startseite", page: "home", className: "nav-home" },
    { href: "./about.html", label: "Über mich", page: "about" },
    { href: "./contact.html", label: "Kontakt", page: "contact" },
  ];

  return (
    <>
      <a className="skip-link" href="#main-content">Zum Inhalt springen</a>
      <header className="site-header">
        <div className="header-inner">
          <a className="wordmark" href="./" aria-label="BAYRS – Startseite">
            bayrs<span>.</span>
          </a>
          <a className="mobile-home-link" href="./" aria-current={currentPage === "home" ? "page" : undefined}>
            Startseite
          </a>
          <button
            ref={menuButtonRef}
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? "Menü schließen" : "Menü öffnen"}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span />
            <span />
          </button>
          <nav
            className={menuOpen ? "main-nav is-open" : "main-nav"}
            id="primary-navigation"
            aria-label="Hauptnavigation"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setMenuOpen(false);
                menuButtonRef.current?.focus();
              }
            }}
          >
            {links.map((link) => (
              <a
                className={link.className}
                href={link.href}
                aria-current={currentPage === link.page ? "page" : undefined}
                key={link.page}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </header>
    </>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <a className="wordmark" href="./">bayrs<span>.</span></a>
      <span>MIT NEUGIER GEMACHT. © {new Date().getFullYear()} MICHAEL BAYR</span>
      <nav aria-label="Rechtliche Informationen">
        <a href="./impressum.html">Impressum</a>
        <a href="./datenschutz.html">Datenschutz</a>
      </nav>
    </footer>
  );
}

function HomePage() {
  return (
    <>
      <section className="hero" id="start">
        <div className="hero-copy" data-reveal>
          <div className="eyebrow"><span className="status-dot" aria-hidden="true" /> DIGITAL · TECHNIK · NEUGIER</div>
          <h1>Ideen, die<br />weiter<span className="highlight">denken.</span></h1>
          <p className="hero-intro">
            Ich bin Michael — IT-Student, neugierig auf digitale Ideen und immer offen dafür,
            Neues zu entdecken.
          </p>
          <a className="round-link" href="./about.html">
            <span>Lerne mich kennen</span>
            <span className="round-arrow" aria-hidden="true">↓</span>
          </a>
        </div>

        <div className="hero-art" aria-hidden="true" data-reveal>
          <div className="art-glow" />
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-card">
            <span className="art-card-label">MORGEN BEGINNT</span>
            <span className="art-card-word">JETZT<span>.</span></span>
            <span className="art-card-bottom">BAYRS — IDEAS IN MOTION</span>
          </div>
          <span className="art-index">FIG. 001 — IDEAS IN MOTION</span>
          <span className="art-cross cross-one" aria-hidden="true">＋</span>
          <span className="art-cross cross-two" aria-hidden="true">＋</span>
        </div>
        <div className="hero-bottom">
          <span>IT-STUDENT · NÄHE WIEN, ÖSTERREICH</span>
          <a href="./contact.html">SAG HALLO <span aria-hidden="true">↘</span></a>
        </div>
      </section>

      <section className="intro-section" id="studio" data-reveal>
        <span className="section-label">01 / HALLO, ICH BIN MICHAEL</span>
        <div>
          <h2>Das Internet ist voll.<br />Gute Ideen <span>nicht.</span></h2>
          <p>
            Ich bin Michael, IT-Student aus der Nähe von Wien. Mich begeistert, wie aus einer Idee
            etwas entsteht, das Menschen im Alltag nutzen können. Auf dieser Seite teile ich,
            was mich interessiert und woran ich gerade weiterdenke.
          </p>
          <a className="text-link" href="./about.html">
            Mehr über mich <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>

      <section className="services-section">
        <div className="services-heading" data-reveal>
          <span className="section-label">02 / WAS MICH INTERESSIERT</span>
          <h2>Weniger Bla.<br /><span>Mehr Entdecken.</span></h2>
        </div>
        <div className="service-list">
          {interests.map((interest) => (
            <article className="service-card" data-reveal key={interest.number}>
              <span className="service-number">{interest.number}</span>
              <div>
                <h3>{interest.title}</h3>
                <p>{interest.text}</p>
              </div>
              <span className="service-symbol" aria-hidden="true">{interest.symbol}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="contact-section" data-reveal>
        <span className="section-label">03 / KONTAKT</span>
        <h2>Eine gute Idee<br />fängt mit <span>Hallo</span> an.</h2>
        <a href="./contact.html" className="contact-link">
          Zur Kontaktseite <span aria-hidden="true">↗</span>
        </a>
        <div className="contact-orb" aria-hidden="true">B.</div>
      </section>
    </>
  );
}

function AboutPage() {
  return (
    <div className="inner-page">
      <section className="about-page page-hero" data-reveal>
        <div className="about-copy">
          <span className="section-label">ÜBER MICH / NÄHE WIEN, ÖSTERREICH</span>
          <h1>Hi, ich bin<br />Michael<span className="highlight">.</span></h1>
          <p>
            IT-Student, neugierig auf Technologie und gern draußen unterwegs. Ich mag es,
            Neues zu lernen und Ideen aus unterschiedlichen Blickwinkeln zu betrachten.
          </p>
        </div>
        <figure className="hero-portrait">
          <img src={michaelPortrait} alt="Michael Bayr am Wasser vor einer Felskulisse" />
          <figcaption>MICHAEL BAYR <span>·</span> AUF ENTDECKUNGSTOUR</figcaption>
          <span className="portrait-mark" aria-hidden="true">MB.</span>
        </figure>
      </section>
      <section className="about-note" data-reveal>
        <span className="section-label">EIN BISSCHEN ÜBER MICH</span>
        <div>
          <h2>Technik verstehen.<br /><span>Neugierig bleiben.</span></h2>
          <p>
            Diese Website ist mein persönlicher Platz im Web — zum Vorstellen, Entdecken
            und Weiterlernen. Hier sammle ich Gedanken und Interessen, die mich gerade
            beschäftigen.
          </p>
        </div>
      </section>
    </div>
  );
}

function ContactPage() {
  return (
    <div className="inner-page">
      <section className="contact-page page-hero" data-reveal>
        <span className="section-label">KONTAKT / NÄHE WIEN, ÖSTERREICH</span>
        <h1>Lass uns<br /><span className="highlight">reden.</span></h1>
        <p>Fragen, Ideen oder einfach Hallo sagen? Ich freue mich auf deine Nachricht.</p>
        <a href="mailto:bayrs.eu@gmail.com" className="contact-link">
          bayrs.eu@gmail.com <span aria-hidden="true">↗</span>
        </a>
        <div className="contact-orb" aria-hidden="true">B.</div>
      </section>
    </div>
  );
}

function ImprintPage() {
  return (
    <div className="inner-page">
      <section className="legal-page" data-reveal>
        <span className="section-label">INFORMATIONEN</span>
        <h1>Impressum</h1>
        <div className="legal-copy">
          <h2>Offenlegung gemäß § 25 Mediengesetz</h2>
          <p><strong>Medieninhaber:</strong> Michael Bayr</p>
          <p><strong>Wohnort:</strong> Nähe Wien, Österreich</p>
          <p><strong>Grundlegende Richtung:</strong> Persönliches Portfolio und Darstellung des Medieninhabers.</p>
          <p>Diese Website dient der persönlichen Präsentation. Es werden keine entgeltlichen Leistungen angeboten.</p>
          <p><strong>Kontakt:</strong> <a href="mailto:bayrs.eu@gmail.com">bayrs.eu@gmail.com</a></p>
        </div>
      </section>
    </div>
  );
}

function PrivacyPage() {
  return (
    <div className="inner-page">
      <section className="legal-page" data-reveal>
        <span className="section-label">INFORMATIONEN</span>
        <h1>Datenschutz</h1>
        <div className="legal-copy">
          <h2>Verantwortlicher</h2>
          <p>Michael Bayr, Nähe Wien, Österreich</p>
          <p><a href="mailto:bayrs.eu@gmail.com">bayrs.eu@gmail.com</a></p>

          <h2>Hosting und Verbindungsdaten</h2>
          <p>
            Diese Website wird über GitHub Pages bereitgestellt. Beim Aufruf werden
            technisch erforderliche Verbindungsdaten an den Hosting-Anbieter übermittelt.
            Dazu können insbesondere IP-Adresse, Zeitpunkt des Zugriffs, angeforderte
            Adresse sowie Browser- und Geräteinformationen gehören. Die Verarbeitung
            dient der Auslieferung, Stabilität und Sicherheit der Website. Rechtsgrundlage
            ist das berechtigte Interesse an einem sicheren und zuverlässigen Betrieb
            (Art. 6 Abs. 1 lit. f DSGVO). GitHub ist international tätig; eine Verarbeitung
            außerhalb des EWR kann nicht ausgeschlossen werden. Die konkrete Verarbeitung,
            Speicherdauer und Informationen zu Übermittlungen beschreibt GitHub in seinen
            Datenschutzinformationen.
          </p>
          <p>
            Weitere Informationen findest du in der{" "}
            <a href="https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement" target="_blank" rel="noreferrer">
              Datenschutzerklärung von GitHub
            </a>.
          </p>

          <h2>Cookies, Analyse und externe Inhalte</h2>
          <p>
            Diese Website setzt derzeit keine eigenen Cookies, keine Webanalyse und kein
            Werbetracking ein. Es werden keine externen Schriftarten oder eingebetteten
            Inhalte geladen. Die Darstellung verwendet lokal verfügbare Systemschriften.
          </p>

          <h2>Kontakt per E-Mail</h2>
          <p>
            Wenn du den E-Mail-Link verwendest, öffnet sich dein E-Mail-Programm. Deine
            Nachricht wird von deinem E-Mail-Anbieter und dem Anbieter des Empfängerpostfachs
            verarbeitet. Über diese Website wird kein Kontaktformular übermittelt.
          </p>

          <h2>Deine Rechte</h2>
          <p>
            Im Rahmen der geltenden Datenschutzbestimmungen hast du insbesondere Rechte
            auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und
            Widerspruch. Du kannst dich außerdem bei der österreichischen
            Datenschutzbehörde beschweren. Informationen dazu gibt es auf der{" "}
            <a href="https://www.dsb.gv.at/" target="_blank" rel="noreferrer">
              Website der Datenschutzbehörde
            </a>.
          </p>
        </div>
      </section>
    </div>
  );
}

function App() {
  const page = window.location.pathname.split("/").pop()?.toLowerCase();
  const currentPage = page === "about.html"
    ? "about"
    : page === "contact.html"
      ? "contact"
      : page === undefined || page === "" || page === "index.html"
        ? "home"
        : "";
  let content;

  switch (page) {
    case "about.html":
      content = <AboutPage />;
      break;
    case "contact.html":
      content = <ContactPage />;
      break;
    case "impressum.html":
      content = <ImprintPage />;
      break;
    case "datenschutz.html":
      content = <PrivacyPage />;
      break;
    default:
      content = <HomePage />;
  }

  useEffect(() => {
    const revealItems = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (revealItems.length === 0) return;

    document.documentElement.classList.add("motion-ready");
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      revealItems.forEach((item) => item.classList.add("is-visible"));
      return () => document.documentElement.classList.remove("motion-ready");
    }

    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            currentObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    revealItems.forEach((item) => observer.observe(item));

    return () => {
      observer.disconnect();
      document.documentElement.classList.remove("motion-ready");
    };
  }, []);

  return (
    <>
      <Header currentPage={currentPage} />
      <main id="main-content" tabIndex={-1}>{content}</main>
      <Footer />
    </>
  );
}

export default App;
