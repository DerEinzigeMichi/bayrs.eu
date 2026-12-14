import { lazy, Suspense, useEffect, useRef, useState } from "react";
import bayrsLogo from "./assets/bayrs-logo.jpg";
import michaelPortrait from "./assets/michael-bayr.jpg";

const AuthPage = lazy(() => import("./AuthPage"));
const CertificatePage = lazy(() => import("./CertificatePage"));
const QuizPage = lazy(() => import("./QuizPage"));

const lazyFallback = (
  <div className="inner-page">
    <section className="account-page">
      <div className="account-notice" role="status">
        <strong>Wird geladen …</strong>
      </div>
    </section>
  </div>
);

const profileHighlights = [
  {
    kicker: "AUSBILDUNG & FOKUS",
    title: "IT-Schüler (Nähe Wien)",
    text: "Ich beschäftige mich mit moderner Webentwicklung, IT-Sicherheit, sauberer Code-Struktur und datensparsamen Online-Lösungen.",
    tags: ["TypeScript", "React", "Web Security", "Datenschutz"],
  },
  {
    kicker: "EIGENES PROJEKT",
    title: "bayrs.eu & Zertifikat-System",
    text: "Mein persönliches Web-Projekt ohne Tracking oder Werbung — mit lokalem Wissens-Quiz, OAuth-Anmeldung über Supabase und kryptografischer ECDSA-Signaturprüfung.",
    tags: ["Vite", "Supabase Auth", "Web Crypto", "GitHub Pages"],
  },
];

function Header({ currentPage }: { currentPage: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const links = [
    { href: "./", label: "Startseite", page: "home", className: "nav-home" },
    { href: "./about.html", label: "Über mich", page: "about" },
    { href: "./contact.html", label: "Kontakt", page: "contact" },
    { href: "./quiz.html", label: "Quiz", page: "quiz" },
    { href: "./konto.html", label: "Konto", page: "account" },
  ];

  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      setScrollProgress(ratio);
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };
    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [menuOpen]);

  return (
    <>
      <a className="skip-link" href="#main-content">Zum Inhalt springen</a>
      <header className="site-header" ref={headerRef}>
        <div
          aria-hidden="true"
          className="scroll-progress"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
        <div className="header-inner">
          <a className="wordmark" href="./" aria-label="BAYRS – Startseite">
            bayrs<span>.</span>
          </a>
          <a className="mobile-home-link" href="./" aria-current={currentPage === "home" ? "page" : undefined}>
            Startseite
          </a>
          <button
            ref={menuButtonRef}
            className={menuOpen ? "menu-toggle is-open" : "menu-toggle"}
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
        <a href="./nutzungsbedingungen.html">Nutzungsbedingungen</a>
      </nav>
    </footer>
  );
}

function HomePage() {
  return (
    <>
      <section className="profile-hero" id="start">
        <div className="profile-hero-card" data-reveal>
          <div className="profile-hero-banner" aria-hidden="true" />
          <div className="profile-hero-body">
            <figure className="profile-avatar">
              <img src={michaelPortrait} alt="Michael Bayr" />
            </figure>
            <div className="profile-hero-main">
              <div className="profile-headline-row">
                <div>
                  <span className="eyebrow">
                    <span className="status-dot" aria-hidden="true" /> IT-SCHÜLER · NÄHE WIEN, ÖSTERREICH
                  </span>
                  <h1>Michael Bayr</h1>
                </div>
              </div>
              <p className="profile-role">
                IT-Schüler · Fokus auf moderne Webentwicklung, IT-Sicherheit &amp; datensparsame Web-Apps
              </p>
              <div className="profile-tag-row" aria-label="Themenbereiche">
                <span>TypeScript &amp; React</span>
                <span>Web Security</span>
                <span>Supabase &amp; OAuth</span>
              </div>
              <div className="profile-hero-actions">
                <a className="account-button cert-cta-link" href="./contact.html">
                  Kontakt aufnehmen
                </a>
                <a className="quiz-modal-secondary cert-cta-link" href="./about.html">
                  Über mich
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="profile-sections" id="profil" aria-label="Profil und Projekte">
        <div className="profile-grid">
          {profileHighlights.map((item) => (
            <article className="profile-info-card" data-reveal key={item.title}>
              <span className="section-label">{item.kicker}</span>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
              <div className="profile-tag-row">
                {item.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="home-quiz-callout" data-reveal>
        <div className="home-quiz-callout-copy">
          <span className="section-label">BAYRS QUIZ &amp; ZERTIFIKAT</span>
          <h2>
            Falls du mein erstelltes Quiz spielen und dir ein{" "}
            <span>BAYRS-Zertifikat</span> holen möchtest:
          </h2>
          <p>
            600 lokale Fragen aus Geografie, Kultur, Wissenschaft und IT — wähle zwischen Bronze
            (25 Fragen), Silber (50 Fragen) oder Gold (100 Fragen) mit fairen Leben und 3 Jokern.
          </p>
          <div className="home-quiz-tiers">
            <span>🥉 Bronze · 25 Fragen · 3 Leben</span>
            <span>🥈 Silber · 50 Fragen · 5 Leben</span>
            <span>🥇 Gold · 100 Fragen · 8 Leben</span>
          </div>
          <div className="quiz-teaser-actions">
            <a href="./quiz.html" className="account-button cert-cta-link">
              Hier geht’s zum Quiz <span aria-hidden="true">↗</span>
            </a>
            <a href="./zertifikat.html" className="copy-email-btn">
              Muster-Zertifikat ansehen
            </a>
          </div>
        </div>
      </section>

      <section className="contact-section" data-reveal>
        <div className="contact-section-copy">
          <span className="section-label">KONTAKT</span>
          <h2>Direkt <span>Hallo</span> sagen.</h2>
          <a href="./contact.html" className="contact-link">
            Zur Kontaktseite <span aria-hidden="true">↗</span>
          </a>
        </div>
        <figure className="brand-logo-frame">
          <img src={bayrsLogo} alt="BAYRS-Logo mit stilisiertem B und Schriftzug" />
        </figure>
      </section>
    </>
  );
}

function AboutPage() {
  const aboutCards = [
    {
      kicker: "AUSBILDUNG & FOKUS",
      title: "IT-Ausbildung & Web-Praxis",
      text: "In meiner IT-Ausbildung und in eigenen Projekten beschäftige ich mich vor allem mit moderner Webentwicklung, TypeScript, React und sauber strukturierten Schnittstellen.",
      tags: ["TypeScript", "React", "Vite", "Clean Code"],
    },
    {
      kicker: "SICHERHEIT & DATENSCHUTZ",
      title: "Security by Design",
      text: "Mich interessiert, wie Web-Apps ohne unnötige Daten auskommen: strenge CSP-Regeln, OAuth mit PKCE, kryptografisch signierte Zertifikate und keine Tracking-Skripte.",
      tags: ["OAuth + PKCE", "CSP", "ECDSA P-256", "Datensparsam"],
    },
    {
      kicker: "PROJEKT BAYRS.EU",
      title: "Vom Portfolio zum Quiz",
      text: "bayrs.eu ist mein persönlicher Platz zum Ausprobieren — vom LinkedIn-artigen Profil bis zum 600-Fragen-Quiz mit Bronze-, Silber- und Gold-Zertifikaten.",
      tags: ["600 Fragen", "3 Stufen", "0 € Betrieb"],
    },
    {
      kicker: "ABSEITS VOM BILDSCHIRM",
      title: "Draußen unterwegs",
      text: "Den Ausgleich zum Code finde ich draußen in der Natur rund um Wien und Niederösterreich — beim Wandern, Unterwegssein und Entdecken neuer Ecken.",
      tags: ["Wien & NÖ", "Draußen", "Ausgleich"],
    },
  ];

  return (
    <div className="inner-page">
      <section className="about-page page-hero" data-reveal>
        <div className="about-copy">
          <span className="section-label">ÜBER MICH · NÄHE WIEN, ÖSTERREICH</span>
          <h1>
            Michael Bayr<span className="highlight">.</span>
          </h1>
          <p>
            Ich bin Michael, IT-Schüler aus Stockerau bei Wien. Auf bayrs.eu verbinde ich mein
            persönliches Profil mit konkreten Projekten rund um Webentwicklung, IT-Sicherheit und
            einem eigenen Wissensquiz.
          </p>
          <div className="about-hero-actions">
            <a className="account-button cert-cta-link" href="./quiz.html">
              Zum Quiz &amp; Zertifikat ↗
            </a>
            <a className="quiz-modal-secondary cert-cta-link" href="./contact.html">
              Kontakt aufnehmen
            </a>
          </div>
        </div>
        <figure className="hero-portrait">
          <img src={michaelPortrait} alt="Michael Bayr am Wasser vor einer Felskulisse" />
          <figcaption>MICHAEL BAYR <span>·</span> NÄHE WIEN, ÖSTERREICH</figcaption>
          <span className="portrait-mark" aria-hidden="true">MB.</span>
        </figure>
      </section>
      <section className="about-cards-section" aria-label="Mehr über Michael Bayr">
        <div className="profile-grid">
          {aboutCards.map((card) => (
            <article className="profile-info-card" data-reveal key={card.title}>
              <span className="section-label">{card.kicker}</span>
              <h2>{card.title}</h2>
              <p>{card.text}</p>
              <div className="profile-tag-row">
                {card.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function ContactPage() {
  const [copiedEmail, setCopiedEmail] = useState(false);

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText("bayrs.eu@gmail.com");
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      window.location.href = "mailto:bayrs.eu@gmail.com";
    }
  }

  return (
    <div className="inner-page">
      <section className="contact-page page-hero" data-reveal>
        <div className="contact-page-copy">
          <span className="section-label">KONTAKT / NÄHE WIEN, ÖSTERREICH</span>
          <h1>Lass uns<br /><span className="highlight">reden.</span></h1>
          <p>Fragen, Ideen oder einfach Hallo sagen? Ich freue mich auf deine Nachricht.</p>
          <div className="contact-action-row">
            <a href="mailto:bayrs.eu@gmail.com" className="contact-link">
              bayrs.eu@gmail.com <span aria-hidden="true">↗</span>
            </a>
            <button
              className="copy-email-btn"
              onClick={() => void handleCopyEmail()}
              type="button"
            >
              {copiedEmail ? "Kopiert ✓" : "Adresse kopieren"}
            </button>
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {copiedEmail ? "E-Mail-Adresse bayrs.eu@gmail.com in die Zwischenablage kopiert." : ""}
          </span>
        </div>
        <div className="contact-orb" aria-hidden="true">B.</div>
      </section>
    </div>
  );
}

function ImprintPage() {
  return (
    <div className="inner-page">
      <section className="legal-page">
        <span className="section-label">INFORMATIONEN</span>
        <h1>Impressum</h1>
        <div className="legal-copy">
          <h2>Offenlegung gemäß § 25 Mediengesetz</h2>
          <p><strong>Medieninhaber:</strong> Michael Bayr</p>
          <p><strong>Wohnort:</strong> Stockerau, Österreich</p>
          <p><strong>Grundlegende Richtung:</strong> Persönliches Portfolio und Darstellung des Medieninhabers.</p>
          <p>Diese Website dient der persönlichen Präsentation. Es werden keine entgeltlichen Leistungen angeboten.</p>
          <p><strong>Kontakt:</strong> <a href="mailto:bayrs.eu@gmail.com">bayrs.eu@gmail.com</a></p>
        </div>
      </section>
    </div>
  );
}

function TermsPage() {
  return (
    <div className="inner-page">
      <section className="legal-page">
        <span className="section-label">INFORMATIONEN</span>
        <h1>Nutzungsbedingungen</h1>
        <div className="legal-copy">
          <p><strong>Stand:</strong> 13. Dezember 2026</p>

          <h2>Geltungsbereich und aktueller Umfang</h2>
          <p>
            Diese Bedingungen gelten für die Nutzung von bayrs.eu und der dort
            angebotenen Konto-Anmeldung. Die Website ist ein persönliches Portfolio.
            Es werden derzeit keine kostenpflichtigen Leistungen angeboten. Die
            Konto-Seite ermöglicht eine Anmeldung über Google und – sofern ausdrücklich
            freigeschaltet – GitHub. Der geplante Tracker ist noch nicht verfügbar.
          </p>

          <h2>Konto und Anmeldung</h2>
          <p>
            Für die Anmeldung wird ein Konto beim ausgewählten Anbieter benötigt. Das
            Passwort dieses Anbieters wird nicht an BAYRS übermittelt. Supabase Auth
            verarbeitet die für die Anmeldung erforderlichen Konto- und Sitzungsdaten;
            Einzelheiten stehen in der{" "}
            <a href="./datenschutz.html">Datenschutzerklärung</a>. Die Nutzung des
            Google- oder GitHub-Kontos unterliegt zusätzlich den Bedingungen des
            jeweiligen Anbieters.
          </p>
          <p>
            Nutzerinnen und Nutzer müssen ihre Zugangsdaten und angemeldeten Geräte
            schützen und dürfen die Website nicht missbräuchlich nutzen, insbesondere
            keine Schutzmaßnahmen umgehen, andere Personen beeinträchtigen oder
            rechtswidrige Inhalte übermitteln.
          </p>

          <h2>Keine Tracker- oder Gesundheitsfunktion</h2>
          <p>
            Der geplante Tracker ist nicht freigeschaltet. Über diese Website können
            derzeit keine Tracker-Einträge oder Gesundheitsdaten gespeichert werden.
            Bitte übermittle solche Daten nicht über die Konto-Seite oder per E-Mail.
            Die Website bietet keine medizinische Beratung oder Behandlung.
          </p>
          <p>
            Nach der Anmeldung steht unter <code>quiz.html</code> ein Allgemeinwissen-Quiz
            mit den Zertifikat-Stufen Bronze (25 Fragen), Silber (50 Fragen) und Gold
            (100 Fragen), Leben, drei Jokern und kurzen Antworterklärungen zur Verfügung.
            Antworten, Erklärungen, Leben, Joker und Punktestand einer laufenden Runde
            werden nur lokal in deinem Browser verarbeitet und bis zum Abschluss bzw. Abbruch
            (maximal 24 Stunden) lokal im Browser zwischengespeichert, damit dein Fortschritt
            beim Neuladen erhalten bleibt. Wer eine Zertifikat-Stufe erfolgreich
            besteht, erhält ein privates Zertifikat (Zertifikat-ID, Stufe,
            Ausstellungsdatum, einmalig festlegbarer Anzeigename sowie – sofern
            aktiviert – eine digitale ECDSA-Signatur), das ausschließlich im eigenen
            Konto-Profil gespeichert wird, damit es jederzeit wieder geöffnet, geteilt oder
            einzeln gelöscht werden kann. Es gibt keine öffentliche Teilnehmerliste;
            geteilte Links ohne gültige kryptografische Signatur gelten nur als
            ungeprüfte Vorschau.
          </p>

          <h2>Verfügbarkeit und Änderungen</h2>
          <p>
            Die Website wird im derzeitigen Umfang bereitgestellt und kann geändert,
            vorübergehend eingeschränkt oder eingestellt werden, etwa für Wartung oder
            aus Sicherheitsgründen. Eine jederzeitige Verfügbarkeit wird nicht
            zugesichert. Zwingende gesetzliche Ansprüche und Haftungsregeln bleiben
            unberührt; diese Bedingungen schließen keine Haftung aus, soweit ein
            Ausschluss gesetzlich unzulässig wäre.
          </p>

          <h2>Konto löschen</h2>
          <p>
            Angemeldete Nutzer können ihr BAYRS-Konto über die Schaltfläche „BAYRS-Konto
            und BAYRS-Daten löschen“ auf der Konto-Seite endgültig löschen. Dabei wird
            nur der BAYRS-Auth-Datensatz gelöscht und die Freigabe widerrufen, die
            jeder verknüpfte Google- oder GitHub-Anbieter BAYRS erteilt hat. Das Google- oder
            GitHub-Konto, dessen Einstellungen und andere dort gespeicherte Daten werden
            nicht verändert. Bestehende BAYRS-Sitzungen werden beendet; bereits ausgegebene
            Zugriffstoken können bis zu ihrem konfigurierten Ablauf noch gültig sein.
            Die Aktion kann nicht rückgängig gemacht werden.
            Anbieter können Sicherungen oder Sicherheitsprotokolle nach ihren eigenen
            Aufbewahrungsregeln befristet weiterführen. Details stehen in der{" "}
            <a href="./datenschutz.html">Datenschutzerklärung</a>.
          </p>

          <h2>Kontakt</h2>
          <p>
            Michael Bayr, Stockerau, Österreich<br />
            <a href="mailto:bayrs.eu@gmail.com">bayrs.eu@gmail.com</a>
          </p>
          <p>
            Diese Nutzungsbedingungen beschreiben nur den derzeitigen Funktionsumfang.
            Sie ersetzen keine individuelle Rechtsberatung und begründen keine
            Zusicherung rechtlicher Vollständigkeit.
          </p>
        </div>
      </section>
    </div>
  );
}

function PrivacyPage() {
  return (
    <div className="inner-page">
      <section className="legal-page">
        <span className="section-label">INFORMATIONEN</span>
        <h1>Datenschutz</h1>
        <div className="legal-copy">
          <h2>Verantwortlicher</h2>
          <p>Michael Bayr, Stockerau, Österreich</p>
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
            Diese Website setzt derzeit keine Webanalyse, kein Werbetracking und keine
            eigenen Cookies ein. Es wird kein Google-Analytics- oder Google-Tag-Code
            geladen und es werden keine Analytics-Daten an Google gesendet. Deshalb gibt
            es derzeit auch keinen Analytics-Cookie-Banner. Sollten Analyse- oder
            Werbedienste später hinzukommen, werden sie nicht vor einer dafür nötigen
            Einwilligung aktiviert. Es werden keine externen Schriftarten oder
            eingebetteten Inhalte geladen; die Darstellung verwendet Systemschriften.
            Bei einer von dir gestarteten Anmeldung können Google und Supabase auf
            ihren eigenen Seiten und Domains eigene technische Speichermechanismen
            verwenden.
          </p>

          <h2>Allgemeinwissen-Quiz &amp; privates Zertifikat</h2>
          <p>
            Das Quiz auf <code>quiz.html</code> enthält lokal bereitgestellte
            Allgemeinwissen-Fragen und kurze Erklärungen aus Geografie, Kultur,
            Wissenschaft und IT. Die gewählte Stufe, Antworten, Leben, Joker,
            Fragenfortschritt und Punktestand einer laufenden Runde werden lokal im
            Browser (<code>localStorage</code>) für maximal 24 Stunden zwischengespeichert,
            damit der Fortschritt beim Neuladen erhalten bleibt, und beim Beenden oder
            Abschließen der Runde automatisch gelöscht; eine Übertragung dieser Rundendaten
            an Server findet nicht statt. Wenn du eine Zertifikat-Stufe (Bronze, Silber oder Gold)
            erfolgreich bestehst, werden Zertifikat-ID, Stufe, Ausstellungsdatum und
            dein einmalig festlegbarer Anzeigename privat in deinen eigenen
            Supabase-Auth-Metadaten (sowie lokal im Browser) gespeichert, damit
            ausschließlich du dein Zertifikat jederzeit wieder aufrufen kannst. Es
            existiert keine öffentliche Teilnehmer- oder Ehrentafel-Datenbank. Nach
            endgültiger Namensfestlegung kann eine Supabase Edge Function
            (<code>sign-certificate</code>) die Zertifikatsangaben asymmetrisch
            (ECDSA P-256) signieren; beim Öffnen eines geteilten Links prüft{" "}
            <code>zertifikat.html</code> diese Signatur lokal über die Web Crypto API
            des Browsers gegen den öffentlichen Schlüssel. Links ohne gültige Signatur
            werden ausdrücklich als nicht verifizierte Vorschau gekennzeichnet. Du kannst
            das gespeicherte Zertifikat jederzeit einzeln im Zertifikatsdialog löschen;
            beim Löschen deines BAYRS-Kontos wird es ebenfalls entfernt.
          </p>
          <p>
            Die optionalen LinkedIn-Buttons und „Link kopieren“ sind reine
            clientseitige Links ohne LinkedIn-SDK oder Tracking-Skripte. Erst wenn du
            aktiv auf einen LinkedIn-Button klickst, werden die von dir gewählten
            Zertifikatsangaben per URL an LinkedIn übermittelt; dort gelten die
            Datenschutzbestimmungen von LinkedIn. Die Seite <code>zertifikat.html</code>{" "}
            stellt freiwillig geteilte Link-Parameter ausschließlich lokal im Browser dar
            und setzt <code>noindex, nofollow</code> sowie <code>no-referrer</code>.
          </p>

          <h2>Google- und GitHub-Anmeldung</h2>
          <p>
            Die Konto-Seite ist auf Anmeldung über Google und/oder GitHub ausgelegt.
            Die jeweilige Methode ist erst verfügbar, wenn sie in Supabase eingerichtet
            und für den Website-Build aktiviert wurde. Ohne Supabase-Projektkonfiguration
            werden über die Konto-Seite keine Login-Daten übertragen. Bei erfolgreicher
            OAuth-Anmeldung verarbeitet Supabase Auth eine stabile Anbieterkennung,
            Sitzungsdaten und – abhängig von Anbieter und Freigabe – E-Mail-Adresse und
            Profilangaben.
          </p>
          <p>
            Für Google wird nur der Login-Bereich mit den Scopes <code>openid</code>,{" "}
            <code>email</code> und <code>profile</code> angefordert. BAYRS fordert
            damit keinen Zugriff auf Gmail, Drive, Kalender oder andere Google APIs an
            und verwendet keine Google-Login-Daten für Werbung oder Analytics. Das
            Anbieter-Passwort wird nicht an BAYRS übermittelt. Google verarbeitet die
            Anmeldung selbst; nach der Freigabe übermittelt der OAuth-Ablauf die für
            Authentifizierung und Konto notwendige Kennung und freigegebenen Angaben an
            Supabase Auth. Die Anmeldung ist nicht anonym: Projektverantwortliche können
            je nach Supabase-Zugriffsrechten Konto-ID, Anbieterkennung, E-Mail-Adresse,
            Profilangaben und Auth-Metadaten sehen.
          </p>
          <p>
            Die Anmeldung verwendet den Authorization-Code-Flow mit PKCE. Der einmalige,
            kurzlebige Rückgabe-Code erscheint beim Rücksprung vorübergehend in der
            Konto-URL. Dadurch erhält der Hosting-Anbieter beim Aufruf der Rücksprung-
            Seite auch eine Anfrage mit diesem Code; ob und wie solche Anfragen in
            Hosting-Protokollen gespeichert werden, richtet sich nach den Regeln des
            Hosting-Anbieters. Der Code ist kurzlebig und einmalig verwendbar. Die
            Konto-Seite setzt eine Referrer-Richtlinie, damit er nicht zusätzlich als
            Referrer an weitere Ressourcen weitergegeben wird. Der Code allein reicht
            ohne den im selben Browser gespeicherten PKCE-Prüfwert nicht zum Abschluss
            der Anmeldung. Der Supabase-JavaScript-Client speichert die angemeldete
            Sitzung im Browser-Speicher, damit sie Seitenneuladungen übersteht. Das ist
            keine HttpOnly-Cookie-Sitzung: Browser-Skripte derselben Website können auf
            diesen Speicher zugreifen. Auf gemeinsam genutzten Geräten solltest du dich
            abmelden und den Browserzugriff schützen.
          </p>
          <p>
            Die Gültigkeitsdauer einer Sitzung richtet sich nach den Supabase-Auth-
            Einstellungen. Supabase-Sitzungen laufen standardmäßig nicht automatisch
            nach kurzer Zeit ab; sie enden etwa durch Abmeldung oder Widerruf. Um eine
            weitere Anmeldung zu verhindern, kannst du BAYRS in den{" "}
            <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">
              Verbindungen deines Google-Kontos
            </a>{" "}
            oder den autorisierten Anwendungen deines GitHub-Kontos entfernen. Eine
            reine Widerrufung beim Anbieter löscht nicht automatisch das BAYRS-Konto.
            Die Kontolöschung über die Konto-Seite widerruft zusätzlich alle Freigaben
            der verknüpften Google- und GitHub-Anbieter und beendet alle BAYRS-
            Aktualisierungssitzungen. Bereits ausgegebene Zugriffstoken können bis zu
            ihrem konfigurierten Ablauf noch gültig sein.
          </p>
          <p>
            Supabase Auth verarbeitet die Kontodaten zur Bereitstellung der angeforderten
            Anmeldung und des Kontos. Authentifizierungs- und Sicherheitsdaten können
            außerdem zur Absicherung und zum Betrieb des Dienstes verarbeitet werden.
            Kontodaten bleiben grundsätzlich bestehen, solange das Konto besteht; bei
            einer Löschung können Sicherungen oder Sicherheitsprotokolle gemäß den
            Aufbewahrungsregeln des Anbieters noch befristet weiterbestehen. Die konkrete
            Frist hängt von den aktuellen Supabase-Einstellungen und Vertragsbedingungen
            ab. Supabase stellt Informationen zu{" "}
            <a href="https://supabase.com/legal/customer-resources/data-processing-addendum" target="_blank" rel="noreferrer">
              Auftragsverarbeitung und Übermittlungen
            </a>{" "}
            bereit.
          </p>
          <p>
            Die Rechtsgrundlage für die von dir gestartete Konto- und Anmeldefunktion
            ist – soweit die Verarbeitung zur Bereitstellung der angeforderten Funktion
            erforderlich ist – Art. 6 Abs. 1 lit. b DSGVO. Sicherheitsmaßnahmen und
            Missbrauchsabwehr können auf Art. 6 Abs. 1 lit. f DSGVO beruhen. Ob eine
            konkrete Verarbeitung davon gedeckt ist, hängt von der tatsächlich
            verfügbaren Kontofunktion und ihrer Ausgestaltung ab.
          </p>
          <p>
            Das Frontend bietet derzeit keine E-Mail-/Passwort-Formulare. Bei der
            letzten Prüfung war der E-Mail-/Passwort-Provider im Supabase-Backend
            deaktiviert. Sollte er künftig reaktiviert werden, könnte Supabase über
            diesen Auth-Endpunkt entsprechende Anmeldedaten verarbeiten; die
            Datenschutzhinweise wären dann entsprechend zu aktualisieren. Die
            hinterlegte Gmail-SMTP-Verbindung war bei der letzten Prüfung nicht
            funktionsfähig und ist für OAuth nicht erforderlich.
          </p>
          <p>
            Google und GitHub verarbeiten Anmeldedaten nach ihren eigenen
            Datenschutzbestimmungen. Google-Login nutzt nur die nötigen Anmeldedaten,
            keine zusätzlichen Google-Daten-APIs. Weitere Informationen stehen in
            Googles{" "}
            <a href="https://policies.google.com/privacy?hl=de" target="_blank" rel="noreferrer">
              Datenschutzerklärung
            </a>{" "}
            und der{" "}
            <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">
              Google API Services User Data Policy
            </a>{" "}
            sowie in GitHubs{" "}
            <a href="https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement" target="_blank" rel="noreferrer">
              Datenschutzerklärung
            </a>
            . Je nach Anbieter, Unterauftragnehmern und Support kann eine Verarbeitung
            außerhalb des EWR stattfinden. Der für Supabase gewählte Serverstandort
            Frankfurt allein belegt nicht, dass alle Verarbeitungsschritte ausschließlich
            im EWR erfolgen. Maßgeblich sind die aktuellen Anbieterunterlagen und die
            konkrete Vertrags- und Kontokonfiguration.
          </p>

          <h2>Weitere Funktionen und Sicherheitsgrenzen</h2>
          <p>
            Zur technischen Härtung setzt diese Website unter anderem eine strenge
            Content-Security-Policy (CSP), Referrer-Richtlinien, OAuth mit PKCE und
            – sofern konfiguriert – asymmetrisch signierte Zertifikate ein. Dennoch
            lässt sich bei keiner Webanwendung absolute Fehlerfreiheit oder
            Unangreifbarkeit zusichern. Der Tracker ist noch nicht eingerichtet und
            speichert derzeit keine Gesundheitsdaten. Clientseitige Verschlüsselung
            und Datenbank-Zugriffsregeln für Tracker-Inhalte sind noch nicht
            implementiert. Deshalb werden keine verschlüsselten oder anonymen
            Tracker-Daten behauptet und es dürfen derzeit keine solchen Daten
            eingegeben oder verarbeitet werden.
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
            auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung,
            Datenübertragbarkeit und Widerspruch, soweit die gesetzlichen Voraussetzungen
            erfüllt sind. Soweit eine Verarbeitung auf Einwilligung beruht, kannst du
            diese jederzeit mit Wirkung für die Zukunft widerrufen.
          </p>
          <p>
            Wenn du Fragen oder Bedenken zum Umgang mit deinen Daten hast, kannst du
            dich gern zuerst direkt an mich unter{" "}
            <a href="mailto:bayrs.eu@gmail.com">bayrs.eu@gmail.com</a> wenden. Ich
            bemühe mich, dein Anliegen rasch zu prüfen und direkt zu klären. Du bist
            dazu nicht verpflichtet: Dein Recht, dich bei einer Aufsichtsbehörde zu
            beschweren, bleibt davon unberührt. In Österreich ist das die{" "}
            <a href="https://www.dsb.gv.at/" target="_blank" rel="noreferrer">
              Datenschutzbehörde
            </a>.
          </p>
          <p>
            Dein BAYRS-Konto kannst du direkt auf der Konto-Seite über „BAYRS-Konto
            und BAYRS-Daten löschen“ löschen. Die Funktion widerruft ausschließlich die
            OAuth-Freigaben, die verknüpfte Google- und GitHub-Anbieter BAYRS erteilt haben, und
            löscht den BAYRS-Anmeldedatensatz bei Supabase. Sie löscht nicht dein Google- oder
            GitHub-Konto und ändert weder dessen Zugangsdaten noch andere dort
            gespeicherte Daten. Die Verarbeitung wird nur ausgeführt, wenn die
            Freigaben widerrufen werden konnten. Du bestätigst jeden verknüpften Anbieter
            erneut; die dafür erhaltenen Sitzungstoken werden während des Vorgangs
            vorübergehend im Session-Speicher des Browsers gehalten und anschließend
            entfernt. Sie werden an eine Supabase Edge Function übermittelt, die jede
            Identität prüft, die Freigaben widerruft und die BAYRS-
            Aktualisierungssitzungen beendet. Bereits ausgegebene Zugriffstoken können
            bis zu ihrem konfigurierten Ablauf noch gültig sein. Der Löschcode speichert und
            protokolliert diese Tokens nicht. Supabase-Backups und Sicherheitsprotokolle können nach den
            Aufbewahrungsregeln des Anbieters befristet weiterbestehen. Der Tracker ist
            nicht verfügbar und es bestehen derzeit keine BAYRS-Tracker-Einträge.
            Andere Datenschutzanfragen kannst du an{" "}
            <a href="mailto:bayrs.eu@gmail.com">bayrs.eu@gmail.com</a> richten.
          </p>
        </div>
      </section>
    </div>
  );
}

function App({ initialPage }: { initialPage?: string } = {}) {
  const page = (
    initialPage ??
    (typeof window !== "undefined" ? window.location.pathname.split("/").pop() : "index.html")
  )?.toLowerCase();
  const currentPage = page === "about.html"
    ? "about"
    : page === "quiz.html"
      ? "quiz"
    : page === "contact.html"
      ? "contact"
      : page === "konto.html"
        ? "account"
      : page === "zertifikat.html"
        ? "certificate"
      : page === "nutzungsbedingungen.html"
        ? "terms"
      : page === undefined || page === "" || page === "index.html"
        ? "home"
        : "";
  let content;

  switch (page) {
    case "about.html":
      content = <AboutPage />;
      break;
    case "quiz.html":
      content = <Suspense fallback={lazyFallback}><QuizPage /></Suspense>;
      break;
    case "contact.html":
      content = <ContactPage />;
      break;
    case "impressum.html":
      content = <ImprintPage />;
      break;
    case "nutzungsbedingungen.html":
      content = <TermsPage />;
      break;
    case "datenschutz.html":
      content = <PrivacyPage />;
      break;
    case "konto.html":
      content = <Suspense fallback={lazyFallback}><AuthPage /></Suspense>;
      break;
    case "zertifikat.html":
      content = <Suspense fallback={lazyFallback}><CertificatePage /></Suspense>;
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
      { threshold: 0 },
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
