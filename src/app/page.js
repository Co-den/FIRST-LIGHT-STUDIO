import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  CloudUpload,
  Layers,
  Library,
  UserRound,
} from "lucide-react";
import { getSpotlight, listPublic } from "@/lib/catalog";
import {
  OwnershipArt,
  HeroPanels,
  ReaderMock,
  StepArt,
} from "@/components/HomeArt";
import { Parallax, Reveal } from "@/components/Motion";
import { site } from "@/data/site";

export const dynamic = "force-dynamic";

const wrap = "mx-auto w-[88.75%] max-w-6xl";
const panel = "rounded-2xl bg-midnight";
const steps = [
  ["Create", "Create your comic."],
  ["Upload", "Upload your pages."],
  ["Publish", "Publish and share your story."],
];
// Only features that work today. Scheduled publishing and page-by-page reading are not listed until built.
const features = [
  [
    BookOpen,
    "Vertical scroll",
    "Webtoon-style chapters that load as readers scroll.",
  ],
  [
    Layers,
    "Series & chapters",
    "Manage series, drafts, chapters and page order.",
  ],
  [
    UserRound,
    "Creator profiles",
    "A public page with your bio, picture and links.",
  ],
  [
    Library,
    "Reader library",
    "Readers save comics, follow creators and resume reading.",
  ],
  [
    CloudUpload,
    "Safe artwork hosting",
    "Pages live on cloud storage and survive redeploys.",
  ],
];

export default async function Home() {
  const safe = (p, f) =>
    p.catch((e) => {
      console.error("home query failed", e);
      return f;
    });
  let comics = await safe(listPublic({ featured: true, limit: 12 }), []);
  const isFeatured = comics.length > 0;
  if (!isFeatured) comics = await safe(listPublic({ limit: 12 }), []);
  const spotlight = await safe(getSpotlight(), null);
  const links =
    spotlight && Array.isArray(spotlight.socialLinks)
      ? spotlight.socialLinks.filter((l) => l.href?.startsWith("https://"))
      : [];

  return (
    <>
      <div className="bg-[linear-gradient(180deg,#1b2540_0%,#121a31_34%,#0e1426_64%,#0b1020_100%)]">
        <div className="relative isolate overflow-hidden pt-[7.5rem]">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 -z-10 h-[34rem] opacity-[0.13] [mask-image:linear-gradient(to_bottom,black_40%,transparent)]"
          >
            <Parallax className="h-full w-full">
              {site.heroImage ? (
                <Image
                  src={site.heroImage}
                  alt=""
                  fill
                  priority
                  sizes="100vw"
                  className="object-cover"
                />
              ) : (
                <HeroPanels />
              )}
            </Parallax>
          </div>
          <section className="mx-auto max-w-4xl px-5 text-center">
            <Reveal
              as="h1"
              immediate
              className="text-[clamp(2rem,5vw,3.8rem)] leading-[1.05]"
            >
              Faith. Creativity.
              <br />
              <span className="text-sun">Stories That Inspire.</span>
            </Reveal>
            <Reveal
              as="p"
              immediate
              delay={0.15}
              className="mx-auto mt-6 max-w-xl text-[0.92rem] leading-relaxed text-white/90"
            >
              FIRST LIGHT STUDIOS is a faith-based creative studio bringing
              biblical truth, Christian values, and inspiring stories to life
              through comics, webtoons, and visual storytelling.
            </Reveal>
            <Reveal
              immediate
              delay={0.3}
              className="mt-7 flex flex-wrap justify-center gap-3"
            >
              <Link href="/comics" className="btn btn-primary !px-5 !py-2.5">
                Explore Our Stories
              </Link>
              <Link href="/creator" className="btn !px-5 !py-2.5">
                Publish Your Comic
              </Link>
            </Reveal>
          </section>

          <Reveal
            as="section"
            aria-labelledby="featured-h"
            className={`mx-auto w-[94%] max-w-6xl sm:w-[88.75%] ${panel} mt-9 p-4 sm:p-[1.1rem]`}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="featured-h" className="text-base">
                {isFeatured
                  ? "Featured comics"
                  : comics.length
                    ? "Latest comics"
                    : "Featured comics"}
              </h2>
              <Link
                href="/comics"
                className="btn !px-3 !py-1.5 !text-[0.6875rem]"
              >
                Browse all comics
              </Link>
            </div>
            <ul className="scroll-row mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3">
              {comics.length
                ? comics.map(({ s, p }, n) => (
                    <Reveal
                      as="li"
                      delay={Math.min(n, 5) * 0.07}
                      key={s.id}
                      className="w-[72%] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/3)] lg:w-[calc((100%-3rem)/5)]"
                    >
                      <Link href={`/comics/${s.slug}`} className="group block">
                        <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-amber shadow-lg transition duration-300 group-hover:-translate-y-1 group-hover:shadow-2xl">
                          {s.coverUrl && (
                            <Image
                              src={s.coverUrl}
                              alt={`Cover of ${s.title}`}
                              fill
                              priority={n < 5}
                              sizes="(max-width: 640px) 70vw, (max-width: 1024px) 30vw, 18vw"
                              className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none"
                            />
                          )}
                        </div>
                        <p className="mt-2.5 truncate text-sm font-bold group-hover:text-sun sm:text-[0.8rem]">
                          {s.title}
                        </p>
                        {p.kind === "official" && (
                          <p className="text-xs text-mist sm:text-[0.7rem]">
                            Studio original
                          </p>
                        )}
                      </Link>
                    </Reveal>
                  ))
                : Array.from({ length: 5 }, (_, i) => (
                    <li
                      key={i}
                      className="w-[72%] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/3)] lg:w-[calc((100%-3rem)/5)]"
                      aria-hidden="true"
                    >
                      <div className="grid aspect-[2/3] place-items-center rounded-lg bg-amber text-[0.625rem] font-bold uppercase tracking-wide text-mist">
                        Placeholder
                      </div>
                      <p className="mt-2.5 text-sm font-bold text-mist sm:text-[0.8rem]">
                        Coming soon
                      </p>
                    </li>
                  ))}
            </ul>
            {comics.length === 0 && (
              <p className="text-[0.6875rem] text-mist">
                Placeholder tiles until the first comic is published.
              </p>
            )}
          </Reveal>
        </div>
      </div>

      <section aria-labelledby="how-h" className="mt-20 text-center">
        <Reveal as="h2" id="how-h" className="text-3xl sm:text-4xl">
          How it works
        </Reveal>
        <ol className={`${wrap} mt-10 grid gap-10 sm:grid-cols-3`}>
          {steps.map(([t, d], i) => (
            <Reveal as="li" key={t} delay={i * 0.12}>
              <StepArt step={i} />
              <p className="mt-4 text-sm font-bold">
                <span className="text-sun">{i + 1}.</span> {t}
              </p>
              <p className="mt-1.5 text-xs text-mist">{d}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <Reveal
        as="section"
        className={`${wrap} ${panel} mt-16 grid items-end overflow-hidden md:grid-cols-[1fr_1.5fr]`}
      >
        <div className="self-center p-8 sm:p-10">
          <h2 className="text-3xl sm:text-4xl">
            Your comic.
            <br />
            Your world.
          </h2>
          <p className="mt-4 max-w-[17rem] text-xs leading-relaxed text-mist">
            Give your comic a home of its own. Publish chapters, showcase your
            artwork, and build a recognizable identity for your series.
          </p>
        </div>
        <div className="px-8 pt-2 md:pt-10 md:pr-9">
          <div className="h-60 overflow-hidden">
            <Reveal delay={0.25} y={60}>
              <ReaderMock />
            </Reveal>
          </div>
        </div>
      </Reveal>

      <section aria-labelledby="feat-h" className="mt-20">
        <Reveal
          as="h2"
          id="feat-h"
          className="text-center text-3xl sm:text-4xl"
        >
          The features creators want
        </Reveal>
        <Reveal
          className={`${wrap} mt-8 flex items-center justify-between gap-6 rounded-2xl bg-forest p-8 text-night`}
        >
          <div>
            <h3 className="text-2xl sm:text-3xl">You keep ownership.</h3>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-night/85">
              Independent creators own their comics, characters and artwork.
              FIRST LIGHT STUDIOS only hosts and displays what you choose to
              publish.
            </p>
          </div>
          <OwnershipArt />
        </Reveal>
        <ul
          className={`${wrap} mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5`}
        >
          {features.map(([Icon, t, d], i) => (
            <Reveal
              as="li"
              key={t}
              delay={i * 0.07}
              className="rounded-xl bg-midnight p-4 transition duration-300 hover:-translate-y-1 hover:bg-[#1a2238]"
            >
              <span className="grid h-7 w-7 place-items-center rounded-md bg-amber text-sun">
                <Icon size={15} aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-[0.8125rem] font-extrabold">{t}</h3>
              <p className="mt-1 text-[0.6875rem] leading-snug text-mist">
                {d}
              </p>
            </Reveal>
          ))}
        </ul>
      </section>

      {spotlight && (
        <Reveal
          as="section"
          aria-labelledby="spot-h"
          className={`mx-auto mt-16 w-[88.75%] max-w-xl ${panel} flex flex-col gap-5 p-6 sm:flex-row`}
        >
          <div className="relative aspect-[4/5] w-36 shrink-0 overflow-hidden rounded-lg bg-amber">
            {spotlight.avatarUrl ? (
              <Image
                src={spotlight.avatarUrl}
                alt={`${spotlight.displayName} profile picture`}
                fill
                sizes="144px"
                className="object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="grid h-full place-items-center text-4xl font-extrabold text-sun"
              >
                {spotlight.displayName[0]}
              </span>
            )}
          </div>
          <div className="self-center">
            <h2 id="spot-h" className="text-2xl">
              Made by a comic creator
            </h2>
            <p className="mt-2 text-[0.6875rem] leading-relaxed text-mist">
              <strong className="text-white">{spotlight.displayName}.</strong>{" "}
              {spotlight.bio}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              <li>
                <Link
                  href={`/creators/${spotlight.slug}`}
                  className="btn !px-2.5 !py-1 !text-[0.625rem]"
                >
                  View profile
                </Link>
              </li>
              {links.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    rel="noopener noreferrer nofollow"
                    className="btn !px-2.5 !py-1 !text-[0.625rem]"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      )}

      <Reveal
        as="section"
        className="mx-auto mt-16 w-[97.5%] rounded-3xl bg-forest px-5 py-16 text-center text-night sm:py-20"
      >
        <h2 className="mx-auto max-w-2xl text-[clamp(1.8rem,4.6vw,3rem)] leading-[1.08]">
          Your Faith. Your Creativity. Your Story.
        </h2>
        <p className="mx-auto mt-5 max-w-sm text-xs leading-relaxed text-night/85">
          Have a story to tell through faith-inspired art, comics, or webtoons?
          FIRST LIGHT STUDIOS gives faith-based creators a place to develop
          their stories and share them with readers.
        </p>
        <Link href="/creator" className="btn btn-dark mt-6 !px-5 !py-2.5">
          Join as a Creator
        </Link>
      </Reveal>
    </>
  );
}
