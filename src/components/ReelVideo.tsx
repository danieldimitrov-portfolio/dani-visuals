"use client";

import { Play } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import styles from "./show.module.css";

/** Plays a silent loop while the mouse rests on it; the button starts it with sound. */
export default function ReelVideo({ src, poster, title }: { src: string; poster?: string; title: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [live, setLive] = useState(false);

  function preview(event: PointerEvent<HTMLDivElement>, on: boolean) {
    const clip = video.current;
    if (live || !clip || event.pointerType !== "mouse") return;
    if (on) clip.play().catch(() => {});
    else clip.pause();
  }

  function start() {
    const clip = video.current;
    if (!clip) return;
    setLive(true);
    clip.muted = false;
    clip.loop = false;
    clip.controls = true;
    clip.play().catch(() => {});
  }

  return (
    <div className={styles.film} data-live={live ? "" : undefined}
      onPointerEnter={(event) => preview(event, true)} onPointerLeave={(event) => preview(event, false)}>
      <video ref={video} src={src} poster={poster} muted loop playsInline preload="none" aria-label={title} />
      {!live && (
        <button type="button" className={styles.play} onClick={start}>
          <Play size={15} aria-hidden /> Пусни със звук
        </button>
      )}
    </div>
  );
}
