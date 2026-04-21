"use client";

import { useState } from "react";
import Link         from "next/link";
import { useRouter } from "next/navigation";
import { authController } from "@/app/controllers/authController";
import AuthGuard  from "@/app/components/AuthGuard";
import FormError  from "@/app/components/FormError";
import Header     from "@/app/components/Header";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail]     = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]     = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await authController.login(email, password);

    if (result.ok) {
      router.push("/pages/search");
      router.refresh();
    } else {
      setError(result.message);
      setLoading(false);
    }
  }

  return (
    // AuthGuard redirects to /pages/search if there is already an active session.
    // It renders null while checking, so the form never flashes before the redirect.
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
                  <>
                    <span className="spinner" />
                    Entrando…
                  </>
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
    </AuthGuard>
  );
}
