import { isAddress, type Hash } from "viem";

const PAIRS: Record<string, string> = {
  ETH: "ETH-USD",
  WETH: "ETH-USD",
  USDC: "USDC-USD",
  USDT: "USDT-USD",
};

export async function fetchUsdRate(ratePair: string) {
  const pair = (ratePair || "").toUpperCase();
  const mapped = PAIRS[pair] || (pair.includes("-") ? pair : "");
  if (!mapped) {
    throw new Error("This token has no exchange-rate pair. Add one in the wallet settings.");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`https://api.coinbase.com/v2/prices/${encodeURIComponent(mapped)}/spot`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("The exchange rate could not be loaded.");
    const body = (await response.json()) as { data?: { amount?: string; base?: string; currency?: string } };
    const amount = body.data?.amount;
    if (!amount || !/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
      throw new Error("The exchange rate was not usable.");
    }
    return {
      rateText: amount,
      rateSource: `Coinbase ${mapped} spot`,
      rateAt: new Date(),
    };
  } finally {
    clearTimeout(timer);
  }
}

export function unitsForUsd(cents: number, rateText: string, decimals: number) {
  const rateE8 = BigInt(Math.round(Number(rateText) * 1e8));
  if (rateE8 <= 0n) throw new Error("The exchange rate was not usable.");
  const scale = 10n ** BigInt(decimals);
  return (BigInt(cents) * scale * 100_000_000n) / (rateE8 * 100n);
}

export function formatUnits(units: bigint, decimals: number) {
  const scale = 10n ** BigInt(decimals);
  const whole = units / scale;
  const fraction = units % scale;
  const digits = fraction.toString().padStart(decimals, "0").replace(/0+$/, "");
  return digits ? `${whole.toString()}.${digits}` : whole.toString();
}

export function assertPublicHttps(url: string) {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("The RPC address is not a valid URL.");
  }
  if (parsed.protocol !== "https:") throw new Error("The RPC address must use HTTPS.");
  const host = parsed.hostname.toLowerCase();
  const blocked =
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "0.0.0.0" ||
    host.startsWith("127.") ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    host.startsWith("169.254.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
  if (blocked) throw new Error("The RPC address must be a public HTTPS endpoint.");
}

export function assertAddress(value: string) {
  if (!isAddress(value)) throw new Error("Enter a valid wallet address.");
  return value;
}

export function assertTxHash(value: string): Hash {
  const hash = value.trim();
  if (!/^0x[a-fA-F0-9]{64}$/.test(hash)) throw new Error("Enter the full transaction hash.");
  return hash as Hash;
}
