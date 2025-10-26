import AdminChatPanel from "../../../../islands/admin/AdminChatPanel.client.tsx";

export const HomeChatPanel = () => (
  <section class="rounded-2xl border border-base-200 bg-base-100 p-0 shadow-sm">
    <div class="flex h-[70vh] min-h-[540px] w-full overflow-hidden">
      <AdminChatPanel />
    </div>
  </section>
);
