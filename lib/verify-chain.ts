import { createPublicClient, decodeEventLog, http, parseAbiItem, type Hash } from "viem";
import { isTronWallet, tronAddressToHex20, tronAddressToHex41 } from "@/lib/chain";

const transferEvent = parseAbiItem("event Transfer(address indexed from, address indexed to, uint256 value)");
const TRANSFER_TOPIC_HEX = "ddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export type ChainCheck = {
  ok: boolean;
  status: "CONFIRMED" | "PENDING" | "FAILED";
  reason: string;
  confirmations: number;
  receivedUnits: string;
  minedAt: Date | null;
};

type VerifyInput = {
  rpcUrl: string;
  chainId: number;
  txHash: string;
  destination: string;
  tokenContract: string | null;
  expectedUnits: bigint;
  minConfirmations: number;
};

async function tronPost<T>(rpcUrl: string, endpoint: string, body: Record<string, unknown>): Promise<T> {
  const base = rpcUrl.replace(/\/+$/, "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(`${base}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Tron RPC returned HTTP ${response.status}.`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

async function verifyTronOnChain(input: VerifyInput): Promise<ChainCheck> {
  const txHash = input.txHash.replace(/^0x/i, "").toLowerCase();
  const destHex41 = tronAddressToHex41(input.destination);
  const destHex20 = tronAddressToHex20(input.destination);
  if (!destHex41 || !destHex20) {
    return {
      ok: false,
      status: "FAILED",
      reason: "The studio Tron receiving address is invalid.",
      confirmations: 0,
      receivedUnits: "0",
      minedAt: null,
    };
  }

  type TronTx = {
    txID?: string;
    ret?: Array<{ contractRet?: string }>;
    raw_data?: {
      contract?: Array<{
        type?: string;
        parameter?: {
          value?: {
            amount?: number;
            to_address?: string;
          };
        };
      }>;
    };
  };

  type TronTxInfo = {
    id?: string;
    blockNumber?: number;
    blockTimeStamp?: number;
    receipt?: { result?: string };
    log?: Array<{ address?: string; topics?: string[]; data?: string }>;
  };

  type TronBlock = {
    block_header?: { raw_data?: { number?: number } };
  };

  const tx = await tronPost<TronTx>(input.rpcUrl, "/wallet/gettransactionbyid", { value: txHash });
  if (!tx.txID) {
    return {
      ok: false,
      status: "FAILED",
      reason: "No transaction was found for this hash.",
      confirmations: 0,
      receivedUnits: "0",
      minedAt: null,
    };
  }

  const info = await tronPost<TronTxInfo>(input.rpcUrl, "/wallet/gettransactioninfobyid", { value: txHash });
  if (!info.blockNumber) {
    return {
      ok: false,
      status: "PENDING",
      reason: "The transaction is known to the network and has not been mined yet.",
      confirmations: 0,
      receivedUnits: "0",
      minedAt: null,
    };
  }

  const contractRet = tx.ret?.[0]?.contractRet;
  if (contractRet && contractRet !== "SUCCESS") {
    return {
      ok: false,
      status: "FAILED",
      reason: "The transaction failed on-chain.",
      confirmations: 0,
      receivedUnits: "0",
      minedAt: null,
    };
  }
  if (info.receipt?.result && info.receipt.result !== "SUCCESS") {
    return {
      ok: false,
      status: "FAILED",
      reason: "The transaction failed on-chain.",
      confirmations: 0,
      receivedUnits: "0",
      minedAt: null,
    };
  }

  let received = 0n;
  if (!input.tokenContract) {
    const call = tx.raw_data?.contract?.[0];
    const toHex = (call?.parameter?.value?.to_address || "").toLowerCase();
    if (call?.type !== "TransferContract" || toHex !== destHex41) {
      return {
        ok: false,
        status: "FAILED",
        reason: "The transfer was not sent to the studio wallet.",
        confirmations: 0,
        receivedUnits: "0",
        minedAt: null,
      };
    }
    received = BigInt(call.parameter?.value?.amount ?? 0);
  } else {
    const contractHex20 = tronAddressToHex20(input.tokenContract);
    if (!contractHex20) {
      return {
        ok: false,
        status: "FAILED",
        reason: "The configured TRC-20 token contract address is invalid.",
        confirmations: 0,
        receivedUnits: "0",
        minedAt: null,
      };
    }
    for (const log of info.log || []) {
      const logAddr = (log.address || "").replace(/^0x/i, "").toLowerCase();
      if (logAddr !== contractHex20) continue;
      const topic0 = (log.topics?.[0] || "").replace(/^0x/i, "").toLowerCase();
      if (topic0 !== TRANSFER_TOPIC_HEX) continue;
      const topic2 = (log.topics?.[2] || "").replace(/^0x/i, "").toLowerCase();
      if (topic2.slice(-40) !== destHex20) continue;
      const dataHex = (log.data || "").replace(/^0x/i, "");
      if (/^[a-fA-F0-9]+$/.test(dataHex)) {
        received += BigInt(`0x${dataHex}`);
      }
    }
  }

  const nowBlock = await tronPost<TronBlock>(input.rpcUrl, "/wallet/getnowblock", {});
  const head = Number(nowBlock.block_header?.raw_data?.number || info.blockNumber);
  const confirmations = Math.max(1, head - Number(info.blockNumber) + 1);
  const minedAt = info.blockTimeStamp ? new Date(Number(info.blockTimeStamp)) : null;

  if (received !== input.expectedUnits) {
    return {
      ok: false,
      status: received > 0n ? "PENDING" : "FAILED",
      reason: received > 0n ? "AMOUNT_MISMATCH" : "The transfer did not reach the studio wallet.",
      confirmations,
      receivedUnits: received.toString(),
      minedAt,
    };
  }

  if (confirmations < input.minConfirmations) {
    return {
      ok: false,
      status: "PENDING",
      reason: `Waiting for confirmations (${confirmations} of ${input.minConfirmations}).`,
      confirmations,
      receivedUnits: received.toString(),
      minedAt,
    };
  }

  return {
    ok: true,
    status: "CONFIRMED",
    reason: "The transfer matches the order.",
    confirmations,
    receivedUnits: received.toString(),
    minedAt,
  };
}

export async function verifyOnChain(input: VerifyInput): Promise<ChainCheck> {
  if (isTronWallet({ chainId: input.chainId, destination: input.destination })) {
    return verifyTronOnChain(input);
  }

  const txHash = input.txHash as Hash;
  const client = createPublicClient({ transport: http(input.rpcUrl, { timeout: 12_000 }) });
  const chainId = await client.getChainId();
  if (chainId !== input.chainId) {
    return { ok: false, status: "FAILED", reason: "The transaction is on a different network.", confirmations: 0, receivedUnits: "0", minedAt: null };
  }

  let receipt: Awaited<ReturnType<typeof client.getTransactionReceipt>>;
  try {
    receipt = await client.getTransactionReceipt({ hash: txHash });
  } catch {
    try {
      await client.getTransaction({ hash: txHash });
      return {
        ok: false,
        status: "PENDING",
        reason: "The transaction is known to the network and has not been mined yet.",
        confirmations: 0,
        receivedUnits: "0",
        minedAt: null,
      };
    } catch {
      return { ok: false, status: "FAILED", reason: "No transaction was found for this hash.", confirmations: 0, receivedUnits: "0", minedAt: null };
    }
  }

  if (receipt.status !== "success") {
    return { ok: false, status: "FAILED", reason: "The transaction failed on-chain.", confirmations: 0, receivedUnits: "0", minedAt: null };
  }

  const destination = input.destination.toLowerCase();
  let received = 0n;
  if (!input.tokenContract) {
    const tx = await client.getTransaction({ hash: txHash });
    if ((tx.to || "").toLowerCase() !== destination) {
      return { ok: false, status: "FAILED", reason: "The transfer was not sent to the studio wallet.", confirmations: 0, receivedUnits: "0", minedAt: null };
    }
    received = tx.value;
  } else {
    const contract = input.tokenContract.toLowerCase();
    for (const log of receipt.logs) {
      if (log.address.toLowerCase() !== contract) continue;
      try {
        const decoded = decodeEventLog({ abi: [transferEvent], data: log.data, topics: log.topics });
        if (decoded.eventName !== "Transfer") continue;
        if (String(decoded.args.to).toLowerCase() === destination) received += decoded.args.value as bigint;
      } catch {
        /* This log is not the token transfer we are looking for. */
      }
    }
  }

  const block = await client.getBlock({ blockNumber: receipt.blockNumber });
  const minedAt = new Date(Number(block.timestamp) * 1000);
  const head = await client.getBlockNumber();
  const confirmations = Number(head - receipt.blockNumber + 1n);

  if (received !== input.expectedUnits) {
    return {
      ok: false,
      status: received > 0n ? "PENDING" : "FAILED",
      reason: received > 0n ? "AMOUNT_MISMATCH" : "The transfer did not reach the studio wallet.",
      confirmations,
      receivedUnits: received.toString(),
      minedAt,
    };
  }

  if (confirmations < input.minConfirmations) {
    return {
      ok: false,
      status: "PENDING",
      reason: `Waiting for confirmations (${confirmations} of ${input.minConfirmations}).`,
      confirmations,
      receivedUnits: received.toString(),
      minedAt,
    };
  }

  return {
    ok: true,
    status: "CONFIRMED",
    reason: "The transfer matches the order.",
    confirmations,
    receivedUnits: received.toString(),
    minedAt,
  };
}
