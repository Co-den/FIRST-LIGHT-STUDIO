import { APPEAL_STATUS } from "@/lib/review-utils";
import { inputCls, primaryBtn } from "@/lib/ui";

export default function AppealBox({ eligible, appeal, action, sp = {} }) {
  if (!eligible && !appeal) return null;
  return (
    <section className="mt-6 rounded-2xl bg-midnight p-5">
      <h2 className="text-lg">Appeal</h2>
      {sp.appealed && <p role="status" className="mt-2 text-sun">Appeal sent. You will be emailed the outcome.</p>}
      {sp.appeal_error && <p role="alert" className="mt-2 text-red-300">{sp.appeal_error}</p>}
      {appeal ? (
        <div className="mt-2 text-sm text-mist">
          <p><strong className="text-white">{APPEAL_STATUS[appeal.status]}.</strong> You wrote: {appeal.message}</p>
          {appeal.response && <p className="mt-2"><strong className="text-white">Response:</strong> {appeal.response}</p>}
        </div>
      ) : (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-sun">Appeal this decision</summary>
          <form action={action} className="mt-3 grid gap-3">
            <label className="font-bold">Why do you disagree, and what outcome are you asking for?<textarea name="message" rows={5} required minLength={30} maxLength={2000} className={inputCls} /></label>
            <p className="text-xs text-mist">One appeal is allowed per decision. It is reviewed by an admin, ideally not the one who made the original decision.</p>
            <button className={`${primaryBtn} justify-self-start`}>Submit appeal</button>
          </form>
        </details>
      )}
    </section>
  );
}
