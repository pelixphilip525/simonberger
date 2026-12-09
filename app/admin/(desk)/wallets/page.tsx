import { prisma } from "@/lib/db";
import { saveWallet } from "@/app/admin/actions";
import { EmptyState, PageHeader, Panel, Pill, btnPrimary } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Wallets" };

export default async function WalletsPage() {
  const wallets = await prisma.walletConfig.findMany({ orderBy: { createdAt: "desc" } });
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
              {wallets.map((wallet) => (
                <li key={wallet.id} className="space-y-1.5 px-5 py-4 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{wallet.label}</span>
                    <Pill tone={wallet.active ? "success" : "muted"}>{wallet.active ? "Active" : "Hidden"}</Pill>
                  </div>
                  <p className="text-stone">
                    {wallet.tokenSymbol} on {wallet.networkName}
                  </p>
                  <p className="break-all font-mono text-xs text-stone">{wallet.address}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Add a wallet" description="The RPC URL must be HTTPS.">
          <form action={saveWallet} className="grid gap-3">
            <label>
              <span className="label">Label</span>
              <input className="field" name="label" required placeholder="Ethereum USDC" />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className="label">Network name</span>
                <input className="field" name="networkName" required />
              </label>
              <label>
                <span className="label">Chain ID</span>
                <input className="field" name="chainId" required />
              </label>
            </div>
            <label>
              <span className="label">HTTPS RPC URL</span>
              <input className="field" name="rpcUrl" required />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className="label">Token symbol</span>
                <input className="field" name="tokenSymbol" required placeholder="ETH" />
              </label>
              <label>
                <span className="label">Rate pair</span>
                <input className="field" name="ratePair" required placeholder="ETH-USD" />
              </label>
            </div>
            <label>
              <span className="label">Token contract, blank for the native coin</span>
              <input className="field" name="tokenContract" />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className="label">Decimals</span>
                <input className="field" name="decimals" defaultValue="18" />
              </label>
              <label>
                <span className="label">Confirmations</span>
                <input className="field" name="minConfirmations" defaultValue="2" />
              </label>
            </div>
            <label>
              <span className="label">Receiving address</span>
              <input className="field" name="address" required />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="active" defaultChecked /> Active
            </label>
            <button type="submit" className={`${btnPrimary} justify-self-start`}>
              Save wallet
            </button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
