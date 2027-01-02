// Brings a result into view after a search. Stays put when its start is already
// visible in the upper part of the window, as on wide screens. share: how far down
// the window the start may sit, where 1 is the bottom edge.
export function scrollToResult(element, share = 0.6) {
  if (!element) return;
  const { top } = element.getBoundingClientRect();
  if (top >= 0 && top < window.innerHeight * share) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
}
