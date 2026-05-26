"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { authController } from "@/app/controllers/authController";

type AuthState = "loading" | "guest" | "user";

export default function Header() {
  const router   = useRouter();
  const pathname = usePathname();
  const [authState, setAuthState] = useState<AuthState>("loading");
  const [firstName, setFirstName] = useState("");

  useEffect(() => {
    let cancelled = false;
    authController.getCurrentUser().then((user) => {
      if (cancelled) return;
      if (user) { setFirstName(user.name.split(" ")[0]); setAuthState("user"); }
      else        setAuthState("guest");
    });
    return () => { cancelled = true; };
  }, [pathname]);

  async function handleLogout() {
    await authController.logout();
    setAuthState("guest"); setFirstName("");
    router.push("/"); router.refresh();
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="logo-link">
          <span className="logo-icon">🥘</span>
          <span className="logo-text">FridgeFinder</span>
        </Link>
        <p className="tagline">Dinos qué tienes. Nosotros resolvemos la cena.</p>
      </div>

      <nav className="header-nav">
        {authState === "loading" && (
          <div className="header-nav-skeleton" aria-hidden="true">
            <span className="skeleton-pill" />
            <span className="skeleton-pill skeleton-pill--wide" />
          </div>
        )}
        {authState === "guest" && (
          <>
            <Link href="/pages/login"    className="nav-btn-ghost">Iniciar sesión</Link>
            <Link href="/pages/register" className="nav-btn-solid">Registrarse</Link>
          </>
        )}
        {authState === "user" && (
          <>
            <Link href="/pages/search"             className="nav-link">Buscar</Link>
            <Link href="/pages/favorites"          className="nav-link">Favoritas</Link>
            <Link href="/pages/meal-plan"          className="nav-link">Horario</Link>
            <Link href="/pages/community-recipes"  className="nav-link">Comunidad</Link>
            <Link href="/pages/my-recipes"         className="nav-link">Mis recetas</Link>
            <Link href="/pages/profile"            className="nav-btn-ghost">{firstName}</Link>
            <button onClick={handleLogout} className="nav-btn-ghost" type="button">Salir</button>
          </>
        )}
      </nav>
    </header>
  );
}
