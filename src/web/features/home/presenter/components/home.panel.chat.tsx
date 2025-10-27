import AdminChatPanel from "../../../../islands/admin/AdminChatPanel.client.tsx";

export const HomeChatPanel = () => (
  <section class="h-full rounded-2xl border border-base-200 bg-base-100 p-0 shadow-sm">
    <div class="flex h-full w-full overflow-hidden">
      <AdminChatPanel />
    </div>
  </section>
);
