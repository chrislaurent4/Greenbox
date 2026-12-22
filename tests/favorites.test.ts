import { vi, it, expect, beforeEach } from "vitest";
import { getFavorites, addFavorite, removeFavorite } from "../lib/favorites";
import { db } from "../lib/db";
vi.mock("server-only", () => ({}));
vi.mock("../lib/db", () => ({
  db: { favorite: { findMany: vi.fn(), create: vi.fn(), delete: vi.fn() } },
}));
const f = vi.mocked(db.favorite);
const row = { userId: "alice", productId: 3, createdAt: new Date() };
beforeEach(() => {
  vi.clearAllMocks();
});
it("reads only the owner’s favorites", async () => {
  f.findMany.mockResolvedValue([row]);
  expect(await getFavorites("alice")).toEqual([row]);
  expect(f.findMany).toHaveBeenCalledWith({ where: { userId: "alice" } });
});
it("creates the selected link", async () => {
  f.create.mockResolvedValue(row);
  expect(await addFavorite("alice", 3)).toEqual(row);
  expect(f.create).toHaveBeenCalledWith({
    data: { userId: "alice", productId: 3 },
  });
});
it("deletes only the composite key", async () => {
  f.delete.mockResolvedValue(row);
  expect(await removeFavorite("alice", 3)).toEqual(row);
  expect(f.delete).toHaveBeenCalledWith({
    where: { userId_productId: { userId: "alice", productId: 3 } },
  });
});
it("rejects invalid input before querying", () => {
  expect(() => getFavorites("")).toThrow();
  expect(() => addFavorite(" ", 1)).toThrow();
  expect(() => removeFavorite("alice", -1)).toThrow();
  for (const spy of Object.values(f)) expect(spy).not.toHaveBeenCalled();
});
