import Image from "next/image";

// Horizontal lockup built from the supplied logo artwork: gold emblem + white wordmark.
export default function Logo({ className = "" }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <Image src="/brand/emblem.png" alt="" width={1000} height={518} priority className="h-10 w-auto" />
      <Image src="/brand/wordmark.png" alt="FIRST LIGHT STUDIOS LTD." width={1000} height={261} priority className="h-8 w-auto" />
    </span>
  );
}
