import { createHash } from "crypto";
import { isAddress, type Hash } from "viem";

const PAIRS: Record<string, string> = {
  ETH: "ETH-USD",
  WETH: "ETH-USD",
  TRX: "TRX-USD",
  USDC: "USDC-USD",
  USDT: "USDT-USD",
};

const TRON_CHAIN_IDS = new Set([
  728126428, // Tron Mainnet
  2494104990, // Tron Shasta Testnet
  3448148188, // Tron Nile Testnet
]);

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function base58Decode(input: string): Uint8Array | null {
  if (!input) return null;
  let value = 0n;
  for (const ch of input) {
    const idx = BASE58_ALPHABET.indexOf(ch);
    if (idx === -1) return null;
    value = value * 58n + BigInt(idx);
  }
  const bytes: number[] = [];
  while (value > 0n) {
    bytes.push(Number(value & 0xffn));
    value >>= 8n;
  }
  bytes.reverse();
  let leadingZeros = 0;
  for (const ch of input) {
    if (ch === "1") leadingZeros += 1;
    else break;
  }
  const out = new Uint8Array(leadingZeros + bytes.length);
  out.set(bytes, leadingZeros);
  return out;
}

export function isTronChainId(chainId: number) {
  return TRON_CHAIN_IDS.has(chainId);
}

/** Decode a Base58Check Tron address (T...) to its 21-byte hex form (41 + 20 bytes), or null if invalid. */
export function tronAddressToHex41(value: string): string | null {
  const trimmed = value.trim();
  if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(trimmed)) return null;
  const decoded = base58Decode(trimmed);
  if (!decoded || decoded.length !== 25) return null;
  const payload = decoded.slice(0, 21);
  if (payload[0] !== 0x41) return null;
  const checksum = decoded.slice(21);
  const hash1 = createHash("sha256").update(payload).digest();
  const hash2 = createHash("sha256").update(hash1).digest();
  for (let i = 0; i < 4; i += 1) {
    if (checksum[i] !== hash2[i]) return null;
  }
  return Buffer.from(payload).toString("hex").toLowerCase();
}

/** 20-byte hex address (without 0x or 41 prefix) for matching TronGrid event logs. */
export function tronAddressToHex20(value: string): string | null {
  const hex41 = tronAddressToHex41(value);
  return hex41 ? hex41.slice(2) : null;
}

export function isTronAddress(value: string) {
  return tronAddressToHex41(value) !== null;
}

export function isTronWallet(input: { chainId?: number | null; destination?: string | null }) {
  if (input.destination && isTronAddress(input.destination)) return true;
  if (input.chainId != null && isTronChainId(input.chainId)) return true;
  return false;
}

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
  const trimmed = value.trim();
  if (isAddress(trimmed) || isTronAddress(trimmed)) return trimmed;
  throw new Error("Enter a valid Ethereum (0x...) or Tron (T...) wallet address.");
}

export function assertTxHash(value: string, options?: { tron?: boolean }): string {
  const hash = value.trim();
  if (options?.tron) {
    const clean = hash.replace(/^0x/i, "");
    if (!/^[a-fA-F0-9]{64}$/.test(clean)) throw new Error("Enter the full 64-character Tron transaction hash.");
    return clean.toLowerCase();
  }
  if (!/^0x[a-fA-F0-9]{64}$/.test(hash)) throw new Error("Enter the full transaction hash.");
  return hash as Hash;
}
