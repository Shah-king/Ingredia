import { describe, expect, it, vi } from "vitest";
import type { FavoriteView } from "@project/domain";
import { createFavoritesStore } from "../../apps/web/components/favorites/store";

function favorite(id = "cap-1", createdAt = "2026-01-01T00:00:00.000Z"): FavoriteView {
  return { userId: "owner", captureId: id, capture: {
    id, source: "camera", status: "uploaded", blobName: `${id}/label.png`, rawText: null,
    createdAt, updatedAt: createdAt, items: [],
  } };
}

function deferred() {
  let resolve!: (value: Response) => void;
  const promise = new Promise<Response>((done) => { resolve = done; });
  return { promise, resolve };
}

describe("shared favorites state", () => {
  it("does not fetch per subscriber and exposes stable loading/empty snapshots", async () => {
    const network = vi.fn<typeof fetch>().mockResolvedValue(Response.json([]));
    const store = createFavoritesStore(network);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.subscribe(() => {});
    expect(store.getSnapshot().phase).toBe("loading");
    expect(store.getSnapshot()).toBe(store.getSnapshot());
    expect(network).not.toHaveBeenCalled();
    await store.reload();
    expect(network).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot().phase).toBe("ready");
    expect(store.getSnapshot().ids.size).toBe(0);
    expect(listener).toHaveBeenCalled();
    unsubscribe();
  });

  it("retries failed initial loading without pretending stars are known", async () => {
    const network = vi.fn<typeof fetch>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(Response.json([favorite()]));
    const store = createFavoritesStore(network);
    expect(await store.reload()).toBe(false);
    expect(store.getSnapshot().phase).toBe("error");
    await store.toggle("cap-1");
    expect(network).toHaveBeenCalledTimes(1);
    await store.reload();
    expect(store.getSnapshot().phase).toBe("ready");
    expect(store.getSnapshot().ids.has("cap-1")).toBe(true);
  });

  it("optimistically favorites once while pending, using an encoded id and no user payload", async () => {
    const write = deferred();
    const network = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json([])).mockReturnValueOnce(write.promise);
    const store = createFavoritesStore(network);
    await store.reload();
    const saved = store.toggle("cap/a");
    expect(store.getSnapshot().ids.has("cap/a")).toBe(true);
    expect(store.getSnapshot().pending.has("cap/a")).toBe(true);
    await store.toggle("cap/a");
    expect(network).toHaveBeenCalledTimes(2);
    expect(network.mock.calls[1]).toEqual(["/api/captures/cap%2Fa/favorite", { method: "POST" }]);
    write.resolve(Response.json(favorite("cap/a"), { status: 201 }));
    await saved;
    expect(store.getSnapshot().rows[0].captureId).toBe("cap/a");
    expect(store.getSnapshot().pending.size).toBe(0);
  });

  it("optimistically unfavorites while keeping the capture response intact", async () => {
    const row = favorite();
    const original = JSON.stringify(row);
    const write = deferred();
    const network = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json([row])).mockReturnValueOnce(write.promise);
    const store = createFavoritesStore(network);
    await store.reload();
    const removed = store.toggle("cap-1");
    expect(store.getSnapshot().ids.has("cap-1")).toBe(false);
    expect(network.mock.calls[1]).toEqual(["/api/captures/cap-1/favorite", { method: "DELETE" }]);
    write.resolve(new Response(null, { status: 204 }));
    await removed;
    expect(store.getSnapshot().rows).toEqual([]);
    expect(JSON.stringify(row)).toBe(original);
  });

  it("restores a failed removal from authoritative server data and shows an error", async () => {
    const network = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json([favorite()]))
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
      .mockResolvedValueOnce(Response.json([favorite()]));
    const store = createFavoritesStore(network);
    await store.reload();
    await store.toggle("cap-1");
    expect(store.getSnapshot().ids.has("cap-1")).toBe(true);
    expect(store.getSnapshot().rows).toHaveLength(1);
    expect(store.getSnapshot().errors["cap-1"]).toContain("request failed");
    expect(store.getSnapshot().pending.size).toBe(0);
  });

  it("reconciles a network error where the server actually completed the write", async () => {
    const network = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json([]))
      .mockRejectedValueOnce(new Error("connection dropped after commit"))
      .mockResolvedValueOnce(Response.json([favorite()]));
    const store = createFavoritesStore(network);
    await store.reload();
    await store.toggle("cap-1");
    expect(store.getSnapshot().ids.has("cap-1")).toBe(true);
    expect(store.getSnapshot().phase).toBe("ready");
    expect(store.getSnapshot().unconfirmed.size).toBe(0);
  });

  it("marks failed reconciliation unconfirmed until a successful retry", async () => {
    const network = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json([]))
      .mockRejectedValueOnce(new Error("offline"))
      .mockRejectedValueOnce(new Error("still offline"))
      .mockResolvedValueOnce(Response.json([favorite()]));
    const store = createFavoritesStore(network);
    await store.reload();
    await store.toggle("cap-1");
    expect(store.getSnapshot().phase).toBe("error");
    expect(store.getSnapshot().unconfirmed.has("cap-1")).toBe(true);
    await store.toggle("cap-1");
    expect(network).toHaveBeenCalledTimes(3);
    await store.reload();
    expect(store.getSnapshot().phase).toBe("ready");
    expect(store.getSnapshot().unconfirmed.size).toBe(0);
    expect(store.getSnapshot().errors).toEqual({});
  });

  it.each(["list", "write"])("handles a 401 during %s without retrying private requests", async (where) => {
    const network = vi.fn<typeof fetch>();
    if (where === "write") network.mockResolvedValueOnce(Response.json([]));
    network.mockResolvedValueOnce(new Response(null, { status: 401 }));
    const store = createFavoritesStore(network);
    await store.reload();
    if (where === "write") await store.toggle("cap-1");
    expect(store.getSnapshot().phase).toBe("unauthorized");
    const calls = network.mock.calls.length;
    await store.toggle("cap-1");
    expect(network).toHaveBeenCalledTimes(calls);
  });

  it.each(["POST", "DELETE"])("reconciles stale %s state without changing API semantics", async (method) => {
    const adding = method === "POST";
    const network = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(adding ? [] : [favorite()]))
      .mockResolvedValueOnce(new Response(null, { status: adding ? 409 : 404 }))
      .mockResolvedValueOnce(Response.json(adding ? [favorite()] : []));
    const store = createFavoritesStore(network);
    await store.reload();
    await store.toggle("cap-1");
    expect(store.getSnapshot().ids.has("cap-1")).toBe(adding);
    expect(store.getSnapshot().errors).toEqual({});
  });

  it("keeps captures independent while one failure reconciles another pending write", async () => {
    const first = deferred();
    const second = deferred();
    const network = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json([]))
      .mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
      .mockResolvedValueOnce(Response.json([]));
    const store = createFavoritesStore(network);
    await store.reload();
    const a = store.toggle("a");
    const b = store.toggle("b");
    first.resolve(new Response(null, { status: 500 }));
    await a;
    expect(store.getSnapshot().ids.has("a")).toBe(false);
    expect(store.getSnapshot().ids.has("b")).toBe(true);
    expect(store.getSnapshot().pending.has("b")).toBe(true);
    second.resolve(Response.json(favorite("b"), { status: 201 }));
    await b;
    expect(store.getSnapshot().rows.map((row) => row.captureId)).toEqual(["b"]);
  });

  it("orders initial and newly created favorites by capture date and id", async () => {
    const old = favorite("old");
    const a = favorite("a", "2026-02-01T00:00:00.000Z");
    const b = favorite("b", "2026-02-01T00:00:00.000Z");
    const network = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json([old, b]))
      .mockResolvedValueOnce(Response.json(a, { status: 201 }));
    const store = createFavoritesStore(network);
    await store.reload();
    await store.toggle("a");
    expect(store.getSnapshot().rows.map((row) => row.captureId)).toEqual(["a", "b", "old"]);
  });

  it("does not resurrect a deleted capture from an in-flight write or refresh", async () => {
    const write = deferred();
    const network = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json([]))
      .mockReturnValueOnce(write.promise).mockResolvedValueOnce(Response.json([favorite()]));
    const store = createFavoritesStore(network);
    await store.reload();
    const pending = store.toggle("cap-1");
    store.forget("cap-1");
    write.resolve(Response.json(favorite(), { status: 201 }));
    await pending;
    await store.reload();
    expect(store.getSnapshot().ids.has("cap-1")).toBe(false);
    expect(store.getSnapshot().rows).toEqual([]);
  });

  it("ignores stale list responses after cancellation", async () => {
    const initial = deferred();
    const network = vi.fn<typeof fetch>().mockReturnValueOnce(initial.promise)
      .mockResolvedValueOnce(Response.json([]));
    const store = createFavoritesStore(network);
    const stale = store.reload();
    store.cancel();
    await store.reload();
    initial.resolve(Response.json([favorite()]));
    await stale;
    expect(store.getSnapshot().ids.size).toBe(0);
  });

  it("does not let a refresh started during a write overwrite its confirmed result", async () => {
    const write = deferred();
    const refresh = deferred();
    const network = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json([]))
      .mockReturnValueOnce(write.promise).mockReturnValueOnce(refresh.promise);
    const store = createFavoritesStore(network);
    await store.reload();
    const save = store.toggle("cap-1");
    const staleRead = store.reload();
    write.resolve(Response.json(favorite(), { status: 201 }));
    await save;
    refresh.resolve(Response.json([]));
    await staleRead;
    expect(store.getSnapshot().ids.has("cap-1")).toBe(true);
    expect(store.getSnapshot().rows.map((row) => row.captureId)).toEqual(["cap-1"]);
  });
});
