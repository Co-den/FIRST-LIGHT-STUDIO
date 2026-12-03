import Image from "next/image";

// Official light logo lockup (icon + wordmark) for dark backgrounds, per the brand guidelines.
// Do not recolour, stretch, skew, rotate or add effects. Keep clear space of one cap height around it.
export default function Logo({ className = "" }) {
  return (
    <Image
      src="/brand/logo-white.png"
      alt="FIRST LIGHT STUDIOS LTD."
      width={800}
      height={191}
      priority
      className={`h-11 w-auto ${className}`}
    />
  );
}
