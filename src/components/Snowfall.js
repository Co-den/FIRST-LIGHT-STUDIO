"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Snowflake } from "lucide-react";
import { flakeCount, isSnowSeason, snowAllowedPath } from "@/lib/snow-utils";

const KEY = "fls-snow";

/** Festive snowfall. Seasonal, optional, paused in hidden tabs, and off for visitors who prefer reduced motion. */
export default function Snowfall() {
  const pathname = usePathname();
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [on, setOn] = useState(true);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const check = () => setReady(isSnowSeason(new Date(), process.env.NEXT_PUBLIC_SNOW || "auto") && !reduce.matches);
    check();
    reduce.addEventListener("change", check);
    try { setOn(localStorage.getItem(KEY) !== "off"); } catch {}
    return () => reduce.removeEventListener("change", check);
  }, []);

  const allowed = ready && snowAllowedPath(pathname);
  const running = allowed && on;

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current, ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, last = 0, raf = 0;
    const flakes = [];
    const make = () => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2.6, v: 0.4 + Math.random() * 1.1, ph: Math.random() * 6.28, dr: 0.3 + Math.random() * 0.9, a: 0.45 + Math.random() * 0.45 });
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = flakeCount(w, navigator.hardwareConcurrency);
      while (flakes.length < n) flakes.push(make());
      flakes.length = n;
    };
    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((t - last) / 16.7, 3) || 1; last = t;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#f5f7ff";
      for (const f of flakes) {
        f.y += f.v * f.r * 0.6 * dt; f.ph += 0.01 * dt; f.x += Math.sin(f.ph) * f.dr * dt * 0.5;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
        if (f.x > w + 5) f.x = -5; else if (f.x < -5) f.x = w + 5;
        ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
      }
    };
    const onVisibility = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    resize(); raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize); document.addEventListener("visibilitychange", onVisibility);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", onVisibility); };
  }, [running]);

  if (!allowed) return null;
  const toggle = () => { const next = !on; setOn(next); try { localStorage.setItem(KEY, next ? "on" : "off"); } catch {} };
  return (
    <>
      {on && <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-30" />}
      <button type="button" onClick={toggle} aria-pressed={on} aria-label={on ? "Turn snow off" : "Turn snow on"} title={on ? "Turn snow off" : "Turn snow on"}
        className={`fixed bottom-4 right-4 z-40 grid h-11 w-11 place-items-center rounded-full border border-line bg-night/80 backdrop-blur transition hover:bg-midnight ${on ? "text-sun" : "text-mist"}`}>
        <Snowflake size={20} aria-hidden="true" />
      </button>
    </>
  );
}
