"use client";
import { createElement } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";

const ease = [0.22, 1, 0.36, 1];

/** Fades and lifts into place when scrolled into view (or on load with `immediate`). Plain element for reduced-motion users. */
export function Reveal({
  as = "div",
  delay = 0,
  y = 24,
  immediate = false,
  children,
  ...rest
}) {
  const reduce = useReducedMotion();
  if (reduce) return createElement(as, rest, children);
  const M = motion[as];
  const trigger = immediate
    ? { animate: { opacity: 1, y: 0 } }
    : {
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: "-60px" },
      };
  return (
    <M
      initial={{ opacity: 0, y }}
      {...trigger}
      transition={{ duration: 0.75, delay, ease }}
      {...rest}
    >
      {children}
    </M>
  );
}

/** Moves slightly slower than the page while scrolling. Disabled for reduced-motion users. */
export function Parallax({ children, className = "", distance = 90 }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 600], [0, reduce ? 0 : distance]);
  return (
    <motion.div style={{ y }} className={className}>
      {children}
    </motion.div>
  );
}
