import { auth } from "@project/auth";
import { redirect } from "next/navigation";
import { CapturePanel } from "../../components/capture-panel";
import { WorkspaceShell } from "../../components/workspace-shell";

export const dynamic = "force-dynamic";

export default async function Page() {
  const session = await auth();
  if (!session) redirect("/login");

  return <WorkspaceShell active="/capture" name={session.user.name}>
    <header className="workspace-page-heading"><p className="eyebrow">Your workspace</p><h1>Capture</h1></header>
    <section id="capture-panel"><CapturePanel /></section>
  </WorkspaceShell>;
}