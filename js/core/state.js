const state = { route: 'central', installPrompt: null };
export function getState() { return state; }
export function setState(patch) { Object.assign(state, patch); }
