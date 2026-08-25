export function renderMusica() {
  return `
    <section>
      <div class="page-header">
        <div>
          <p class="eyebrow">SEARA CENTRAL</p>
          <h1 class="page-title">BIBLIOTECA MUSICAL</h1>
          <p class="page-description">Catálogo central de músicas, informações e arquivos reais.</p>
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
