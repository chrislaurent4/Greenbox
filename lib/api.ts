import "server-only";
import { auth } from "@/auth";
import { db } from "./db";
import { redirect } from "next/navigation";
import { subscription, frequency, products, orders } from "./schema";
import { z } from "zod";
export async function identity() {
  const session = await auth();
  if (!session?.user?.id || !session.user.sid) return null;
  const row = await db.session.findFirst({
    where: {
      id: session.user.sid,
      userId: session.user.id,
      expires: { gt: new Date() },
    },
    include: { user: true },
  });
  if (!row?.apiToken) redirect("/connexion");
  return {
    userId: row.userId,
    businessId: row.user.businessId,
    token: row.apiToken,
    name: row.user.name,
  };
}
export type Viewer = NonNullable<Awaited<ReturnType<typeof identity>>>;
export class Forbidden extends Error {}
async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  viewer?: Viewer,
  body?: object,
  cache = false,
) {
  const res = await fetch(process.env.API_BASE_URL + path, {
    method: body ? "PATCH" : "GET",
    headers: {
      ...(viewer ? { Authorization: "Bearer " + viewer.token } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(6000),
    ...(cache
      ? {
          cache: "force-cache",
          next: { tags: ["subscription"], revalidate: 60 },
        }
      : { cache: "no-store" }),
  }).catch(() => null);
  if (res?.status === 401) redirect("/connexion");
  if (res?.status === 403) throw new Forbidden();
  if (!res?.ok) throw Error("API unavailable");
  const result = schema.safeParse(await res.json().catch(() => null));
  if (!result.success) {
    console.error(
      "API contract mismatch",
      result.error.issues.map((i) => i.path.join(".")),
    );
    throw Error("Invalid data");
  }
  return result.data;
}
export async function details(v: Viewer, cache = true) {
  const sub = await request(
    "/api/subscriptions/" + v.businessId,
    subscription,
    v,
    undefined,
    cache,
  );
  if (sub.userId !== v.businessId) throw new Forbidden();
  return sub;
}
export const historyFor = (v: Viewer) =>
  request("/api/orders/" + v.businessId + "?limit=5", orders, v);
export const catalog = () => request("/api/products", products);
export const change = (v: Viewer, value: z.infer<typeof frequency>) =>
  request(
    "/api/subscriptions/" + v.businessId + "/frequency",
    z.object({ frequency: z.literal(value) }),
    v,
    { frequency: value },
  );
