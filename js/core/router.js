const validRoutes = new Set([
  "central",
  "cultos",
  "modelos",
  "musica",
  "historico",
]);

export function getCurrentRoute() {
  const route = window.location.hash.replace("#", "").trim();
  return validRoutes.has(route) ? route : "central";
}

export function navigate(route) {
  if (!validRoutes.has(route)) return;
  window.location.hash = route;
}
