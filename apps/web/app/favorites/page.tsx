import { auth } from "@project/auth";
import { redirect } from "next/navigation";
import { WorkspaceShell } from "../../components/workspace-shell";
import { FavoritesPanel } from "../../components/favorites/favorites-panel";

export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
  const session = await auth();
  if (!session) redirect("/login");
  return <WorkspaceShell active="/favorites" name={session.user.name}><FavoritesPanel /></WorkspaceShell>;
}
