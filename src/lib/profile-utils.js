/** Parses lines like "Instagram | https://instagram.com/name". https only, max 5. */
export function parseSocialLinks(text) {
  const links = [];
  for (const line of String(text || "").split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [label, url] = line.split("|").map((x) => x?.trim());
    if (!label || label.length > 30 || !url) return { error: `Use "Label | https://link" on each line.` };
    let u;
    try { u = new URL(url); } catch { return { error: `"${url}" is not a valid link.` }; }
    if (u.protocol !== "https:") return { error: "Links must start with https://" };
    links.push({ label, href: u.href });
  }
  return links.length > 5 ? { error: "Add at most 5 links." } : { links };
}

/** Country of residence (required) and an optional https portfolio link. */
export function cleanContact({ country, portfolio }) {
  const c = String(country || "").trim(), pf = String(portfolio || "").trim();
  if (c.length < 2 || c.length > 60) return { error: "Enter your country of residence." };
  if (pf) {
    let u;
    try { u = new URL(pf); } catch { return { error: "The portfolio link is not a valid address." }; }
    if (u.protocol !== "https:" || pf.length > 200) return { error: "The portfolio link must start with https:// and be under 200 characters." };
  }
  return { country: c, portfolioUrl: pf || null };
}

/** Creator intake: name, creative focus, guideline acknowledgment, adult confirmation and contact details. */
export function validateCreatorIntake({ name, focus, acknowledged, adult, country, portfolio }) {
  const n = String(name || "").trim(), f = String(focus || "").trim();
  if (n.length < 2 || n.length > 60) return { error: "Display name must be 2 to 60 characters." };
  if (f.length < 20 || f.length > 500) return { error: "Describe your storytelling or creative focus in 20 to 500 characters." };
  if (!acknowledged) return { error: "Please acknowledge the Faith-Based Publishing Guidelines to continue." };
  if (!adult) return { error: "You must confirm that you are 18 or older to publish independently." };
  const contact = cleanContact({ country, portfolio });
  if (contact.error) return contact;
  return { name: n, focus: f, ...contact };
}
