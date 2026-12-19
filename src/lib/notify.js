import { sendEmail } from "./email";

/** Best-effort email. A failed send is logged and never blocks the action that triggered it. */
export async function notify(to, subject, text) {
  try { await sendEmail({ to, subject, text }); } catch (e) { console.error("notification failed:", e.message); }
}
