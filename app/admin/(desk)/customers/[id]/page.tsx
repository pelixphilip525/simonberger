import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatUsd, formatWhen, statusLabel } from "@/lib/utils";
import {
  AdminField,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
  btnDanger,
  btnPrimary,
  btnRow,
  btnSecondary,
  callChannelLabel,
  humanize,
  paymentTone,
} from "@/components/admin/ui";
import {
  sendCustomerPasswordReset,
  setCustomerRole,
  setCustomerSuspended,
  signOutCustomer,
  updateCustomer,
} from "@/app/admin/actions";

export const dynamic = "force-dynamic";

type CallRow = {
  id: string;
  preferredDate: string;
  preferredTime: string;
  timezone: string;
  channel: string;
  status: string;
};

export default async function CustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const admin = await requireAdmin();

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      orders: { orderBy: { createdAt: "desc" }, take: 25 },
      commissions: { orderBy: { createdAt: "desc" }, take: 25 },
      addresses: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!user) notFound();

  // Raw SQL: suspendedAt is newer than the generated Prisma client (see schema.prisma).
  const [statusRows, calls, messages] = await Promise.all([
    prisma.$queryRaw<{ suspendedAt: Date | null }[]>`SELECT "suspendedAt" FROM "User" WHERE "id" = ${id}`,
    prisma.$queryRaw<CallRow[]>`
      SELECT c."id", c."preferredDate", c."preferredTime", c."timezone", c."channel", c."status"
      FROM "CallSchedule" c
      WHERE c."userId" = ${id}
      ORDER BY c."createdAt" DESC
      LIMIT 25
    `,
    prisma.contactMessage.findMany({ where: { email: user.email }, orderBy: { createdAt: "desc" }, take: 25 }),
  ]);
  const suspended = Boolean(statusRows[0]?.suspendedAt);
  const isSelf = user.id === admin.id;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Customer"
        title={user.name}
        description={`${user.email} · Joined ${formatWhen(user.createdAt)}`}
        actions={
          <Link href="/admin/customers" className={btnSecondary}>
            Back to customers
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel
          title="Profile"
          description="Changing the email changes what the customer types at sign-in."
          className="lg:col-span-2"
        >
          <form action={updateCustomer} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="id" value={user.id} />
            <AdminField label="Full name" name="name" defaultValue={user.name} required />
            <AdminField label="Email" name="email" type="email" defaultValue={user.email} required />
            <AdminField label="Phone" name="phone" defaultValue={user.phone ?? ""} />
            <div className="flex items-end">
              <button type="submit" className={btnPrimary}>
                Save changes
              </button>
            </div>
          </form>
        </Panel>

        <Panel title="Access" description="Status, role and account actions.">
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-stone">Status</dt>
              <dd>{suspended ? <Pill tone="danger">Suspended</Pill> : <Pill tone="success">Active</Pill>}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-stone">Role</dt>
              <dd>
                <Pill tone={user.role === "ADMIN" ? "teal" : "neutral"}>{humanize(user.role)}</Pill>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-stone">Email</dt>
              <dd>
                {user.emailVerifiedAt ? (
                  <Pill tone="success">Verified</Pill>
                ) : (
                  <Pill tone="attention">Not verified</Pill>
                )}
              </dd>
            </div>
          </dl>

          {isSelf ? (
            <p className="mt-6 border-t border-line pt-4 text-sm text-stone">
              This is your own account, so access actions are disabled here.
            </p>
          ) : (
            <div className="mt-6 grid gap-2 border-t border-line pt-5">
              <form action={sendCustomerPasswordReset}>
                <input type="hidden" name="id" value={user.id} />
                <button type="submit" className={`${btnSecondary} w-full`}>
                  Send password reset email
                </button>
              </form>
              <form action={signOutCustomer}>
                <input type="hidden" name="id" value={user.id} />
                <button type="submit" className={`${btnSecondary} w-full`}>
                  Sign out of all devices
                </button>
              </form>
              <form action={setCustomerRole}>
                <input type="hidden" name="id" value={user.id} />
                <input type="hidden" name="role" value={user.role === "ADMIN" ? "CUSTOMER" : "ADMIN"} />
                <button type="submit" className={`${btnSecondary} w-full`}>
                  {user.role === "ADMIN" ? "Remove administrator access" : "Make administrator"}
                </button>
              </form>
              <form action={setCustomerSuspended}>
                <input type="hidden" name="id" value={user.id} />
                <input type="hidden" name="suspend" value={suspended ? "false" : "true"} />
                <button type="submit" className={suspended ? `${btnPrimary} w-full` : `${btnDanger} w-full`}>
                  {suspended ? "Reactivate account" : "Suspend account"}
                </button>
              </form>
            </div>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Orders" description={`${user.orders.length} shown, most recent first.`} padded={false}>
          {user.orders.length === 0 ? (
            <EmptyState title="No orders" text="Purchases made by this customer will appear here." />
          ) : (
            <ul className="divide-y divide-line">
              {user.orders.map((order) => (
                <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <div className="min-w-0">
                    <Link href={`/admin/orders/${order.id}`} className="font-medium underline decoration-line underline-offset-4 hover:text-teal">
                      {order.reference}
                    </Link>
                    <p className="text-xs text-stone">{formatWhen(order.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Pill tone={paymentTone(order.paymentStatus)}>{humanize(order.paymentStatus)}</Pill>
                    <span className="tabular-nums">{formatUsd(order.totalCents ?? order.subtotalCents)}</span>
                    <Link href={`/admin/orders/${order.id}`} className={btnRow}>
                      View →
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Commissions" description={`${user.commissions.length} shown, most recent first.`} padded={false}>
          {user.commissions.length === 0 ? (
            <EmptyState title="No commissions" text="Commission requests from this customer will appear here." />
          ) : (
            <ul className="divide-y divide-line">
              {user.commissions.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <div className="min-w-0">
                    <Link href={`/admin/commissions/${item.id}`} className="font-medium underline decoration-line underline-offset-4 hover:text-teal">
                      {item.reference}
                    </Link>
                    <p className="line-clamp-1 text-xs text-stone">{item.description || formatWhen(item.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Pill tone="neutral">{statusLabel(item.status)}</Pill>
                    <Link href={`/admin/commissions/${item.id}`} className={btnRow}>
                      View →
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Scheduled calls" description="Private consultations requested from the artwork pages." padded={false}>
          {calls.length === 0 ? (
            <EmptyState title="No calls" text="Calls this customer requests will appear here." />
          ) : (
            <ul className="divide-y divide-line">
              {calls.map((call) => (
                <li key={call.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <div>
                    <p className="font-medium">
                      {call.preferredDate} at {call.preferredTime}
                    </p>
                    <p className="text-xs text-stone">
                      {callChannelLabel(call.channel)} · {call.timezone.replaceAll("_", " ")}
                    </p>
                  </div>
                  <Pill tone="neutral">{humanize(call.status)}</Pill>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-line px-5 py-3 text-xs text-stone">
            <Link href="/admin/calls" className="text-teal hover:underline">
              Manage call schedules
            </Link>
          </p>
        </Panel>

        <Panel title="Messages" description="Enquiries sent with this customer's email address." padded={false}>
          {messages.length === 0 ? (
            <EmptyState title="No messages" text="Enquiries sent from this email address will appear here." />
          ) : (
            <ul className="divide-y divide-line">
              {messages.map((message) => (
                <li key={message.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <div className="min-w-0">
                    <Link href={`/admin/messages#message-${message.id}`} className="font-medium underline decoration-line underline-offset-4 hover:text-teal">
                      {message.topic}
                    </Link>
                    <p className="text-xs text-stone">
                      {formatWhen(message.createdAt, true)} · {message.readAt ? "Read" : "Unread"}
                    </p>
                  </div>
                  <Link href={`/admin/messages#message-${message.id}`} className={btnRow}>
                    View →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Addresses" padded={false}>
        {user.addresses.length === 0 ? (
          <EmptyState title="No saved addresses" />
        ) : (
          <ul className="divide-y divide-line">
            {user.addresses.map((address) => (
              <li key={address.id} className="px-5 py-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{address.fullName}</p>
                  {address.isDefault && <Pill tone="teal">Default</Pill>}
                </div>
                <p className="mt-1 text-stone">
                  {[address.line1, address.line2, address.city, address.region, address.postal]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                <p className="mt-0.5 text-xs text-stone">{address.country}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
