import { projectBlocks } from "@/lib/project-copy";
import { Fragment } from "react";
import { INLINE_EMPHASIS, stripUnmatchedEmphasis } from "@/lib/markup";

/**
 * Lightweight rich text for project copy. Turns plain strings (as stored in the
 * DB or content.ts) into readable paragraphs:
 *
 *   - blank line (\n\n)  -> new paragraph
 *   - single newline (\n) -> line break in short copy
 *   - **text**            -> violet highlight (the secondary text colour)
 *   - *text*              -> bold white emphasis
 *
 * Plain text without any markup renders fine too, so admin-entered content
 * never breaks.
 */

type RichTextProps = {
  text: string;
  /** Applied to the wrapper — use it for size tweaks (e.g. lead paragraphs). */
  className?: string;
  /** Project write-ups may contain subheadings, lists, and PDF line wraps. */
  structured?: boolean;
};

const LABEL = /^([^:—]{1,80}?)(?=:\s|\s+[—–-]\s)/;

function renderInline(line: string, keyPrefix: string) {
  return line.split(INLINE_EMPHASIS).map((part, i) => {
    if (!part) return null;
    const key = `${keyPrefix}-${i}`;
    if (i % 2 === 0) return <Fragment key={key}>{stripUnmatchedEmphasis(part)}</Fragment>;
    if (part.startsWith("**")) {
      return (
        <strong key={key} className="hl">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return (
      <em key={key} className="hl-bright">
        {part.slice(1, -1)}
      </em>
    );
  });
}

function renderDetail(text: string, key: string) {
  const label = text.match(LABEL)?.[0];
  if (!label || label.includes("*")) return renderInline(text, key);
  return <><strong className="hl">{label}</strong>{renderInline(text.slice(label.length), key)}</>;
}

export default function RichText({ text, className = "", structured = false }: RichTextProps) {
  const normalized = text.replace(/\r\n?/g, "\n").replace(/[\u00a0\u202f]/g, " ").replace(/\u200b/g, "");

  if (structured) {
    return (
      <div className={`rich ${className}`}>
        {projectBlocks(normalized).map((block, index) => {
          if (block.kind === "heading") return <h4 key={index} className="rich-subheading">{block.text}</h4>;
          if (block.kind === "list") {
            return <ul key={index} className="rich-list" role="list">{block.items.map((item, i) => (
              <li key={i}>{renderDetail(item, `${index}-${i}`)}</li>
            ))}</ul>;
          }
          return <p key={index}>{block.composition ? renderDetail(block.text, String(index)) : renderInline(block.text, String(index))}</p>;
        })}
      </div>
    );
  }

  const paragraphs = normalized
    .split(/\n[^\S\n]*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className={`rich ${className}`}>
      {paragraphs.map((paragraph, pi) => (
        <p key={pi}>
          {paragraph.split("\n").map((line, li) => (
            <Fragment key={li}>
              {li > 0 && <br />}
              {renderInline(line, `${pi}-${li}`)}
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );
}
