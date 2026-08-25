export function bindGlobalEvents({ onRouteChange, onOnlineChange }) {
  window.addEventListener("hashchange", onRouteChange);

  window.addEventListener("online", () => onOnlineChange(true));
  window.addEventListener("offline", () => onOnlineChange(false));
}
