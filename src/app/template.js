// A template remounts on every navigation, so this CSS fade replays for each page without needing JavaScript.
export default function Template({ children }) {
  return <div className="page-fade">{children}</div>;
}
