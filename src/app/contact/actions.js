"use server";
import { headers } from "next/headers";
import { rateLimit } from "@/lib/ratelimit";
import { clientIp } from "@/lib/ratelimit-utils";
import { sendEmail } from "@/lib/email";
import { validateContact } from "@/lib/contact-utils";
import { site } from "@/data/site";

export async function sendContact(fields) {
  const v = validateContact(fields);
  if (v.errors) return { errors: v.errors };
  if (!(await rateLimit(`contact:${clientIp(await headers())}`, 5, 3600)).ok) return { error: "Too many messages. Please try again later." };
  const to = process.env.CONTACT_INBOX || site.contactEmail;
  if (!to) return { error: "The contact inbox has not been configured yet, so your message could not be delivered." };
  try {
    const r = await sendEmail({ to, replyTo: v.value.email, subject: `[${v.value.type}] ${v.value.subject}`, text: `From: ${v.value.name} <${v.value.email}>\nType: ${v.value.type}\n\n${v.value.message}` });
    if (r?.sent === false) return { error: "Email is not configured on this server, so your message was not sent." };
  } catch (e) { console.error("contact send failed", e.message); return { error: "Your message could not be sent. Please try again later." }; }
  return { ok: true };
}
