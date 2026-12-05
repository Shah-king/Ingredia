"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export interface PreferenceFlagItem {
  id: string;
  code: string;
  label: string;
  categoryScope: string | null;
}

interface PreferencesResponse {
  preferences: PreferenceFlagItem[];
  availableFlags?: PreferenceFlagItem[];
  error?: { code: string; message: string };
}

interface PreferenceGroup {
  parent: PreferenceFlagItem;
  children: PreferenceFlagItem[];
}

interface UserActionsAndPreferencesProps {
  userId: string;
}

function groupPreferenceFlags(flags: PreferenceFlagItem[]): PreferenceGroup[] {
  const parents: PreferenceFlagItem[] = [];
  const childrenByParent = new Map<string, PreferenceFlagItem[]>();

  for (const flag of flags) {
    const colonIndex = flag.code.indexOf(":");
    if (colonIndex === -1) {
      parents.push(flag);
    } else {
      const parentCode = flag.code.slice(0, colonIndex);
      const list = childrenByParent.get(parentCode) ?? [];
      list.push(flag);
      childrenByParent.set(parentCode, list);
    }
  }

  return parents.map((parent) => ({
    parent,
    children: childrenByParent.get(parent.code) ?? [],
  }));
}

export function UserActionsAndPreferences({ userId }: UserActionsAndPreferencesProps) {
  const panelId = "preferences-panel";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);
  const [availableFlags, setAvailableFlags] = useState<PreferenceFlagItem[]>([]);
  const [enabledIds, setEnabledIds] = useState<Set<string>>(new Set());
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const retryButtonRef = useRef<HTMLButtonElement | null>(null);
  const refreshEmptyButtonRef = useRef<HTMLButtonElement | null>(null);

  const groupedFlags = useMemo(() => groupPreferenceFlags(availableFlags), [availableFlags]);

  const fetchPreferences = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/preferences", {
        method: "GET",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as PreferencesResponse | null;
        throw new Error(body?.error?.message ?? `Failed to load preferences (${response.status})`);
      }

      const data = (await response.json()) as PreferencesResponse;
      const enabled = new Set((data.preferences ?? []).map((flag) => flag.id));
      const catalog =
        data.availableFlags && data.availableFlags.length > 0
          ? data.availableFlags
          : (data.preferences ?? []);

      setEnabledIds(enabled);
      setAvailableFlags(catalog);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load preferences.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPreferences();
  }, [fetchPreferences]);

  const toggleGroupExpanded = useCallback((code: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(code)) {
        next.delete(code);
      } else {
        next.add(code);
      }
      return next;
    });
  }, []);

  const toggleChildFlag = useCallback(
    async (
      child: PreferenceFlagItem,
      parent: PreferenceFlagItem,
      children: PreferenceFlagItem[],
    ) => {
      if (pendingIds.has(child.id)) return;

      const wasChildEnabled = enabledIds.has(child.id);
      const nextChildEnabled = !wasChildEnabled;

      const flagsToUpdate: Array<{ flag: PreferenceFlagItem; enable: boolean }> = [
        { flag: child, enable: nextChildEnabled },
      ];

      if (nextChildEnabled) {
        const otherChildrenChecked = children
          .filter((c) => c.id !== child.id)
          .every((c) => enabledIds.has(c.id));
        if (otherChildrenChecked && !enabledIds.has(parent.id)) {
          flagsToUpdate.push({ flag: parent, enable: true });
        }
      } else {
        if (enabledIds.has(parent.id)) {
          flagsToUpdate.push({ flag: parent, enable: false });
        }
      }

      if (flagsToUpdate.some((item) => pendingIds.has(item.flag.id))) return;

      setToastError(null);

      setEnabledIds((prev) => {
        const next = new Set(prev);
        for (const item of flagsToUpdate) {
          if (item.enable) next.add(item.flag.id);
          else next.delete(item.flag.id);
        }
        return next;
      });

      setPendingIds((prev) => {
        const next = new Set(prev);
        for (const item of flagsToUpdate) {
          next.add(item.flag.id);
        }
        return next;
      });

      const results = await Promise.allSettled(
        flagsToUpdate.map(async (item) => {
          const res = await fetch(`/api/preferences/${encodeURIComponent(item.flag.id)}`, {
            method: item.enable ? "PUT" : "DELETE",
          });
          if (!res.ok) {
            const body = (await res.json().catch(() => null)) as
              | { error?: { message?: string } }
              | null;
            throw new Error(
              body?.error?.message ?? `Could not update "${item.flag.label}" (${res.status})`,
            );
          }
        }),
      );

      const failedIds = new Set<string>();
      let errorMessage: string | null = null;
      results.forEach((res, i) => {
        if (res.status === "rejected") {
          failedIds.add(flagsToUpdate[i].flag.id);
          if (!errorMessage) {
            errorMessage =
              res.reason instanceof Error
                ? res.reason.message
                : `Could not update "${flagsToUpdate[i].flag.label}"`;
          }
        }
      });

      if (failedIds.size > 0) {
        setEnabledIds((prev) => {
          const rollback = new Set(prev);
          for (const item of flagsToUpdate) {
            if (failedIds.has(item.flag.id)) {
              if (item.enable) rollback.delete(item.flag.id);
              else rollback.add(item.flag.id);
            }
          }
          return rollback;
        });
        if (errorMessage) setToastError(errorMessage);
      }

      setPendingIds((prev) => {
        const next = new Set(prev);
        for (const item of flagsToUpdate) {
          next.delete(item.flag.id);
        }
        return next;
      });
    },
    [enabledIds, pendingIds],
  );

  const toggleGroup = useCallback(
    async (group: PreferenceGroup) => {
      const allFlags = [group.parent, ...group.children];
      if (allFlags.some((f) => pendingIds.has(f.id))) return;

      const isWholeCategoryMarked =
        enabledIds.has(group.parent.id) &&
        (group.children.length === 0 ||
          group.children.every((child) => enabledIds.has(child.id)));

      const nextEnabled = !isWholeCategoryMarked;

      const flagsToChange = allFlags.filter((f) =>
        nextEnabled ? !enabledIds.has(f.id) : enabledIds.has(f.id),
      );

      if (flagsToChange.length === 0) return;

      setToastError(null);

      setEnabledIds((prev) => {
        const next = new Set(prev);
        for (const f of flagsToChange) {
          if (nextEnabled) next.add(f.id);
          else next.delete(f.id);
        }
        return next;
      });

      setPendingIds((prev) => {
        const next = new Set(prev);
        for (const f of flagsToChange) {
          next.add(f.id);
        }
        return next;
      });

      const results = await Promise.allSettled(
        flagsToChange.map(async (flag) => {
          const res = await fetch(`/api/preferences/${encodeURIComponent(flag.id)}`, {
            method: nextEnabled ? "PUT" : "DELETE",
          });
          if (!res.ok) {
            const body = (await res.json().catch(() => null)) as
              | { error?: { message?: string } }
              | null;
            throw new Error(
              body?.error?.message ?? `Could not update "${flag.label}" (${res.status})`,
            );
          }
        }),
      );

      const failedIds = new Set<string>();
      let errorMessage: string | null = null;
      results.forEach((res, i) => {
        if (res.status === "rejected") {
          failedIds.add(flagsToChange[i].id);
          if (!errorMessage) {
            errorMessage =
              res.reason instanceof Error
                ? res.reason.message
                : `Could not update "${flagsToChange[i].label}"`;
          }
        }
      });

      if (failedIds.size > 0) {
        setEnabledIds((prev) => {
          const rollback = new Set(prev);
          for (const f of flagsToChange) {
            if (failedIds.has(f.id)) {
              if (nextEnabled) rollback.delete(f.id);
              else rollback.add(f.id);
            }
          }
          return rollback;
        });
        if (errorMessage) setToastError(errorMessage);
      }

      setPendingIds((prev) => {
        const next = new Set(prev);
        for (const f of flagsToChange) {
          next.delete(f.id);
        }
        return next;
      });
    },
    [enabledIds, pendingIds],
  );

  return (
    <div id="account-preferences" className="space-y-4">
      <div className="rounded-lg border border-neutral-200 bg-white p-4 shadow-xs">
        <div className="text-sm text-neutral-600">
          Signed in as{" "}
          <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-neutral-900">
            {userId}
          </code>
        </div>
      </div>

      <section
        id={panelId}
        aria-label={`Dietary and ingredient preferences for ${userId}`}
        className="space-y-4 rounded-lg border border-neutral-200 bg-neutral-50 p-6"
      >
        <div>
          <h2 className="text-lg font-semibold text-neutral-900">
            Preferences for <code className="text-sm font-mono">{userId}</code>
          </h2>
          <p className="text-sm text-neutral-600">
            Toggle ingredient categories or click an option to open its dropdown and select
            specific ingredients.
          </p>
        </div>

        {toastError && (
          <div
            role="alert"
            aria-live="assertive"
            className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {toastError}
          </div>
        )}

        {loading ? (
          <div aria-busy="true" aria-label="Loading preferences" className="space-y-2">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-12 animate-pulse rounded-md border border-neutral-200 bg-neutral-200/70"
              />
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="space-y-3 rounded-md border border-red-200 bg-white p-4">
            <p className="text-sm text-red-700">{error}</p>
            <button
              ref={retryButtonRef}
              type="button"
              onClick={() => void fetchPreferences()}
              className="inline-flex items-center rounded-md border border-neutral-300 bg-neutral-50 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Retry
            </button>
          </div>
        ) : groupedFlags.length === 0 ? (
          <div className="space-y-3 rounded-md border border-neutral-200 bg-white p-4">
            <p className="text-sm text-neutral-600">
              No preference flags found. Seed the database with{" "}
              <code className="rounded bg-neutral-100 px-1">pnpm db:seed</code> and refresh.
            </p>
            <button
              ref={refreshEmptyButtonRef}
              type="button"
              onClick={() => void fetchPreferences()}
              className="inline-flex items-center rounded-md border border-neutral-300 bg-neutral-50 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Refresh flags
            </button>
          </div>
        ) : (
          <ul className="space-y-2" role="list">
            {groupedFlags.map((group) => {
              const { parent, children } = group;
              const isWholeCategoryMarked =
                enabledIds.has(parent.id) &&
                (children.length === 0 || children.every((child) => enabledIds.has(child.id)));
              const selectedChildCount = children.filter((child) => enabledIds.has(child.id)).length;
              const isPartiallyMarked =
                !isWholeCategoryMarked && (enabledIds.has(parent.id) || selectedChildCount > 0);
              const isGroupPending = [parent, ...children].some((f) => pendingIds.has(f.id));
              const isExpanded = expandedGroups.has(parent.code);
              const dropdownId = `preference-dropdown-${parent.code}`;

              return (
                <li
                  key={parent.id}
                  className="overflow-hidden rounded-md border border-neutral-200 bg-white transition hover:border-neutral-300"
                >
                  <div className="flex items-center gap-3 px-4 py-3">
                    <input
                      ref={(el) => {
                        if (el) {
                          el.indeterminate = isPartiallyMarked;
                        }
                      }}
                      type="checkbox"
                      aria-label={parent.label}
                      checked={isWholeCategoryMarked}
                      disabled={isGroupPending}
                      onChange={() => void toggleGroup(group)}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded border-neutral-300 text-blue-600 focus:ring-blue-600"
                    />

                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={dropdownId}
                      onClick={() => toggleGroupExpanded(parent.code)}
                      className="flex flex-1 cursor-pointer items-center justify-between gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-neutral-900">{parent.label}</span>
                        {selectedChildCount > 0 && (
                          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                            {selectedChildCount} selected
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {parent.categoryScope && (
                          <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-600">
                            {parent.categoryScope}
                          </span>
                        )}
                        <span
                          aria-hidden="true"
                          className={`inline-block text-xs text-neutral-500 transition-transform ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        >
                          &#9662;
                        </span>
                      </div>
                    </button>
                  </div>

                  {isExpanded && (
                    <div
                      id={dropdownId}
                      className="border-t border-neutral-200 bg-neutral-50 px-4 py-3"
                    >
                      {children.length === 0 ? (
                        <p className="pl-7 text-xs text-neutral-500">
                          No specific options available for {parent.label}.
                        </p>
                      ) : (
                        <ul className="space-y-2 pl-7" role="list">
                          {children.map((child) => {
                            const childChecked = enabledIds.has(child.id);
                            const childPending = pendingIds.has(child.id);
                            return (
                              <li key={child.id}>
                                <label className="flex cursor-pointer items-center gap-3 rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm transition hover:border-neutral-300 focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-1">
                                  <input
                                    type="checkbox"
                                    checked={childChecked}
                                    disabled={childPending}
                                    onChange={() =>
                                      void toggleChildFlag(child, parent, children)
                                    }
                                    className="h-4 w-4 rounded border-neutral-300 text-blue-600 focus:ring-blue-600"
                                  />
                                  <span className="font-medium text-neutral-800">
                                    {child.label}
                                  </span>
                                </label>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
