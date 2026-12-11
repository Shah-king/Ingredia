import type { ReactNode } from "react";
import { signOut } from "@project/auth";
import { UnlinkGoogleButton } from "../app/unlink-google-button";
import { Brand } from "./landing/public-navigation";
import { FavoritesProvider } from "./favorites/favorites-provider";

const destinations = [
  { href: "/", label: "Home", path: "M3 10 12 3l9 7v11h-6v-7H9v7H3Z" },
  { href: "/capture", label: "Capture", path: "M3 7h5l2-3h4l2 3h5v14H3ZM8 14a4 4 0 1 0 8 0 4 4 0 1 0-8 0" },
  { href: "/analyze", label: "Analyze", path: "M4 4h12v16H4Zm4 5h4m-4 4h4m6 1 4 4m-8-8a4 4 0 1 0 8 0 4 4 0 1 0-8 0" },
  { href: "/favorites", label: "Favorites", path: "m12 3 2.8 5.7 6.3.9-4.55 4.45 1.07 6.25L12 17.35l-5.62 2.95 1.07-6.25L2.9 9.6l6.3-.9Z" },
  { href: "/preferences", label: "Preferences", path: "M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6" },
];

async function signOutAction() {
  "use server";
  await signOut({ redirectTo: "/" });
}

export function WorkspaceShell({ active, name, children }: { active: string; name: string | null; children: ReactNode }) {
  const navigation = <nav aria-label="Workspace navigation">{destinations.map((item) => <a key={item.href} href={item.href} aria-current={active === item.href ? "page" : undefined}>
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={item.path} /></svg>{item.label}
  </a>)}</nav>;
  return <div className="workspace">
    <a className="skip-link" href="#workspace-content">Skip to content</a>
    <aside className="workspace-sidebar"><Brand /><p className="eyebrow workspace-caption">A little more clarity.</p><div className="workspace-desktop-nav">{navigation}</div>
      <details className="workspace-mobile-nav"><summary>Explore your workspace</summary>{navigation}</details>
      <details className="profile-menu"><summary><span className="profile-avatar" aria-hidden="true">{(name?.trim() || "Y").slice(0, 1).toUpperCase()}</span><span>{name || "Your account"}</span><span aria-hidden="true">⌄</span></summary>
        <div className="profile-actions"><form action={signOutAction}><button type="submit" className="button button-outline">Sign out</button></form><UnlinkGoogleButton /></div>
      </details>
      <p className="workspace-aside-note">Complex ingredients.<br />Simple explanations.</p>
    </aside>
    <main id="workspace-content" className="workspace-content"><FavoritesProvider>{children}</FavoritesProvider></main>
  </div>;
}
