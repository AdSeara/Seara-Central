export function renderHistorico() {
  return `
    <section>
      <div class="page-header">
        <div>
          <p class="eyebrow">SEARA CENTRAL</p>
          <h1 class="page-title">HISTÓRICO</h1>
          <p class="page-description">Registro do que realmente aconteceu durante os cultos.</p>
        </div>
      </div>

      <div class="empty-state">
        <div class="empty-state-icon" aria-hidden="true">+</div>
        <h2>Nenhum registro cadastrado.</h2>
        <p>Este módulo será conectado ao Supabase nas próximas etapas.</p>
      </div>
    </section>
  `;
}
