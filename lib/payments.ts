import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { sendMail, siteUrl } from "@/lib/email";
import { randomBytes } from "crypto";
import { assertTxHash, fetchUsdRate, formatUnits, isTronWallet, unitsForUsd } from "@/lib/chain";
import { verifyOnChain } from "@/lib/verify-chain";
import { formatUsd, formatWhen } from "@/lib/utils";
import type { Commission, Order, WalletConfig } from "@prisma/client";

const MINUTES = () => Number(process.env.PAYMENT_INTENT_MINUTES || 30);

type Payable = {
  kind: "order" | "commission";
  id: string;
  reference: string;
  email: string;
  name: string;
  amountCents: number;
  summary: string;
};

async function payableFor(input: { orderId?: string; commissionId?: string }): Promise<Payable> {
  if (input.orderId) {
    const order = await prisma.order.findUnique({
      where: { id: input.orderId },
      include: { items: true },
    });
    if (!order) throw new Error("Order not found.");
    if (order.paymentStatus === "PAID") throw new Error("This order is already paid.");
    if (order.status === "CANCELLED") throw new Error("This order was cancelled.");
    if (order.totalCents == null) {
      throw new Error("This order has no payable total. Purchase again with calculated shipping.");
    }
    return {
      kind: "order",
      id: order.id,
      reference: order.reference,
      email: order.email,
      name: order.customerName,
      amountCents: order.totalCents,
      summary: order.items.map((item) => item.title).join(", "),
    };
  }
  if (input.commissionId) {
    const commission = await prisma.commission.findUnique({ where: { id: input.commissionId } });
    if (!commission) throw new Error("Commission not found.");
    if (commission.paymentStatus === "PAID") throw new Error("This commission is already paid.");
    if (commission.status === "CANCELLED" || commission.status === "DRAFT") {
      if (commission.status === "DRAFT" && commission.payableCents != null) {
        /* A confirmed amount can be paid before the final submit. */
      } else {
        throw new Error("This commission cannot be paid yet.");
      }
    }
    if (commission.payableCents == null) {
      throw new Error("Complete your delivery details so the payable total can be calculated.");
    }
    return {
      kind: "commission",
      id: commission.id,
      reference: commission.reference,
      email: contactEmail(commission),
      name: contactName(commission),
      amountCents: commission.payableCents,
      summary: "Custom commission",
    };
  }
  throw new Error("Nothing to pay.");
}

function contactEmail(commission: Commission) {
  const contact = commission.contact as { email?: string } | null;
  return contact?.email || "";
}

function contactName(commission: Commission) {
  const contact = commission.contact as { name?: string } | null;
  return contact?.name || "Collector";
}

export async function createPaymentIntent(input: {
  orderId?: string;
  commissionId?: string;
  walletId: string;
  method: "TRANSFER" | "WALLET";
}) {
  const payable = await payableFor(input);
  const wallet = await prisma.walletConfig.findFirst({ where: { id: input.walletId, active: true } });
  if (!wallet) throw new Error("That payment method is not available.");
  const rate = await fetchUsdRate(wallet.ratePair || wallet.tokenSymbol);
  const base = unitsForUsd(payable.amountCents, rate.rateText, wallet.decimals);
  if (base <= 0n) throw new Error("The token amount came out at zero. Payment was not started.");
  const pending = await prisma.payment.findMany({
    where: { status: { in: ["PENDING", "SUBMITTED"] } },
    select: { expectedUnits: true },
  });
  const used = new Set(pending.map((row) => row.expectedUnits));
  let salt = BigInt(randomBytes(2).readUInt16BE(0) % 9000) + 1n;
  let expected = base + salt;
  while (used.has(expected.toString())) {
    salt += 1n;
    expected = base + salt;
  }

  await prisma.payment.updateMany({
    where: {
      status: { in: ["PENDING", "SUBMITTED"] },
      ...(input.orderId ? { orderId: input.orderId } : { commissionId: input.commissionId }),
    },
    data: { status: "EXPIRED", failureReason: "Replaced by a new payment instruction." },
  });

  const expiresAt = new Date(Date.now() + MINUTES() * 60 * 1000);
  const payment = await prisma.payment.create({
    data: {
      orderId: input.orderId,
      commissionId: input.commissionId,
      walletConfigId: wallet.id,
      method: input.method,
      status: "PENDING",
      networkName: wallet.networkName,
      chainId: wallet.chainId,
      tokenSymbol: wallet.tokenSymbol,
      tokenContract: wallet.tokenContract,
      destination: wallet.address,
      amountCents: payable.amountCents,
      expectedUnits: expected.toString(),
      rateText: rate.rateText,
      rateSource: rate.rateSource,
      rateAt: rate.rateAt,
      expiresAt,
    },
  });

  if (input.orderId) {
    await prisma.order.update({ where: { id: input.orderId }, data: { paymentStatus: "PENDING" } });
  } else if (input.commissionId) {
    await prisma.commission.update({ where: { id: input.commissionId }, data: { paymentStatus: "PENDING" } });
  }

  return presentPayment(payment, wallet, payable);
}

export function presentPayment(
  payment: {
    id: string;
    method: string;
    status: string;
    networkName: string;
    chainId: number;
    tokenSymbol: string;
    tokenContract: string | null;
    destination: string;
    amountCents: number;
    expectedUnits: string;
    rateText: string;
    rateSource: string;
    rateAt: Date;
    expiresAt: Date;
    txHash: string | null;
    confirmations: number;
    failureReason: string | null;
    decimals?: number;
  },
  wallet: { decimals: number } | null,
  payable?: Payable,
) {
  const decimals = wallet?.decimals ?? payment.decimals ?? 18;
  return {
    id: payment.id,
    method: payment.method,
    status: payment.status,
    reference: payable?.reference,
    summary: payable?.summary,
    networkName: payment.networkName,
    chainId: payment.chainId,
    tokenSymbol: payment.tokenSymbol,
    tokenContract: payment.tokenContract,
    destination: payment.destination,
    usd: formatUsd(payment.amountCents),
    tokenAmount: formatUnits(BigInt(payment.expectedUnits), decimals),
    rateText: payment.rateText,
    rateSource: payment.rateSource,
    rateAt: payment.rateAt.toISOString(),
    expiresAt: payment.expiresAt.toISOString(),
    txHash: payment.txHash,
    confirmations: payment.confirmations,
    failureReason: payment.failureReason,
    expectedUnits: payment.expectedUnits,
  };
}

async function walletFor(payment: { walletConfigId: string | null; chainId: number }) {
  if (payment.walletConfigId) {
    const wallet = await prisma.walletConfig.findUnique({ where: { id: payment.walletConfigId } });
    if (wallet) return wallet;
  }
  return prisma.walletConfig.findFirst({ where: { chainId: payment.chainId, active: true } });
}

export async function submitPaymentHash(input: { paymentId: string; txHash: string; fromAddress?: string }) {
  const payment = await prisma.payment.findUnique({ where: { id: input.paymentId } });
  if (!payment) throw new Error("Payment not found.");
  const hash = assertTxHash(input.txHash, { tron: isTronWallet(payment) });
  if (payment.status === "CONFIRMED") return reload(payment.id);
  if (payment.txHash && payment.txHash.toLowerCase() !== hash.toLowerCase()) {
    throw new Error("A different transaction is already attached to this payment.");
  }
  const existing = await prisma.payment.findFirst({
    where: { txHash: hash, NOT: { id: payment.id } },
  });
  if (existing) throw new Error("This transaction has already been used.");

  await prisma.payment.update({
    where: { id: payment.id },
    data: { txHash: hash, fromAddress: input.fromAddress || null, status: "SUBMITTED", failureReason: null },
  });
  return verifyPayment(payment.id);
}

export async function verifyPayment(paymentId: string, options?: { ignoreExpiry?: boolean; actorId?: string }) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment) throw new Error("Payment not found.");
  if (payment.status === "CONFIRMED") return reload(payment.id);
  if (!payment.txHash) throw new Error("No transaction hash has been submitted.");

  const wallet = await walletFor(payment);
  if (!wallet) throw new Error("No RPC configuration is available for this network.");

  const expired = payment.expiresAt.getTime() < Date.now();
  let check;
  try {
    check = await verifyOnChain({
      rpcUrl: wallet.rpcUrl,
      chainId: payment.chainId,
      txHash: assertTxHash(payment.txHash, { tron: isTronWallet(payment) }),
      destination: payment.destination,
      tokenContract: payment.tokenContract,
      expectedUnits: BigInt(payment.expectedUnits),
      minConfirmations: wallet.minConfirmations,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Verification failed.";
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED", failureReason: reason },
    });
    return reload(payment.id);
  }

  if (check.ok && expired && !options?.ignoreExpiry && check.minedAt && check.minedAt > payment.expiresAt) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "LATE_REVIEW",
        confirmations: check.confirmations,
        receivedUnits: check.receivedUnits,
        failureReason: "The transfer arrived after the payment window. It is waiting for the studio to accept it.",
      },
    });
    return reload(payment.id);
  }

  if (!check.ok && check.reason === "AMOUNT_MISMATCH") {
    const claimed = await prisma.payment.findFirst({
      where: {
        expectedUnits: check.receivedUnits,
        NOT: { id: payment.id },
        status: { in: ["PENDING", "SUBMITTED", "CONFIRMED", "LATE_REVIEW"] },
      },
    });
    if (claimed) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { txHash: null, status: "PENDING", failureReason: null, receivedUnits: null },
      });
      throw new Error("This transaction matches a different payment instruction.");
    }
    const baseUnits = unitsForUsd(payment.amountCents, payment.rateText, wallet.decimals);
    const received = BigInt(check.receivedUnits);
    const manual = received >= baseUnits;
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: manual ? "LATE_REVIEW" : "FAILED",
        confirmations: check.confirmations,
        receivedUnits: check.receivedUnits,
        failureReason: manual
          ? "Funds reached the studio wallet, but the amount does not match this payment instruction. It is waiting for the studio."
          : "The amount received is lower than the amount due.",
      },
    });
    return reload(payment.id);
  }

  if (!check.ok && check.status === "PENDING") {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "SUBMITTED", confirmations: check.confirmations, receivedUnits: check.receivedUnits, failureReason: check.reason },
    });
    return reload(payment.id);
  }

  if (!check.ok) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED", confirmations: check.confirmations, receivedUnits: check.receivedUnits, failureReason: check.reason },
    });
    if (payment.orderId) await prisma.order.update({ where: { id: payment.orderId }, data: { paymentStatus: "FAILED" } });
    if (payment.commissionId) await prisma.commission.update({ where: { id: payment.commissionId }, data: { paymentStatus: "FAILED" } });
    return reload(payment.id);
  }

  await markPaid(payment.id, check, options?.actorId);
  return reload(payment.id);
}

async function markPaid(
  paymentId: string,
  check: { confirmations: number; receivedUnits: string },
  actorId?: string,
) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.status === "CONFIRMED") return;

  await prisma.$transaction(async (tx) => {
    const updated = await tx.payment.updateMany({
      where: { id: paymentId, status: { in: ["PENDING", "SUBMITTED", "FAILED", "LATE_REVIEW"] } },
      data: {
        status: "CONFIRMED",
        confirmations: check.confirmations,
        receivedUnits: check.receivedUnits,
        verifiedAt: new Date(),
        failureReason: null,
      },
    });
    if (updated.count === 0) return;

    if (payment.orderId) {
      const order = await tx.order.findUnique({ where: { id: payment.orderId }, include: { items: true } });
      if (!order) return;
      await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: "PAID",
          status: order.status === "RECEIVED" ? "PAYMENT_CONFIRMED" : order.status,
        },
      });
      await tx.statusEvent.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: order.status === "RECEIVED" ? "PAYMENT_CONFIRMED" : order.status,
          note: "Payment confirmed on-chain.",
          actorId,
        },
      });
      for (const item of order.items) {
        if (item.unitPriceCents == null) continue;
        await tx.product.update({
          where: { id: item.productId },
          data: { availability: "SOLD", reservedOrderId: null, reservedUntil: null },
        });
      }
    }

    if (payment.commissionId) {
      const commission = await tx.commission.findUnique({ where: { id: payment.commissionId } });
      if (!commission) return;
      const next = ["DRAFT", "SUBMITTED", "IN_REVIEW", "QUOTED"].includes(commission.status)
        ? "PAYMENT_CONFIRMED"
        : commission.status;
      await tx.commission.update({
        where: { id: commission.id },
        data: { paymentStatus: "PAID", status: next },
      });
      await tx.statusEvent.create({
        data: {
          commissionId: commission.id,
          fromStatus: commission.status,
          toStatus: next,
          note: "Payment confirmed on-chain.",
          actorId,
        },
      });
    }
  });

  await audit({
    actorId,
    action: "payment.confirmed",
    entityType: "Payment",
    entityId: paymentId,
    metadata: { txHash: payment.txHash, receivedUnits: check.receivedUnits },
  });

  if (payment.orderId) {
    try {
      const order = await prisma.order.findUnique({
        where: { id: payment.orderId },
        include: { promotionSnapshot: true },
      });
      if (order?.promotionSnapshot) {
        const snap = order.promotionSnapshot;
        const appliedDiscounts = (snap.appliedDiscounts as Array<{
          promotionId: string;
          promotionType: string;
          savingsCents: number;
        }>) || [];
        const appliedBenefits = (snap.appliedBenefits as Array<{ kind: string; promotionId?: string }>) || [];
        const original = snap.originalAmounts as { subtotal?: number };
        const { finalizeOrderPromotions } = await import("@/lib/acquisition-benefits");
        await finalizeOrderPromotions({
          orderId: order.id,
          userId: order.userId,
          snapshotId: snap.id,
          appliedDiscounts,
          appliedBenefits,
          originalSubtotalCents: original.subtotal ?? order.subtotalCents,
        });
      } else if (order) {
        const { finalizeOrderPromotions } = await import("@/lib/acquisition-benefits");
        await finalizeOrderPromotions({
          orderId: order.id,
          userId: order.userId,
          appliedDiscounts: [],
          appliedBenefits: [],
          originalSubtotalCents: order.subtotalCents,
        });
      }
    } catch {
      // Promotion finalization must not block payment confirmation.
    }
  }

  const fresh = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { order: true, commission: true },
  });
  if (!fresh) return;
  const reference = fresh.order?.reference || fresh.commission?.reference || fresh.id;
  const email = fresh.order?.email || (fresh.commission ? contactEmail(fresh.commission) : "");
  if (email) {
    await sendMail({
      to: email,
      subject: `Payment confirmed ${reference}`,
      text: `Payment for ${reference} is confirmed.\n\nAmount: ${formatUsd(fresh.amountCents)}\nNetwork: ${fresh.networkName}\nTransaction: ${fresh.txHash}\n\n${siteUrl()}/account`,
    }).catch(() => undefined);
  }
}

async function reload(paymentId: string) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId }, include: { wallet: true } });
  if (!payment) throw new Error("Payment not found.");
  return presentPayment(payment, payment.wallet);
}

export async function activeWallets() {
  const rows = await prisma.walletConfig.findMany({
    where: { active: true },
    orderBy: { label: "asc" },
    select: {
      id: true,
      label: true,
      chainId: true,
      networkName: true,
      tokenSymbol: true,
      tokenContract: true,
      decimals: true,
      minConfirmations: true,
    },
  });
  return rows;
}

export function paymentWindowLabel(date: Date) {
  return formatWhen(date, true);
}

export type { Order, WalletConfig };
