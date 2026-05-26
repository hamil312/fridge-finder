"use client";

// ─── AvatarUploader ───────────────────────────────────────────────────────────
// Displays the current avatar (or a placeholder), and lets the user click it
// to open a file picker. Shows a preview before uploading.

import { useRef, useState } from "react";

interface AvatarUploaderProps {
  currentUrl:  string | null;
  name:        string;            // for the fallback initials
  uploading:   boolean;
  onFileSelected: (file: File) => void;
}

export default function AvatarUploader({
  currentUrl,
  name,
  uploading,
  onFileSelected,
}: AvatarUploaderProps) {
  const inputRef    = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Show local preview immediately
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(file);

    onFileSelected(file);
  }

  const displayUrl = preview ?? currentUrl;
  const initials   = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="avatar-wrap">
      <button
        className="avatar-btn"
        onClick={() => inputRef.current?.click()}
        type="button"
        aria-label="Cambiar foto de perfil"
        disabled={uploading}
      >
        {displayUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="avatar-img" src={displayUrl} alt={name} />
        ) : (
          <span className="avatar-initials">{initials}</span>
        )}

        {/* Hover overlay */}
        <div className="avatar-overlay" aria-hidden="true">
          {uploading ? (
            <span className="spinner" style={{ width: 20, height: 20, borderTopColor: "#fff", borderColor: "rgba(255,255,255,0.35)" }} />
          ) : (
            <span className="avatar-overlay-icon">📷</span>
          )}
        </div>
      </button>

      <p className="avatar-hint">
        {uploading ? "Subiendo…" : "Haz clic para cambiar tu foto"}
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        style={{ display: "none" }}
        onChange={handleChange}
        aria-hidden="true"
      />
    </div>
  );
}
