const REQUEST_TIMEOUT_MS = 20_000;

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const isForm = init?.body instanceof FormData;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const upstream = init?.signal;
  const onAbort = () => controller.abort();
  upstream?.addEventListener("abort", onAbort);

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        ...(isForm ? {} : { "Content-Type": "application/json" }),
        ...(init?.headers || {}),
      },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error((data as { error?: string }).error || "Something went wrong.");
    return data as T;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("The request timed out. Please try again.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    upstream?.removeEventListener("abort", onAbort);
  }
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
