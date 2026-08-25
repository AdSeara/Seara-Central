const titles = { central: 'Central de Operações', cultos: 'Cultos', modelos: 'Modelos de Liturgia', musica: 'Biblioteca Musical', harpa: 'Harpa Cristã', grupos: 'Ministérios e Grupos', comunicacao: 'Comunicação', historico: 'Histórico', configuracoes: 'Configurações' };
export function getRoute() { return location.hash.replace('#','') || 'central'; }
export function titleFor(route) { return titles[route] || titles.central; }
export function navigate(route) { location.hash = route; }
