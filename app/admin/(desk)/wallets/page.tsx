import { prisma } from "@/lib/db";
import { saveWallet } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function WalletsPage() {
  const wallets = await prisma.walletConfig.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-5xl">Wallets</h1>
      <p className="mt-3 text-sm text-stone">Receiving addresses and RPC endpoints stay on the server. The public site only receives the address, network, and token needed to pay.</p>
      <ul className="mt-6 space-y-3 text-sm">
        {wallets.map((wallet) => (
          <li key={wallet.id} className="border border-line bg-white p-4">
            <p className="font-medium">{wallet.label} · {wallet.active ? "Active" : "Hidden"}</p>
            <p className="text-stone">{wallet.tokenSymbol} on {wallet.networkName} · {wallet.address}</p>
          </li>
        ))}
      </ul>
      <form action={saveWallet} className="mt-8 grid gap-3 border border-line bg-white p-5">
        <label><span className="label">Label</span><input className="field" name="label" required placeholder="Ethereum USDC" /></label>
        <label><span className="label">Network name</span><input className="field" name="networkName" required /></label>
        <label><span className="label">Chain ID</span><input className="field" name="chainId" required /></label>
        <label><span className="label">HTTPS RPC URL</span><input className="field" name="rpcUrl" required /></label>
        <label><span className="label">Token symbol</span><input className="field" name="tokenSymbol" required placeholder="ETH" /></label>
        <label><span className="label">Rate pair</span><input className="field" name="ratePair" required placeholder="ETH-USD" /></label>
        <label><span className="label">Token contract, blank for the native coin</span><input className="field" name="tokenContract" /></label>
        <label><span className="label">Decimals</span><input className="field" name="decimals" defaultValue="18" /></label>
        <label><span className="label">Receiving address</span><input className="field" name="address" required /></label>
        <label><span className="label">Confirmations</span><input className="field" name="minConfirmations" defaultValue="2" /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked /> Active</label>
        <button className="bg-teal px-4 py-3 text-sm text-white">Save wallet</button>
      </form>
    </div>
  );
}
