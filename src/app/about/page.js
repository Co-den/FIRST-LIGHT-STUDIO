import Link from "next/link";
import PageHeader from "@/components/PageHeader";

export const metadata = {
  title: "About",
  description:
    "FIRST LIGHT STUDIOS is a faith-based creative studio sharing stories rooted in faith, biblical truth, hope, and Christian values through comics and webtoons.",
};

const what = [
  "Create and publish original faith-based comics and webtoons.",
  "Provide a publishing platform for independent faith-based artists.",
  "Support creators as they develop comic series, characters, and visual worlds.",
  "Help faith-based stories reach readers through digital publishing.",
  "Build a community around creativity, storytelling, and shared values.",
];
const h2 = "font-display text-2xl sm:text-3xl";
const p = "mt-3 leading-relaxed text-mist";

export default function About() {
  return (
    <>
      <PageHeader
        title="About First Light Studios"
        intro="FIRST LIGHT STUDIOS is a faith-based creative studio dedicated to using comics, webtoons, illustration, and visual storytelling to share meaningful stories rooted in faith, biblical truth, hope, and Christian values."
      />
      <div className="mx-auto grid max-w-3xl gap-12 px-5 pb-24">
        <section>
          <p className={`${p} !mt-0`}>
            We believe storytelling is a powerful way to inspire people,
            communicate truth, encourage spiritual reflection, and bring
            meaningful ideas to life. Through original characters, imaginative
            worlds, and compelling narratives, we want to create stories that
            entertain while pointing readers toward what is good, meaningful,
            and uplifting.
          </p>
          <p className={p}>
            Our mission is to build a creative home where faith-based artists
            and storytellers can develop their craft, publish their work, reach
            readers, and contribute to a growing community of creators who share
            a commitment to faith-informed storytelling.
          </p>
        </section>
        <section>
          <h2 className={h2}>Our Mission</h2>
          <p className={p}>
            To empower faith-based artists and storytellers to create, publish,
            and share meaningful visual stories that inspire, encourage, and
            communicate Christian values.
          </p>
        </section>
        <section>
          <h2 className={h2}>Our Vision</h2>
          <p className={p}>
            To build a thriving community and publishing platform where
            faith-based comics and webtoons can reach wider audiences, support
            independent creators, and demonstrate the creative power of
            faith-inspired storytelling.
          </p>
        </section>
        <section>
          <h2 className={h2}>What We Do</h2>
          <ul className="mt-3 grid gap-2 text-mist">
            {what.map((w) => (
              <li key={w} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sun"
                />
                {w}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className={h2}>Who We Serve</h2>
          <p className={p}>
            FIRST LIGHT STUDIOS serves Christian artists, illustrators, comic
            creators, webtoon creators, and storytellers who want to produce and
            publish work consistent with our faith-based mission.
          </p>
          <p className={p}>
            We welcome creative styles, genres, cultural perspectives, and
            imaginative approaches that fit this mission. Our platform is
            exclusively intended for faith-based creators and content.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/creator" className="btn btn-primary">
              Join as a Creator
            </Link>
            <Link href="/legal/publishing-guidelines" className="btn">
              Publishing guidelines
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
