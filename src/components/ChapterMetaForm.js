import { inputCls, primaryBtn } from "@/lib/ui";

export default function ChapterMetaForm({
  chapter: c,
  action,
  deleteAction,
  sp = {},
}) {
  return (
    <section className="mt-6 rounded-2xl bg-midnight p-5">
      {sp.saved && (
        <p role="status" className="mb-3 text-sun">
          Saved.
        </p>
      )}
      {sp.error && (
        <p role="alert" className="mb-3 text-red-300">
          {sp.error}
        </p>
      )}
      <form action={action} className="grid gap-4">
        <label className="block font-bold">
          Chapter title
          <input
            name="title"
            defaultValue={c.title}
            required
            className={inputCls}
          />
        </label>
        <label className="block font-bold">
          Description (optional)
          <textarea
            name="description"
            rows={2}
            defaultValue={c.description || ""}
            maxLength={500}
            className={inputCls}
          />
        </label>
        <button className={`${primaryBtn} justify-self-start`}>
          Save chapter details
        </button>
      </form>
      <details className="mt-5 text-sm">
        <summary className="cursor-pointer text-red-300">
          Delete this chapter
        </summary>
        {c.status === "published" ? (
          <p className="mt-3 text-mist">
            Unpublish this chapter before deleting it.
          </p>
        ) : (
          <form action={deleteAction} className="mt-3 grid gap-3">
            <label className="flex gap-3">
              <input type="checkbox" name="confirm" required /> I understand
              this cannot be undone.
            </label>
            <button className="justify-self-start rounded-md border border-red-300/60 px-4 py-2 font-bold text-red-300">
              Delete chapter
            </button>
          </form>
        )}
      </details>
    </section>
  );
}
