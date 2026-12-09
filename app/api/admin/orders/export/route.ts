import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  await requireAdmin();
  const orders = await prisma.order.findMany({ orderBy: { createdAt: "desc" }, include: { items: true } });
  const header = ["reference", "date", "name", "email", "kind", "status", "payment", "total_cents", "items"];
  const lines = orders.map((order) => [
    order.reference,
    order.createdAt.toISOString(),
    csv(order.customerName),
    csv(order.email),
    order.kind,
    order.status,
    order.paymentStatus,
    order.totalCents ?? "",
    csv(order.items.map((item) => item.title).join("; ")),
  ].join(","));
  return new Response([header.join(","), ...lines].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=orders.csv",
    },
  });
}

function csv(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}
