import { signInWithGoogle } from "../../app/sign-in-action";

export function Brand() {
  return <a href="/" className="brand" aria-label="Ingredia home"><svg width="28" height="32" viewBox="0 0 28 32" aria-hidden="true"><path d="M14 30V13M14 21C0 22-2 7 2 3c12 0 16 8 12 18ZM14 14C12 3 20 0 27 1c2 11-6 17-13 13Z" fill="currentColor" /></svg>ingredia<span className="brand-period">.</span></a>;
}

export function PublicNavigation() {
  return <header className="public-header"><div className="site-container public-nav"><Brand />
    <nav className="desktop-links" aria-label="Main navigation"><a href="#how-it-works">How it works</a><a href="#about">Our approach</a></nav>
    <div className="nav-actions"><form action={signInWithGoogle} className="signin-form"><button type="submit" className="signin-link">Sign in</button></form><form action={signInWithGoogle}><button type="submit" className="button button-forest">Get started <span aria-hidden="true">↗</span></button></form></div>
    <details className="mobile-public-nav"><summary>Menu</summary><nav aria-label="Mobile main navigation"><a href="#how-it-works">How it works</a><a href="#about">Our approach</a><form action={signInWithGoogle}><button type="submit">Sign in</button></form></nav></details>
  </div></header>;
}
