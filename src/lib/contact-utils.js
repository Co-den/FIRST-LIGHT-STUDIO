export const CONTACT_TYPES = [
  "General inquiry",
  "Creative collaboration",
  "Publishing",
  "Licensing",
  "Other business inquiry",
];

/** Server-side validation for the contact form. Returns { value } or { errors }. */
export function validateContact(f) {
  const v = {
    name: String(f?.name || "").trim(),
    email: String(f?.email || "").trim(),
    type: String(f?.type || ""),
    subject: String(f?.subject || "").trim(),
    message: String(f?.message || "").trim(),
  };
  const errors = {};
  if (!v.name || v.name.length > 100) errors.name = "Enter your name.";
  if (!/^\S+@\S+\.\S+$/.test(v.email) || v.email.length > 200)
    errors.email = "Enter a valid email address.";
  if (!CONTACT_TYPES.includes(v.type)) errors.type = "Choose an inquiry type.";
  if (!v.subject || v.subject.length > 150)
    errors.subject = "Enter a subject (up to 150 characters).";
  if (v.message.length < 10 || v.message.length > 4000)
    errors.message = "Write 10 to 4000 characters.";
  return Object.keys(errors).length ? { errors } : { value: v };
}
