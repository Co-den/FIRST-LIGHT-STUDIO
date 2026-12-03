/** Only same-site paths are allowed as post-login destinations. */
export function safeNext(value, fallback) {
  const v = Array.isArray(value) ? value[0] : value;
  return typeof v === "string" &&
    v.startsWith("/") &&
    !v.startsWith("//") &&
    !v.includes("\\")
    ? v
    : fallback;
}
