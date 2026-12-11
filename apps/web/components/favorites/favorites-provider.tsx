"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { createFavoritesStore } from "./store";

const FavoritesContext = createContext<ReturnType<typeof createFavoritesStore> | null>(null);

export function useFavorites() {
  const store = useContext(FavoritesContext);
  if (!store) throw new Error("Favorites controls require the workspace provider");
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  return { ...snapshot, reload: store.reload, toggle: store.toggle, forget: store.forget };
}

function FavoritesFeedback() {
  const { phase, pending, unconfirmed, errors, loadError, reload } = useFavorites();
  if (phase === "unauthorized") return <p role="alert" className="favorites-feedback">{loadError} <a href="/login" className="text-action">Sign in</a></p>;
  if (phase === "error" || unconfirmed.size > 0) return <div role="alert" className="favorites-feedback"><p>{loadError || "Some favorite states are unconfirmed."}</p><button type="button" className="text-action" onClick={() => void reload()}>Retry favorites</button></div>;
  return <><p role="status" aria-live="polite" className="favorites-saving">{pending.size > 0 ? "Saving favorites…" : ""}</p>{Object.keys(errors).length > 0 && <div role="alert" className="favorites-feedback">Some favorite changes could not be saved. The stars show the server’s latest confirmed state.</div>}</>;
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createFavoritesStore());
  useEffect(() => { void store.reload(); return () => store.cancel(); }, [store]);
  return <FavoritesContext.Provider value={store}><FavoritesFeedback />{children}</FavoritesContext.Provider>;
}
