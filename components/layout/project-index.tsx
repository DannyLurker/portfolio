"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  LayoutGrid,
  List,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Hero } from "@/components/layout/hero";
import type { Messages, Profile, Project } from "@/lib/content/types";
import type { Locale } from "@/lib/i18n/locales";

type Work = {
  name: string;
  image: string;
  label: string;
  description: string;
  demo?: string;
  repo?: string;
  study?: string;
};

function Preview({ item, large = false }: { item: Work; large?: boolean }) {
  return (
    <span className="preview">
      <Image
        src={item.image}
        alt={large ? item.name : ""}
        fill
        sizes={large ? "95vw" : "(max-width: 767px) 92vw, 44vw"}
      />
    </span>
  );
}

export function ProjectIndex({
  locale,
  projects,
  messages,
  profile,
}: {
  locale: Locale;
  profile?: Profile;
  projects: Project[];
  messages: Messages;
}) {
  const en = locale === "en";
  const prototype = en ? "Prototype" : "Prototipe";
  const items: Work[] = projects.map((project) => ({
    name: project.name,
    image: project.cover.src,
    label: project.status,
    description: project.summary,
    demo: project.demoUrl ?? undefined,
    repo: !project.private ? project.repoUrl ?? undefined : undefined,
    study: `/${locale}/projects/${project.slug}`,
  }));
  const [list, setList] = useState(false);
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = items[index];
  const Heading = profile ? "h2" : "h1";
  function openProject(i: number) {
    setIndex(i);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }
  function move(step: number) {
    setIndex((current) => (current + step + items.length) % items.length);
  }
  return (
    <>
      {profile && (
        <Hero locale={locale} profile={profile} onPreview={openProject} />
      )}
      <div className="folio">
        <section id="work" aria-labelledby="work-title">
          <div className="work-heading">
            <Heading id="work-title">{messages["projects.heading"]}</Heading>
            <div className="switch-view">
              <Button
                variant="icon"
                aria-pressed={!list}
                aria-label={en ? "Gallery" : "Galeri"}
                onClick={() => setList(false)}
              >
                <LayoutGrid />
              </Button>
              <Button
                variant="icon"
                aria-pressed={list}
                aria-label={en ? "List" : "Daftar"}
                onClick={() => setList(true)}
              >
                <List />
              </Button>
            </div>
          </div>
          <ul className={list ? "work-list" : "work-grid"}>
            {items.map((item, i) => (
              <li key={item.name}>
                <button
                  className="work-entry"
                  aria-haspopup="dialog"
                  onClick={() => openProject(i)}
                >
                  {!list && <Preview item={item} />}
                  <span className="caption">
                    <span>{item.name}</span>
                    <small>{item.label}</small>
                    <ArrowUpRight aria-hidden />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <dialog
            ref={dialog}
            aria-labelledby="project-name"
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") move(-1);
              if (event.key === "ArrowRight") move(1);
            }}
          >
            <div className="viewer-tools">
              <Button
                variant="icon"
                onClick={() => move(-1)}
                aria-label={en ? "Previous" : "Sebelumnya"}
              >
                <ArrowLeft />
              </Button>
              {index + 1} / {items.length}
              <Button
                variant="icon"
                onClick={() => move(1)}
                aria-label={en ? "Next" : "Selanjutnya"}
              >
                <ArrowRight />
              </Button>
              <Button
                variant="icon"
                className="ml-auto"
                onClick={() => dialog.current?.close()}
                aria-label={en ? "Close" : "Tutup"}
              >
                <X />
              </Button>
            </div>
            <Preview item={selected} large />
            <div className="details" aria-live="polite">
              <small>{selected.label}</small>
              <h3 id="project-name">{selected.name}</h3>
              <p>{selected.description}</p>
              {selected.demo && (
                <a href={selected.demo} target="_blank" rel="noopener noreferrer">
                  {en ? "Watch prototype video" : "Tonton video prototipe"} ↗
                </a>
              )}
              {selected.study && (
                <Link
                  href={selected.study}
                  onNavigate={() => dialog.current?.close()}
                >
                  {en ? "Read case study" : "Baca studi kasus"}
                </Link>
              )}
              {selected.repo && <a href={selected.repo}>GitHub ↗</a>}
            </div>
          </dialog>
        </section>
      </div>
    </>
  );
}
