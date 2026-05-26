"use client";

// Lightweight inline feedback banner used inside profile sections.
// Separate from the site-wide toast so profile feedback stays contextual.

interface ProfileToastProps {
  message: string | null;
  type:    "success" | "error";
}

export default function ProfileToast({ message, type }: ProfileToastProps) {
  if (!message) return null;
  return (
    <div className={`profile-toast profile-toast--${type}`} role="alert">
      <span>{type === "success" ? "✅" : "⚠️"}</span>
      {message}
    </div>
  );
}
