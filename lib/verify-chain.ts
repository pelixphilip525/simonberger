import { createPublicClient, decodeEventLog, http, parseAbiItem, type Hash } from "viem";

const transferEvent = parseAbiItem("event Transfer(address indexed from, address indexed to, uint256 value)");

export type ChainCheck = {
  ok: boolean;
  status: "CONFIRMED" | "PENDING" | "FAILED";
  reason: string;
  confirmations: number;
  receivedUnits: string;
  minedAt: Date | null;
};

export async function verifyOnChain(input: {
  rpcUrl: string;
  chainId: number;
  txHash: Hash;
  destination: string;
  tokenContract: string | null;
  expectedUnits: bigint;
  minConfirmations: number;
}): Promise<ChainCheck> {
  const client = createPublicClient({ transport: http(input.rpcUrl, { timeout: 12_000 }) });
  const chainId = await client.getChainId();
  if (chainId !== input.chainId) {
    return { ok: false, status: "FAILED", reason: "The transaction is on a different network.", confirmations: 0, receivedUnits: "0", minedAt: null };
  }

  let receipt: Awaited<ReturnType<typeof client.getTransactionReceipt>>;
  try {
    receipt = await client.getTransactionReceipt({ hash: input.txHash });
  } catch {
    try {
      await client.getTransaction({ hash: input.txHash });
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
    const tx = await client.getTransaction({ hash: input.txHash });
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
