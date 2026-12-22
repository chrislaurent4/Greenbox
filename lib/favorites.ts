import "server-only";
import { db } from "./db";
import { z } from "zod";
const owner = z.string().trim().min(1);
const key = z.object({ userId: owner, productId: z.number().int().positive() });
export function getFavorites(userId: string) {
  return db.favorite.findMany({ where: { userId: owner.parse(userId) } });
}
export function addFavorite(userId: string, productId: number) {
  return db.favorite.create({ data: key.parse({ userId, productId }) });
}
export function removeFavorite(userId: string, productId: number) {
  return db.favorite.delete({
    where: { userId_productId: key.parse({ userId, productId }) },
  });
}
