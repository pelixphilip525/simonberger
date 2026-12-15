import { prisma } from "@/lib/db";
import { AmbassadorsAdmin } from "@/components/admin/ambassadors-admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Art Ambassadors" };

export default async function AdminAmbassadorsPage() {
  const [applications, profiles] = await Promise.all([
    prisma.ambassadorApplication.findMany({
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.ambassadorProfile.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        _count: { select: { attributions: true } },
      },
      orderBy: { approvedAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#62645F]">Promotions</p>
        <h1 className="mt-2 font-serif text-3xl font-medium">Art Ambassadors</h1>
      </div>
      <AmbassadorsAdmin
        applications={applications.map((a) => ({
          id: a.id,
          userId: a.userId,
          name: a.user.name,
          email: a.user.email,
          status: a.status,
          content: a.applicationContent,
          createdAt: a.createdAt.toISOString(),
        }))}
        profiles={profiles.map((p) => ({
          id: p.id,
          userId: p.userId,
          name: p.user.name,
          email: p.user.email,
          status: p.status,
          referralCode: p.referralCode,
          discountPercentage: p.discountPercentage,
          attributions: p._count.attributions,
        }))}
      />
    </div>
  );
}
