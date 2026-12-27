import {
  getMessages,
  getLinks,
  getExperience,
  getSkills,
  getProfile,
  getProjects,
  requireLocale,
} from "@/lib/content";
import Link from "next/link";
import { Suspense } from "react";
import Image from "next/image";
import { ExperienceSection } from "@/components/layout/experience-section";
import { ProjectIndex } from "@/components/layout/project-index";
import { ContactSection } from "@/components/layout/contact-section";
import { ContributionHeatmap } from "@/components/layout/contribution-heatmap";
import { getPageUrl } from "@/lib/seo";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = requireLocale(rawLocale);

  const profile = getProfile(locale);
  const messages = getMessages(locale);
  const experience = getExperience(locale);
  const skills = getSkills();
  const projects = getProjects(locale);
  const links = getLinks();
  const personStructuredData = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    jobTitle: profile.role,
    description: profile.headline,
    url: getPageUrl(locale),
    sameAs: links.map((link) => link.href),
  };
  const serializedPersonStructuredData = JSON.stringify(
    personStructuredData,
  ).replace(/</g, "\\u003c");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializedPersonStructuredData }}
      />
      <ProjectIndex
        locale={locale}
        profile={profile}
        projects={projects}
        messages={messages}
      />
      <div className="folio">
        <section className="statement biography">
          <Image
            src="/danny.jpg"
            alt={profile.name}
            width={460}
            height={460}
            sizes="(max-width:767px) 160px, 22vw"
          />
          <div>
            <h2>{locale === "en" ? "About me" : "Tentang saya"}</h2>
            <p>
              {locale === "en"
                ? "I’m a vocational student in Batam. I build websites and software for everyday tasks, from taking food orders to tracking hotel inventory."
                : "Saya siswa SMK di Batam. Saya membuat situs dan aplikasi untuk kebutuhan sehari-hari, mulai dari pemesanan makanan hingga pencatatan stok hotel."}
            </p>
          </div>
        </section>
        <section className="statement">
          <h2>{locale === "en" ? "Tools I use" : "Teknologi"}</h2>
          <p>{skills.all.join(" · ")}</p>
        </section>
        <section className="case-note">
          <h2>
            {locale === "en" ? "Behind the dashboard" : "Di balik dasbor"}
          </h2>
          <p>
            {locale === "en"
              ? "Hotel staff need to know what’s in storage and how it got there. The Internal Management System pairs stock counts with an audit trail."
              : "Staf hotel perlu mengetahui jumlah stok dan riwayatnya. Internal Management System menyajikan jumlah stok beserta jejak auditnya."}
          </p>
          <Link href={`/${locale}/projects/internal-management-system`}>
            {locale === "en" ? "Read the case study" : "Baca studi kasus"} ↗
          </Link>
        </section>
        <ExperienceSection
          locale={locale}
          roles={experience}
          messages={messages}
        />
        <section className="statement">
          <h2>{locale === "en" ? "Languages" : "Bahasa"}</h2>
          <p>
            {locale === "en"
              ? "Indonesian is my first language. I’m learning to explain technical ideas in English and Mandarin."
              : "Bahasa ibu saya adalah bahasa Indonesia. Saya belajar menjelaskan topik teknis dalam bahasa Inggris dan Mandarin."}
          </p>
        </section>
      </div>
      <Suspense fallback={null}>
        <ContributionHeatmap
          locale={locale}
          profile={profile}
          messages={messages}
        />
      </Suspense>
      <ContactSection profile={profile} links={links} messages={messages} />
    </>
  );
}
