import crypto from "crypto";
import { prisma } from "@/lib/db";

export type BalanceDepositRow = {
  id: string;
  userId: string;
  userName?: string | null;
  userEmail?: string | null;
  walletId: string | null;
  networkName: string;
  tokenSymbol: string;
  destination: string;
  requestedCents: number;
  creditedCents: number | null;
  txHash: string | null;
  fromAddress: string | null;
  note: string | null;
  status: "PENDING" | "CREDITED" | "REJECTED";
  reviewedAt: string | null;
  adminNote: string | null;
  createdAt: string;
};

export type BalanceTransactionRow = {
  id: string;
  userId: string;
  type: "DEPOSIT" | "PURCHASE";
  amountCents: number;
  balanceAfterCents: number;
  reference: string | null;
  description: string | null;
  createdAt: string;
};

let ensured = false;

export async function ensureBalanceTables() {
  if (ensured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "AccountBalance" (
      "userId" TEXT PRIMARY KEY,
      "balanceCents" INTEGER NOT NULL DEFAULT 0,
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "BalanceDeposit" (
      "id" TEXT PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "walletId" TEXT,
      "networkName" TEXT NOT NULL,
      "tokenSymbol" TEXT NOT NULL,
      "destination" TEXT NOT NULL,
      "requestedCents" INTEGER NOT NULL,
      "creditedCents" INTEGER,
      "txHash" TEXT,
      "fromAddress" TEXT,
      "note" TEXT,
      "status" TEXT NOT NULL DEFAULT 'PENDING',
      "reviewedById" TEXT,
      "reviewedAt" TIMESTAMPTZ,
      "adminNote" TEXT,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "BalanceTransaction" (
      "id" TEXT PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "type" TEXT NOT NULL,
      "amountCents" INTEGER NOT NULL,
      "balanceAfterCents" INTEGER NOT NULL,
      "reference" TEXT,
      "description" TEXT,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  ensured = true;
}

export async function getUserBalanceCents(userId: string): Promise<number> {
  try {
    const rows = await prisma.$queryRawUnsafe<{ balanceCents: number }[]>(
      `SELECT "balanceCents" FROM "AccountBalance" WHERE "userId" = $1 LIMIT 1`,
      userId,
    );
    return rows[0]?.balanceCents ?? 0;
  } catch {
    await ensureBalanceTables();
    const rows = await prisma.$queryRawUnsafe<{ balanceCents: number }[]>(
      `SELECT "balanceCents" FROM "AccountBalance" WHERE "userId" = $1 LIMIT 1`,
      userId,
    );
    return rows[0]?.balanceCents ?? 0;
  }
}

export async function listUserDeposits(userId: string): Promise<BalanceDepositRow[]> {
  await ensureBalanceTables();
  const rows = await prisma.$queryRawUnsafe<
    Array<Omit<BalanceDepositRow, "createdAt" | "reviewedAt"> & { createdAt: Date; reviewedAt: Date | null }>
  >(
    `SELECT "id", "userId", "walletId", "networkName", "tokenSymbol", "destination",
            "requestedCents", "creditedCents", "txHash", "fromAddress", "note",
            "status", "reviewedAt", "adminNote", "createdAt"
     FROM "BalanceDeposit"
     WHERE "userId" = $1
     ORDER BY "createdAt" DESC
     LIMIT 50`,
    userId,
  );
  return rows.map((r) => ({
    ...r,
    createdAt: new Date(r.createdAt).toISOString(),
    reviewedAt: r.reviewedAt ? new Date(r.reviewedAt).toISOString() : null,
  }));
}

export async function listUserTransactions(userId: string): Promise<BalanceTransactionRow[]> {
  await ensureBalanceTables();
  const rows = await prisma.$queryRawUnsafe<
    Array<Omit<BalanceTransactionRow, "createdAt"> & { createdAt: Date }>
  >(
    `SELECT "id", "userId", "type", "amountCents", "balanceAfterCents", "reference", "description", "createdAt"
     FROM "BalanceTransaction"
     WHERE "userId" = $1
     ORDER BY "createdAt" DESC
     LIMIT 50`,
    userId,
  );
  return rows.map((r) => ({
    ...r,
    createdAt: new Date(r.createdAt).toISOString(),
  }));
}

export async function createCryptoDeposit(input: {
  userId: string;
  walletId: string | null;
  networkName: string;
  tokenSymbol: string;
  destination: string;
  requestedCents: number;
  txHash: string | null;
  fromAddress: string | null;
  note: string | null;
}): Promise<BalanceDepositRow> {
  await ensureBalanceTables();
  const id = `dep_${crypto.randomBytes(10).toString("hex")}`;
  await prisma.$executeRawUnsafe(
    `INSERT INTO "BalanceDeposit"
      ("id", "userId", "walletId", "networkName", "tokenSymbol", "destination",
       "requestedCents", "txHash", "fromAddress", "note", "status")
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'PENDING')`,
    id,
    input.userId,
    input.walletId,
    input.networkName,
    input.tokenSymbol,
    input.destination,
    input.requestedCents,
    input.txHash,
    input.fromAddress,
    input.note,
  );
  return {
    id,
    userId: input.userId,
    walletId: input.walletId,
    networkName: input.networkName,
    tokenSymbol: input.tokenSymbol,
    destination: input.destination,
    requestedCents: input.requestedCents,
    creditedCents: null,
    txHash: input.txHash,
    fromAddress: input.fromAddress,
    note: input.note,
    status: "PENDING",
    reviewedAt: null,
    adminNote: null,
    createdAt: new Date().toISOString(),
  };
}

export async function listAllDeposits(): Promise<BalanceDepositRow[]> {
  await ensureBalanceTables();
  const rows = await prisma.$queryRawUnsafe<
    Array<Omit<BalanceDepositRow, "createdAt" | "reviewedAt"> & { createdAt: Date; reviewedAt: Date | null }>
  >(
    `SELECT d."id", d."userId", u."name" AS "userName", u."email" AS "userEmail",
            d."walletId", d."networkName", d."tokenSymbol", d."destination",
            d."requestedCents", d."creditedCents", d."txHash", d."fromAddress", d."note",
            d."status", d."reviewedAt", d."adminNote", d."createdAt"
     FROM "BalanceDeposit" d
     LEFT JOIN "User" u ON u."id" = d."userId"
     ORDER BY CASE WHEN d."status" = 'PENDING' THEN 0 ELSE 1 END, d."createdAt" DESC
     LIMIT 100`,
  );
  return rows.map((r) => ({
    ...r,
    createdAt: new Date(r.createdAt).toISOString(),
    reviewedAt: r.reviewedAt ? new Date(r.reviewedAt).toISOString() : null,
  }));
}

export async function getPendingDepositCount(): Promise<number> {
  await ensureBalanceTables();
  const rows = await prisma.$queryRawUnsafe<{ n: number }[]>(
    `SELECT COUNT(*)::int AS "n" FROM "BalanceDeposit" WHERE "status" = 'PENDING'`,
  );
  return rows[0]?.n ?? 0;
}

export async function getLatestDeposit(): Promise<{
  id: string;
  status: string;
  requestedCents: number;
  userName: string | null;
  userEmail: string | null;
  createdAt: string;
} | null> {
  await ensureBalanceTables();
  const rows = await prisma.$queryRawUnsafe<
    Array<{
      id: string;
      status: string;
      requestedCents: number;
      userName: string | null;
      userEmail: string | null;
      createdAt: Date;
    }>
  >(
    `SELECT d."id", d."status", d."requestedCents", u."name" AS "userName", u."email" AS "userEmail", d."createdAt"
     FROM "BalanceDeposit" d
     LEFT JOIN "User" u ON u."id" = d."userId"
     ORDER BY d."createdAt" DESC
     LIMIT 1`,
  );
  const row = rows[0];
  if (!row) return null;
  return {
    ...row,
    createdAt: new Date(row.createdAt).toISOString(),
  };
}

export async function verifyAndCreditDeposit(input: {
  depositId: string;
  actualReceivedCents: number;
  adminId: string;
  adminNote?: string | null;
}): Promise<{ balanceAfterCents: number }> {
  await ensureBalanceTables();
  if (!Number.isInteger(input.actualReceivedCents) || input.actualReceivedCents <= 0) {
    throw new Error("Actual received amount must be greater than $0.");
  }

  return prisma.$transaction(async (tx) => {
    const depRows = await tx.$queryRawUnsafe<
      Array<{ id: string; userId: string; status: string; tokenSymbol: string; networkName: string }>
    >(
      `SELECT "id", "userId", "status", "tokenSymbol", "networkName"
       FROM "BalanceDeposit" WHERE "id" = $1 FOR UPDATE`,
      input.depositId,
    );
    const dep = depRows[0];
    if (!dep) throw new Error("Deposit not found.");
    if (dep.status !== "PENDING") throw new Error("This deposit has already been reviewed.");

    await tx.$executeRawUnsafe(
      `UPDATE "BalanceDeposit"
       SET "status" = 'CREDITED',
           "creditedCents" = $1,
           "reviewedById" = $2,
           "reviewedAt" = NOW(),
           "adminNote" = $3
       WHERE "id" = $4`,
      input.actualReceivedCents,
      input.adminId,
      input.adminNote || null,
      input.depositId,
    );

    await tx.$executeRawUnsafe(
      `INSERT INTO "AccountBalance" ("userId", "balanceCents", "updatedAt")
       VALUES ($1, $2, NOW())
       ON CONFLICT ("userId")
       DO UPDATE SET "balanceCents" = "AccountBalance"."balanceCents" + $2, "updatedAt" = NOW()`,
      dep.userId,
      input.actualReceivedCents,
    );

    const balRows = await tx.$queryRawUnsafe<{ balanceCents: number }[]>(
      `SELECT "balanceCents" FROM "AccountBalance" WHERE "userId" = $1`,
      dep.userId,
    );
    const balanceAfterCents = balRows[0]?.balanceCents ?? input.actualReceivedCents;

    const txId = `btx_${crypto.randomBytes(10).toString("hex")}`;
    await tx.$executeRawUnsafe(
      `INSERT INTO "BalanceTransaction"
        ("id", "userId", "type", "amountCents", "balanceAfterCents", "reference", "description")
       VALUES ($1, $2, 'DEPOSIT', $3, $4, $5, $6)`,
      txId,
      dep.userId,
      input.actualReceivedCents,
      balanceAfterCents,
      dep.id,
      `Verified ${dep.tokenSymbol} deposit (${dep.networkName})`,
    );

    return { balanceAfterCents };
  });
}

export async function rejectDeposit(input: {
  depositId: string;
  adminId: string;
  adminNote?: string | null;
}) {
  await ensureBalanceTables();
  const updated = await prisma.$executeRawUnsafe(
    `UPDATE "BalanceDeposit"
     SET "status" = 'REJECTED',
         "reviewedById" = $1,
         "reviewedAt" = NOW(),
         "adminNote" = $2
     WHERE "id" = $3 AND "status" = 'PENDING'`,
    input.adminId,
    input.adminNote || null,
    input.depositId,
  );
  if (!updated) throw new Error("Deposit not found or already reviewed.");
}

export async function deductBalanceForPurchase(input: {
  userId: string;
  amountCents: number;
  reference: string;
  description: string;
}): Promise<{ balanceAfterCents: number }> {
  await ensureBalanceTables();
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
    throw new Error("Invalid purchase amount.");
  }

  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(
      `INSERT INTO "AccountBalance" ("userId", "balanceCents", "updatedAt")
       VALUES ($1, 0, NOW())
       ON CONFLICT ("userId") DO NOTHING`,
      input.userId,
    );
    const balRows = await tx.$queryRawUnsafe<{ balanceCents: number }[]>(
      `SELECT "balanceCents" FROM "AccountBalance" WHERE "userId" = $1 FOR UPDATE`,
      input.userId,
    );
    const current = balRows[0]?.balanceCents ?? 0;
    if (current < input.amountCents) {
      const shortfall = ((input.amountCents - current) / 100).toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
      });
      throw new Error(`Insufficient account balance. You need ${shortfall} more to complete this purchase.`);
    }

    const balanceAfterCents = current - input.amountCents;
    await tx.$executeRawUnsafe(
      `UPDATE "AccountBalance" SET "balanceCents" = $1, "updatedAt" = NOW() WHERE "userId" = $2`,
      balanceAfterCents,
      input.userId,
    );

    const txId = `btx_${crypto.randomBytes(10).toString("hex")}`;
    await tx.$executeRawUnsafe(
      `INSERT INTO "BalanceTransaction"
        ("id", "userId", "type", "amountCents", "balanceAfterCents", "reference", "description")
       VALUES ($1, $2, 'PURCHASE', $3, $4, $5, $6)`,
      txId,
      input.userId,
      -input.amountCents,
      balanceAfterCents,
      input.reference,
      input.description,
    );

    return { balanceAfterCents };
  });
}
