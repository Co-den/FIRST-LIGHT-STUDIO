import Image from "next/image";
import Link from "next/link";
import { nav, moreNav, site } from "@/data/site";

const legal = [
  { label: "Publishing Guidelines", href: "/legal/publishing-guidelines" },
  { label: "Terms of Service", href: "/legal/creator-terms" },
  { label: "Privacy Policy", href: "/legal/privacy" },
  { label: "Copyright", href: "/legal/takedown" },
  { label: "Support", href: "/contact" },
];
const row = "flex flex-wrap justify-center gap-x-4 gap-y-1";

export default function Footer() {
  const browse = [
    ...nav,
    ...moreNav.filter(
      (n) => !["Legal", "Privacy", "Contact"].includes(n.label),
    ),
  ];
  return (
    <footer className="mt-24 px-5 pb-10 pt-6 text-center text-[0.6875rem] text-mist">
      <Image
        src="/brand/logo-white.png"
        alt="FIRST LIGHT STUDIOS LTD."
        width={800}
        height={191}
        className="mx-auto mb-6 h-12 w-auto"
      />
      <ul className={row}>
        {browse.map((n) => (
          <li key={n.href}>
            <Link href={n.href} className="text-sun hover:underline">
              {n.label}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4">
        © {new Date().getFullYear()} {site.legalName}. Faith-based comics and
        webtoons.
      </p>
      <ul className={`${row} mt-2`}>
        <li>
          <Link href="/creator" className="text-sun hover:underline">
            Publish your comic
          </Link>
        </li>
        {legal.map((n) => (
          <li key={n.href}>
            <Link href={n.href} className="text-sun hover:underline">
              {n.label}
            </Link>
          </li>
        ))}
        {site.socials.map((s) => (
          <li key={s.href}>
            <a
              href={s.href}
              rel="noopener noreferrer"
              className="text-sun hover:underline"
            >
              {s.label}
            </a>
          </li>
        ))}
      </ul>
      {site.contactEmail && (
        <p className="mt-2">
          <a
            href={`mailto:${site.contactEmail}`}
            className="text-sun hover:underline"
          >
            {site.contactEmail}
          </a>
        </p>
      )}
    </footer>
  );
}
