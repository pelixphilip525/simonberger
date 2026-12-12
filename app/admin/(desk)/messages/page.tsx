import { loadSerializedMessages, type SerializedMessage } from "@/lib/admin-messages";
import { AdminMessagesView } from "@/components/admin/messages-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Messages" };

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; notice?: string; open?: string }>;
}) {
  const params = await searchParams;
  const filter = params.filter === "unread" || params.filter === "read" ? params.filter : "all";
  const openId = params.open ?? "";

  let messages: SerializedMessage[] = [];
  let loadError = false;

  try {
    messages = await loadSerializedMessages();
  } catch (error) {
    console.error("Failed to load messages page:", error);
    loadError = true;
  }

  return (
    <AdminMessagesView
      initialMessages={messages}
      initialFilter={filter}
      initialOpenId={openId}
      initialLoadError={loadError}
    />
  );
}
