import AuthForm from "@/components/AuthForm";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next = "/" } = await searchParams;
  const returnTo = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  return (
    <main className="ns-auth-page">
      <section className="ns-auth-card">
        <span className="eyebrow">NORTHSTAR ACCOUNT</span>
        <h1>Create account</h1>
        <p className="muted">Register to inspect detailed specifications, manage your cart, and place demo orders.</p>
        <AuthForm mode="register" next={returnTo} />
        <p className="ns-auth-switch">
          Already have an account? <a href={`/login?next=${encodeURIComponent(returnTo)}`}>Sign in →</a>
        </p>
      </section>
    </main>
  );
}
