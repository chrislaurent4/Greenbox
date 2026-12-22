import { vi, it, expect, beforeEach } from "vitest";
import { updateFrequency } from "../app/actions";
const api = vi.hoisted(() => ({
  identity: vi.fn(),
  details: vi.fn(),
  change: vi.fn(),
  Forbidden: class extends Error {},
}));
vi.mock("@/lib/api", () => api);
vi.mock("@/lib/favorites", () => ({}));
vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));
beforeEach(() => {
  vi.clearAllMocks();
  api.identity.mockResolvedValue({ businessId: 42 });
  api.details.mockResolvedValue({ userId: 42, status: "active" });
});
const submit = (data: Record<string, string>) => {
  const form = new FormData();
  for (const [k, v] of Object.entries(data)) form.append(k, v);
  return updateFrequency({ success: false }, form);
};
it("denies a direct action call without a session", async () => {
  api.identity.mockResolvedValueOnce(null);
  expect((await submit({ frequency: "weekly" })).success).toBe(false);
  expect(api.details).not.toHaveBeenCalled();
  expect(api.change).not.toHaveBeenCalled();
});
it("rejects a submitted owner", async () => {
  expect((await submit({ userId: "43", frequency: "monthly" })).success).toBe(
    false,
  );
  expect(api.change).not.toHaveBeenCalled();
});
it("rejects invalid frequency without a write", async () => {
  expect(
    (await submit({ frequency: "daily" })).errors?.frequency,
  ).toBeDefined();
  expect(api.change).not.toHaveBeenCalled();
});
it("hides details of a 403", async () => {
  api.change.mockRejectedValueOnce(new api.Forbidden("private detail"));
  expect(await submit({ frequency: "monthly" })).toEqual({
    success: false,
    message: "Accès refusé.",
  });
});
