"use client";

// US-13: overlay shown when a guest tries to save a favorite

import Link from "next/link";

interface LoginNudgeProps {
  onClose: () => void;
}

export default function LoginNudge({ onClose }: LoginNudgeProps) {
  return (
    <div
      className="nudge-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="nudge-box">
        <span className="nudge-icon">🔒</span>
        <h3 className="nudge-title">Inicia sesión para guardar</h3>
        <p className="nudge-sub">
          Crea una cuenta gratuita o inicia sesión para guardar tus recetas
          favoritas y acceder a ellas cuando quieras.
        </p>
        <div className="nudge-btns">
          <Link href="/pages/login" className="nudge-btn-primary" onClick={onClose}>
            Iniciar sesión
          </Link>
          <button className="nudge-btn-ghost" onClick={onClose} type="button">
            Ahora no
          </button>
        </div>
      </div>
    </div>
  );
}
