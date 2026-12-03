"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import Logo from "./Logo";
import { nav } from "@/data/site";

const linkCls =
  "text-[0.6875rem] font-bold uppercase tracking-wide transition-colors hover:text-sun";

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [acct, setAcct] = useState(false);
  const [solid, setSolid] = useState(false);
  const [me, setMe] = useState(undefined);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
    setAcct(false);
  }, [pathname]);
  useEffect(() => {
    let on = true;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => on && setMe(d.user))
      .catch(() => on && setMe(null));
    return () => {
      on = false;
    };
  }, [pathname]);
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const dash =
    me?.role === "admin"
      ? { label: "Studio dashboard", href: "/admin" }
      : {
          label:
            me?.role === "creator" ? "Creator dashboard" : "Publish your comic",
          href: "/creator",
        };
  const accountLinks = me
    ? [dash, { label: "My library", href: "/library" }]
    : [];

  return (
    <header
      className={`nav-in fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${solid || open ? "bg-night/95 backdrop-blur" : "bg-transparent"}`}
    >
      <nav
        aria-label="Main"
        className="mx-auto flex h-[4.5rem] w-[92%] max-w-6xl items-center justify-between"
      >
        <Link href="/" aria-label="FIRST LIGHT STUDIOS home">
          <Logo />
        </Link>
        <ul className="hidden items-center gap-5 md:flex">
          {nav.map((n, i) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={pathname === n.href ? "page" : undefined}
                className={`${linkCls} ${i === 0 || pathname === n.href ? "text-sun" : "text-white/80"}`}
              >
                {n.label}
              </Link>
            </li>
          ))}
          {me === undefined ? (
            <li className="w-36" aria-hidden="true" />
          ) : me ? (
            <li className="relative">
              <button
                onClick={() => setAcct((v) => !v)}
                aria-expanded={acct}
                aria-haspopup="true"
                className="btn !px-3.5 !py-1.5 !text-xs"
              >
                Account
              </button>
              {acct && (
                <ul className="absolute right-0 top-full mt-2 w-52 rounded-lg border border-line bg-midnight p-2 shadow-xl">
                  {accountLinks.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="block rounded px-3 py-2 text-sm hover:text-sun"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ) : (
            <>
              <li>
                <Link
                  href="/register"
                  className="btn btn-primary !px-3.5 !py-1.5 !text-xs"
                >
                  Sign Up
                </Link>
              </li>
              <li>
                <Link href="/login" className="btn !px-3.5 !py-1.5 !text-xs">
                  Log In
                </Link>
              </li>
            </>
          )}
        </ul>
        <button
          className="p-2 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-[calc(100dvh-4.5rem)] overflow-y-auto bg-night px-[4%] pb-10 md:hidden"
          >
            <ul className="flex flex-col">
              {[...nav, ...accountLinks].map((n) => (
                <li key={n.href} className="border-b border-line">
                  <Link
                    href={n.href}
                    className="block py-4 text-lg font-bold hover:text-sun"
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
            {me === null && (
              <div className="mt-6 flex gap-3">
                <Link href="/register" className="btn btn-primary flex-1">
                  Sign Up
                </Link>
                <Link href="/login" className="btn flex-1">
                  Log In
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
