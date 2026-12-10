import Link from "next/link";
import { prisma } from "@/lib/db";
import { saveWallet } from "@/app/admin/actions";
import { EmptyState, PageHeader, Panel, Pill, btnPrimary, btnRow, btnSecondary } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Wallets" };

export default async function WalletsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const wallets = await prisma.walletConfig.findMany({ orderBy: { createdAt: "desc" } });
  const editing = edit ? wallets.find((wallet) => wallet.id === edit) ?? null : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales"
        title="Wallets"
        description="Receiving addresses and RPC endpoints stay on the server. The public site only receives the address, network, and token needed to pay."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Panel title="Receiving wallets" padded={false}>
          {wallets.length === 0 ? (
            <EmptyState title="No wallets yet" text="Add a receiving wallet before taking crypto payments." />
          ) : (
            <ul className="divide-y divide-line">
              {wallets.map((wallet) => {
                const isEditing = editing?.id === wallet.id;
                return (
                  <li
                    key={wallet.id}
                    className={`flex flex-wrap items-start justify-between gap-3 px-5 py-4 text-sm transition ${
                      isEditing ? "bg-ivory" : "hover:bg-ivory/60"
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{wallet.label}</span>
                        <Pill tone={wallet.active ? "success" : "muted"}>{wallet.active ? "Active" : "Hidden"}</Pill>
                      </div>
                      <p className="text-stone">
                        {wallet.tokenSymbol} on {wallet.networkName} · Chain {wallet.chainId}
                      </p>
                      <p className="break-all font-mono text-xs text-stone">{wallet.address}</p>
                    </div>
                    <Link
                      href={isEditing ? "/admin/wallets" : `/admin/wallets?edit=${wallet.id}`}
                      prefetch={false}
                      className={btnRow}
                    >
                      {isEditing ? "Editing" : "Edit →"}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel
          title={editing ? `Edit wallet · ${editing.label}` : "Add a wallet"}
          description="Supports Ethereum (EVM) and Tron (TRX / TRC-20). The RPC URL must be HTTPS."
          action={
            editing ? (
              <Link href="/admin/wallets" prefetch={false} className={btnRow}>
                New wallet
              </Link>
            ) : undefined
          }
        >
          <form key={editing?.id || "new"} action={saveWallet} className="grid gap-3">
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <label>
              <span className="label">Label</span>
              <input
                className="field"
                name="label"
                required
                defaultValue={editing?.label ?? ""}
                placeholder="Ethereum USDC"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className="label">Network name</span>
                <input
                  className="field"
                  name="networkName"
                  required
                  defaultValue={editing?.networkName ?? ""}
                />
              </label>
              <label>
                <span className="label">Chain ID</span>
                <input
                  className="field"
                  name="chainId"
                  required
                  defaultValue={editing ? String(editing.chainId) : ""}
                />
              </label>
            </div>
            <label>
              <span className="label">HTTPS RPC URL</span>
              <input
                className="field"
                name="rpcUrl"
                required
                defaultValue={editing?.rpcUrl ?? ""}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className="label">Token symbol</span>
                <input
                  className="field"
                  name="tokenSymbol"
                  required
                  defaultValue={editing?.tokenSymbol ?? ""}
                  placeholder="ETH"
                />
              </label>
              <label>
                <span className="label">Rate pair</span>
                <input
                  className="field"
                  name="ratePair"
                  required
                  defaultValue={editing?.ratePair ?? ""}
                  placeholder="ETH-USD"
                />
              </label>
            </div>
            <label>
              <span className="label">Token contract, blank for the native coin</span>
              <input
                className="field"
                name="tokenContract"
                defaultValue={editing?.tokenContract ?? ""}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className="label">Decimals</span>
                <input
                  className="field"
                  name="decimals"
                  defaultValue={editing ? String(editing.decimals) : "18"}
                />
              </label>
              <label>
                <span className="label">Confirmations</span>
                <input
                  className="field"
                  name="minConfirmations"
                  defaultValue={editing ? String(editing.minConfirmations) : "2"}
                />
              </label>
            </div>
            <label>
              <span className="label">Receiving address</span>
              <input
                className="field"
                name="address"
                required
                defaultValue={editing?.address ?? ""}
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="active" defaultChecked={editing ? editing.active : true} /> Active
            </label>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button type="submit" className={btnPrimary}>
                {editing ? "Save changes" : "Save wallet"}
              </button>
              {editing && (
                <Link href="/admin/wallets" prefetch={false} className={btnSecondary}>
                  Cancel
                </Link>
              )}
            </div>
          </form>
        </Panel>
      </div>
    </div>
  );
}
