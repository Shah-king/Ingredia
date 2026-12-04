import { auth, signOut } from "@project/auth";
import { redirect } from "next/navigation";
import { AnalyzePanel } from "../../components/analyze-panel";
import { UnlinkGoogleButton } from "../unlink-google-button";

export const dynamic = "force-dynamic";

async function signOutAction() {
  "use server";
  await signOut({ redirectTo: "/" });
}

interface AnalyzePageProps {
  searchParams: Promise<{ captureId?: string }>;
}

export default async function AnalyzePage({ searchParams }: AnalyzePageProps) {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  const { captureId } = await searchParams;

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside
        id="account"
        className="w-full shrink-0 border-b border-neutral-200 bg-neutral-50 md:w-1/4 md:border-b-0 md:border-r"
      >
        <div className="flex flex-col gap-7 p-5 md:sticky md:top-0 md:h-screen md:overflow-y-auto">
          <div>
            <p className="text-lg font-semibold tracking-tight text-neutral-900">Ingredia</p>
            <p className="mt-1 text-xs text-neutral-500">Workspace</p>
          </div>

          <div className="space-y-2">
            <p className="px-3 text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Browse
            </p>
            <nav aria-label="Workspace navigation" className="space-y-1">
              <a
                href="/"
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-200"
              >
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-neutral-400" />
                Home
              </a>
              <a
                href="/preferences"
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-200"
              >
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-neutral-400" />
                Preferences
              </a>
              <a
                href="/capture"
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-200"
              >
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-neutral-400" />
                Capture
              </a>
              <a
                href="/analyze"
                aria-current="page"
                className="flex items-center gap-3 rounded-md bg-blue-50 px-3 py-2 text-sm font-medium text-blue-800"
              >
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-blue-600" />
                Analyze
              </a>
            </nav>
          </div>

          <section id="account-controls" aria-label="Account controls" className="space-y-3">
            <p className="px-3 text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Account
            </p>
            <div className="space-y-3">
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="inline-flex w-full items-center rounded-md border border-neutral-300 bg-white px-3 py-2 text-left text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                >
                  Sign out
                </button>
              </form>
              <UnlinkGoogleButton />
            </div>
          </section>

          <div className="mt-auto border-t border-neutral-200 pt-4">
            <a
              href="/api/health"
              className="inline-flex w-full items-center justify-between rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <span>Check health</span>
              <span aria-hidden="true">&rarr;</span>
            </a>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 space-y-8 p-6 md:p-10">
        <header className="space-y-3">
          <p className="text-sm font-medium text-blue-700">Workspace</p>
          <h1 className="text-3xl font-bold tracking-tight">Analyze Ingredients</h1>
        </header>

        <section id="analyze-panel">
          <AnalyzePanel initialCaptureId={captureId} />
        </section>
      </main>
    </div>
  );
}
