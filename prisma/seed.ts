import "dotenv/config";
import { PrismaClient } from "../generated/client/client";
import { PrismaPg } from "@prisma/adapter-pg";
if (
  process.env.VERCEL ||
  new URL(process.env.DATABASE_URL!).host !== "127.0.0.1:5456"
)
  throw Error("Local demo only");
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
try {
  const user = await db.user.upsert({
    where: { email: "demo@example.test" },
    update: {},
    create: {
      email: "demo@example.test",
      businessId: 42,
      name: "Camille Martin",
    },
  });
  await db.favorite.createMany({
    data: [1, 3].map((productId) => ({ userId: user.id, productId })),
    skipDuplicates: true,
  });
} finally {
  await db.$disconnect();
}
