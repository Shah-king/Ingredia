import type { FavoriteView } from "@project/domain";

export type FavoritesSnapshot = {
  phase: "loading" | "ready" | "error" | "unauthorized";
  rows: readonly FavoriteView[];
  ids: ReadonlySet<string>;
  pending: ReadonlySet<string>;
  unconfirmed: ReadonlySet<string>;
  errors: Readonly<Record<string, string>>;
  loadError: string | null;
};

function ordered(rows: FavoriteView[]) {
  return rows.sort((a, b) => b.capture.createdAt.localeCompare(a.capture.createdAt)
    || (a.captureId < b.captureId ? -1 : a.captureId > b.captureId ? 1 : 0));
}

// Request/state logic lives outside React so real transitions can be tested
// with controlled network responses, without adding a rendering dependency.
export function createFavoritesStore(fetcher: typeof fetch = (...args) => fetch(...args)) {
  let snapshot: FavoritesSnapshot = {
    phase: "loading", rows: [], ids: new Set(), pending: new Set(), unconfirmed: new Set(), errors: {}, loadError: null,
  };
  const listeners = new Set<() => void>();
  const operations = new Map<string, { desired: boolean; row?: FavoriteView }>();
  const deleted = new Set<string>();
  let controller: AbortController | null = null;
  let version = 0;

  function publish(update: Partial<FavoritesSnapshot>) {
    snapshot = { ...snapshot, ...update };
    listeners.forEach((listener) => listener());
  }

  function errorFor(id: string, message?: string) {
    const errors = { ...snapshot.errors };
    if (message) errors[id] = message;
    else delete errors[id];
    return errors;
  }

  async function reload(): Promise<boolean> {
    controller?.abort();
    const request = new AbortController();
    controller = request;
    const current = ++version;
    if (snapshot.phase !== "ready") publish({ phase: "loading", loadError: null });
    try {
      const response = await fetcher("/api/favorites", { cache: "no-store", signal: request.signal });
      if (request.signal.aborted || current !== version) return false;
      if (response.status === 401) {
        publish({ phase: "unauthorized", loadError: "Sign in again to manage your favorites." });
        return false;
      }
      if (!response.ok) throw new Error("Could not load favorites. Try again.");
      const rows: FavoriteView[] = await response.json();
      if (request.signal.aborted || current !== version) return false;
      const kept = rows.filter((row) => !deleted.has(row.captureId));
      const ids = new Set(kept.map((row) => row.captureId));
      // A refresh for one capture must not overwrite another pending toggle.
      for (const [id, operation] of operations) {
        if (operation.desired) ids.add(id);
        else ids.delete(id);
        if (operation.row && !kept.some((row) => row.captureId === id)) kept.push(operation.row);
      }
      publish({ phase: "ready", rows: ordered(kept), ids, unconfirmed: new Set(), errors: {}, loadError: null });
      return true;
    } catch {
      if (request.signal.aborted || current !== version) return false;
      publish({ phase: "error", loadError: "Favorite state could not be confirmed. Retry before making changes." });
      return false;
    }
  }

  async function toggle(id: string): Promise<void> {
    if (snapshot.phase !== "ready" || snapshot.pending.has(id) || snapshot.unconfirmed.has(id) || deleted.has(id)) return;
    const previous = snapshot.ids.has(id);
    const desired = !previous;
    const previousRow = snapshot.rows.find((row) => row.captureId === id);
    const pending = new Set(snapshot.pending).add(id);
    const ids = new Set(snapshot.ids);
    if (desired) ids.add(id); else ids.delete(id);
    // Cancel a list response started before this write; its snapshot is stale.
    controller?.abort();
    version += 1;
    operations.set(id, { desired, row: previousRow });
    publish({ ids, pending, errors: errorFor(id) });
    let status = 0;
    try {
      const response = await fetcher(`/api/captures/${encodeURIComponent(id)}/favorite`, {
        method: desired ? "POST" : "DELETE",
      });
      status = response.status;
      if (!response.ok) throw new Error("Favorite request failed");
      const created: FavoriteView | null = desired ? await response.json() : null;
      if (deleted.has(id)) return;
      // A list read begun while this write was pending may still contain the
      // old state. Do not let it overwrite a confirmed mutation afterward.
      controller?.abort();
      version += 1;
      operations.delete(id);
      const rows = snapshot.rows.filter((row) => row.captureId !== id);
      if (created) rows.push(created);
      publish({ rows: ordered(rows) });
    } catch {
      if (deleted.has(id)) return;
      operations.delete(id);
      const restored = new Set(snapshot.ids);
      if (previous) restored.add(id); else restored.delete(id);
      publish({ ids: restored, unconfirmed: new Set(snapshot.unconfirmed).add(id), errors: errorFor(id, "Could not save this favorite. Checking its saved state…") });
      if (status === 401) {
        publish({ phase: "unauthorized", loadError: "Sign in again to manage your favorites." });
        return;
      }
      const confirmed = await reload();
      const alreadyApplied = confirmed && snapshot.ids.has(id) === desired;
      if (alreadyApplied && ((desired && status === 409) || (!desired && status === 404))) {
        publish({ errors: errorFor(id) });
      } else {
        publish({ errors: errorFor(id, confirmed
          ? "The request failed. The star now shows the server’s saved state; try again if needed."
          : "Could not confirm this favorite. Use Retry favorites before making changes.") });
      }
    } finally {
      operations.delete(id);
      const pending = new Set(snapshot.pending);
      pending.delete(id);
      publish({ pending });
    }
  }

  function forget(id: string) {
    deleted.add(id);
    operations.delete(id);
    const ids = new Set(snapshot.ids);
    ids.delete(id);
    publish({ ids, rows: snapshot.rows.filter((row) => row.captureId !== id), errors: errorFor(id) });
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    reload, toggle, forget,
    cancel() { controller?.abort(); version += 1; },
  };
}
