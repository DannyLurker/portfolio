import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  getMessages,
  getProjectBySlug,
  getProjectSlugs,
  getProjects,
  getProfile,
  requireLocale,
} from "@/lib/content";
import { notFound } from "next/navigation";
import {
  getLanguageAlternates,
  getPageUrl,
  openGraphLocales,
  socialImageSize,
} from "@/lib/seo";

type ProjectPageParams = Promise<{ locale: string; slug: string }>;

export function generateStaticParams() {
  return getProjectSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: ProjectPageParams;
}): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = requireLocale(rawLocale);
  const project = getProjectBySlug(locale, slug);
  const profile = getProfile(locale);

  if (!project) return {};

  const pageUrl = getPageUrl(locale, `projects/${slug}`);
  const imageUrl = getPageUrl(locale, `projects/${slug}/opengraph-image`);

  return {
    title: project.name,
    description: project.summary,
    alternates: {
      canonical: pageUrl,
      languages: getLanguageAlternates(`projects/${slug}`),
    },
    openGraph: {
      title: project.name,
      description: project.summary,
      type: "article",
      url: pageUrl,
      siteName: profile.name,
      locale: openGraphLocales[locale],
      images: [
        {
          url: imageUrl,
          width: socialImageSize.width,
          height: socialImageSize.height,
          alt: project.cover.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: project.name,
      description: project.summary,
      images: [imageUrl],
    },
  };
}

export default async function ProjectPage({
  params,
}: {
  params: ProjectPageParams;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale = requireLocale(rawLocale);
  const messages = getMessages(locale);
  const project = getProjectBySlug(locale, slug);

  if (!project) notFound();

  const projectsHref = `/${locale}/projects`;
  const projects = getProjects(locale);
  const index = projects.findIndex((item) => item.slug === slug);
  const previous = index > 0 ? projects[index - 1] : null;
  const next = index < projects.length - 1 ? projects[index + 1] : null;
  const study = [
    ["project.part.problem", project.caseStudy.problem],
    ["project.part.approach", project.caseStudy.approach],
    ["project.part.built", project.caseStudy.built],
    ["project.part.outcome", project.caseStudy.result],
  ] as const;

  return (
    <div className="folio flex-1">
      <article className="case-study">
        <Link href={projectsHref} className="case-study-back">
          <ArrowLeft aria-hidden="true" className="size-4" />
          {messages["project.back"]}
        </Link>

        <header className="case-study-header">
          <p className="case-study-role">{project.status} · {project.role}</p>
          <h1>{project.name}</h1>
          <p className="case-study-summary">{project.summary}</p>
          <ul aria-label={messages["project.stackLabel"]} className="case-study-stack">
            {project.stack.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          {project.isConcept ? <p className="case-study-disclaimer">{messages["project.disclaimer"]}</p> : null}
          <div className="case-study-actions">
            {project.liveUrl ? (
              <Link
                href={project.liveUrl}
                className={buttonVariants({
                  size: "md",
                  className: "min-h-11",
                })}
              >
                {messages["project.liveSite"]}
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            ) : null}
            {!project.private && project.repoUrl ? (
              <Link
                href={project.repoUrl}
                className={buttonVariants({
                  variant: "secondary",
                  size: "md",
                  className: "min-h-11",
                })}
              >
                {messages["project.source"]}
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            ) : null}
            {project.demoUrl ? <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({variant:"secondary", size:"md", className:"min-h-11"})}>{messages["project.demo"]}<ArrowUpRight aria-hidden className="size-4" /></a> : null}
          </div>
        </header>

        <figure className="case-study-cover">
          <Image
            src={project.cover.src}
            alt={project.cover.alt}
            width={project.cover.width}
            height={project.cover.height}
            sizes="(max-width: 1200px) 91vw, 1160px"
          />
        </figure>
        {project.slug === "bpr-ad-qr-rebuild" || project.slug === "student-info-app" ? <p className="case-study-image-note">{messages["project.previewNote"]}</p> : null}

        <div className="case-study-sections">
          {study.map(([label, copy]) => (
            <section key={label}>
              <h2>{messages[label]}</h2>
              <p>{copy}</p>
            </section>
          ))}
        </div>

        <nav className="case-study-navigation" aria-label={messages["projects.heading"]}>
          {previous ? <Link href={`/${locale}/projects/${previous.slug}`} className="case-study-next"><ArrowLeft aria-hidden className="size-4" /><span><small>{messages["project.previous"]}</small><strong>{previous.name}</strong></span></Link> : <span />}
          {next ? <Link href={`/${locale}/projects/${next.slug}`} className="case-study-next"><span><small>{messages["project.next"]}</small><strong>{next.name}</strong></span><ArrowRight aria-hidden className="size-4" /></Link> : <span />}
        </nav>
        <Link href={projectsHref} className="case-study-back"><ArrowLeft aria-hidden="true" className="size-4" />{messages["project.back"]}</Link>
      </article>
    </div>
  );
}
