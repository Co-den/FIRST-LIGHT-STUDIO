import { inlineTokens, slugId } from "@/lib/markdown-lite";

function Inline({ text }) {
  return inlineTokens(text).map((k, i) => (k.t === "b" ? <strong key={i} className="font-bold text-white">{k.v}</strong> : k.t === "i" ? <em key={i}>{k.v}</em> : <span key={i}>{k.v}</span>));
}

export default function DocRender({ blocks }) {
  return blocks.map((b, i) => {
    switch (b.type) {
      case "h2": return <h2 key={i} id={slugId(b.text)} className="scroll-mt-24 border-t border-line pt-10 text-2xl sm:text-3xl">{b.text}</h2>;
      case "h3": return <h3 key={i} className="mt-8 text-lg font-bold text-sun">{b.text}</h3>;
      case "h4": return <h4 key={i} className="mt-6 font-bold text-white">{b.text}</h4>;
      case "p": return <p key={i} className="mt-4 leading-relaxed text-mist"><Inline text={b.text} /></p>;
      case "ul": return <ul key={i} className="mt-4 grid list-disc gap-2 pl-6 text-mist marker:text-sun">{b.items.map((t, j) => <li key={j} className="leading-relaxed"><Inline text={t} /></li>)}</ul>;
      case "ol": return <ol key={i} className="mt-4 grid list-decimal gap-2 pl-6 text-mist marker:text-sun">{b.items.map((t, j) => <li key={j} className="leading-relaxed"><Inline text={t} /></li>)}</ol>;
      case "check": return <ul key={i} className="mt-4 grid gap-2 text-mist">{b.items.map((t, j) => <li key={j} className="flex gap-3 leading-relaxed"><span aria-hidden="true" className="text-sun">&#9744;</span><span><Inline text={t} /></span></li>)}</ul>;
      case "hr": return <hr key={i} className="mt-10 border-line" />;
      default: return null;
    }
  });
}
