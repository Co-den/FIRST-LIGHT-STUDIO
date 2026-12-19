import { GENRES, AGE_LABELS, WARNINGS, AI_USES } from "./genres.js";

const STATUSES = ["draft", "ongoing", "completed", "hiatus"];
const list = (text, { max, len, lower }) => {
  const items = [...new Set(String(text || "").split(/[\n,]/).map((s) => s.trim()).filter(Boolean).map((s) => (lower ? s.toLowerCase() : s)))];
  return items.length > max || items.some((s) => s.length > len) ? null : items;
};

/** Validates and normalises the series edit form. Returns { value } or { error }. */
export function cleanSeriesInput(i) {
  const title = String(i.title || "").trim();
  if (title.length < 2 || title.length > 120) return { error: "Title must be 2 to 120 characters." };
  const synopsis = String(i.synopsis || "").trim(), description = String(i.description || "").trim();
  if (synopsis.length > 500) return { error: "Synopsis must be 500 characters or fewer." };
  if (description.length > 4000) return { error: "Description must be 4000 characters or fewer." };
  if (!STATUSES.includes(i.status)) return { error: "Choose a valid status." };
  const genres = [...new Set(i.genres || [])];
  if (genres.length > 4 || genres.some((g) => !GENRES.includes(g))) return { error: "Choose up to 4 genres from the list." };
  if (!(i.ageRating in AGE_LABELS)) return { error: "Choose an age label." };
  const scriptureRefs = list(i.scripture, { max: 8, len: 40 });
  if (!scriptureRefs) return { error: "Add at most 8 scripture references, each under 40 characters." };
  const tags = list(i.tags, { max: 8, len: 24, lower: true });
  if (!tags) return { error: "Add at most 8 tags, each under 24 characters." };
  const warnings = [...new Set(i.warnings || [])];
  if (warnings.some((w) => !WARNINGS.includes(w))) return { error: "Choose content warnings from the list." };
  if (!["undeclared", "none", "used"].includes(i.aiStatus)) return { error: "Choose a generative AI declaration." };
  const aiUse = i.aiStatus === "used" ? [...new Set(i.aiUse || [])] : [];
  if (aiUse.some((x) => !AI_USES.includes(x))) return { error: "Choose AI uses from the list." };
  if (i.aiStatus === "used" && aiUse.length === 0) return { error: "Select which parts used generative AI." };
  const aiNote = String(i.aiNote || "").trim();
  if (aiNote.length > 300) return { error: "The AI note must be 300 characters or fewer." };
  return { value: { contentWarnings: warnings, aiStatus: i.aiStatus, aiUse, aiNote: i.aiStatus === "used" ? aiNote : "", title, synopsis, description, status: i.status, mode: i.mode === "paged" ? "paged" : "vertical", genres, ageRating: i.ageRating, scriptureRefs, tags } };
}
