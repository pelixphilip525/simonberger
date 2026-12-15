import { prisma } from "@/lib/db";
import { sendMail, siteUrl } from "@/lib/email";
import { getSettings } from "@/lib/settings";

const DAY_MS = 24 * 60 * 60 * 1000;
const SWEEP_MS = 10 * 60 * 1000;

let lastSweep = 0;
let inflight: Promise<void> | null = null;

/**
 * Look for basket lines older than a day that were never paid for, and tell the studio once.
 * Safe to call often — it runs at most every 10 minutes.
 */
export function sweepAbandonedCartsNow() {
  if (inflight) return inflight;
  if (Date.now() - lastSweep < SWEEP_MS) return Promise.resolve();
  lastSweep = Date.now();
  inflight = sweepAbandonedCarts().finally(() => {
    inflight = null;
  });
  return inflight;
}

async function sweepAbandonedCarts() {
  const cutoff = new Date(Date.now() - DAY_MS);
  const stale = await prisma.cartItem.findMany({
    where: {
      abandonNotifiedAt: null,
      createdAt: { lte: cutoff },
      cart: { userId: { not: null } },
    },
    include: {
      product: { select: { id: true, title: true, slug: true } },
      cart: { select: { userId: true } },
    },
    orderBy: { createdAt: "asc" },
    take: 100,
  });
  if (stale.length === 0) return;

  const userIds = [...new Set(stale.map((item) => item.cart.userId).filter((id): id is string => Boolean(id)))];
  const productIds = [...new Set(stale.map((item) => item.productId))];

  const [users, paidLines] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, email: true },
    }),
    prisma.orderItem.findMany({
      where: {
        productId: { in: productIds },
        order: { userId: { in: userIds }, paymentStatus: "PAID" },
      },
      select: { productId: true, order: { select: { userId: true } } },
    }),
  ]);

  const paid = new Set(
    paidLines
      .map((line) => (line.order.userId ? `${line.order.userId}:${line.productId}` : null))
      .filter((key): key is string => Boolean(key)),
  );
  const byId = new Map(users.map((user) => [user.id, user]));
  const now = new Date();

  const alreadyPaidIds = stale
    .filter((item) => item.cart.userId && paid.has(`${item.cart.userId}:${item.productId}`))
    .map((item) => item.id);
  if (alreadyPaidIds.length) {
    await prisma.cartItem.updateMany({
      where: { id: { in: alreadyPaidIds } },
      data: { abandonNotifiedAt: now },
    });
  }

  const pending = stale.filter(
    (item) => item.cart.userId && !paid.has(`${item.cart.userId}:${item.productId}`) && byId.has(item.cart.userId),
  );
  const grouped = new Map<string, typeof pending>();
  for (const item of pending) {
    const userId = item.cart.userId!;
    const list = grouped.get(userId) ?? [];
    list.push(item);
    grouped.set(userId, list);
  }

  if (grouped.size === 0) return;

  const settings = await getSettings();
  const studioEmail = settings.contact.email;

  for (const [userId, items] of grouped) {
    const user = byId.get(userId)!;
    const lines = items.map((item) => {
      const added = item.createdAt.toISOString().slice(0, 16).replace("T", " ");
      return `• ${item.product.title} (added ${added} UTC) — ${siteUrl()}/works/${item.product.slug}`;
    });
    const message = [
      `${user.name} (${user.email}) added the following work${items.length === 1 ? "" : "s"} to their basket and has not completed payment within 24 hours:`,
      "",
      ...lines,
      "",
      `Customer: ${siteUrl()}/admin/customers/${user.id}`,
    ].join("\n");

    await prisma.contactMessage.create({
      data: {
        name: user.name,
        email: user.email,
        topic: "Unpurchased basket",
        message,
        productId: items[0]?.product.id ?? null,
      },
    });

    if (studioEmail) {
      await sendMail({
        to: studioEmail,
        replyTo: user.email,
        subject: `Unpurchased basket — ${user.name}`,
        text: message,
      }).catch(() => undefined);
    }

    await prisma.cartItem.updateMany({
      where: { id: { in: items.map((item) => item.id) } },
      data: { abandonNotifiedAt: now },
    });

    // Cart recovery entitlement (DRAFT promotions stay inactive; entitlement waits for ACTIVE campaign).
    try {
      const settings = await prisma.promotionSettings.findUnique({ where: { id: "default" } });
      const cooldownDays = settings?.cartRecoveryCooldownDays ?? 30;
      const since = new Date(Date.now() - cooldownDays * DAY_MS);
      const recent = await prisma.customerEntitlement.findFirst({
        where: {
          userId,
          benefitType: "CART_RECOVERY",
          createdAt: { gte: since },
        },
      });
      if (!recent) {
        const promo = await prisma.promotion.findFirst({ where: { promotionType: "CART_RECOVERY" } });
        await prisma.customerEntitlement.create({
          data: {
            userId,
            promotionId: promo?.id,
            benefitType: "CART_RECOVERY",
            sourceType: "CART",
            benefitValue: promo?.discountValue ?? 5,
            status: "AVAILABLE",
            expiresAt: new Date(Date.now() + 7 * DAY_MS),
          },
        });
      }
    } catch {
      // Non-fatal — studio notification already sent.
    }
  }
}
