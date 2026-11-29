import Image from "next/image";
import { ArrowDown } from "lucide-react";
import { Fragment, type CSSProperties } from "react";
import { stripMarkup } from "@/lib/markup";
import { isUsableMediaUrl } from "@/lib/media";
import { getSceneNotes, projectBlocks } from "@/lib/project-copy";
import type { ShowFrame } from "@/lib/show-frames";
import type { ProjectSectionData } from "@/lib/types";
import ReelVideo from "./ReelVideo";
import RichText from "./RichText";
import SceneReel from "./SceneReel";
import styles from "./show.module.css";
import TwoTone from "./TwoTone";

type Scene = ProjectSectionData & {
  frame?: ShowFrame;
  shots?: Record<string, ShowFrame>;
};

type Note = { title?: string; body: string };

const pad = (n: number) => String(n).padStart(2, "0");

const SWATCHES: [RegExp, string][] = [
  [/тъмно\s*розов/, "#be185d"],
  [/неонов/, "#d946ef"],
  [/розов/, "#f472b6"],
  [/лилав/, "#a855f7"],
  [/син/, "#3b82f6"],
  [/оранж/, "#f97316"],
  [/червен/, "#ef4444"],
  [/зелен/, "#22c55e"],
  [/бял|бели/, "#f8f5ff"],
  [/черн/, "#09070d"],
];

function swatches(colors: string) {
  const found: string[] = [];
  for (const token of colors.toLowerCase().split(/,|\s+и\s+/)) {
    const hit = SWATCHES.find(([pattern]) => pattern.test(token));
    if (hit && !found.includes(hit[1])) found.push(hit[1]);
  }
  return found;
}

/** Card width follows the amount of copy, so long notes never get squeezed. */
function size(text: string) {
  const length = stripMarkup(text).length;
  return length < 230 ? "s" : length < 440 ? "m" : "l";
}

const LOOSE_TITLE = /^(.{1,40}?)\s+[—–-]\s+/;

/** Copy without a "Композиция и детайли" block: one card per paragraph or list. */
function looseNotes(content: string): Note[] {
  const notes: Note[] = [];
  let heading: string | undefined;
  for (const block of projectBlocks(content.replace(/\r\n?/g, "\n").replace(/​/g, ""))) {
    if (block.kind === "heading") {
      heading = block.text;
      continue;
    }
    if (block.kind === "list") {
      notes.push({ title: heading, body: block.items.map((item) => `- ${item}`).join("\n") });
    } else {
      const match = block.text.match(LOOSE_TITLE);
      notes.push(match && !match[1].includes("*") && !heading
        ? { title: match[1], body: block.text.slice(match[0].length) }
        : { title: heading, body: block.text });
    }
    heading = undefined;
  }
  return notes;
}

function Shot({ still, video, tag, title }: { still?: ShowFrame; video?: string; tag: string; title?: string }) {
  return (
    <figure className={styles.shot} data-card data-media>
      <div className={styles.aperture} data-still={video ? undefined : ""}>
        {video ? <ReelVideo src={video} poster={still?.src} title={title ?? still?.caption ?? tag} /> : still && (
          <div className={styles.parallax}>
            <Image src={still.src} alt={still.caption} fill unoptimized loading="eager" fetchPriority="low" className={styles.still} />
          </div>
        )}
        <span className={styles.tag}>{tag}</span>
      </div>
      {still && <figcaption>{title && <strong>{title}</strong>}<span>{still.caption}</span></figcaption>}
    </figure>
  );
}

function SceneCards({ scene, index }: { scene: Scene; index: number }) {
  const number = pad(index + 1);
  const parsed = getSceneNotes(scene.content);
  const notes: Note[] = parsed.notes.length ? parsed.notes : looseNotes(scene.content);
  const symbolism = parsed.notes.length ? parsed.background : "";
  const shots = Object.entries(scene.shots ?? {});
  const lead = scene.frame ?? shots[0]?.[1];
  const video = isUsableMediaUrl(scene.videoUrl) ? scene.videoUrl : undefined;
  const palette = swatches(scene.colors);
  const shotFor = (title?: string) => title
    ? shots.find(([key]) => key === title || title.startsWith(key))?.[1]
    : undefined;

  return (
    <article className={styles.scene} data-scene="" aria-labelledby={`scene-${scene.id}`}>
      <header className={styles.slate} data-card>
        <div className={styles.slateMark} aria-hidden>
          <span>Част</span>
          <b>{number}</b>
        </div>
        <div className={styles.slateText}>
          {scene.theme && <p className={styles.theme}>{scene.theme}</p>}
          <h3 id={`scene-${scene.id}`}><span className="sr-only">Част {index + 1}: </span>{scene.title}</h3>
          {(scene.subtitle || scene.colors) && (
            <dl className={styles.facts}>
              {scene.subtitle && <div><dt>Времетраене</dt><dd>{scene.subtitle}</dd></div>}
              {scene.colors && (
                <div>
                  <dt>Палитра</dt>
                  <dd>
                    {palette.length > 0 && <span className={styles.swatches} aria-hidden>
                      {palette.map((color) => <i key={color} style={{ "--swatch": color } as CSSProperties} />)}
                    </span>}
                    {scene.colors}
                  </dd>
                </div>
              )}
            </dl>
          )}
        </div>
      </header>

      {(lead || video) && <Shot still={lead} video={video} tag={video ? "Видео" : "Кадър"} title={video ? scene.title : undefined} />}

      {symbolism && (
        <aside className={styles.legend} data-card data-size={size(symbolism)}>
          <h4>Символика</h4>
          <RichText text={symbolism} structured />
        </aside>
      )}

      {notes.map((note, i) => {
        const still = shotFor(note.title);
        const tag = `${number}.${i + 1}`;
        return (
          <Fragment key={i}>
            {still && still.src !== lead?.src && <Shot still={still} tag={tag} title={note.title} />}
            <div className={styles.cue} data-card data-size={size(note.body)}>
              <span className={styles.cueIndex}>{tag}</span>
              {note.title && <h4>{note.title}</h4>}
              <RichText text={note.body} structured />
              <span className={styles.cueMark} aria-hidden>{pad(i + 1)}</span>
            </div>
          </Fragment>
        );
      })}
    </article>
  );
}

export default function SceneTimeline({ scenes }: { scenes: Scene[] }) {
  const chapters = scenes.map((scene) => ({
    title: scene.title,
    thumb: (scene.frame ?? Object.values(scene.shots ?? {})[0])?.src,
  }));

  return (
    <SceneReel heading={<TwoTone text="Сцена по|сцена" />} chapters={chapters}>
      {scenes.map((scene, index) => <SceneCards key={scene.id} scene={scene} index={index} />)}
      <div className={styles.outro} data-card aria-hidden>
        <span>{pad(scenes.length)} / {pad(scenes.length)}</span>
        <strong>Край</strong>
        <p>Продължи надолу</p>
        <ArrowDown size={22} />
      </div>
    </SceneReel>
  );
}
