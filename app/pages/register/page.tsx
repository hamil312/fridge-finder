"use client";

import { useState } from "react";
import Link          from "next/link";
import { useRouter } from "next/navigation";
import { authController } from "@/app/controllers/authController";
import AuthGuard  from "@/app/components/AuthGuard";
import FormError  from "@/app/components/FormError";
import Header     from "@/app/components/Header";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState<string | null>(null);
  const [loading, setLoading]   = useState(false);

  const pwStrength =
    password.length === 0 ? null
    : password.length < 8  ? "weak"
    : password.length < 12 ? "fair"
    : "strong";

  const strengthLabel: Record<string, string> = {
    weak:   "Muy corta (mínimo 8 caracteres)",
    fair:   "Aceptable",
    strong: "Segura ✓",
  };
  const strengthColor: Record<string, string> = {
    weak:   "#c0392b",
    fair:   "#e67e22",
    strong: "#27ae60",
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await authController.register(name, email, password);

    if (result.ok) {
      router.push("/pages/onboarding");
      router.refresh();
    } else {
      setError(result.message);
      setLoading(false);
    }
  }

  return (
    // AuthGuard redirects to /pages/search if there is already an active session.
    <AuthGuard>
      <Header />

      <div className="auth-page">
        <aside className="auth-panel-visual">
          <div className="auth-visual-emoji">🥗</div>
          <h2 className="auth-visual-title">Empieza a cocinar mejor</h2>
          <p className="auth-visual-sub">
            Crea tu cuenta y descubre recetas perfectas para lo que tienes en
            casa. Es gratis, siempre.
          </p>
        </aside>

        <div className="auth-panel-form">
          <div className="auth-form-box">
            <h1 className="auth-form-title">Crear cuenta</h1>
            <p className="auth-form-sub">Es gratis, siempre</p>

            <FormError message={error} />

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="name" className="form-label">Nombre</label>
                <input
                  id="name"
                  type="text"
                  className="form-input"
                  placeholder="Tu nombre"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="email" className="form-label">Correo electrónico</label>
                <input
                  id="email"
                  type="email"
                  className="form-input"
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
                  className="form-input"
                  placeholder="Mínimo 8 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                {pwStrength && (
                  <div style={{ marginTop: "0.45rem" }}>
                    <div style={{ height: 4, borderRadius: 99, background: "#e8ddd2", overflow: "hidden", marginBottom: "0.3rem" }}>
                      <div style={{
                        height: "100%", borderRadius: 99,
                        background: strengthColor[pwStrength],
                        width: pwStrength === "weak" ? "33%" : pwStrength === "fair" ? "66%" : "100%",
                        transition: "width 0.3s ease",
                      }} />
                    </div>
                    <p style={{ fontSize: "0.78rem", color: strengthColor[pwStrength], fontWeight: 700 }}>
                      {strengthLabel[pwStrength]}
                    </p>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="form-btn"
                disabled={loading || pwStrength === "weak"}
              >
                {loading ? (
                  <><span className="spinner" /> Creando cuenta…</>
                ) : (
                  "Crear mi cuenta →"
                )}
              </button>
            </form>

            <p className="auth-switch">
              ¿Ya tienes cuenta?{" "}
              <Link href="/pages/login">Iniciar sesión</Link>
            </p>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
