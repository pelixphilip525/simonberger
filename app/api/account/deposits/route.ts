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
  const txHash = cleanText(String(body?.txHash || ""), 140) || null;
  const fromAddress = cleanText(String(body?.fromAddress || ""), 140) || null;
  const note = cleanText(String(body?.note || ""), 300) || null;

  if (!Number.isFinite(requestedUsd) || requestedUsd <= 0) {
    return jsonError("Enter a deposit amount greater than $0.", 400);
  }
  const requestedCents = Math.round(requestedUsd * 100);

  if (!walletId) {
    return jsonError("Choose a cryptocurrency and network to deposit with.", 400);
  }

  // Network and token come from the stored deposit option, never from the browser.
  const wallet = await prisma.walletConfig.findFirst({ where: { id: walletId, active: true } });
  if (!wallet) {
    return jsonError("This deposit method is not available right now. Please choose another.", 400);
  }

  const deposit = await createCryptoDeposit({
    userId: session.id,
    walletId: wallet.id,
    networkName: wallet.networkName,
    tokenSymbol: wallet.tokenSymbol,
    destination: wallet.address,
    requestedCents,
    txHash,
    fromAddress,
    note,
  });

  return NextResponse.json({ deposit }, { status: 201 });
}
