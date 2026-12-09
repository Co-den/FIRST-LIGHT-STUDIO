"use client";
import { useState } from "react";
import { sendContact } from "./actions";
import { CONTACT_TYPES } from "@/lib/contact-utils";
import { inputCls, primaryBtn } from "@/lib/ui";

export default function ContactForm() {
  const [errors, setErrors] = useState({});
  const [fail, setFail] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setFail(null);
    const r = await sendContact(
      Object.fromEntries(new FormData(e.currentTarget)),
    );
    setBusy(false);
    setErrors(r.errors || {});
    if (r.error) setFail(r.error);
    if (r.ok) setDone(true);
  }
  if (done)
    return (
      <div role="status" className="mt-10 rounded-xl border border-sun/60 p-6">
        <h2 className="text-xl font-bold text-sun">Message sent</h2>
        <p className="mt-2 text-mist">
          Thank you. We will reply to the email address you gave.
        </p>
      </div>
    );

  const Err = ({ id }) =>
    errors[id] ? (
      <p id={`${id}-err`} className="mt-1 text-sm text-red-300">
        {errors[id]}
      </p>
    ) : null;
  const a11y = (id) => ({
    "aria-invalid": !!errors[id],
    "aria-describedby": errors[id] ? `${id}-err` : undefined,
  });
  return (
    <form onSubmit={onSubmit} noValidate className="mt-10 grid gap-6">
      {fail && (
        <p
          role="alert"
          className="rounded-lg border border-red-300/50 p-3 text-red-300"
        >
          {fail}
        </p>
      )}
      <div>
        <label htmlFor="name" className="font-bold">
          Name
        </label>
        <input
          id="name"
          name="name"
          autoComplete="name"
          className={inputCls}
          {...a11y("name")}
        />
        <Err id="name" />
      </div>
      <div>
        <label htmlFor="email" className="font-bold">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          className={inputCls}
          {...a11y("email")}
        />
        <Err id="email" />
      </div>
      <div>
        <label htmlFor="type" className="font-bold">
          Inquiry type
        </label>
        <select id="type" name="type" className={inputCls}>
          {CONTACT_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="subject" className="font-bold">
          Subject
        </label>
        <input
          id="subject"
          name="subject"
          className={inputCls}
          {...a11y("subject")}
        />
        <Err id="subject" />
      </div>
      <div>
        <label htmlFor="message" className="font-bold">
          Message
        </label>
        <textarea
          id="message"
          name="message"
          rows={6}
          className={inputCls}
          {...a11y("message")}
        />
        <Err id="message" />
      </div>
      <button
        disabled={busy}
        className={`${primaryBtn} justify-self-start disabled:opacity-60`}
      >
        {busy ? "Sending..." : "Send message"}
      </button>
    </form>
  );
}
