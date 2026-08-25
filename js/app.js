import { $, $$ } from './core/utils.js';
import { getRoute, navigate, titleFor } from './core/router.js';

const sidebar = $('#sidebar');
const overlay = $('#overlay');
const pageTitle = $('#pageTitle');
const toast = $('#toast');
const installButton = $('#installButton');
let deferredInstallPrompt = null;
let toastTimer;

const themeButton = $('#themeButton');
const themeColorMeta = $('#themeColorMeta');

function applyTheme(theme) {
  const safeTheme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = safeTheme;
  localStorage.setItem('seara-central-theme', safeTheme);
  themeButton.textContent = safeTheme === 'dark' ? '☀' : '☾';
  themeButton.setAttribute('aria-label', safeTheme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro');
  themeButton.title = safeTheme === 'dark' ? 'Modo claro' : 'Modo escuro';
  themeColorMeta.setAttribute('content', safeTheme === 'dark' ? '#101113' : '#ffffff');
}

const savedTheme = localStorage.getItem('seara-central-theme');
applyTheme(savedTheme || 'light');
themeButton.addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

function closeMenu() {
  sidebar.classList.remove('open');
  overlay.classList.remove('show');
}

function openMenu() {
  sidebar.classList.add('open');
  overlay.classList.add('show');
}

function renderRoute() {
  const route = getRoute();
  pageTitle.textContent = titleFor(route);
  $$('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.route === route));
  if (route !== 'central') {
    showToast(`${titleFor(route)} será construído na próxima etapa.`);
    navigate('central');
    return;
  }
}

$('#menuButton').addEventListener('click', openMenu);
overlay.addEventListener('click', closeMenu);
window.addEventListener('hashchange', renderRoute);

$$('[data-route-button]').forEach(button => button.addEventListener('click', () => {
  const route = button.dataset.routeButton;
  if (route === 'central') return;
  showToast(`${titleFor(route)} será construído na próxima etapa.`);
}));

$('#newCultoButton').addEventListener('click', () => showToast('Criador de culto será implementado na etapa de Cultos.'));
$('#emptyCreateButton').addEventListener('click', () => showToast('Primeiro precisamos ativar o módulo de Cultos.'));

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButton.hidden = false;
});
installButton.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installButton.hidden = true;
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

renderRoute();
