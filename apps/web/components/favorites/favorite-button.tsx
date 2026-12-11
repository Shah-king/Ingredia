"use client";

import { useId } from "react";
import { useFavorites } from "./favorites-provider";

export function FavoriteButton({ captureId, label = "capture", disabled = false, onRemove }: {
  captureId: string; label?: string; disabled?: boolean; onRemove?: () => void;
}) {
  const { phase, ids, pending, unconfirmed, errors, toggle } = useFavorites();
  const errorId = useId();
  const known = phase === "ready" && !unconfirmed.has(captureId);
  const favorite = ids.has(captureId);
  const saving = pending.has(captureId);
  const description = saving ? `Saving favorite for ${label}` : !known
    ? `Favorite state unavailable for ${label}`
    : `${favorite ? "Remove from favorites" : "Favorite capture"}: ${label}`;
  return <div className="favorite-control">
    <button type="button" className="favorite-button" disabled={disabled || !known || saving}
      aria-pressed={known ? favorite : undefined} aria-label={description} title={description}
      aria-describedby={errors[captureId] ? errorId : undefined}
      onClick={() => { if (favorite) onRemove?.(); void toggle(captureId); }}>
      <svg width="21" height="21" viewBox="0 0 24 24" fill={known && favorite ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d="m12 3 2.8 5.7 6.3.9-4.55 4.45 1.07 6.25L12 17.35l-5.62 2.95 1.07-6.25L2.9 9.6l6.3-.9Z" /></svg>
      <span className="sr-only">{saving ? "Saving…" : favorite ? "Favorited" : "Favorite"}</span>
    </button>
    {errors[captureId] && <p role="alert" id={errorId} className="favorite-error">{errors[captureId]}</p>}
  </div>;
}
