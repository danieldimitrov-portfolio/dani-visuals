"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Minus, Play, Plus } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { isUsableMediaUrl } from "@/lib/media";
import { getSceneNotes } from "@/lib/project-copy";
import type { ShowFrame } from "@/lib/show-frames";
import type { ProjectSectionData } from "@/lib/types";
import RichText from "./RichText";
import styles from "./show.module.css";

export type Scene = ProjectSectionData & {
  frame?: ShowFrame;
  shots?: Record<string, ShowFrame>;
};

function ScenePanel({ scene }: { scene: Scene }) {
  const { notes, background } = getSceneNotes(scene.content);
  const [noteIndex, setNoteIndex] = useState<number | null>(0);
  const [playing, setPlaying] = useState(false);
  const noteId = useId();
  const note = noteIndex === null ? undefined : notes[noteIndex];
  const still = (note && scene.shots && Object.hasOwn(scene.shots, note.title) ? scene.shots[note.title] : undefined) || scene.frame;
  const hasVideo = isUsableMediaUrl(scene.videoUrl);

  return (
    <div className={styles.sceneBody}>
      {(still || hasVideo) && (
        <figure className={styles.monitor}>
          <div className={styles.screen}>
            {hasVideo && (playing || !still) ? (
              <video src={scene.videoUrl} poster={still?.src} aria-label={scene.title} controls autoPlay={playing} playsInline preload="none" />
            ) : still && (
              <Image key={still.src} src={still.src} alt={still.caption} fill unoptimized loading="eager" className={styles.still} />
            )}
            {hasVideo && still && !playing && (
              <button type="button" className={styles.play} onClick={() => setPlaying(true)}>
                <Play size={16} aria-hidden /> Пусни видео
              </button>
            )}
          </div>
          {still && !playing && <figcaption>{still.caption}</figcaption>}
        </figure>
      )}

      <div className={styles.notes}>
        <h3>{scene.title}</h3>
        <div className={styles.meta}>
          {[scene.subtitle, scene.theme, scene.colors].filter(Boolean).join("  ·  ")}
        </div>
        {notes.length > 0 ? (
          <>
            <div className={styles.cues}>
              {notes.map((item, i) => (
                <div key={i} className={styles.cue} data-open={i === noteIndex}>
                  <button type="button" aria-expanded={i === noteIndex} aria-controls={`${noteId}-${i}`}
                    onClick={() => { setNoteIndex(i === noteIndex ? null : i); setPlaying(false); }}>
                    <span>{item.title}</span>
                    {i === noteIndex ? <Minus size={16} /> : <Plus size={16} />}
                  </button>
                  <div id={`${noteId}-${i}`} hidden={i !== noteIndex} className={styles.cueText}>
                    <RichText text={item.body} structured />
                  </div>
                </div>
              ))}
            </div>
            {background && <details className={styles.disclosure}>
              <summary>Символика</summary>
              <RichText text={background} structured />
            </details>}
          </>
        ) : <RichText text={scene.content} className="mt-5" structured />}
      </div>
    </div>
  );
}

export default function ScenePlayer({ scenes }: { scenes: Scene[] }) {
  const [selected, setSelected] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const rail = useRef<HTMLDivElement>(null);
  const base = useId();
  const scene = scenes[selected];
  if (!scene) return null;

  function select(index: number, focusTab = false) {
    setSelected(index);
    const tab = buttons.current[index];
    if (!tab || !rail.current) return;
    if (focusTab) tab.focus({ preventScroll: true });
    const left = tab.getBoundingClientRect().left - rail.current.getBoundingClientRect().left;
    rail.current.scrollBy({ left: left - (rail.current.clientWidth - tab.offsetWidth) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let target: number;
    switch (event.key) {
      case "ArrowRight": target = (index + 1) % scenes.length; break;
      case "ArrowLeft": target = (index - 1 + scenes.length) % scenes.length; break;
      case "Home": target = 0; break;
      case "End": target = scenes.length - 1; break;
      default: return;
    }
    event.preventDefault();
    select(target, true);
  }

  return (
    <div className={styles.player}>
      <div className={styles.transport}>
        <p className="label" aria-live="polite">Част {String(selected + 1).padStart(2, "0")} / {String(scenes.length).padStart(2, "0")}</p>
        <div className={styles.track} aria-hidden><span style={{ transform: `scaleX(${(selected + 1) / scenes.length})` }} /></div>
        <button type="button" aria-label="Предишна част" disabled={!selected} onClick={() => select(selected - 1)}><ChevronLeft /></button>
        <button type="button" aria-label="Следваща част" disabled={selected === scenes.length - 1} onClick={() => select(selected + 1)}><ChevronRight /></button>
      </div>
      <div ref={rail} className={styles.filmstrip} role="tablist" aria-label="Части на визуализацията">
        {scenes.map((item, i) => (
          <button key={item.id} type="button" role="tab" id={`${base}-tab-${i}`} aria-selected={selected === i}
            aria-controls={`${base}-panel-${i}`} tabIndex={selected === i ? 0 : -1}
            ref={(el) => { buttons.current[i] = el; }} onClick={() => select(i)} onKeyDown={(e) => navigate(e, i)}>
            {item.frame && <Image src={item.frame.src} alt="" fill sizes="220px" />}
            <span>{item.title}</span>
          </button>
        ))}
      </div>
      {scenes.map((item, i) => (
        <div key={item.id} role="tabpanel" id={`${base}-panel-${i}`} aria-labelledby={`${base}-tab-${i}`} hidden={selected !== i} tabIndex={0}>
          {selected === i && <ScenePanel scene={item} />}
        </div>
      ))}
    </div>
  );
}
