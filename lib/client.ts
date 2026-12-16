export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const isForm = init?.body instanceof FormData;
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      ...(init?.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((data as { error?: string }).error || "Something went wrong.");
  return data as T;
}

export type PublicUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  phone: string | null;
  avatarUrl?: string | null;
  emailVerified: boolean;
};

export type PaymentView = {
  id: string;
  method: string;
  status: string;
  networkName: string;
  chainId: number;
  tokenSymbol: string;
  tokenContract: string | null;
  destination: string;
  usd: string;
  tokenAmount: string;
  rateText: string;
  rateSource: string;
  rateAt: string;
  expiresAt: string;
  txHash: string | null;
  confirmations: number;
  failureReason: string | null;
  expectedUnits?: string;
  qr?: string;
};
