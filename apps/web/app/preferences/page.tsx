import { auth } from "@project/auth";
import { redirect } from "next/navigation";
import { UserActionsAndPreferences } from "../../components/preferences-panel";
import { WorkspaceShell } from "../../components/workspace-shell";

export const dynamic = "force-dynamic";

export default async function Page() {
  const session = await auth();
  if (!session) redirect("/login");

  return <WorkspaceShell active="/preferences" name={session.user.name}>
    <header className="workspace-page-heading"><p className="eyebrow">Your workspace</p><h1>Preferences</h1></header>
    <section id="account-preferences"><UserActionsAndPreferences userId={session.user.id} /></section>
  </WorkspaceShell>;
}