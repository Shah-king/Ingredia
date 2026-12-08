import { auth } from "@project/auth";
import { PublicLanding } from "../components/landing/public-landing";
import { IngredientDemo } from "../components/landing/ingredient-demo";
import { RecentCaptures } from "../components/recent-captures";
import { WorkspaceShell } from "../components/workspace-shell";

export const dynamic = "force-dynamic";

export default async function Home(props: {
  searchParams?: Promise<{ error?: string | string[] }>;
}) {
  const session = await auth();
  if (!session) {
    const params = await props?.searchParams;
    const error = params?.error;
    const signInFailed =
      (typeof error === "string" && error.length > 0) ||
      (Array.isArray(error) && error.length > 0);
    return <PublicLanding signInFailed={signInFailed} />;
  }
  return <WorkspaceShell active="/" name={session.user.name}>
    <header className="workspace-welcome"><p className="eyebrow">A fresh perspective on everyday products</p><h1>{session.user.name ? `Welcome, ${session.user.name.split(" ")[0]}.` : "Your dashboard."}</h1><p>Small print has a story. Let’s make it easier to understand.</p><a href="/capture" className="button button-forest">Scan a product <span aria-hidden="true">↗</span></a></header>
    <RecentCaptures />
    <section className="workspace-example"><div><p className="eyebrow">A little curiosity</p><h2>Get to know<br />the names on the label.</h2><p>Explore an educational example before your next scan.</p></div><IngredientDemo /></section>
  </WorkspaceShell>;
}