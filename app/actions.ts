"use server";
import { identity, Forbidden, details, change, catalog } from "@/lib/api";
import { addFavorite, removeFavorite } from "@/lib/favorites";
import { frequency } from "@/lib/schema";
import { z } from "zod";
import { revalidatePath, revalidateTag } from "next/cache";
import { unstable_rethrow } from "next/navigation";
type State = {
  success: boolean;
  message?: string;
  errors?: Record<string, string[]>;
};
const path = "/espace-client/mon-abonnement";
const denied = { success: false, message: "Accès refusé." };
function failure(e: unknown) {
  unstable_rethrow(e);
  return e instanceof Forbidden
    ? denied
    : { success: false, message: "Modification impossible. Réessayez." };
}
export async function updateFrequency(
  _: State,
  data: FormData,
): Promise<State> {
  try {
    const v = await identity();
    if (!v) return denied;
    const current = await details(v, false);
    if (
      current.status !== "active" ||
      data.has("userId") ||
      data.has("subscriptionId")
    )
      return denied;
    const parsed = z
      .object({ frequency })
      .safeParse({
        frequency:
          data.getAll("frequency").length === 1 ? data.get("frequency") : null,
      });
    if (!parsed.success)
      return {
        success: false,
        errors: { frequency: ["Fréquence non valide."] },
      };
    await change(v, parsed.data.frequency);
  } catch (e) {
    return failure(e);
  }
  revalidateTag("subscription");
  revalidatePath(path);
  return { success: true, message: "Fréquence enregistrée." };
}
export async function favorite(_: State, data: FormData): Promise<State> {
  try {
    const v = await identity();
    if (!v || data.has("userId")) return denied;
    const parsed = z
      .object({
        productId: z.coerce.number().int().positive(),
        intent: z.enum(["add", "remove"]),
      })
      .safeParse({
        productId: data.get("productId"),
        intent: data.get("intent"),
      });
    if (!parsed.success) return denied;
    const { productId, intent } = parsed.data;
    if (intent === "add") {
      if (!(await catalog()).some((p) => p.id === productId)) return denied;
      await addFavorite(v.userId, productId);
    } else await removeFavorite(v.userId, productId);
  } catch (e) {
    return failure(e);
  }
  revalidatePath(path);
  return { success: true };
}
