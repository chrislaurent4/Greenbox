import { z } from "zod";
export const frequency = z.enum(["weekly", "biweekly", "monthly"]);
export const labels = {
  weekly: "Hebdomadaire",
  biweekly: "Toutes les deux semaines",
  monthly: "Mensuelle",
};
export const id = z.number().int().positive();
export const subscription = z.object({
  id,
  userId: id,
  plan: z.string().min(1),
  frequency,
  nextDelivery: z.iso.date(),
  status: z.enum(["active", "paused", "cancelled"]),
  monthlyPrice: z.number().nonnegative(),
  pausedUntil: z
    .union([z.iso.date(), z.iso.datetime({ offset: true })])
    .nullable()
    .optional(),
});
export type Subscription = z.infer<typeof subscription>;
export const orders = z
  .array(
    z.object({
      id,
      date: z.iso.date(),
      total: z.number().nonnegative(),
      items: z.number().int().nonnegative(),
      status: z.enum(["delivered", "pending", "cancelled"]),
    }),
  )
  .max(5);
export const products = z.array(z.object({ id, name: z.string().min(1) }));
