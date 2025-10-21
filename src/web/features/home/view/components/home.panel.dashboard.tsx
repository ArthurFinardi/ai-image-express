export const HomeDashboardPanel = () => (
  <section class="rounded-2xl border border-base-200 bg-base-100 p-5 shadow-sm">
    <h2 class="mb-2 text-sm font-semibold text-base-content/70">Resumo</h2>
    <div class="grid grid-cols-2 gap-4">
      <div class="rounded-xl border border-base-200 bg-base-100 p-4">
        <div class="text-xs text-base-content/60">Pedidos</div>
        <div class="text-2xl font-bold">—</div>
      </div>
      <div class="rounded-xl border border-base-200 bg-base-100 p-4">
        <div class="text-xs text-base-content/60">Mensagens</div>
        <div class="text-2xl font-bold">—</div>
      </div>
    </div>
  </section>
);
