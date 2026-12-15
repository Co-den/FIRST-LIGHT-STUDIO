import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { sendVerificationCode, verifyCode } from "@/lib/email-verification";
import { safeNext } from "@/lib/redirects";
import { inputCls, primaryBtn } from "@/lib/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Verify your email", robots: { index: false } };

export default async function Verify({ searchParams }) {
  const { error, sent, next, notsent } = await searchParams;
  const dest = safeNext(next, "/");
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/verify")}`);
  if (user.emailVerifiedAt) redirect(dest);
  const here = `/verify?next=${encodeURIComponent(dest)}`;

  async function confirm(fd) {
    "use server";
    const u = await getCurrentUser();
    if (!u) redirect("/login");
    const r = await verifyCode(u, fd.get("code"));
    if (r.error) redirect(`${here}&error=${encodeURIComponent(r.error)}`);
    redirect(dest);
  }
  async function resend() {
    "use server";
    const u = await getCurrentUser();
    if (!u) redirect("/login");
    let r;
    try { r = await sendVerificationCode(u); } catch (e) { console.error("verification email failed", e.message); r = { error: "We could not send the email right now. Please try again shortly." }; }
    redirect(r.error ? `${here}&error=${encodeURIComponent(r.error)}` : r.sent === false ? `${here}&notsent=1` : `${here}&sent=1`);
  }
  return (
    <section className="mx-auto max-w-md px-5 pb-24 pt-32">
      <h1 className="text-4xl">Verify your email</h1>
      <p className="mt-3 text-mist">We sent a 6-digit code to <strong className="text-white">{user.email}</strong>. Enter it below. The code expires in 15 minutes.</p>
      {sent && <p role="status" className="mt-4 text-sun">A new code is on its way.</p>}
      {notsent && <p role="alert" className="mt-4 text-red-300">We could not send the email. Use the send a new code link below to try again.{process.env.NODE_ENV !== "production" && " (Development: email is not configured, so the code was printed in the terminal running npm run dev.)"}</p>}
      {error && <p role="alert" className="mt-4 text-red-300">{error}</p>}
      <form action={confirm} className="mt-6 grid gap-4">
        <label className="font-bold">Verification code
          <input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} placeholder="123456" className={`${inputCls} text-center text-2xl tracking-[0.4em]`} />
        </label>
        <button className={`${primaryBtn} justify-self-start`}>Verify</button>
      </form>
      <form action={resend} className="mt-6 text-sm text-mist">Did not get it? Check your spam folder, or <button className="text-sun underline">send a new code</button>.</form>
    </section>
  );
}
