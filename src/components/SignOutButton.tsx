"use client";

export default function SignOutButton() {
  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }
  return (
    <button className="ns-btn ns-btn-outline" type="button" onClick={signOut}>
      Sign Out
    </button>
  );
}
