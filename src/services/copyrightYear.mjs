// Copyright lines are written "© {{year}} ..." so the footer and the exported
// images never go out of date.
export function withCurrentYear(text, now = new Date()) {
  return String(text).replace("{{year}}", String(now.getFullYear()));
}
