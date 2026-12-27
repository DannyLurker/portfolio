import type { Metadata } from "next";
import { ProjectIndex } from "@/components/layout/project-index";
import { getMessages, getProjects, requireLocale } from "@/lib/content";
import { getLanguageAlternates, getPageUrl } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = requireLocale((await params).locale);

  return {
    title: getMessages(locale)["projects.heading"],
    alternates: {
      canonical: getPageUrl(locale, "projects"),
      languages: getLanguageAlternates("projects"),
    },
  };
}

export default async function ProjectsPage({ params }: Props) {
  const locale = requireLocale((await params).locale);

  return (
    <ProjectIndex
      locale={locale}
      projects={getProjects(locale)}
      messages={getMessages(locale)}
    />
  );
}
