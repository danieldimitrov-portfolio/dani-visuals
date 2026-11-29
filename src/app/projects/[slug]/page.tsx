import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Ambient from "@/components/Ambient";
import Footer from "@/components/Footer";
import MediaBox from "@/components/MediaBox";
import Navbar from "@/components/Navbar";
import ProjectMedia from "@/components/ProjectMedia";
import RichText from "@/components/RichText";
import ScenePlayer from "@/components/ScenePlayer";
import styles from "@/components/show.module.css";
import SectionHeading from "@/components/SectionHeading";
import TwoTone from "@/components/TwoTone";
import { getAllProjects, getProjectBySlug, getSiteSettings } from "@/lib/data";
import { stripMarkup } from "@/lib/markup";
import { isUsableMediaUrl } from "@/lib/media";
import { buildNavItems } from "@/lib/nav";
import { getShowArt } from "@/lib/show-frames";

export async function generateStaticParams() {
  const projects = await getAllProjects();
  return projects.filter((project) => project.category === "MAIN").map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return {};

  const image = isUsableMediaUrl(project.posterImageUrl) ? project.posterImageUrl : "/og.jpg";
  const description = stripMarkup(project.summary).slice(0, 300);
  return {
    title: project.title,
    description,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      type: "article",
      url: `/projects/${project.slug}`,
      title: project.title,
      description,
      images: [{ url: image }],
    },
    twitter: {
      card: "summary_large_image",
      title: project.title,
      description,
      images: [image],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [project, settings, allProjects] = await Promise.all([
    getProjectBySlug(slug),
    getSiteSettings(),
    getAllProjects(),
  ]);

  if (!project) notFound();

  const navItems = buildNavItems(allProjects);
  const gallery = [...project.media]
    .filter((media) => media.placement === "GALLERY" && isUsableMediaUrl(media.url))
    .sort((a, b) => a.order - b.order);
  const hasFullVideo = isUsableMediaUrl(project.fullVideoUrl);
  const art = getShowArt(project.slug);
  const scenes = project.sections.map((section) => ({
    ...section,
    frame: art && Object.hasOwn(art.sections, section.title) ? art.sections[section.title] : undefined,
    shots: art?.shots && Object.hasOwn(art.shots, section.title) ? art.shots[section.title] : undefined,
  }));
  const cover = project.slug === "stariat-krisko" ? art?.sections["Порталът в Ефенар"] : undefined;
  const hasCover = isUsableMediaUrl(project.posterImageUrl) ||
    project.media.some((item) => item.placement === "PREVIEW" && isUsableMediaUrl(item.url));

  return (
    <>
      <Ambient />
      <Navbar brand={settings.heroTitle} items={navItems} />
      <div className={styles.readingLine} aria-hidden />

      <main className="flex-1">
        <section id="home" className="relative isolate min-h-[88svh] overflow-hidden border-b border-white/10">
          <div className="absolute inset-0 -z-30">
            {cover && !hasCover
              ? <Image src={cover.src} alt={cover.caption} fill preload sizes="100vw" className="object-cover" />
              : <ProjectMedia project={project} label="01" sizes="100vw" preload />}
          </div>
          <div aria-hidden className="absolute inset-0 -z-20 bg-violet-800/25 mix-blend-color" />
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#000_0%,rgba(0,0,0,0.78)_42%,rgba(0,0,0,0.25)_72%,rgba(0,0,0,0.65)_100%)]"
          />

          <div className="shell flex min-h-[88svh] flex-col justify-between pb-10 pt-28 md:pb-14">
            <Link href={`/#${project.slug}`} className="btn-ghost self-start">
              <ArrowLeft size={16} aria-hidden />
              Всички проекти
            </Link>

            <div className="max-w-6xl">
              <p className="label flex items-center gap-3">
                <span className="live-dot" />
                {project.subtitle}
              </p>
              <h1 className="mt-6 text-[clamp(3.2rem,10vw,9rem)] text-white">
                <TwoTone text={project.title} />
              </h1>
              <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/20 pt-5">
                {project.eventDate && <span className="label text-white">{project.eventDate}</span>}
                {project.location && <span className="label">{project.location}</span>}
                {scenes.length > 0 && <a className="label nav-link md:ml-auto" href="#scenes">Към сцените</a>}
              </div>
            </div>
          </div>
        </section>

        <section className="shell py-12 md:py-20" aria-labelledby="project-story">
          <div className={styles.story}>
            {art && <figure className={styles.storyArt} data-portrait={project.slug === "stariat-krisko"}>
              <Image src={art.story.src} alt={art.story.caption} fill sizes="(min-width: 900px) 48vw, 100vw" />
              <figcaption>{art.story.caption}</figcaption>
            </figure>}
            <div className={styles.storyText}>
              <p className="label">За проекта</p>
              <h2 id="project-story"><TwoTone text={art?.headline || "История на проекта"} /></h2>
              {art ? <p>{art.intro}</p> : <RichText text={project.summary} />}
              {(project.fullDescription || (art && project.summary)) && <details className={styles.disclosure}>
                <summary>История на проекта</summary>
                {art && project.summary && <RichText text={project.summary} structured />}
                {project.fullDescription && <RichText text={project.fullDescription} structured />}
              </details>}
            </div>
          </div>
        </section>

        {hasFullVideo && (
          <section className="shell pb-8 md:pb-16">
            <div className="glow-line mb-8" />
            <p className="label mb-5">Full show</p>
            <MediaBox type="VIDEO" url={project.fullVideoUrl} caption="Пълно видео от концерта" priority />
          </section>
        )}

        {scenes.length > 0 && (
          <section id="scenes" className="border-y border-white/10 py-12 md:py-20">
            <div className="shell">
              <h2 className="text-[clamp(2.2rem,5vw,4.8rem)]"><TwoTone text="Сцена по|сцена" /></h2>
              <ScenePlayer scenes={scenes} />
            </div>
          </section>
        )}

        {gallery.length > 0 && (
          <section className="section-pad border-t border-white/10">
            <div className="shell">
              <SectionHeading index="03" label="Архив" title="Отвъд|сцената">
                <p className="text-lg leading-relaxed text-text-body">Concept art, скици и моменти зад кулисите.</p>
              </SectionHeading>
              <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {gallery.map((item) => (
                  <MediaBox key={item.id} type={item.type} url={item.url} caption={item.caption} />
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="section-pad border-t border-white/10 text-center">
          <div className="shell">
            <p className="label">Следващото шоу</p>
            <h2 className="mt-5 text-[clamp(2.5rem,7vw,6rem)] text-white">
              <TwoTone text="Имаш сцена?|Нека я осветим." />
            </h2>
            <Link href="/#contact" className="btn-light mt-8">
              Започни проект <ArrowUpRight size={18} aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <Footer brand={settings.heroTitle} />
    </>
  );
}
