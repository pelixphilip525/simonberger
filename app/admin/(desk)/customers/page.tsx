import Link from "next/link";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const users = await prisma.user.findMany({ where: { role: "CUSTOMER" }, orderBy: { createdAt: "desc" }, include: { _count: { select: { orders: true, commissions: true } } } });
  return (
    <div>
      <h1 className="font-serif text-5xl">Customers</h1>
      <table className="mt-6 w-full text-left text-sm">
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-t border-line">
              <td className="py-3"><Link href={`/admin/customers/${user.id}`}>{user.name}</Link></td>
              <td>{user.email}</td>
              <td>{user._count.orders} orders</td>
              <td>{user._count.commissions} commissions</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
