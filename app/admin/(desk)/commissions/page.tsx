import Link from "next/link";
import { prisma } from "@/lib/db";
import { statusLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CommissionsAdmin() {
  const rows = await prisma.commission.findMany({ where: { status: { not: "DRAFT" } }, orderBy: { createdAt: "desc" } });
  return (
    <div>
      <h1 className="font-serif text-5xl">Commissions</h1>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {rows.map((row) => (
          <li key={row.id} className="py-3">
            <Link href={`/admin/commissions/${row.id}`} className="font-serif text-2xl hover:text-teal">{row.reference}</Link>
            <p className="text-xs text-stone">{statusLabel(row.status)} · {row.paymentStatus}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
