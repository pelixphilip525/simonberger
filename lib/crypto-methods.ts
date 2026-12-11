export type CryptoIconKey =
  | "btc"
  | "eth"
  | "usdt"
  | "usdc"
  | "trx"
  | "sol"
  | "bnb"
  | "pol"
  | "arb"
  | "base"
  | "ltc"
  | "xrp";

export type StudioWalletInput = {
  id: string;
  label: string;
  networkName: string;
  tokenSymbol: string;
  address: string;
};

export type CryptoDepositMethod = {
  id: string;
  walletId: string | null;
  label: string;
  tokenSymbol: string;
  networkName: string;
  networkBadge: string;
  icon: CryptoIconKey;
  address: string | null;
  isEvm?: boolean;
};

const CATALOG: Array<{
  key: string;
  label: string;
  tokenSymbol: string;
  networkName: string;
  networkBadge: string;
  icon: CryptoIconKey;
  isEvm?: boolean;
  matchTerms: string[];
}> = [
  {
    key: "btc",
    label: "Bitcoin",
    tokenSymbol: "BTC",
    networkName: "Bitcoin Network",
    networkBadge: "BTC",
    icon: "btc",
    matchTerms: ["btc", "bitcoin"],
  },
  {
    key: "eth",
    label: "Ethereum",
    tokenSymbol: "ETH",
    networkName: "Ethereum Mainnet",
    networkBadge: "ERC-20",
    icon: "eth",
    isEvm: true,
    matchTerms: ["eth", "ethereum"],
  },
  {
    key: "usdt-erc20",
    label: "USDT (Ethereum)",
    tokenSymbol: "USDT",
    networkName: "Ethereum Mainnet",
    networkBadge: "ERC-20",
    icon: "usdt",
    isEvm: true,
    matchTerms: ["usdt", "ethereum"],
  },
  {
    key: "usdc-erc20",
    label: "USDC (Ethereum)",
    tokenSymbol: "USDC",
    networkName: "Ethereum Mainnet",
    networkBadge: "ERC-20",
    icon: "usdc",
    isEvm: true,
    matchTerms: ["usdc", "ethereum"],
  },
  {
    key: "usdt-trc20",
    label: "USDT (Tron)",
    tokenSymbol: "USDT",
    networkName: "Tron Mainnet",
    networkBadge: "TRC-20",
    icon: "usdt",
    matchTerms: ["usdt", "tron"],
  },
  {
    key: "trx",
    label: "Tron",
    tokenSymbol: "TRX",
    networkName: "Tron Mainnet",
    networkBadge: "TRC-20",
    icon: "trx",
    matchTerms: ["trx", "tron"],
  },
  {
    key: "sol",
    label: "Solana",
    tokenSymbol: "SOL",
    networkName: "Solana Mainnet",
    networkBadge: "SPL",
    icon: "sol",
    matchTerms: ["sol", "solana"],
  },
  {
    key: "usdc-sol",
    label: "USDC (Solana)",
    tokenSymbol: "USDC",
    networkName: "Solana Mainnet",
    networkBadge: "SPL",
    icon: "usdc",
    matchTerms: ["usdc", "solana"],
  },
  {
    key: "bnb",
    label: "BNB",
    tokenSymbol: "BNB",
    networkName: "BNB Smart Chain",
    networkBadge: "BEP-20",
    icon: "bnb",
    isEvm: true,
    matchTerms: ["bnb", "bsc", "binance"],
  },
  {
    key: "usdt-bep20",
    label: "USDT (BNB Chain)",
    tokenSymbol: "USDT",
    networkName: "BNB Smart Chain",
    networkBadge: "BEP-20",
    icon: "usdt",
    isEvm: true,
    matchTerms: ["usdt", "bnb", "bsc"],
  },
  {
    key: "pol",
    label: "Polygon",
    tokenSymbol: "POL",
    networkName: "Polygon PoS",
    networkBadge: "Polygon",
    icon: "pol",
    isEvm: true,
    matchTerms: ["pol", "matic", "polygon"],
  },
  {
    key: "usdc-polygon",
    label: "USDC (Polygon)",
    tokenSymbol: "USDC",
    networkName: "Polygon PoS",
    networkBadge: "Polygon",
    icon: "usdc",
    isEvm: true,
    matchTerms: ["usdc", "polygon"],
  },
  {
    key: "arb",
    label: "Arbitrum",
    tokenSymbol: "ETH",
    networkName: "Arbitrum One",
    networkBadge: "Arbitrum",
    icon: "arb",
    isEvm: true,
    matchTerms: ["arb", "arbitrum"],
  },
  {
    key: "base",
    label: "Base",
    tokenSymbol: "ETH",
    networkName: "Base Mainnet",
    networkBadge: "Base",
    icon: "base",
    isEvm: true,
    matchTerms: ["base"],
  },
  {
    key: "ltc",
    label: "Litecoin",
    tokenSymbol: "LTC",
    networkName: "Litecoin Network",
    networkBadge: "LTC",
    icon: "ltc",
    matchTerms: ["ltc", "litecoin"],
  },
  {
    key: "xrp",
    label: "XRP",
    tokenSymbol: "XRP",
    networkName: "XRP Ledger",
    networkBadge: "XRP",
    icon: "xrp",
    matchTerms: ["xrp", "ripple"],
  },
];

export function guessCryptoIcon(symbol: string, network: string, label: string): CryptoIconKey {
  const hay = `${symbol} ${network} ${label}`.toLowerCase();
  if (hay.includes("usdt") || hay.includes("tether")) return "usdt";
  if (hay.includes("usdc")) return "usdc";
  if (hay.includes("btc") || hay.includes("bitcoin")) return "btc";
  if (hay.includes("trx") || hay.includes("tron")) return "trx";
  if (hay.includes("sol") || hay.includes("solana")) return "sol";
  if (hay.includes("bnb") || hay.includes("bsc") || hay.includes("binance")) return "bnb";
  if (hay.includes("pol") || hay.includes("matic") || hay.includes("polygon")) return "pol";
  if (hay.includes("arb") || hay.includes("arbitrum")) return "arb";
  if (hay.includes("base")) return "base";
  if (hay.includes("ltc") || hay.includes("litecoin")) return "ltc";
  if (hay.includes("xrp") || hay.includes("ripple")) return "xrp";
  return "eth";
}

export function resolveDepositMethods(wallets: StudioWalletInput[]): CryptoDepositMethod[] {
  const evmFallback = wallets.find((w) => w.address.startsWith("0x")) || null;
  const tronFallback = wallets.find((w) => w.address.startsWith("T") || w.networkName.toLowerCase().includes("tron")) || null;

  const methods: CryptoDepositMethod[] = CATALOG.map((item) => {
    // 1. Exact match by token + network
    const exact = wallets.find((w) => {
      const hay = `${w.label} ${w.tokenSymbol} ${w.networkName}`.toLowerCase();
      return (
        w.tokenSymbol.toLowerCase() === item.tokenSymbol.toLowerCase() &&
        hay.includes(item.networkName.split(" ")[0].toLowerCase())
      );
    });

    // 2. Network match (e.g., Tron wallet covers both USDT TRC-20 and TRX; 0x EVM wallet covers EVM chains)
    let matched = exact || null;
    if (!matched && item.networkName.toLowerCase().includes("tron") && tronFallback) {
      matched = tronFallback;
    }
    if (!matched && item.isEvm && evmFallback) {
      matched = evmFallback;
    }
    if (!matched) {
      matched =
        wallets.find((w) => {
          const hay = `${w.label} ${w.tokenSymbol} ${w.networkName}`.toLowerCase();
          return item.matchTerms.some((t) => hay.includes(t));
        }) || null;
    }

    return {
      id: item.key,
      walletId: matched?.id ?? null,
      label: item.label,
      tokenSymbol: item.tokenSymbol,
      networkName: item.networkName,
      networkBadge: item.networkBadge,
      icon: item.icon,
      address: matched?.address ?? null,
      isEvm: item.isEvm,
    };
  });

  // Sort ready (address available) methods first while preserving clean ordering
  return methods.sort((a, b) => Number(Boolean(b.address)) - Number(Boolean(a.address)));
}
