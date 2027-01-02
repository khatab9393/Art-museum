/** Tiny observable store for the few values that outlive a page. */
const state = {
  /** The intro plays once per visit. */
  introDone: false,
  /** Last pan position of the home canvas; lets "close" return to the same spot. */
  homeCanvas: null,
  /** True while the home grid is assembling; chrome stays hidden meanwhile. */
  homeRevealing: false,
  menuOpen: false,
};
const listeners = new Set();

export const getState = () => state;
export function setState(patch) {
  Object.assign(state, patch);
  listeners.forEach((fn) => fn(state));
}
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
