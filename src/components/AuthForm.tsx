"use client";
import { useState } from "react";

export default function AuthForm({
  mode,
  next = "/",
}: {
  mode: "login" | "register" | "admin";
  next?: string;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const admin = mode === "admin";
  const register = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const body = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const response = await fetch(admin ? "/api/auth/admin" : `/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "Unable to sign in.");
      window.location.href = admin ? "/admin" : next.startsWith("/") && !next.startsWith("//") ? next : "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
      setBusy(false);
    }
  }

  return (
    <form className="ns-auth-form" onSubmit={submit}>
      {register && (
        <label>
          Full name
          <input required name="name" autoComplete="name" minLength={2} maxLength={100} />
        </label>
      )}
      <label>
        {admin ? "Admin ID" : "Email address"}
        <input
          required
          type={admin ? "text" : "email"}
          name="email"
          autoComplete={admin ? "username" : "email"}
          maxLength={254}
        />
      </label>
      <label>
        Password
        <input
          required
          type="password"
          name="password"
          autoComplete={register ? "new-password" : "current-password"}
          minLength={register ? 8 : 1}
          maxLength={128}
        />
        {register && <small>Use at least 8 characters.</small>}
      </label>
      {error && (
        <p className="ns-error-banner" role="alert">
          {error}
        </p>
      )}
      <button className="ns-btn ns-btn-primary ns-btn-block" disabled={busy}>
        {busy ? "Please wait…" : admin ? "Sign in to Admin Console" : register ? "Create Account" : "Sign In"}
      </button>
    </form>
  );
}
