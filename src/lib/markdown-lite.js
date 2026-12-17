// A tiny, safe Markdown subset for long policy documents. Output is data, rendered as React nodes (no raw HTML).
export function parseMarkdown(src) {
  const lines = String(src).replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let para = [], list = null;
  const flushPara = () => {
    const t = para.join(" ").trim(); para = [];
    if (t) blocks.push(/^\*\*[^*]+\*\*$/.test(t) ? { type: "h4", text: t.slice(2, -2) } : { type: "p", text: t });
  };
  const flushList = () => { if (list) blocks.push(list); list = null; };
  const item = (type, text) => { flushPara(); if (!list || list.type !== type) { flushList(); list = { type, items: [] }; } list.items.push(text); };
  for (const raw of lines) {
    const line = raw.trimEnd();
    let m;
    if (!line.trim()) { flushPara(); flushList(); }
    else if (/^---+$/.test(line)) { flushPara(); flushList(); blocks.push({ type: "hr" }); }
    else if ((m = line.match(/^(#{1,3})\s+(.*)$/))) { flushPara(); flushList(); blocks.push({ type: ["h2", "h3", "h4"][m[1].length - 1], text: m[2].trim() }); }
    else if ((m = line.match(/^- \[[ x]\] (.*)$/))) item("check", m[1]);
    else if ((m = line.match(/^- (.*)$/))) item("ul", m[1]);
    else if ((m = line.match(/^\d+\. (.*)$/))) item("ol", m[1]);
    else { flushList(); para.push(line.trim()); }
  }
  flushPara(); flushList();
  return blocks;
}

export function slugId(text) {
  const n = text.match(/^(\d+)\./);
  return n ? `section-${n[1]}` : text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Splits **bold** and *italic* into tokens: [{ t: "text" | "b" | "i", v }]. */
export function inlineTokens(text) {
  return String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).filter(Boolean).map((s) =>
    s.startsWith("**") ? { t: "b", v: s.slice(2, -2) } : s.startsWith("*") && s.endsWith("*") && s.length > 2 ? { t: "i", v: s.slice(1, -1) } : { t: "text", v: s });
}
