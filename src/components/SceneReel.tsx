"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import styles from "./show.module.css";

/** Horizontal pixels travelled per pixel of vertical scroll while the reel is pinned. */
const SPEED = 1.3;
const PINNED = "(min-width: 900px) and (min-height: 600px)";

export type ReelChapter = { title: string; thumb?: string };

const pad = (n: number) => String(n).padStart(2, "0");
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export default function SceneReel({ heading, chapters, children }: {
  heading: ReactNode;
  chapters: ReelChapter[];
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const segments = useRef<(HTMLLIElement | null)[]>([]);
  const jump = useRef<(index: number) => void>(() => {});
  const [active, setActive] = useState(0);

  useEffect(() => {
    const reel = root.current;
    const box = stage.current;
    const view = viewport.current;
    const track = rail.current;
    if (!reel || !box || !view || !track) return;

    const wide = window.matchMedia(PINNED);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pinned = false;
    let travel = 0;
    let range = 0;
    let stickTop = 0;
    let gutter = 0;
    let x = 0;
    let frame = 0;
    let scenes: HTMLElement[] = [];
    let spans: { start: number; end: number }[] = [];
    let shots: { el: HTMLElement; center: number }[] = [];

    function layout() {
      pinned = wide.matches;
      reel!.toggleAttribute("data-pinned", pinned);
      scenes = Array.from(track!.querySelectorAll<HTMLElement>("[data-scene]"));
      const media = Array.from(track!.querySelectorAll<HTMLElement>("[data-media]"));

      if (pinned) {
        track!.style.transform = "translate3d(0, 0, 0)";
        const origin = track!.getBoundingClientRect().left;
        spans = scenes.map((scene) => {
          const rect = scene.getBoundingClientRect();
          return { start: rect.left - origin, end: rect.right - origin };
        });
        shots = media.map((el) => {
          const rect = el.getBoundingClientRect();
          return { el, center: rect.left - origin + rect.width / 2 };
        });
        gutter = parseFloat(getComputedStyle(track!).paddingLeft) || 0;
        stickTop = parseFloat(getComputedStyle(box!).top) || 0;
        travel = Math.max(0, track!.offsetWidth - view!.clientWidth);
        range = travel / SPEED;
        reel!.style.height = `${box!.offsetHeight + range}px`;
      } else {
        travel = range = x = 0;
        spans = [];
        shots = [];
        reel!.style.height = "";
        track!.style.transform = "";
        media.forEach((el) => el.style.removeProperty("--par"));
      }
      update();
    }

    function update() {
      frame = 0;
      let current = 0;

      if (pinned) {
        const progress = range ? clamp((stickTop - reel!.getBoundingClientRect().top) / range) : 0;
        const width = view!.clientWidth;
        x = progress * travel;
        track!.style.transform = `translate3d(${-x}px, 0, 0)`;
        reel!.toggleAttribute("data-moving", progress > 0.004);

        // The reading head sweeps from the rail's first pixel to its last, so the
        // final scene fills completely exactly when the pin releases.
        const head = x + progress * width;
        spans.forEach((span, i) => {
          const fill = clamp((head - span.start) / Math.max(1, span.end - span.start));
          scenes[i].style.setProperty("--fill", fill.toFixed(4));
          segments.current[i]?.style.setProperty("--fill", fill.toFixed(4));
          if (head >= span.start) current = i;
        });
        if (!calm.matches) {
          shots.forEach(({ el, center }) => {
            el.style.setProperty("--par", clamp((center - x - width / 2) / width, -1, 1).toFixed(4));
          });
        }
      } else {
        const readAt = window.innerHeight * 0.55;
        scenes.forEach((scene, i) => {
          const rect = scene.getBoundingClientRect();
          const fill = clamp((readAt - rect.top) / Math.max(1, rect.height));
          scene.style.setProperty("--fill", fill.toFixed(4));
          segments.current[i]?.style.setProperty("--fill", fill.toFixed(4));
          if (rect.top <= readAt) current = i;
        });
      }

      setActive(current);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function scrollToX(target: number, behavior: ScrollBehavior) {
      const top = window.scrollY + reel!.getBoundingClientRect().top - stickTop + clamp(target, 0, travel) / SPEED + 1;
      window.scrollTo({ top, behavior });
    }

    jump.current = (index) => {
      const behavior: ScrollBehavior = calm.matches ? "instant" : "smooth";
      if (pinned && spans[index]) scrollToX(spans[index].start - gutter, behavior);
      else scenes[index]?.scrollIntoView({ behavior, block: "start" });
    };

    // A sideways trackpad swipe (or Shift + wheel) drives the reel too.
    function wheel(event: WheelEvent) {
      if (!pinned || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      const top = reel!.getBoundingClientRect().top;
      if (top > stickTop + 1 || top < stickTop - range - 1) return;
      event.preventDefault();
      window.scrollBy({ top: (event.deltaX * (event.deltaMode === 1 ? 16 : 1)) / SPEED, behavior: "instant" });
    }

    // Keep keyboard focus on screen: the clipped rail can't scroll itself.
    function focus(event: FocusEvent) {
      if (!pinned || !(event.target instanceof Element)) return;
      const card = event.target.closest<HTMLElement>("[data-card]");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const frameRect = view!.getBoundingClientRect();
      if (rect.left >= frameRect.left && rect.right <= frameRect.right) return;
      scrollToX(x + rect.left - frameRect.left - gutter, "instant");
    }

    layout();

    // Cards already on screen stay put; the rest rise in as they arrive.
    const cards = Array.from(track.querySelectorAll<HTMLElement>("[data-card]"));
    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      if (rect.left < window.innerWidth && rect.right > 0 && rect.top < window.innerHeight && rect.bottom > 0) {
        card.setAttribute("data-seen", "");
      }
    });
    const reveal = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.setAttribute("data-seen", "");
        reveal.unobserve(entry.target);
      });
    }, { rootMargin: "0px -4% -6% 0px" });
    cards.filter((card) => !card.hasAttribute("data-seen")).forEach((card) => reveal.observe(card));
    reel.setAttribute("data-enhanced", "");

    const resize = new ResizeObserver(() => layout());
    resize.observe(track);
    resize.observe(view);
    wide.addEventListener("change", layout);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    box.addEventListener("wheel", wheel, { passive: false });
    track.addEventListener("focusin", focus);

    return () => {
      cancelAnimationFrame(frame);
      reveal.disconnect();
      resize.disconnect();
      wide.removeEventListener("change", layout);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      box.removeEventListener("wheel", wheel);
      track.removeEventListener("focusin", focus);
    };
  }, []);

  // Light follows the cursor across cards; stills pan against it.
  function follow(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
    const card = event.target.closest<HTMLElement>("[data-card]");
    if (card) {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      card.style.setProperty("--my", `${event.clientY - rect.top}px`);
    }
    const still = event.target.closest<HTMLElement>("[data-still]");
    if (still) {
      const rect = still.getBoundingClientRect();
      still.style.setProperty("--pan-x", `${((event.clientX - rect.left) / rect.width - 0.5) * -16}px`);
      still.style.setProperty("--pan-y", `${((event.clientY - rect.top) / rect.height - 0.5) * -10}px`);
    }
  }

  return (
    <div className={styles.reel} ref={root}>
      <div className={styles.stage} ref={stage}>
        <div className={styles.reelHead}>
          <h2 id="scenes-title">{heading}</h2>
          <p className={styles.hint} aria-hidden>Скролни<i /></p>
        </div>

        <div className={styles.viewport} ref={viewport} onPointerMove={follow}>
          <div className={styles.rail} ref={rail}>{children}</div>
        </div>

        <nav className={styles.bar} aria-label="Части на визуализацията">
          <p className={styles.count}><b>{pad(active + 1)}</b> / {pad(chapters.length)}</p>
          <ol className={styles.segments}>
            {chapters.map((chapter, i) => (
              <li key={i} ref={(el) => { segments.current[i] = el; }}
                data-state={i < active ? "done" : i === active ? "active" : undefined}>
                <button type="button" onClick={() => jump.current(i)} aria-current={i === active ? "step" : undefined}
                  aria-label={`Част ${i + 1}: ${chapter.title}`}>
                  <span className={styles.line} />
                  <span className={styles.segLabel}><i>{pad(i + 1)}</i>{chapter.title}</span>
                  {chapter.thumb && <span className={styles.thumb}>
                    <Image src={chapter.thumb} alt="" fill unoptimized sizes="12rem" />
                  </span>}
                </button>
              </li>
            ))}
          </ol>
          <span className={styles.now}>{chapters[active]?.title}</span>
        </nav>
      </div>
    </div>
  );
}
