import Link from "next/link";
import { prisma } from "@/lib/db";
import { saveWallet } from "@/app/admin/actions";
import { EmptyState, PageHeader, Panel, Pill, btnPrimary, btnRow, btnSecondary } from "@/components/admin/ui";
import { WalletFields } from "@/components/admin/wallet-fields";
import { CopyAddressButton } from "@/components/admin/copy-address-button";
import { CryptoIcon } from "@/components/crypto-icon";
import { findCryptoOptionForWallet } from "@/lib/crypto-methods";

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
  const editingOption = editing ? findCryptoOptionForWallet(editing) : null;

  // Each deposit option can only have one receiving address.
  const takenOptionKeys = wallets
    .filter((wallet) => wallet.id !== editing?.id)
    .map((wallet) => findCryptoOptionForWallet(wallet)?.key)
    .filter((key): key is string => Boolean(key));

  // Remount the form after saving so "Add a deposit option" resets to empty inputs.
  const formKey = editing
    ? `edit-${editing.id}-${editing.updatedAt.getTime()}`
    : `new-${wallets.length}-${wallets[0]?.id ?? ""}`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales"
        title="Wallets"
        description="Choose the crypto and network customers can top up with, and add the receiving address for each. Everything else is set automatically."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Panel title="Deposit options" padded={false}>
          {wallets.length === 0 ? (
            <EmptyState title="No deposit options yet" text="Add at least one receiving address so customers can top up their balance." />
          ) : (
            <ul className="divide-y divide-line">
              {wallets.map((wallet) => {
                const isEditing = editing?.id === wallet.id;
                const option = findCryptoOptionForWallet(wallet);
                return (
                  <li
                    key={wallet.id}
                    className={`flex flex-wrap items-start justify-between gap-3 px-5 py-4 text-sm transition ${
                      isEditing ? "bg-ivory" : "hover:bg-ivory/60"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      {option && <CryptoIcon coin={option.icon} className="mt-0.5 h-7 w-7 shrink-0" />}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{option?.label ?? wallet.label}</span>
                          <Pill tone={wallet.active ? "success" : "muted"}>{wallet.active ? "Active" : "Hidden"}</Pill>
                          {!option && <Pill tone="attention">Not shown to customers</Pill>}
                        </div>
                        <p className="text-stone">
                          {wallet.tokenSymbol} on {wallet.networkName}
                        </p>
                        <div className="flex items-end gap-2">
                          <p className="min-w-0 break-all font-mono text-xs text-stone">{wallet.address}</p>
                          <CopyAddressButton address={wallet.address} />
                        </div>
                      </div>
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
          title={editing ? `Edit · ${editingOption?.label ?? editing.label}` : "Add a deposit option"}
          description="Pick a crypto and network, then paste its receiving address. Each option takes one address."
          action={
            editing ? (
              <Link href="/admin/wallets" prefetch={false} className={btnRow}>
                New wallet
              </Link>
            ) : undefined
          }
        >
          <form key={formKey} action={saveWallet} className="grid gap-4">
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <WalletFields
              key={formKey}
              defaultOptionKey={editingOption?.key ?? ""}
              defaultAddress={editing?.address ?? ""}
              takenOptionKeys={takenOptionKeys}
            />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="active" defaultChecked={editing ? editing.active : true} /> Show this option to
              customers
            </label>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button type="submit" className={btnPrimary}>
                {editing ? "Save changes" : "Save deposit option"}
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
