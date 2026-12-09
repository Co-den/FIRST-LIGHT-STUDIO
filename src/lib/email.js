import { parseSender } from "./email-utils.js";

/** Sends through Brevo's transactional email API. Replace this one function to use another provider. */
export async function sendEmail({ to, subject, text, replyTo }) {
  const key = process.env.BREVO_API_KEY,
    sender = parseSender(process.env.EMAIL_FROM);
  if (!key || !sender) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[email not configured]\nTo: ${to}\n${subject}\n${text}`);
      return;
    }
    throw new Error("Email is not configured.");
  }
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": key,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      textContent: text,
      ...(replyTo && { replyTo: { email: replyTo } }),
    }),
  });
  if (!res.ok)
    throw new Error(
      `Email send failed (Brevo ${res.status}): ${(await res.text().catch(() => "")).slice(0, 200)}`,
    );
}
