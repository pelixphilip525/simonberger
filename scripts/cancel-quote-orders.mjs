import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/** Close legacy quote / acquisition orders that required admin price approval. */
const result = await prisma.order.updateMany({
  where: {
    paymentStatus: { in: ["NOT_REQUIRED", "AWAITING_QUOTE"] },
    status: { not: "CANCELLED" },
  },
  data: {
    status: "CANCELLED",
    customerNote: "Closed: studio quote approval retired. Collectors now pay listed price + shipping directly.",
  },
});

console.log("Cancelled legacy quote/approval orders:", result.count);
await prisma.$disconnect();
