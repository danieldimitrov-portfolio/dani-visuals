import { Fragment } from "react";
import { INLINE_EMPHASIS, stripMarkup, stripUnmatchedEmphasis } from "@/lib/markup";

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

type Block =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string; composition: boolean }
  | { kind: "list"; items: string[] };

const HEADING = /^(символика|композиция и детайли):?$/i;
const BULLET = /^(?:\*?[-•]|\*)\s+(.+)$/;
const SCENE = /^(.{1,80}?)\s+[—–-]\s+/;
const LABEL = /^([^:—]{1,80}?)(?=:\s|\s+[—–-]\s)/;

function projectBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let current: Block | undefined;
  let composition = false;

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line) {
      current = undefined;
      continue;
    }

    const heading = stripMarkup(line);
    if (HEADING.test(heading)) {
      blocks.push({ kind: "heading", text: heading.replace(/:$/, "") });
      current = undefined;
      composition = heading.toLowerCase().startsWith("композиция");
      continue;
    }

    const bullet = line.match(BULLET)?.[1];
    if (bullet) {
      // Older entries used *- Label:* … and *- Label — sentence.*.
      const item = line.startsWith("*-") ? bullet.replace(/:\*(?=\s|$)/, ":").replace(/\*$/, "") : bullet;
      if (item === "Шрифт: [за попълване]") continue;
      if (current?.kind !== "list") {
        current = { kind: "list", items: [] };
        blocks.push(current);
      }
      current.items.push(item);
      continue;
    }

    const startsScene = SCENE.test(line) && (composition || line.startsWith("*"));
    if (current?.kind === "list" && !startsScene) {
      current.items[current.items.length - 1] += ` ${line}`;
    } else if (current?.kind === "paragraph" && !startsScene) {
      current.text += ` ${line}`;
    } else {
      current = { kind: "paragraph", text: line, composition };
      blocks.push(current);
    }
  }

  return blocks;
}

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
