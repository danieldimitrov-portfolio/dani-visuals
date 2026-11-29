import { stripMarkup } from "./markup";

type Block =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string; composition: boolean }
  | { kind: "list"; items: string[] };

const HEADING = /^(символика|композиция и детайли):?$/i;
const BULLET = /^(?:\*?[-•]|\*)\s+(.+)$/;
const SCENE = /^(.{1,80}?)\s+[—–-]\s+/;

export function projectBlocks(text: string): Block[] {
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

export function getSceneNotes(text: string) {
  const notes: { title: string; body: string }[] = [];
  const background: string[] = [];
  let inComposition = false;

  for (const block of projectBlocks(text.replace(/\r\n?/g, "\n").replace(/\u200b/g, ""))) {
    if (block.kind === "heading") {
      inComposition = block.text.toLowerCase().startsWith("композиция");
      continue;
    }

    const lines = block.kind === "list" ? block.items : [block.text];
    for (const line of lines) {
      const match = inComposition ? line.match(SCENE) : null;
      if (match) {
        notes.push({ title: stripMarkup(match[1]), body: line.slice(match[0].length) });
      } else if (inComposition && notes.length > 0) {
        notes[notes.length - 1].body += "\n\n" + line;
      } else {
        background.push(block.kind === "list" ? "- " + line : line);
      }
    }
  }

  return { notes, background: background.join("\n") };
}
