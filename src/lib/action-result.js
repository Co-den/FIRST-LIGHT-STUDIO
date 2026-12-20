import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

/** Runs an admin action and always reports the outcome on the page: ?ok=message or ?error=message. */
export async function finish(path, fn, okMessage) {
  let message = okMessage, failed = false;
  try { await fn(); } catch (e) { failed = true; message = e?.message || "Something went wrong."; console.error("action failed:", e?.stack || e); }
  revalidatePath(path);
  redirect(`${path}?${failed ? "error" : "ok"}=${encodeURIComponent(message)}`);
}
