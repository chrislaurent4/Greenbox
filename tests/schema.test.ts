import { it, expect } from "vitest";
import { subscription } from "../lib/schema";
const data = {
  id: 128,
  userId: 42,
  frequency: "weekly",
  status: "active",
  plan: "Bio",
  monthlyPrice: 89.9,
  nextDelivery: "2027-01-10",
};
it("accepts old and new API payloads", () => {
  for (const extra of [
    {},
    { pausedUntil: null },
    { pausedUntil: "2027-01-01" },
    { pausedUntil: "2027-01-01T10:00:00Z" },
  ])
    expect(subscription.safeParse({ ...data, ...extra }).success).toBe(true);
});
it("detects an invalid date", () =>
  expect(
    subscription.safeParse({ ...data, pausedUntil: "2027-02-31" }).success,
  ).toBe(false));
