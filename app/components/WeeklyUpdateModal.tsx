"use client";

// ─── WeeklyUpdateModal ────────────────────────────────────────────────────────
// Shown when the user's pantry hasn't been updated in 7+ days.
//
// Props:
//   onDismiss  — called when the user clicks "Más tarde" or the backdrop
//   onUpdate   — optional override for the "Actualizar" action
//                (if omitted, the modal navigates to /pages/onboarding itself)

import { useRouter } from "next/navigation";

interface WeeklyUpdateModalProps {
  lastUpdated: string | null;
  onDismiss:   () => void;
  onUpdate?:   () => void; // optional — caller handles navigation
}

export default function WeeklyUpdateModal({
  lastUpdated,
  onDismiss,
  onUpdate,
}: WeeklyUpdateModalProps) {
  const router = useRouter();

  function handleUpdate() {
    onDismiss();
    if (onUpdate) {
      onUpdate();
    } else {
      router.push("/pages/onboarding");
    }
  }

  function formatLastUpdated(): string {
    if (!lastUpdated) return "hace mucho tiempo";
    const days = Math.floor(
      (Date.now() - new Date(lastUpdated).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (days === 0) return "hoy";
    if (days === 1) return "hace 1 día";
    return `hace ${days} días`;
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="weekly-modal-title"
      onClick={(e) => { if (e.target === e.currentTarget) onDismiss(); }}
    >
      <div className="weekly-modal">
        <div className="weekly-modal-icon">🛒</div>

        <h2 className="weekly-modal-title" id="weekly-modal-title">
          ¿Qué hay en tu nevera esta semana?
        </h2>

        <p className="weekly-modal-body">
          Tu despensa fue actualizada <strong>{formatLastUpdated()}</strong>.
          Actualízala para recibir recomendaciones precisas con lo que
          tienes disponible ahora.
        </p>

        <div className="weekly-modal-actions">
          <button
            className="form-btn"
            onClick={handleUpdate}
            type="button"
            autoFocus
          >
            Actualizar ingredientes →
          </button>

          <button
            className="weekly-modal-dismiss"
            onClick={onDismiss}
            type="button"
          >
            Más tarde
          </button>
        </div>
      </div>
    </div>
  );
}
