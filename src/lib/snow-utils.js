/** mode: "auto" (default) = 1 December to 6 January, "on" = always, "off" = never. */
export function isSnowSeason(date = new Date(), mode = "auto") {
  if (mode === "off") return false;
  if (mode === "on") return true;
  const m = date.getMonth(), d = date.getDate();
  return m === 11 || (m === 0 && d <= 6);
}

/** Fewer flakes on small screens and weaker devices. */
export function flakeCount(width, cores = 8) {
  const n = Math.min(110, Math.max(30, Math.round(width / 16)));
  return cores && cores <= 4 ? Math.round(n / 2) : n;
}

/** No snow where it would get in the way: the chapter reader, dashboards and account forms. */
export function snowAllowedPath(pathname = "/") {
  if (/^\/(admin|creator|verify|login|register|forgot-password|reset-password)(\/|$)/.test(pathname)) return false;
  if (/^\/comics\/[^/]+\/[^/]+\/?$/.test(pathname)) return false;
  return true;
}
