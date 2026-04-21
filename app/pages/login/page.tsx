"use client";

// ─── Login Page ───────────────────────────────────────────────────────────────
// After a successful login, checks if the pantry is stale (≥ 7 days).
//   - stale  → shows WeeklyUpdateModal before redirecting anywhere
//   - fresh  → redirects straight to /pages/search

import { useState } from "react";
import Link          from "next/link";
import { useRouter } from "next/navigation";
import AuthGuard          from "@/app/components/AuthGuard";
import FormError          from "@/app/components/FormError";
import Header             from "@/app/components/Header";
import WeeklyUpdateModal  from "@/app/components/WeeklyUpdateModal";
import { authController } from "@/app/controllers/authController";
import { userController } from "@/app/controllers/userController";
import { userRepository } from "@/app/repositories/userRepository";

export default function LoginPage() {
  const router = useRouter();

  const [email,     setEmail]     = useState("");
  const [password,  setPassword]  = useState("");
  const [error,     setError]     = useState<string | null>(null);
  const [loading,   setLoading]   = useState(false);

  // Weekly modal state (shown after login if pantry is stale)
  const [showWeekly,      setShowWeekly]      = useState(false);
  const [pantryUpdatedAt, setPantryUpdatedAt] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await authController.login(email, password);

    if (!result.ok) {
      setError(result.message);
      setLoading(false);
      return;
    }

    // ── Login succeeded — check pantry staleness ───────────────────────────
    const user = await authController.getCurrentUser();
    if (user) {
      const [stale, doc] = await Promise.all([
        userController.isPantryStale(user.$id),
        userRepository.getByUserId(user.$id),
      ]);

      if (stale) {
        // Show the weekly modal here; user chooses what to do next
        setPantryUpdatedAt(doc?.pantryUpdatedAt ?? null);
        setShowWeekly(true);
        setLoading(false);
        return; // don't redirect yet — wait for user decision
      }
    }

    // Fresh pantry — go straight to search
    router.push("/pages/search");
    router.refresh();
  }

  function handleWeeklyUpdate() {
    setShowWeekly(false);
    router.push("/pages/onboarding");
    router.refresh();
  }

  function handleWeeklyDismiss() {
    setShowWeekly(false);
    router.push("/pages/search");
    router.refresh();
  }

  return (
    <AuthGuard>
      <Header />

      <div className="auth-page">
        <aside className="auth-panel-visual">
          <div className="auth-visual-emoji">🍳</div>
          <h2 className="auth-visual-title">Bienvenido de vuelta</h2>
          <p className="auth-visual-sub">
            Tus recetas favoritas y tu despensa virtual te esperan.
          </p>
        </aside>

        <div className="auth-panel-form">
          <div className="auth-form-box">
            <h1 className="auth-form-title">Iniciar sesión</h1>
            <p className="auth-form-sub">Ingresa tus datos para continuar</p>

            <FormError message={error} />

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="email" className="form-label">Correo electrónico</label>
                <input
                  id="email"
                  type="email"
                  className={`form-input${error ? " error" : ""}`}
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="password" className="form-label">Contraseña</label>
                <input
                  id="password"
                  type="password"
                  className={`form-input${error ? " error" : ""}`}
                  placeholder="Tu contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>

              <button type="submit" className="form-btn" disabled={loading}>
                {loading ? (
                  <><span className="spinner" /> Entrando…</>
                ) : (
                  "Entrar a mi cuenta"
                )}
              </button>
            </form>

            <p className="auth-switch">
              ¿No tienes cuenta?{" "}
              <Link href="/pages/register">Regístrate gratis</Link>
            </p>
          </div>
        </div>
      </div>

      {/* Weekly modal rendered on top of the login page before redirecting */}
      {showWeekly && (
        <WeeklyUpdateModal
          lastUpdated={pantryUpdatedAt}
          onDismiss={handleWeeklyDismiss}
          onUpdate={handleWeeklyUpdate}
        />
      )}
    </AuthGuard>
  );
}
