import { GENRES, AGE_LABELS } from "@/lib/genres";
import { inputCls, primaryBtn } from "@/lib/ui";

export default function SeriesEditForm({
  series: s,
  action,
  deleteAction,
  sp = {},
}) {
  const lab = "block font-bold";
  return (
    <section className="mt-8 rounded-2xl bg-midnight p-5">
      <h2 className="text-xl">Series details</h2>
      {sp.saved && (
        <p role="status" className="mt-3 text-sun">
          Saved.
        </p>
      )}
      {sp.error && (
        <p role="alert" className="mt-3 text-red-300">
          {sp.error}
        </p>
      )}
      <form action={action} className="mt-4 grid gap-4">
        <label className={lab}>
          Title
          <input
            name="title"
            defaultValue={s.title}
            required
            className={inputCls}
          />
        </label>
        <label className={lab}>
          Short synopsis (max 500)
          <textarea
            name="synopsis"
            rows={2}
            defaultValue={s.synopsis || ""}
            maxLength={500}
            className={inputCls}
          />
        </label>
        <label className={lab}>
          Full description (max 4000)
          <textarea
            name="description"
            rows={4}
            defaultValue={s.description || ""}
            maxLength={4000}
            className={inputCls}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className={lab}>
            Status
            <select
              name="status"
              defaultValue={s.status === "removed" ? "draft" : s.status}
              className={inputCls}
            >
              {["draft", "ongoing", "completed", "hiatus"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label className={lab}>
            Reading mode
            <select name="mode" defaultValue={s.mode} className={inputCls}>
              <option value="vertical">Vertical scroll</option>
              <option value="paged">Page by page (planned)</option>
            </select>
          </label>
          <label className={lab}>
            Age label
            <select
              name="ageRating"
              defaultValue={s.ageRating}
              className={inputCls}
            >
              {Object.entries(AGE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
        <fieldset>
          <legend className="font-bold">Genres (up to 4)</legend>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {GENRES.map((g) => (
              <label key={g} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="genres"
                  value={g}
                  defaultChecked={(s.genres || []).includes(g)}
                />
                {g}
              </label>
            ))}
          </div>
        </fieldset>
        <label className={lab}>
          Scripture references (one per line or comma separated, up to 8)
          <textarea
            name="scripture"
            rows={2}
            defaultValue={(s.scriptureRefs || []).join("\n")}
            className={inputCls}
          />
        </label>
        <label className={lab}>
          Tags (comma separated, up to 8)
          <input
            name="tags"
            defaultValue={(s.tags || []).join(", ")}
            className={inputCls}
          />
        </label>
        <button className={`${primaryBtn} justify-self-start`}>
          Save details
        </button>
      </form>
      <details className="mt-6 text-sm">
        <summary className="cursor-pointer text-red-300">
          Delete this series
        </summary>
        <form action={deleteAction} className="mt-3 grid gap-3">
          <p className="text-mist">
            A series can only be deleted when none of its chapters are published
            and it has no reports. Chapters and page records are removed. Image
            files stay in cloud storage.
          </p>
          <label className="flex gap-3">
            <input type="checkbox" name="confirm" required /> I understand this
            cannot be undone.
          </label>
          <button className="justify-self-start rounded-md border border-red-300/60 px-4 py-2 font-bold text-red-300">
            Delete series
          </button>
        </form>
      </details>
    </section>
  );
}
