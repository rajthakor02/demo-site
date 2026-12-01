import AuthForm from "@/components/AuthForm";

export default function AdminLoginPage() {
  return (
    <main className="ns-auth-page">
      <section className="ns-auth-card ns-admin-login-card">
        <span className="eyebrow">RESTRICTED ACCESS</span>
        <h1>Admin Sign In</h1>
        <p className="muted">Sign in with your administrator ID and password to manage catalog and orders.</p>
        <AuthForm mode="admin" />
        <p className="ns-auth-switch">
          <a href="/">← Return to storefront</a>
        </p>
      </section>
    </main>
  );
}
