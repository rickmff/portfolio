import { CodeCopy } from "./CodeCopy";
import { Demo } from "./demos/Demo";
import { DEMO_MARKER } from "./demos/registry";

/**
 * Rendered Markdown, with each demo marker swapped for its live component and a copy button on
 * code blocks. Plain posts stay a single HTML block; otherwise the HTML between demos sits in
 * `display: contents` wrappers so the prose styles see the same flow as before.
 */
export function Prose({ html, className = "prose" }: { html: string; className?: string }) {
  const parts = html.split(DEMO_MARKER);
  const copy = html.includes('<figure class="code">') ? <CodeCopy /> : null;
  if (parts.length === 1 && !copy) return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
  return (
    <div className={className}>
      {parts.map((part, i) =>
        i % 2 ? (
          <Demo key={i} name={part} />
        ) : part.trim() ? (
          <div key={i} className="prose-run" dangerouslySetInnerHTML={{ __html: part }} />
        ) : null,
      )}
      {copy}
    </div>
  );
}
