"use client";

import { useRef } from "react";
import { FavoriteButton } from "./favorite-button";
import { useFavorites } from "./favorites-provider";

const statusLabels = { uploaded: "Uploaded", extracted: "Text extracted", parsed: "Analyzed", failed: "Processing failed" };

export function FavoritesPanel() {
  const { phase, rows, ids, pending, reload } = useFavorites();
  const heading = useRef<HTMLHeadingElement>(null);
  const visible = rows.filter((row) => ids.has(row.captureId));
  return <section aria-labelledby="favorites-heading">
    <div className="recent-heading"><div><p className="eyebrow">Your saved discoveries</p><h1 id="favorites-heading" ref={heading} tabIndex={-1}>Favorites</h1><p className="favorites-introduction">Keep the labels you want to come back to.</p></div><button type="button" className="text-action" disabled={phase === "loading" || pending.size > 0} onClick={() => void reload()}>Refresh ↻</button></div>
    {phase === "loading" && <div role="status" className="capture-skeleton"><span /><span /><p>Loading favorites…</p></div>}
    {(phase === "error" || phase === "unauthorized") && <p className="favorites-introduction">Favorites are unavailable. Use the recovery options above.</p>}
    {phase === "ready" && (visible.length === 0 ? <div className="empty-captures"><h2>No favorites yet.</h2><p>Star a capture to save it here. Unfavoriting keeps its photo and analysis.</p><a href="/capture" className="button button-forest">Browse captures</a></div> : <ul className="recent-grid">{visible.map(({ captureId, capture }) => {
      const filename = capture.blobName?.split("/").pop() || `capture-${captureId.slice(-6)}`;
      return <li key={captureId} className="favorite-card"><span className={`capture-status status-${capture.status}`}>{statusLabels[capture.status]}</span><h2 title={filename}>{filename}</h2><time dateTime={capture.createdAt}>{new Date(capture.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</time><div className="favorite-card-actions"><a className="text-action" href={`/analyze?captureId=${encodeURIComponent(captureId)}`}>Open analysis →</a><FavoriteButton captureId={captureId} label={filename} onRemove={() => heading.current?.focus()} /></div></li>;
    })}</ul>)}
  </section>;
}
