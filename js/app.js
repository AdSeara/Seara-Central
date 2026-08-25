import { getCurrentRoute } from "./core/router.js";
import { setState } from "./core/state.js";
import { bindGlobalEvents } from "./core/events.js";
import { renderCentral } from "./modules/central/index.js";
import { renderCultos } from "./modules/cultos/index.js";
import { renderModelos } from "./modules/modelos/index.js";
import { renderMusica } from "./modules/musica/index.js";
import { renderHistorico } from "./modules/historico/index.js";

const main = document.querySelector("#main-content");

const renderers = {
  central: renderCentral,
  cultos: renderCultos,
  modelos: renderModelos,
  musica: renderMusica,
  historico: renderHistorico,
};

function render() {
  const route = getCurrentRoute();
  const renderer = renderers[route] ?? renderCentral;

  main.innerHTML = renderer();

  document.querySelectorAll("[data-route]").forEach((link) => {
    link.classList.toggle("active", link.dataset.route === route);
    if (link.dataset.route === route) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  setState({ route });
  main.focus({ preventScroll: true });
}

function updateConnectionStatus(isOnline) {
  setState({ online: isOnline });

  const status = document.querySelector(".header-status");
  const indicator = document.querySelector(".status-indicator");

  if (status) {
    status.lastChild.textContent = isOnline ? " Operacional" : " Offline";
  }

  if (indicator) {
    indicator.style.background = isOnline
      ? "var(--color-success)"
      : "var(--color-gold)";
  }
}

bindGlobalEvents({
  onRouteChange: render,
  onOnlineChange: updateConnectionStatus,
});

window.addEventListener("load", () => {
  render();
  setState({ appReady: true });
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.warn("Service Worker não registrado:", error);
    });
  });
}
