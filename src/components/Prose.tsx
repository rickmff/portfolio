import { Demo } from "./demos/Demo";
import { DEMO_MARKER } from "./demos/registry";

/**
 * Rendered Markdown, with each demo marker swapped for its live component. Posts without demos
 * stay a single HTML block; with demos, the HTML between them sits in `display: contents`
 * wrappers so the prose styles see the same flow as before.
 */
export function Prose({ html, className = "prose" }: { html: string; className?: string }) {
  const parts = html.split(DEMO_MARKER);
  if (parts.length === 1) return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
  return (
    <div className={className}>
      {parts.map((part, i) =>
        i % 2 ? (
          <Demo key={i} name={part} />
        ) : part.trim() ? (
          <div key={i} className="prose-run" dangerouslySetInnerHTML={{ __html: part }} />
        ) : null,
      )}
    </div>
  );
}
