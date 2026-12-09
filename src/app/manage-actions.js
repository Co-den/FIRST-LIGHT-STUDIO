"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/session";
import {
  PublishError,
  updateSeries,
  deleteSeries,
  updateChapter,
  deleteChapter,
} from "@/lib/publishing";

async function run(back, fn) {
  let failed = null,
    dest = null;
  try {
    const u = await getCurrentUser();
    if (!u) failed = "Sign in required.";
    else dest = await fn(u);
  } catch (e) {
    failed =
      e instanceof PublishError
        ? e.message === e.code
          ? "Not allowed."
          : e.message
        : "Something went wrong.";
    if (!(e instanceof PublishError)) console.error(e);
  }
  revalidatePath("/", "layout");
  redirect(
    failed
      ? `${back}?error=${encodeURIComponent(failed)}`
      : dest || `${back}?saved=1`,
  );
}

export async function saveSeries(seriesId, back, fd) {
  return run(back, (u) =>
    updateSeries(u, seriesId, {
      title: fd.get("title"),
      synopsis: fd.get("synopsis"),
      description: fd.get("description"),
      status: fd.get("status"),
      mode: fd.get("mode"),
      genres: fd.getAll("genres"),
      ageRating: fd.get("ageRating"),
      scripture: fd.get("scripture"),
      tags: fd.get("tags"),
    }),
  );
}
export async function removeSeries(seriesId, back, fd) {
  return run(back, async (u) => {
    if (fd.get("confirm") !== "on")
      throw new PublishError("invalid", "Tick the box to confirm.");
    await deleteSeries(u, seriesId);
    return u.role === "admin" ? "/admin" : "/creator";
  });
}
export async function saveChapter(chapterId, back, fd) {
  return run(back, (u) =>
    updateChapter(u, chapterId, {
      title: fd.get("title"),
      description: fd.get("description"),
    }),
  );
}
export async function removeChapter(chapterId, back, seriesBack, fd) {
  return run(back, async (u) => {
    if (fd.get("confirm") !== "on")
      throw new PublishError("invalid", "Tick the box to confirm.");
    await deleteChapter(u, chapterId);
    return seriesBack;
  });
}
