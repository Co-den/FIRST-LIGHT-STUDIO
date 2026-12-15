// Usage: npm run email:test -- you@example.com
// Sends one real email through the same code the site uses and prints exactly what happens.
process.env.NODE_ENV = "production"; // force a real send, never the dev console fallback
import { parseSender } from "../src/lib/email-utils.js";
import { sendEmail } from "../src/lib/email.js";

const to = process.argv[2];
console.log("BREVO_API_KEY set:", !!process.env.BREVO_API_KEY, process.env.BREVO_API_KEY ? `(starts ${process.env.BREVO_API_KEY.slice(0, 6)}...)` : "");
console.log("EMAIL_FROM parsed as:", parseSender(process.env.EMAIL_FROM));
if (!to) { console.error("Give a recipient: npm run email:test -- you@example.com"); process.exit(1); }
try {
  await sendEmail({ to, subject: "FIRST LIGHT STUDIOS email test", text: "If you can read this, Brevo sending works." });
  console.log(`Brevo accepted the message for ${to}. Check the inbox and spam, and Brevo > Transactional > Logs.`);
} catch (e) { console.error("FAILED:", e.message); process.exit(1); }
