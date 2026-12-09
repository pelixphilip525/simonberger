import { NextResponse } from "next/server";
import { activeWallets } from "@/lib/payments";

export async function GET() {
  return NextResponse.json({ wallets: await activeWallets() });
}
