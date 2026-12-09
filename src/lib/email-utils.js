/** Accepts "Name <address@domain>" or a bare address. Returns { name?, email } or null. */
export function parseSender(from) {
  const m =
    String(from || "")
      .trim()
      .match(/^(?:"?([^"<]*?)"?\s*)?<([^<>\s]+@[^<>\s]+)>$/) ||
    String(from || "")
      .trim()
      .match(/^()([^<>\s]+@[^<>\s]+)$/);
  if (!m) return null;
  return { ...(m[1] && m[1].trim() && { name: m[1].trim() }), email: m[2] };
}
