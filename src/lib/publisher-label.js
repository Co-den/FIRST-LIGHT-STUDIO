export const publisherLabel = (p) =>
  p.kind === "official"
    ? "Official · FIRST LIGHT STUDIOS"
    : `Independent · ${p.displayName}`;
