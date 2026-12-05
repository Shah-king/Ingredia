import { auth } from "@project/auth";
import { redirect } from "next/navigation";
import { AnalyzePanel } from "../../components/analyze-panel";
import { WorkspaceShell } from "../../components/workspace-shell";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ captureId?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { captureId } = await searchParams;
  return <WorkspaceShell active="/analyze" name={session.user.name}>
    <header className="workspace-page-heading"><p className="eyebrow">Your workspace</p><h1>Analyze ingredients</h1></header>
    <section id="analyze-panel"><AnalyzePanel initialCaptureId={captureId} /></section>
  </WorkspaceShell>;
}