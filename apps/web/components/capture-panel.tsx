"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FavoriteButton } from "./favorites/favorite-button";
import { useFavorites } from "./favorites/favorites-provider";

export interface CaptureItemView {
  id: string;
  source: string;
  status: string;
  blobName: string | null;
  rawText: string | null;
  createdAt: string;
  updatedAt: string;
}

function getFileName(blobName: string | null, id: string): string {
  if (!blobName) return `capture-${id.slice(-6)}`;
  const parts = blobName.split("/");
  return parts[parts.length - 1] || blobName;
}

function formatDateTime(isoString: string) {
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return { date: "Unknown date", time: "Unknown time" };
  return {
    date: date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    }),
    time: date.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export function CapturePanel() {
  const { forget } = useFavorites();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [captures, setCaptures] = useState<CaptureItemView[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Full-sized picture modal state
  const [activeModalCapture, setActiveModalCapture] = useState<CaptureItemView | null>(null);

  // Rename states (card-level and modal-level)
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renaming, setRenaming] = useState(false);

  // Delete states
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fetchCaptures = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/captures", {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) {
        throw new Error(`Failed to load captures (${res.status})`);
      }
      const data = (await res.json()) as CaptureItemView[];
      setCaptures(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load captures.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCaptures();
  }, [fetchCaptures]);

  // Handle escape key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activeModalCapture) {
        setActiveModalCapture(null);
        setRenamingId(null);
        setConfirmDeleteId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeModalCapture]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setToast(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("source", "camera");

      const res = await fetch("/api/capture", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(body?.error?.message ?? `Upload failed (${res.status})`);
      }

      setToast({ message: "Photo captured and uploaded successfully!", type: "success" });
      void fetchCaptures();
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to upload photo.",
        type: "error",
      });
    } finally {
      setUploading(false);
      if (event.target) {
        event.target.value = "";
      }
    }
  };

  const startRenaming = (capture: CaptureItemView) => {
    setRenamingId(capture.id);
    setRenameValue(getFileName(capture.blobName, capture.id));
  };

  const handleRename = async (captureId: string) => {
    const trimmed = renameValue.trim();
    if (!trimmed || renaming) return;

    setRenaming(true);
    try {
      const res = await fetch(`/api/captures/${encodeURIComponent(captureId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(body?.error?.message ?? `Rename failed (${res.status})`);
      }

      const { capture: updated } = (await res.json()) as { capture: CaptureItemView };

      setCaptures((prev) =>
        prev.map((c) => (c.id === captureId ? { ...c, blobName: updated.blobName } : c)),
      );

      if (activeModalCapture && activeModalCapture.id === captureId) {
        setActiveModalCapture((prev) => (prev ? { ...prev, blobName: updated.blobName } : null));
      }

      setRenamingId(null);
      setToast({ message: "Picture renamed successfully!", type: "success" });
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to rename picture.",
        type: "error",
      });
    } finally {
      setRenaming(false);
    }
  };

  const handleDelete = async (captureId: string) => {
    if (deletingId) return;

    setDeletingId(captureId);
    try {
      const res = await fetch(`/api/captures/${encodeURIComponent(captureId)}`, {
        method: "DELETE",
      });

      if (!res.ok && res.status !== 204) {
        const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(body?.error?.message ?? `Delete failed (${res.status})`);
      }

      setCaptures((prev) => prev.filter((c) => c.id !== captureId));
      forget(captureId);

      if (activeModalCapture && activeModalCapture.id === captureId) {
        setActiveModalCapture(null);
      }

      setConfirmDeleteId(null);
      setToast({ message: "Picture deleted successfully!", type: "success" });
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to delete picture.",
        type: "error",
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-forest bg-forest p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-white">Photo Capture</h2>
          <p className="mt-1 text-sm text-white">
            Upload ingredient label photos to analyze and save to your account.
          </p>
        </div>

        <div>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center rounded-md border border-white bg-white px-4 py-2 text-sm font-bold text-forest shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:scale-[1.02] hover:bg-ivory hover:shadow-md active:translate-y-0 active:scale-[0.98] active:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:pointer-events-none disabled:opacity-50 motion-reduce:transform-none"
          >
            {uploading ? "Uploading..." : "Capture Photo"}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
            aria-label="Upload photo capture"
          />
        </div>
      </div>

      {toast && (
        <div
          role="alert"
          aria-live="polite"
          className={`rounded-md border px-4 py-3 text-sm ${
            toast.type === "success"
              ? "border-green-300 bg-green-50 text-green-800"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          {toast.message}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-xl border border-neutral-200 bg-neutral-100"
            />
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-white p-6 space-y-3">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void fetchCaptures()}
            className="inline-flex items-center rounded-md border border-neutral-300 bg-neutral-50 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
          >
            Retry
          </button>
        </div>
      ) : captures.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-8 text-center space-y-3">
          <p className="text-base font-medium text-neutral-800">No captured photos yet</p>
          <p className="text-sm text-neutral-500">
            Click the <span className="font-bold text-forest">"Capture Photo"</span> button above to upload your first ingredient image.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {captures.map((capture) => {
            const fileName = getFileName(capture.blobName, capture.id);
            const { date, time } = formatDateTime(capture.createdAt);
            const isEditing = renamingId === capture.id;
            const isDeleting = deletingId === capture.id;
            const isConfirming = confirmDeleteId === capture.id;

            return (
              <div
                key={capture.id}
                className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs transition hover:shadow-md"
              >
                {/* Clickable Image Thumbnail to view full size */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveModalCapture(capture)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActiveModalCapture(capture);
                    }
                  }}
                  className="group relative h-48 w-full cursor-pointer bg-neutral-100 flex items-center justify-center overflow-hidden border-b border-neutral-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  title="Click to view full-sized picture"
                >
                  {capture.blobName ? (
                    <img
                      src={`/api/captures/${capture.id}/image`}
                      alt={fileName}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-neutral-400 p-4">
                      <span className="text-xs">No image preview</span>
                    </div>
                  )}

                  {/* Hover banner on thumbnail */}
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-neutral-900 shadow">
                      View Full Size
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                  <div>
                    {/* Rename Input or Title */}
                    {isEditing ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          disabled={renaming}
                          className="w-full rounded border border-blue-500 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void handleRename(capture.id);
                            if (e.key === "Escape") setRenamingId(null);
                          }}
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={renaming || !renameValue.trim()}
                            onClick={() => void handleRename(capture.id)}
                            className="rounded bg-blue-600 px-2 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                          >
                            {renaming ? "Saving..." : "Save"}
                          </button>
                          <button
                            type="button"
                            disabled={renaming}
                            onClick={() => setRenamingId(null)}
                            className="rounded border border-neutral-300 px-2 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className="truncate text-sm font-semibold text-neutral-900"
                          title={fileName}
                        >
                          {fileName}
                        </p>
                        <button
                          type="button"
                          onClick={() => startRenaming(capture)}
                          className="shrink-0 text-xs font-medium text-blue-600 hover:text-blue-800 hover:underline"
                        >
                          Rename
                        </button>
                      </div>
                    )}

                    <p className="mt-1 text-xs text-neutral-500">
                      <span className="font-medium text-neutral-700">Date:</span> {date}
                    </p>
                    <p className="text-xs text-neutral-500">
                      <span className="font-medium text-neutral-700">Time:</span> {time}
                    </p>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100">
                    <FavoriteButton captureId={capture.id} label={fileName} disabled={isDeleting} />
                    <span className="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-600 capitalize">
                      {capture.status}
                    </span>

                    <div className="flex items-center gap-2">
                      {/* Red Delete Button with confirmation */}
                      {isConfirming ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDelete(capture.id)}
                            className="rounded bg-red-600 px-2 py-1 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                          >
                            {isDeleting ? "..." : "Confirm"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded border border-neutral-300 bg-white px-1.5 py-1 text-xs text-neutral-600 hover:bg-neutral-100"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(capture.id)}
                          className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-600 hover:text-white"
                          title="Delete this capture photo"
                        >
                          Delete
                        </button>
                      )}

                      <a
                        href={`/analyze?captureId=${capture.id}`}
                        className="inline-flex items-center rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition"
                      >
                        Analyze &rarr;
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full-Sized Picture Modal / Lightbox */}
      {activeModalCapture && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-sized capture picture"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => {
            setActiveModalCapture(null);
            setRenamingId(null);
            setConfirmDeleteId(null);
          }}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-50 px-6 py-4">
              <div className="flex-1 mr-4">
                {renamingId === activeModalCapture.id ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      disabled={renaming}
                      className="rounded border border-blue-500 px-3 py-1 text-sm font-semibold text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void handleRename(activeModalCapture.id);
                        if (e.key === "Escape") setRenamingId(null);
                      }}
                    />
                    <button
                      type="button"
                      disabled={renaming || !renameValue.trim()}
                      onClick={() => void handleRename(activeModalCapture.id)}
                      className="rounded bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {renaming ? "Saving..." : "Save"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenamingId(null)}
                      className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <h3 className="truncate text-base font-bold text-neutral-900">
                      {getFileName(activeModalCapture.blobName, activeModalCapture.id)}
                    </h3>
                    <button
                      type="button"
                      onClick={() => startRenaming(activeModalCapture)}
                      className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 hover:border-blue-300 transition"
                    >
                      Rename
                    </button>
                  </div>
                )}
                <p className="mt-1 text-xs text-neutral-500">
                  {formatDateTime(activeModalCapture.createdAt).date} at{" "}
                  {formatDateTime(activeModalCapture.createdAt).time}
                </p>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => {
                  setActiveModalCapture(null);
                  setRenamingId(null);
                  setConfirmDeleteId(null);
                }}
                className="rounded-full p-2 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-800 transition"
                aria-label="Close modal"
              >
                <span className="text-xl font-bold leading-none">&times;</span>
              </button>
            </div>

            {/* Modal Body - Full Sized Picture */}
            <div className="flex min-h-[300px] max-h-[65vh] w-full items-center justify-center overflow-auto bg-neutral-900/5 p-4">
              {activeModalCapture.blobName ? (
                <img
                  src={`/api/captures/${activeModalCapture.id}/image`}
                  alt={getFileName(activeModalCapture.blobName, activeModalCapture.id)}
                  className="max-h-[62vh] max-w-full rounded-md object-contain shadow-sm"
                />
              ) : (
                <div className="p-12 text-center text-neutral-400">
                  <p>No image available</p>
                </div>
              )}
            </div>

            {/* Modal Footer - Actions */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-neutral-200 bg-neutral-50 px-6 py-4">
              <span className="rounded-full bg-neutral-200 px-3 py-1 text-xs font-medium text-neutral-700 capitalize">
                Status: {activeModalCapture.status}
              </span>

              <div className="flex items-center gap-3">
                {/* Red Delete Button in Modal with confirmation */}
                {confirmDeleteId === activeModalCapture.id ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-red-700">Delete photo?</span>
                    <button
                      type="button"
                      disabled={deletingId === activeModalCapture.id}
                      onClick={() => void handleDelete(activeModalCapture.id)}
                      className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700 transition"
                    >
                      {deletingId === activeModalCapture.id ? "Deleting..." : "Confirm Delete"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-600 hover:bg-neutral-100"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(activeModalCapture.id)}
                    className="inline-flex items-center rounded-md border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-600 hover:text-white"
                  >
                    Delete Picture
                  </button>
                )}

                <a
                  href={`/analyze?captureId=${activeModalCapture.id}`}
                  className="inline-flex items-center rounded-md bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                >
                  Analyze This Photo &rarr;
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
