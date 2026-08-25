export const events = { routeChanged: 'seara:route-changed' };
export function emit(name, detail) { window.dispatchEvent(new CustomEvent(name, { detail })); }
