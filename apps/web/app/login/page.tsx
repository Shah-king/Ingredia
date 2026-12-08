import { auth, signIn } from "@project/auth";
import { redirect } from "next/navigation";
import { Brand } from "../../components/landing/public-navigation";
import { GoogleSubmitButton } from "../../components/auth/google-submit-button";
import { SignInIllustration } from "../../components/auth/sign-in-illustration";

export const dynamic = "force-dynamic";

async function signInWithGoogle() {
  "use server";
  await signIn("google");
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const session = await auth();
  if (session) {
    redirect("/");
  }

  const params = await searchParams;
  const error = params.error;
  const failed =
    (typeof error === "string" && error.length > 0) ||
    (Array.isArray(error) && error.length > 0);

  return (
    <main className="login-page">
      <a className="skip-link" href="#login-form">Skip to sign-in</a>
      <section className="login-story" aria-label="About Ingredia">
        <Brand light />
        <div className="login-story-content">
          <p className="eyebrow">A fresh perspective on everyday products</p>
          <h2>A little knowledge<br />changes <span>everything.</span></h2>
          <p className="login-story-description">Discover what’s really inside the products you use every day.</p>
          <SignInIllustration />
        </div>
        <p className="login-story-tagline">Know what goes into your life.</p>
      </section>
      <section className="login-auth" aria-labelledby="login-heading">
        <header className="login-auth-header"><div className="login-mobile-brand"><Brand /></div><a href="/" className="login-back"><span aria-hidden="true">←</span> Back to home</a></header>
        <div className="login-auth-content">
          <div className="login-brand-icon" aria-hidden="true"><svg width="29" height="34" viewBox="0 0 28 32"><path d="M14 30V13M14 21C0 22-2 7 2 3c12 0 16 8 12 18ZM14 14C12 3 20 0 27 1c2 11-6 17-13 13Z" fill="currentColor" /></svg></div>
          <p className="eyebrow login-welcome-eyebrow">A little clarity starts here</p>
          <h1 id="login-heading">Welcome to Ingredia.</h1>
          <p className="login-introduction">Your journey to more informed everyday choices starts here.</p>
          {failed && <div role="alert" className="login-error">Sign-in failed. Please try again.</div>}
          <form id="login-form" action={signInWithGoogle}><GoogleSubmitButton /></form>
          <p className="login-reassurance"><svg width="14" height="16" viewBox="0 0 18 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="3" y="8" width="12" height="10" rx="2" /><path d="M5 8V5a4 4 0 0 1 8 0v3m-4 4v3" /></svg>Sign in using your Google account.</p>
          <div className="login-benefits"><h2>Unlock the Ingredia experience</h2><ul>
            <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h5l2-3h4l2 3h5v14H3Z" /><circle cx="12" cy="14" r="4" /></svg><span>Scan everyday products.</span></li>
            <li><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6" /><path d="m15 15 6 6M7 10h6m-3-3v6" /></svg><span>Understand unfamiliar ingredients.</span></li>
            <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6m-6 0v6" /></svg><span>Personalize your preferences.</span></li>
          </ul></div>
        </div>
        <footer className="login-footer">Ingredia · Ingredient transparency for everyone.</footer>
      </section>
    </main>
  );
}
