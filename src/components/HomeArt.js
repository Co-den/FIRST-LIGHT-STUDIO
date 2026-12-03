// Original illustrations and background art for the homepage (no third-party artwork).
const S = {
  fill: "none",
  stroke: "#c27b0c",
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};
const F = { fill: "#c27b0c", fillOpacity: 0.28 };

export function StepArt({ step }) {
  return (
    <svg
      viewBox="0 0 160 130"
      role="img"
      aria-label={
        [
          "Sketching a comic page",
          "Uploading pages from a computer",
          "Publishing to a website",
        ][step]
      }
      className="mx-auto h-32 w-auto"
      {...S}
    >
      {step === 0 && (
        <>
          <rect x="20" y="62" width="96" height="54" rx="6" {...F} />
          <rect x="32" y="72" width="30" height="18" rx="2" />
          <rect x="68" y="72" width="38" height="11" rx="2" />
          <rect x="68" y="88" width="38" height="18" rx="2" />
          <rect x="32" y="96" width="30" height="10" rx="2" />
          <path
            d="M112 18l24 24-34 34-26 4 4-26z"
            fill="#c27b0c"
            fillOpacity=".45"
          />
          <path d="M122 30l14 14" />
        </>
      )}
      {step === 1 && (
        <>
          <rect x="26" y="50" width="108" height="64" rx="6" {...F} />
          <path d="M80 114v10M58 126h44" />
          <path d="M80 90V34M62 52l18-18 18 18" />
        </>
      )}
      {step === 2 && (
        <>
          <rect x="14" y="26" width="132" height="90" rx="8" {...F} />
          <path d="M14 46h132" />
          <circle cx="27" cy="36" r="1.5" />
          <rect x="28" y="58" width="46" height="44" rx="3" />
          <rect x="82" y="58" width="52" height="20" rx="3" />
          <rect x="82" y="84" width="52" height="18" rx="3" />
          <path d="M140 14v10M135 19h10" />
        </>
      )}
    </svg>
  );
}

export function OwnershipArt() {
  return (
    <svg
      viewBox="0 0 160 130"
      aria-hidden="true"
      className="h-28 w-auto sm:h-32"
      {...S}
      stroke="#0b1020"
    >
      <path
        d="M80 20c18 8 30 8 40 8v40c0 28-18 44-40 54-22-10-40-26-40-54V28c10 0 22 0 40-8z"
        fill="#0b1020"
        fillOpacity={0.16}
      />
      <path d="M80 48v36M62 66h36" />
      <path d="M26 20l6 6m-6 0l6-6M138 100l6 6m-6 0l6-6" />
    </svg>
  );
}

/** Faint comic-panel linework behind the hero. */
export function HeroPanels() {
  return (
    <svg
      viewBox="0 0 1200 520"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="animate-drift h-full w-full"
      fill="none"
      stroke="#c27b0c"
      strokeWidth="2"
    >
      <rect x="40" y="40" width="300" height="190" rx="4" />
      <rect x="360" y="40" width="210" height="190" rx="4" />
      <rect x="590" y="40" width="250" height="120" rx="4" />
      <rect x="590" y="180" width="250" height="140" rx="4" />
      <rect x="860" y="40" width="300" height="280" rx="4" />
      <rect x="40" y="250" width="180" height="230" rx="4" />
      <rect x="240" y="250" width="330" height="230" rx="4" />
      <rect x="860" y="340" width="300" height="140" rx="4" />
      <ellipse cx="460" cy="120" rx="70" ry="40" />
      <ellipse cx="1010" cy="170" rx="90" ry="50" />
      <path d="M300 340c40-60 100-60 140 0" />
    </svg>
  );
}

/** Placeholder stand-in for a comic reader preview, until real artwork is supplied. */
export function ReaderMock() {
  const c = ["#2b3a5c", "#3d4f78", "#5b4a7a", "#2f5a6e", "#47396b", "#35607a"];
  return (
    <div
      className="mx-auto w-full max-w-md rounded-t-md bg-[#fbeee0] p-3 shadow-2xl"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between">
        <span className="text-[0.6875rem] font-extrabold tracking-tight text-[#0b1020]">
          FIRST LIGHT
        </span>
        <span className="text-[0.5rem] font-bold uppercase text-black/40">
          Placeholder preview
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {c.concat(c).map((col, i) => (
          <div
            key={i}
            className={`rounded-sm ${i % 5 === 0 ? "col-span-2 h-20" : "h-20"}`}
            style={{ background: col }}
          />
        ))}
      </div>
    </div>
  );
}
