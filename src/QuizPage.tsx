import { lazy, Suspense, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, supabaseConfigMissing } from "./supabase";

const QuizGame = lazy(() => import("./QuizGame"));

export default function QuizPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(!supabaseConfigMissing);
  const [isFocusPlaying, setIsFocusPlaying] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <div className="inner-page">
      <section className="account-page">
        {loading ? (
          <div className="account-notice" role="status">
            <strong>Quiz wird geladen …</strong>
            <p>Anmeldestatus wird geprüft.</p>
          </div>
        ) : session ? (
          <div className="account-member-content">
            {!isFocusPlaying && (
              <div className="account-member-bar">
                <div>
                  <span className="account-member-label">ANGEMELDET</span>
                  <p>
                    Konto: <strong>{session.user.email}</strong>
                  </p>
                </div>
                <div className="account-member-bar-right">
                  <a className="account-signout-compact" href="./konto.html">
                    Konto verwalten <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>
            )}
            <Suspense
              fallback={
                <div className="account-notice" role="status">
                  <strong>Quiz wird geladen …</strong>
                  <p>Fragen und Spielstand werden vorbereitet.</p>
                </div>
              }
            >
              <QuizGame onFocusModeChange={setIsFocusPlaying} user={session.user} />
            </Suspense>
          </div>
        ) : (
          <div className="quiz-public-shell">
            <div className="account-heading">
              <span className="section-label">BAYRS / ALLGEMEINWISSEN-QUIZ</span>
              <h1>
                Teste dein <span>Wissen.</span>
              </h1>
              <p>
                600 lokale Fragen aus Geografie, Kultur, Wissenschaft und IT — mit Leben,
                3 Jokern pro Runde und verifizierten Zertifikaten in Bronze, Silber und Gold.
              </p>
            </div>

            <div className="quiz-public-grid">
              <article className="quiz-public-tier is-bronze">
                <span className="quiz-public-badge">🥉 BRONZE</span>
                <h2>25 Fragen · Einfach</h2>
                <p>Perfekt zum Einstieg: 3 Leben, alle 3 Joker und dein eigenes Bronze-Zertifikat.</p>
              </article>
              <article className="quiz-public-tier is-silver">
                <span className="quiz-public-badge">🥈 SILBER</span>
                <h2>50 Fragen · Mittel</h2>
                <p>Für Fortgeschrittene: 5 Leben, 3 Joker und dein persönliches Silber-Zertifikat.</p>
              </article>
              <article className="quiz-public-tier is-gold">
                <span className="quiz-public-badge">🥇 GOLD</span>
                <h2>100 Fragen · Schwer</h2>
                <p>Die Meister-Challenge: 8 Leben, 3 Joker und das Gold-Zertifikat.</p>
              </article>
            </div>

            <div className="quiz-public-cta">
              <div>
                <strong>Kostenlos anmelden &amp; direkt losspielen</strong>
                <p>
                  Nach der Anmeldung über Google oder GitHub landest du automatisch wieder hier
                  im Quiz. Keine Werbung, keine Kosten.
                </p>
              </div>
              <div className="quiz-public-actions">
                <a className="account-button quiz-public-login" href="./konto.html?next=quiz">
                  Anmelden &amp; Quiz starten ↗
                </a>
                <a className="quiz-modal-secondary quiz-public-sample" href="./zertifikat.html">
                  Muster-Zertifikat ansehen
                </a>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
