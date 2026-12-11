"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CaptureView } from "@project/domain";
import { FavoriteButton } from "./favorites/favorite-button";

const statusLabels = { uploaded: "Uploaded", extracted: "Text extracted", parsed: "Analyzed", failed: "Processing failed" };

export function RecentCaptures() {
  const [captures, setCaptures] = useState<CaptureView[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error" | "unauthorized">("loading");
  const controller = useRef<AbortController | null>(null);
  const load = useCallback(async () => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setState("loading");
    try {
      const response = await fetch("/api/captures", { signal: request.signal, cache: "no-store" });
      if (request.signal.aborted) return;
      if (response.status === 401) { setState("unauthorized"); return; }
      if (!response.ok) throw new Error("Capture request failed");
      const rows: CaptureView[] = await response.json();
      if (request.signal.aborted) return;
      setCaptures(rows.slice(0, 6));
      setState("ready");
    } catch {
      if (!request.signal.aborted) setState("error");
    }
  }, []);
  useEffect(() => { void load(); return () => controller.current?.abort(); }, [load]);
  return <section aria-labelledby="recent-heading" className="recent-section"><div className="recent-heading"><div><p className="eyebrow">Your label journal</p><h2 id="recent-heading">Recent captures</h2></div><button className="text-action" type="button" disabled={state === "loading"} onClick={() => void load()}>Refresh ↻</button></div>
    {state === "loading" && <div role="status" className="capture-skeleton"><span /> <span /> <p>Loading recent captures…</p></div>}
    {state === "unauthorized" && <p role="status">Your session has expired. <a className="text-action" href="/login">Sign in again</a></p>}
    {state === "error" && <div role="alert" className="empty-captures"><p>We couldn’t load your captures. You can still start a new scan.</p><button className="button button-outline" onClick={() => void load()}>Try again</button></div>}
    {state === "ready" && (captures.length === 0 ? <div className="empty-captures"><span aria-hidden="true">↗</span><h3>Your next discovery starts with a label.</h3><p>No captures yet. Scan your first product to start your journal.</p><a className="button button-forest" href="/capture">Scan a product ↗</a></div> : <ul className="recent-grid">{captures.map((capture) => <li key={capture.id} className="recent-card-container"><a href={`/analyze?captureId=${encodeURIComponent(capture.id)}`} className="recent-card"><span className={`capture-status status-${capture.status}`}>{statusLabels[capture.status]}</span><h3>Label scan</h3><time dateTime={capture.createdAt}>{new Date(capture.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</time>{capture.status === "parsed" && <p>{capture.items.length} ingredient {capture.items.length === 1 ? "line" : "lines"}</p>}<span className="recent-arrow" aria-hidden="true">↗</span></a><div className="recent-card-footer"><FavoriteButton captureId={capture.id} label={`Label scan ${new Date(capture.createdAt).toLocaleDateString()}`} /></div></li>)}</ul>)}
  </section>;
}
