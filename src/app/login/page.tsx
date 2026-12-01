import AuthForm from "@/components/AuthForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next = "/" } = await searchParams;
  const returnTo = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  return (
    <main className="ns-auth-page">
      <section className="ns-auth-card">
        <span className="eyebrow">WELCOME BACK</span>
        <h1>Sign in</h1>
        <p className="muted">Access your Northstar Safety Supply account, cart, and order history.</p>
        <AuthForm mode="login" next={returnTo} />
        <p className="ns-auth-switch">
          New to Northstar? <a href={`/register?next=${encodeURIComponent(returnTo)}`}>Create an account →</a>
        </p>
        <p className="ns-auth-switch">
          <a href="/admin/login">Administrator sign in</a>
        </p>
      </section>
    </main>
  );
}
