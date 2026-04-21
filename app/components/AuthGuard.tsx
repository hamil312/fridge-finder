"use client";

// ─── AuthGuard ────────────────────────────────────────────────────────────────
// Wraps pages that should only be visible to GUESTS (login, register).
// If a session is active → redirects to /pages/search immediately.
// Shows nothing (null) while the check is in progress — the page's own
// loading skeleton is responsible for what the user sees during that time.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authController } from "@/app/controllers/authController";

interface AuthGuardProps {
  children: React.ReactNode;
}

export default function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    authController.getCurrentUser().then((user) => {
      if (user) {
        // Already logged in — send to search immediately
        router.replace("/pages/search");
      } else {
        setChecked(true);
      }
    });
  }, [router]);

  // Render nothing until we know the user is a guest.
  // This prevents a flash of the login/register form before the redirect fires.
  if (!checked) return null;

  return <>{children}</>;
}
