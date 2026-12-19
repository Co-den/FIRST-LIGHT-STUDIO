import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { LIMITS, ASSET_LIMITS } from "@/lib/limits";

export const metadata = { title: "Technical specifications", description: "Upload limits and recommended artwork specifications for creators on FIRST LIGHT STUDIOS." };
const mb = (b) => `${b / 1024 / 1024} MB`;

export default function Specs() {
  const enforced = [
    ["File types", "JPG, PNG or WebP"],
    ["Chapter pages per chapter", `Up to ${LIMITS.maxPages}`],
    ["Chapter page file size", `Up to ${mb(LIMITS.maxBytes)} each`],
    ["Chapter page dimensions", `Up to ${LIMITS.maxWidth} px wide and ${LIMITS.maxHeight} px tall each`],
    ["Covers, profile pictures and banners", `Up to ${mb(ASSET_LIMITS.maxBytes)}, ${ASSET_LIMITS.maxWidth} x ${ASSET_LIMITS.maxHeight} px`],
    ["Storage and number of series", "Set by your subscription plan (see Billing)"],
  ];
  return (
    <>
      <PageHeader title="Technical specifications" intro="What the platform enforces when you upload, and what we recommend for webtoons." />
      <div className="mx-auto max-w-3xl px-5 pb-24">
        <h2 className="text-2xl">Enforced limits</h2>
        <p className="mt-2 text-sm text-mist">Uploads that go beyond these limits are refused with a clear message. Nothing is ever deleted silently.</p>
        <dl className="mt-4 divide-y divide-line border-y border-line">{enforced.map(([k, v]) => <div key={k} className="grid gap-1 py-3 sm:grid-cols-[1fr_1.2fr]"><dt className="font-bold">{k}</dt><dd className="text-mist">{v}</dd></div>)}</dl>
        <h2 className="mt-10 text-2xl">Recommended for vertical webtoons</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-6 text-mist marker:text-sun">
          <li>Design for mobile reading and arrange panels in a clear top-to-bottom sequence.</li>
          <li>Work at roughly 800 to 1600 px wide in RGB, split into several image segments rather than one huge image.</li>
          <li>Use spacing to control pacing, and make sure lettering stays legible on a phone.</li>
          <li>Test the finished episode on a mobile device before submitting it.</li>
          <li>Keep your high-resolution originals and editable source files.</li>
        </ul>
        <p className="mt-8 text-sm text-mist">These limits can change as the platform grows. See the <Link href="/legal/publishing-guidelines" className="text-sun underline">Publishing Guidelines</Link> for content and submission rules.</p>
      </div>
    </>
  );
}
