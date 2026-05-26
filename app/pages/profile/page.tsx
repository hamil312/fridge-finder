"use client";

// ─── Profile Page ─────────────────────────────────────────────────────────────
// Three sections:
//   1. Avatar + name (inline edit)
//   2. Change password
//   3. Manage pantry ingredients (link → onboarding)
//
// Stats bar: favourites count, ingredients count, member since date.

import { useState, useEffect }  from "react";
import Link                      from "next/link";
import { useRouter }             from "next/navigation";
import Header                    from "@/app/components/Header";
import AvatarUploader            from "@/app/components/AvatarUploader";
import ProfileToast              from "@/app/components/ProfileToast";
import FormError                 from "@/app/components/FormError";
import { authController }        from "@/app/controllers/authController";
import { profileController }     from "@/app/controllers/profileController";
import { userController }        from "@/app/controllers/userController";
import { favouriteController }   from "@/app/controllers/favouriteController";
import { authRepository }        from "@/app/repositories/authRepository";

// ── Types ──────────────────────────────────────────────────────────────────────
interface ProfileState {
  userId:        string;
  name:          string;
  email:         string;
  avatarUrl:     string | null;
  avatarFileId:  string | null;
  rawPrefs:      Record<string, unknown>;
  memberSince:   string;
  ingredientCount: number;
  favouriteCount:  number;
}

// ── Helper ─────────────────────────────────────────────────────────────────────
function useFeedback() {
  const [msg,  setMsg]  = useState<string | null>(null);
  const [type, setType] = useState<"success" | "error">("success");

  function show(message: string, kind: "success" | "error") {
    setMsg(message); setType(kind);
    setTimeout(() => setMsg(null), 3500);
  }
  return { msg, type, show };
}

// ── Page ───────────────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const router = useRouter();

  const [profile,  setProfile]  = useState<ProfileState | null>(null);
  const [loading,  setLoading]  = useState(true);

  // Section: name
  const [editName,    setEditName]    = useState(false);
  const [nameVal,     setNameVal]     = useState("");
  const [nameSaving,  setNameSaving]  = useState(false);
  const nameFeedback = useFeedback();

  // Section: avatar
  const [avatarUploading, setAvatarUploading] = useState(false);
  const avatarFeedback = useFeedback();

  // Section: password
  const [currentPw,   setCurrentPw]   = useState("");
  const [newPw,       setNewPw]       = useState("");
  const [confirmPw,   setConfirmPw]   = useState("");
  const [pwSaving,    setPwSaving]    = useState(false);
  const [showPw,      setShowPw]      = useState(false);
  const pwFeedback = useFeedback();

  // Password strength
  const pwStrength =
    newPw.length === 0 ? null
    : newPw.length < 8  ? "weak"
    : newPw.length < 12 ? "fair"
    : "strong";
  const strengthColor: Record<string, string> = {
    weak: "#c0392b", fair: "#e67e22", strong: "#27ae60",
  };

  // ── Load on mount ────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const user = await authController.getCurrentUser();
      if (!user) { router.replace("/pages/login"); return; }

      // Fetch raw prefs for avatarFileId and member-since date
      const rawUser = await authRepository.getCurrentUser();
      const prefs   = rawUser?.prefs ?? {};
      const fileId  = (prefs.avatarFileId as string) ?? null;
      const avatarUrl = profileController.getAvatarUrl(fileId);

      // Parallel: ingredient count + favourite count
      const [ingredients, favIds] = await Promise.all([
        userController.getIngredients(user.$id),
        favouriteController.getFavouriteIds(user.$id),
      ]);

      setProfile({
        userId:          user.$id,
        name:            user.name,
        email:           user.email,
        avatarUrl,
        avatarFileId:    fileId,
        rawPrefs:        prefs as Record<string, unknown>,
        memberSince:     (rawUser as unknown as { $createdAt?: string })?.$createdAt ?? "",
        ingredientCount: ingredients.length,
        favouriteCount:  favIds.size,
      });
      setNameVal(user.name);
      setLoading(false);
    })();
  }, [router]);

  // ── Handlers ─────────────────────────────────────────────────────────────

  // Name
  async function handleSaveName() {
    if (!profile) return;
    setNameSaving(true);
    const result = await profileController.updateName(nameVal);
    if (result.ok) {
      setProfile((p) => p ? { ...p, name: nameVal.trim() } : p);
      setEditName(false);
      nameFeedback.show(result.message ?? "Nombre actualizado.", "success");
    } else {
      nameFeedback.show(result.message, "error");
    }
    setNameSaving(false);
  }

  // Avatar
  async function handleAvatarSelected(file: File) {
    if (!profile) return;
    setAvatarUploading(true);
    const result = await profileController.uploadAvatar(
      file,
      profile.avatarFileId,
      profile.rawPrefs
    );
    if (result.ok) {
      setProfile((p) => p ? { ...p, avatarUrl: result.url, avatarFileId: result.fileId } : p);
      avatarFeedback.show("Foto actualizada.", "success");
    } else {
      avatarFeedback.show(result.message, "error");
    }
    setAvatarUploading(false);
  }

  // Password
  async function handleSavePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwSaving(true);
    const result = await profileController.updatePassword(currentPw, newPw, confirmPw);
    if (result.ok) {
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
      pwFeedback.show(result.message ?? "Contraseña actualizada.", "success");
    } else {
      pwFeedback.show(result.message, "error");
    }
    setPwSaving(false);
  }

  // ── Render ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <>
        <Header />
        <div className="page-loading">
          <span className="spinner" style={{ width: 32, height: 32, borderTopColor: "var(--color-primary)", borderColor: "var(--color-border)" }} />
        </div>
      </>
    );
  }

  if (!profile) return null;

  const memberSinceLabel = profile.memberSince
    ? new Date(profile.memberSince).toLocaleDateString("es-CO", { year: "numeric", month: "long" })
    : "";

  return (
    <>
      <Header />

      <main className="profile-main">
        <h1 className="page-title" style={{ marginTop: "2.5rem", marginBottom: "0.25rem" }}>
          Mi perfil
        </h1>
        <p className="page-subtitle">Gestiona tu cuenta y preferencias</p>

        {/* ── Stats bar ── */}
        <div className="profile-stats">
          <div className="profile-stat">
            <span className="profile-stat-num">{profile.favouriteCount}</span>
            <span className="profile-stat-label">Favoritas</span>
          </div>
          <div className="profile-stat-divider" />
          <div className="profile-stat">
            <span className="profile-stat-num">{profile.ingredientCount}</span>
            <span className="profile-stat-label">Ingredientes</span>
          </div>
          <div className="profile-stat-divider" />
          <div className="profile-stat">
            <span className="profile-stat-num" style={{ fontSize: "0.95rem" }}>{memberSinceLabel}</span>
            <span className="profile-stat-label">Miembro desde</span>
          </div>
        </div>

        <div className="profile-sections">

          {/* ── SECTION 1: Avatar + Name ── */}
          <section className="profile-card">
            <h2 className="profile-card-title">Foto y nombre</h2>

            <div className="profile-avatar-row">
              <AvatarUploader
                currentUrl={profile.avatarUrl}
                name={profile.name}
                uploading={avatarUploading}
                onFileSelected={handleAvatarSelected}
              />
              <ProfileToast message={avatarFeedback.msg} type={avatarFeedback.type} />
            </div>

            {/* Name field */}
            <div className="form-group" style={{ marginTop: "1.5rem" }}>
              <label className="form-label">Nombre</label>
              {editName ? (
                <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                  <input
                    type="text"
                    className="form-input"
                    value={nameVal}
                    onChange={(e) => setNameVal(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") handleSaveName(); if (e.key === "Escape") { setEditName(false); setNameVal(profile.name); } }}
                    autoFocus
                    style={{ flex: 1, minWidth: 180 }}
                  />
                  <button
                    className="form-btn"
                    onClick={handleSaveName}
                    disabled={nameSaving}
                    type="button"
                    style={{ width: "auto", padding: "0.82rem 1.25rem" }}
                  >
                    {nameSaving ? <><span className="spinner" /> Guardando…</> : "Guardar"}
                  </button>
                  <button
                    className="nav-btn-ghost"
                    onClick={() => { setEditName(false); setNameVal(profile.name); }}
                    type="button"
                    style={{ color: "var(--color-muted)", borderColor: "var(--color-border)" }}
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <span className="profile-field-value">{profile.name}</span>
                  <button
                    className="profile-edit-btn"
                    onClick={() => setEditName(true)}
                    type="button"
                  >
                    ✏️ Editar
                  </button>
                </div>
              )}
              <ProfileToast message={nameFeedback.msg} type={nameFeedback.type} />
            </div>

            {/* Email — read-only */}
            <div className="form-group">
              <label className="form-label">Correo electrónico</label>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <span className="profile-field-value">{profile.email}</span>
                <span className="profile-field-badge">No editable</span>
              </div>
            </div>
          </section>

          {/* ── SECTION 2: Change Password ── */}
          <section className="profile-card">
            <h2 className="profile-card-title">Cambiar contraseña</h2>
            <p className="profile-card-sub">
              Ingresa tu contraseña actual y luego la nueva. Mínimo 8 caracteres.
            </p>

            <ProfileToast message={pwFeedback.msg} type={pwFeedback.type} />

            <form onSubmit={handleSavePassword} noValidate>
              <div className="form-group">
                <label htmlFor="current-pw" className="form-label">Contraseña actual</label>
                <div className="pw-input-wrap">
                  <input
                    id="current-pw"
                    type={showPw ? "text" : "password"}
                    className="form-input"
                    placeholder="Tu contraseña actual"
                    value={currentPw}
                    onChange={(e) => setCurrentPw(e.target.value)}
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="new-pw" className="form-label">Nueva contraseña</label>
                <div className="pw-input-wrap">
                  <input
                    id="new-pw"
                    type={showPw ? "text" : "password"}
                    className="form-input"
                    placeholder="Mínimo 8 caracteres"
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    autoComplete="new-password"
                  />
                </div>
                {/* Strength bar */}
                {newPw.length > 0 && (
                  <div style={{ marginTop: "0.4rem" }}>
                    <div style={{ height: 3, borderRadius: 99, background: "#e8ddd2", overflow: "hidden", marginBottom: "0.25rem" }}>
                      <div style={{ height: "100%", borderRadius: 99, background: strengthColor[pwStrength!], width: pwStrength === "weak" ? "33%" : pwStrength === "fair" ? "66%" : "100%", transition: "width 0.3s ease" }} />
                    </div>
                    <p style={{ fontSize: "0.76rem", color: strengthColor[pwStrength!], fontWeight: 700 }}>
                      {pwStrength === "weak" ? "Muy corta" : pwStrength === "fair" ? "Aceptable" : "Segura ✓"}
                    </p>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="confirm-pw" className="form-label">Confirmar nueva contraseña</label>
                <input
                  id="confirm-pw"
                  type={showPw ? "text" : "password"}
                  className="form-input"
                  placeholder="Repite la nueva contraseña"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  autoComplete="new-password"
                />
                {confirmPw.length > 0 && newPw !== confirmPw && (
                  <p style={{ fontSize: "0.76rem", color: "#c0392b", fontWeight: 700, marginTop: "0.25rem" }}>
                    Las contraseñas no coinciden
                  </p>
                )}
              </div>

              {/* Show/hide toggle */}
              <div style={{ marginBottom: "1rem" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "0.45rem", cursor: "pointer", fontSize: "0.85rem", color: "var(--color-muted)" }}>
                  <input
                    type="checkbox"
                    checked={showPw}
                    onChange={(e) => setShowPw(e.target.checked)}
                    style={{ cursor: "pointer" }}
                  />
                  Mostrar contraseñas
                </label>
              </div>

              <button
                type="submit"
                className="form-btn"
                disabled={pwSaving || !currentPw || pwStrength === "weak" || newPw !== confirmPw}
              >
                {pwSaving
                  ? <><span className="spinner" /> Actualizando…</>
                  : "Actualizar contraseña"}
              </button>
            </form>
          </section>

          {/* ── SECTION 3: Pantry / Ingredients ── */}
          <section className="profile-card">
            <h2 className="profile-card-title">Mis ingredientes</h2>
            <p className="profile-card-sub">
              Tienes <strong>{profile.ingredientCount}</strong> ingrediente{profile.ingredientCount !== 1 ? "s" : ""} en tu despensa esta semana.
            </p>

            <Link href="/pages/onboarding" className="form-btn" style={{ display: "flex", textDecoration: "none", marginTop: "0.5rem" }}>
              ✏️ Actualizar ingredientes
            </Link>
          </section>

        </div>
      </main>
    </>
  );
}
