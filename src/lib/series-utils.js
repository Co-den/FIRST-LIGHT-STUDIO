import { GENRES, AGE_LABELS } from "./genres.js";

const STATUSES = ["draft", "ongoing", "completed", "hiatus"];
const list = (text, { max, len, lower }) => {
  const items = [
    ...new Set(
      String(text || "")
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => (lower ? s.toLowerCase() : s)),
    ),
  ];
  return items.length > max || items.some((s) => s.length > len) ? null : items;
};

/** Validates and normalises the series edit form. Returns { value } or { error }. */
export function cleanSeriesInput(i) {
  const title = String(i.title || "").trim();
  if (title.length < 2 || title.length > 120)
    return { error: "Title must be 2 to 120 characters." };
  const synopsis = String(i.synopsis || "").trim(),
    description = String(i.description || "").trim();
  if (synopsis.length > 500)
    return { error: "Synopsis must be 500 characters or fewer." };
  if (description.length > 4000)
    return { error: "Description must be 4000 characters or fewer." };
  if (!STATUSES.includes(i.status)) return { error: "Choose a valid status." };
  const genres = [...new Set(i.genres || [])];
  if (genres.length > 4 || genres.some((g) => !GENRES.includes(g)))
    return { error: "Choose up to 4 genres from the list." };
  if (!(i.ageRating in AGE_LABELS)) return { error: "Choose an age label." };
  const scriptureRefs = list(i.scripture, { max: 8, len: 40 });
  if (!scriptureRefs)
    return {
      error: "Add at most 8 scripture references, each under 40 characters.",
    };
  const tags = list(i.tags, { max: 8, len: 24, lower: true });
  if (!tags) return { error: "Add at most 8 tags, each under 24 characters." };
  return {
    value: {
      title,
      synopsis,
      description,
      status: i.status,
      mode: i.mode === "paged" ? "paged" : "vertical",
      genres,
      ageRating: i.ageRating,
      scriptureRefs,
      tags,
    },
  };
}
