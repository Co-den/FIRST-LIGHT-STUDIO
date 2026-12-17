import { readFileSync } from "node:fs";
import path from "node:path";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import DocRender from "@/components/DocRender";
import { parseMarkdown, slugId } from "@/lib/markdown-lite";
import { POLICY_VERSION } from "@/lib/policies";

export const metadata = { title: "Publishing Guidelines", description: "The official publishing guidelines for Christian comics, webtoons, and faith-based visual storytelling on FIRST LIGHT STUDIOS." };

const blocks = parseMarkdown(readFileSync(path.join(process.cwd(), "content", "publishing-guidelines.md"), "utf8"));
const toc = blocks.filter((b) => b.type === "h2");
const meta = [
  ["Document type", "Creator and Publishing Policy"],
  ["Organisation", "First Light Studios"],
  ["Platform", "First Light Studios Comics and Webtoons Platform"],
  ["Applies to", "Official studio productions, independent creators, writers, illustrators, comic artists, and other eligible publishing contributors"],
  ["Version", "1.0"],
  ["Status", "Proposed policy for adoption"],
];

export default function PublishingGuidelines() {
  return (
    <>
      <PageHeader title="Official Publishing Guidelines" intro="A Publishing Policy for Christian Comics, Webtoons, and Faith-Based Visual Storytelling" />
      <article className="mx-auto max-w-3xl px-5 pb-24">
        <p role="note" className="rounded-lg border border-sun/50 p-3 text-sm">Draft {POLICY_VERSION}. Not final until reviewed and approved by FIRST LIGHT STUDIOS LTD.</p>
        <dl className="mt-6 grid gap-3 rounded-2xl bg-midnight p-5 text-sm sm:grid-cols-[auto_1fr]">
          {meta.map(([k, v]) => (<div key={k} className="contents"><dt className="font-bold text-white">{k}</dt><dd className="text-mist">{v}</dd></div>))}
        </dl>
        <nav aria-label="Contents" className="mt-8">
          <h2 className="text-lg">Contents</h2>
          <ol className="mt-3 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
            {toc.map((h) => <li key={h.text}><a href={`#${slugId(h.text)}`} className="text-mist hover:text-sun">{h.text}</a></li>)}
          </ol>
        </nav>
        <div className="mt-6"><DocRender blocks={blocks} /></div>
        <p className="mt-12 text-sm"><Link href="/legal" className="text-sun underline">All policies</Link></p>
      </article>
    </>
  );
}
