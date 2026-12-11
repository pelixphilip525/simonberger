import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createCryptoDeposit } from "@/lib/account-balance";
import { cleanText, jsonError } from "@/lib/utils";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return jsonError("Sign in to deposit funds.", 401);

  const body = await request.json().catch(() => null);
  const walletId = cleanText(String(body?.walletId || ""), 80);
  const requestedUsd = Number(body?.requestedUsd);
  const chosenNetwork = cleanText(String(body?.networkName || ""), 80);
  const chosenToken = cleanText(String(body?.tokenSymbol || ""), 20);
  const txHash = cleanText(String(body?.txHash || ""), 140) || null;
  const fromAddress = cleanText(String(body?.fromAddress || ""), 140) || null;
  const note = cleanText(String(body?.note || ""), 300) || null;

  if (!Number.isFinite(requestedUsd) || requestedUsd <= 0) {
    return jsonError("Enter a deposit amount greater than $0.", 400);
  }
  const requestedCents = Math.round(requestedUsd * 100);

  const wallet = walletId
    ? await prisma.walletConfig.findFirst({ where: { id: walletId, active: true } })
    : await prisma.walletConfig.findFirst({ where: { active: true }, orderBy: { createdAt: "asc" } });

  if (!wallet) {
    return jsonError("No receiving wallet is currently configured for this network.", 400);
  }

  const deposit = await createCryptoDeposit({
    userId: session.id,
    walletId: wallet.id,
    networkName: chosenNetwork || wallet.networkName,
    tokenSymbol: chosenToken || wallet.tokenSymbol,
    destination: wallet.address,
    requestedCents,
    txHash,
    fromAddress,
    note,
  });

  return NextResponse.json({ deposit }, { status: 201 });
}
