import { parseSender } from "./email-utils.js";

const HINTS = {
  401: "The API key was refused. Use a Brevo API key (starts with xkeysib-, not an SMTP key), and check Brevo > Security > Authorized IPs: if IP restriction is on, this server's IP must be allowed.",
  403: "Brevo refused the request. Check that the account is activated for sending and that the key's IP is authorized.",
  400: "Brevo rejected the message. The most common cause is a sender address that is not verified in Brevo (Senders, domains & dedicated IPs).",
};

/**
 * Sends through Brevo's transactional email API. Returns { sent: true }.
 * When email is not configured: in development it logs loudly and returns { sent: false }; in production it throws.
 * Replace this one function to use another provider.
 */
export async function sendEmail({ to, subject, text, replyTo }) {
  const key = process.env.BREVO_API_KEY, sender = parseSender(process.env.EMAIL_FROM);
  if (!key || !sender) {
    const why = [!key && "BREVO_API_KEY is missing", !sender && 'EMAIL_FROM is missing or invalid (use: Name <address@yourdomain.com> or a bare address)'].filter(Boolean).join("; ");
    if (process.env.NODE_ENV !== "production") { console.warn(`\n[email] NOT SENT: ${why}. Restart the dev server after editing .env.local.\n[email] To: ${to} | ${subject}\n${text}\n`); return { sent: false, reason: why }; }
    throw new Error(`Email is not configured: ${why}`);
  }
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ sender, to: [{ email: to }], subject, textContent: text, ...(replyTo && { replyTo: { email: replyTo } }) }),
  });
  if (!res.ok) throw new Error(`Email send failed (Brevo ${res.status}): ${(await res.text().catch(() => "")).slice(0, 300)}${HINTS[res.status] ? `\n  Hint: ${HINTS[res.status]}` : ""}`);
  return { sent: true };
}
