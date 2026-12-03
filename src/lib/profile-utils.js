/** Parses lines like "Instagram | https://instagram.com/name". https only, max 5. */
export function parseSocialLinks(text) {
  const links = [];
  for (const line of String(text || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)) {
    const [label, url] = line.split("|").map((x) => x?.trim());
    if (!label || label.length > 30 || !url)
      return { error: `Use "Label | https://link" on each line.` };
    let u;
    try {
      u = new URL(url);
    } catch {
      return { error: `"${url}" is not a valid link.` };
    }
    if (u.protocol !== "https:")
      return { error: "Links must start with https://" };
    links.push({ label, href: u.href });
  }
  return links.length > 5 ? { error: "Add at most 5 links." } : { links };
}

/** Creator intake: a name, a described creative focus, and an acknowledgment of the faith-based guidelines. */
export function validateCreatorIntake({ name, focus, acknowledged }) {
  const n = String(name || "").trim(),
    f = String(focus || "").trim();
  if (n.length < 2 || n.length > 60)
    return { error: "Display name must be 2 to 60 characters." };
  if (f.length < 20 || f.length > 500)
    return {
      error:
        "Describe your storytelling or creative focus in 20 to 500 characters.",
    };
  if (!acknowledged)
    return {
      error:
        "Please acknowledge the Faith-Based Publishing Guidelines to continue.",
    };
  return { name: n, focus: f };
}
