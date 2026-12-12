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
  | "xrp"
  | "sui"
  | "xlm";

/** Address family used to validate a receiving address for an option. */
export type AddressFormat = "evm" | "tron" | "solana" | "bitcoin" | "litecoin" | "xrp" | "sui" | "xlm";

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

/**
 * A deposit option customers can top up with. The studio only adds a receiving
 * address for each option; everything else (network, token, chain, decimals)
 * comes from this catalog so it can never be mistyped in the admin.
 *
 * Client-safe: this module must not import server-only code.
 */
export type CryptoOption = {
  key: string;
  label: string;
  tokenSymbol: string;
  networkName: string;
  networkBadge: string;
  icon: CryptoIconKey;
  isEvm: boolean;
  addressFormat: AddressFormat;
  /** EVM / Tron chain id. Non-EVM networks use 0. */
  chainId: number;
  decimals: number;
  tokenContract: string | null;
};

export const CRYPTO_OPTIONS: CryptoOption[] = [
  {
    key: "btc",
    label: "Bitcoin",
    tokenSymbol: "BTC",
    networkName: "Bitcoin Network",
    networkBadge: "BTC",
    icon: "btc",
    isEvm: false,
    addressFormat: "bitcoin",
    chainId: 0,
    decimals: 8,
    tokenContract: null,
  },
  {
    key: "eth",
    label: "Ethereum",
    tokenSymbol: "ETH",
    networkName: "Ethereum Mainnet",
    networkBadge: "ERC-20",
    icon: "eth",
    isEvm: true,
    addressFormat: "evm",
    chainId: 1,
    decimals: 18,
    tokenContract: null,
  },
  {
    key: "usdt-erc20",
    label: "USDT (Ethereum)",
    tokenSymbol: "USDT",
    networkName: "Ethereum Mainnet",
    networkBadge: "ERC-20",
    icon: "usdt",
    isEvm: true,
    addressFormat: "evm",
    chainId: 1,
    decimals: 6,
    tokenContract: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
  },
  {
    key: "usdc-erc20",
    label: "USDC (Ethereum)",
    tokenSymbol: "USDC",
    networkName: "Ethereum Mainnet",
    networkBadge: "ERC-20",
    icon: "usdc",
    isEvm: true,
    addressFormat: "evm",
    chainId: 1,
    decimals: 6,
    tokenContract: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  },
  {
    key: "usdt-trc20",
    label: "USDT (Tron)",
    tokenSymbol: "USDT",
    networkName: "Tron Mainnet",
    networkBadge: "TRC-20",
    icon: "usdt",
    isEvm: false,
    addressFormat: "tron",
    chainId: 728126428,
    decimals: 6,
    tokenContract: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
  },
  {
    key: "trx",
    label: "Tron",
    tokenSymbol: "TRX",
    networkName: "Tron Mainnet",
    networkBadge: "TRC-20",
    icon: "trx",
    isEvm: false,
    addressFormat: "tron",
    chainId: 728126428,
    decimals: 6,
    tokenContract: null,
  },
  {
    key: "sol",
    label: "Solana",
    tokenSymbol: "SOL",
    networkName: "Solana Mainnet",
    networkBadge: "SPL",
    icon: "sol",
    isEvm: false,
    addressFormat: "solana",
    chainId: 0,
    decimals: 9,
    tokenContract: null,
  },
  {
    key: "usdc-sol",
    label: "USDC (Solana)",
    tokenSymbol: "USDC",
    networkName: "Solana Mainnet",
    networkBadge: "SPL",
    icon: "usdc",
    isEvm: false,
    addressFormat: "solana",
    chainId: 0,
    decimals: 6,
    tokenContract: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  },
  {
    key: "bnb",
    label: "BNB",
    tokenSymbol: "BNB",
    networkName: "BNB Smart Chain",
    networkBadge: "BEP-20",
    icon: "bnb",
    isEvm: true,
    addressFormat: "evm",
    chainId: 56,
    decimals: 18,
    tokenContract: null,
  },
  {
    key: "usdt-bep20",
    label: "USDT (BNB Chain)",
    tokenSymbol: "USDT",
    networkName: "BNB Smart Chain",
    networkBadge: "BEP-20",
    icon: "usdt",
    isEvm: true,
    addressFormat: "evm",
    chainId: 56,
    decimals: 18,
    tokenContract: "0x55d398326f99059fF775485246999027B3197955",
  },
  {
    key: "pol",
    label: "Polygon",
    tokenSymbol: "POL",
    networkName: "Polygon PoS",
    networkBadge: "Polygon",
    icon: "pol",
    isEvm: true,
    addressFormat: "evm",
    chainId: 137,
    decimals: 18,
    tokenContract: null,
  },
  {
    key: "usdc-polygon",
    label: "USDC (Polygon)",
    tokenSymbol: "USDC",
    networkName: "Polygon PoS",
    networkBadge: "Polygon",
    icon: "usdc",
    isEvm: true,
    addressFormat: "evm",
    chainId: 137,
    decimals: 6,
    tokenContract: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
  },
  {
    key: "arb",
    label: "Arbitrum",
    tokenSymbol: "ETH",
    networkName: "Arbitrum One",
    networkBadge: "Arbitrum",
    icon: "arb",
    isEvm: true,
    addressFormat: "evm",
    chainId: 42161,
    decimals: 18,
    tokenContract: null,
  },
  {
    key: "base",
    label: "Base",
    tokenSymbol: "ETH",
    networkName: "Base Mainnet",
    networkBadge: "Base",
    icon: "base",
    isEvm: true,
    addressFormat: "evm",
    chainId: 8453,
    decimals: 18,
    tokenContract: null,
  },
  {
    key: "ltc",
    label: "Litecoin",
    tokenSymbol: "LTC",
    networkName: "Litecoin Network",
    networkBadge: "LTC",
    icon: "ltc",
    isEvm: false,
    addressFormat: "litecoin",
    chainId: 0,
    decimals: 8,
    tokenContract: null,
  },
  {
    key: "xrp",
    label: "XRP",
    tokenSymbol: "XRP",
    networkName: "XRP Ledger",
    networkBadge: "XRP",
    icon: "xrp",
    isEvm: false,
    addressFormat: "xrp",
    chainId: 0,
    decimals: 6,
    tokenContract: null,
  },
  {
    key: "sui",
    label: "Sui",
    tokenSymbol: "SUI",
    networkName: "Sui Network",
    networkBadge: "SUI",
    icon: "sui",
    isEvm: false,
    addressFormat: "sui",
    chainId: 0,
    decimals: 9,
    tokenContract: null,
  },
  {
    key: "xlm",
    label: "Stellar",
    tokenSymbol: "XLM",
    networkName: "Stellar Network",
    networkBadge: "XLM",
    icon: "xlm",
    isEvm: false,
    addressFormat: "xlm",
    chainId: 0,
    decimals: 7,
    tokenContract: null,
  },
];

export const ADDRESS_FORMAT_INFO: Record<AddressFormat, { placeholder: string; hint: string; pattern: RegExp }> = {
  evm: {
    placeholder: "0x…",
    hint: "Starts with 0x, followed by 40 hex characters",
    pattern: /^0x[a-fA-F0-9]{40}$/,
  },
  tron: {
    placeholder: "T…",
    hint: "Starts with T, 34 characters",
    pattern: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
  },
  solana: {
    placeholder: "Base58 address",
    hint: "32 to 44 base58 characters",
    pattern: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
  },
  bitcoin: {
    placeholder: "bc1… or 1… / 3…",
    hint: "Starts with bc1, 1 or 3",
    pattern: /^(bc1[02-9ac-hj-np-z]{11,71}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/,
  },
  litecoin: {
    placeholder: "ltc1… or L… / M…",
    hint: "Starts with ltc1, L, M or 3",
    pattern: /^(ltc1[02-9ac-hj-np-z]{11,71}|[LM3][1-9A-HJ-NP-Za-km-z]{26,33})$/,
  },
  xrp: {
    placeholder: "r…",
    hint: "Starts with r, 25 to 35 characters",
    pattern: /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/,
  },
  sui: {
    placeholder: "0x… (66 characters)",
    hint: "Starts with 0x, followed by 64 hex characters",
    pattern: /^0x[a-fA-F0-9]{64}$/,
  },
  xlm: {
    placeholder: "G… (56 characters)",
    hint: "Starts with G, 56 uppercase letters and digits",
    pattern: /^G[A-Z2-7]{55}$/,
  },
};

export function findCryptoOption(key: string): CryptoOption | null {
  return CRYPTO_OPTIONS.find((option) => option.key === key) ?? null;
}

/** The catalog option a stored wallet row belongs to, matched on token + network. */
export function findCryptoOptionForWallet(wallet: { tokenSymbol: string; networkName: string }): CryptoOption | null {
  const token = wallet.tokenSymbol.trim().toUpperCase();
  const network = wallet.networkName.trim().toLowerCase();
  return (
    CRYPTO_OPTIONS.find(
      (option) => option.tokenSymbol === token && option.networkName.toLowerCase() === network,
    ) ?? null
  );
}

/** Format check only. EVM checksum validation is done server-side with viem. */
export function isValidAddressFormat(format: AddressFormat, address: string): boolean {
  return ADDRESS_FORMAT_INFO[format].pattern.test(address.trim());
}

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
  if (hay.includes("sui")) return "sui";
  if (hay.includes("xlm") || hay.includes("stellar")) return "xlm";
  return "eth"; 
}

/**
 * Maps each catalog option to the studio wallet configured for it.
 * Matching is exact on token symbol + network, so a wallet only ever appears
 * under the option it was configured for.
 */
export function resolveDepositMethods(wallets: StudioWalletInput[]): CryptoDepositMethod[] {
  const methods: CryptoDepositMethod[] = CRYPTO_OPTIONS.map((option) => {
    const wallet = wallets.find((w) => findCryptoOptionForWallet(w)?.key === option.key) ?? null;
    return {
      id: option.key,
      walletId: wallet?.id ?? null,
      label: option.label,
      tokenSymbol: option.tokenSymbol,
      networkName: option.networkName,
      networkBadge: option.networkBadge,
      icon: option.icon,
      address: wallet?.address ?? null,
      isEvm: option.isEvm,
    };
  });

  // Options with a published address first; otherwise keep catalog order.
  return methods.sort((a, b) => Number(Boolean(b.address)) - Number(Boolean(a.address)));
}
