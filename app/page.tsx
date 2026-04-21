// ─── Landing Page ─────────────────────────────────────────────────────────────
// Server Component. Header is now a self-contained Client Component that
// checks the session on the browser, so we no longer pass `user` as a prop.

import Link   from "next/link";
import Header from "@/app/components/Header";

export default function LandingPage() {
  const features = [
    {
      icon: "🥦",
      title: "Busca por ingredientes",
      desc: "Escribe lo que tienes en casa separado por comas y encuentra recetas que puedas hacer ahora mismo.",
    },
    {
      icon: "📦",
      title: "Tu despensa semanal",
      desc: "Registra tus ingredientes una vez a la semana y recibe recomendaciones automáticas todos los días.",
    },
    {
      icon: "❤️",
      title: "Guarda tus favoritas",
      desc: "Marca las recetas que más te gustan y accede a ellas rápidamente desde tu perfil.",
    },
    {
      icon: "✅",
      title: "Ingredientes que ya tienes",
      desc: "Ve exactamente cuáles ingredientes de una receta ya están en tu cocina y cuáles te faltan.",
    },
    {
      icon: "🔍",
      title: "Resultados inteligentes",
      desc: "Las recetas se ordenan según cuántos de tus ingredientes coinciden, primero las más realizables.",
    },
    {
      icon: "🆓",
      title: "100% gratuito",
      desc: "Crea tu cuenta sin costo y empieza a cocinar mejor desde hoy. Sin suscripciones.",
    },
  ];

  return (
    <>
      {/* Header checks its own session — no prop needed */}
      <Header />

      {/* ── HERO ── */}
      <section className="landing-hero">
        <div className="hero-left">
          <span className="hero-eyebrow">✨ Nuevo · MVP</span>
          <h1 className="hero-title">
            Cocina con lo que<br />
            <em>tienes hoy</em>
          </h1>
          <p className="hero-sub">
            Ingresa los ingredientes de tu nevera y descubre recetas deliciosas.
            Sin ir al supermercado. Sin desperdiciar comida.
          </p>

          <div className="hero-ctas">
            <Link href="/pages/register" className="cta-primary">
              Comenzar gratis →
            </Link>
            <Link href="/pages/search" className="cta-secondary">
              Ver recetas
            </Link>
          </div>

          <div className="hero-stats">
            <div>
              <span className="hero-stat-num">360K+</span>
              <span className="hero-stat-label">Recetas</span>
            </div>
            <div>
              <span className="hero-stat-num">2 min</span>
              <span className="hero-stat-label">Para encontrar algo</span>
            </div>
            <div>
              <span className="hero-stat-num">$0</span>
              <span className="hero-stat-label">Para empezar</span>
            </div>
          </div>
        </div>

        {/* Preview card */}
        <div className="hero-right">
          <div className="hero-card-preview">
            <div style={{ position: "relative" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="preview-img"
                src="https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600&q=80"
                alt="Pollo al ajillo — receta ejemplo"
              />
              <span className="preview-match-badge">4/5 ingredientes</span>
            </div>
            <div className="preview-body">
              <div className="preview-title">Pollo al ajillo</div>
              <div className="preview-meta">⏱ 25 min &nbsp;·&nbsp; 🍽 2 porciones</div>
              <div className="preview-bar-wrap">
                <div className="preview-bar" />
              </div>
              <div className="preview-btn">Ver receta →</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="features-section">
        <p className="section-label">¿Por qué FridgeFinder?</p>
        <h2 className="section-title">Todo lo que necesitas para cocinar bien</h2>
        <p className="section-sub">
          Diseñado para que aproveches lo que ya tienes en casa, reduzcas el
          desperdicio y descubras nuevas recetas cada semana.
        </p>

        <div className="features-grid">
          {features.map((f) => (
            <div key={f.title} className="feature-card">
              <span className="feature-icon">{f.icon}</span>
              <h3 className="feature-title">{f.title}</h3>
              <p className="feature-desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── BOTTOM CTA ── */}
      <section className="cta-section">
        <h2 className="cta-title">¿Qué hay en tu nevera hoy?</h2>
        <p className="cta-sub">
          Únete gratis y empieza a descubrir recetas perfectas para lo que
          tienes en casa. Sin tarjeta de crédito.
        </p>
        <Link href="/pages/register" className="cta-btn-white">
          Crear cuenta gratis →
        </Link>
      </section>

      <footer className="site-footer">
        <p>FridgeFinder © {new Date().getFullYear()} — Cocina con lo que tienes.</p>
      </footer>
    </>
  );
}
