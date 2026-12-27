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
  const items: Work[] = [
    {
      name: "Breeze Resort",
      image: "/projects/breeze-resort.png",
      demo: "https://drive.google.com/file/d/1VTw3inP3Z-Ab6K8UITvLxDs9WPRStwjM/view?usp=drivesdk",
      label: prototype,
      description: en
        ? "Explore a fictional waterfront resort floor by floor, compare room views and prepare a stay inquiry."
        : "Jelajahi resor tepi laut fiktif per lantai, bandingkan pemandangan kamar, dan siapkan pertanyaan untuk pihak resor.",
    },
    {
      name: "Bhinneka",
      image: "/projects/bhinneka.png",
      demo: "https://drive.google.com/file/d/12tnT802eLNBZIjlwwUhZa8fwc-oDGM8w/view?usp=drivesdk",
      label: prototype,
      description: en
        ? "A bilingual restaurant site for families exploring Indonesian dishes and planning a visit to Batam Center. The footage is illustrative (Has no relation to Bhineka Resto and Cafe, only for project reference)."
        : "Situs restoran dwibahasa untuk keluarga yang ingin menjelajahi masakan Indonesia dan berkunjung ke Batam Center. Video bersifat ilustratif (Tidak memiliki hubungan dengan Bhineka Resto and Cafe, hanya sebagai bahan referensi projek).",
    },
    {
      name: "Dokter Property",
      image: "/projects/dokter-property.png",
      demo: "https://drive.google.com/file/d/1kZ_6taDdYW7GR7IBF24y451ICQyrabAd/view?usp=drivesdk",
      label: prototype,
      description: en
        ? "Choose an area on the Batam map, compare sample listings and draft a property inquiry for WhatsApp (Has no relation with Dokter Property, only for project reference)."
        : "Pilih kawasan di peta Batam, bandingkan contoh properti, dan siapkan pertanyaan lewat WhatsApp (Tidak memiliki hubungan dengan Dokter Property, hanya sebagai bahan referensi project).",
    },
    ...projects.flatMap((project) =>
      project.cover
        ? [
            {
              name: project.name,
              image: project.cover.src,
              label: en ? "Hotel operations" : "Operasional hotel",
              description: en
                ? "Hotel staff can follow stock movements and audit inventory changes."
                : "Staf hotel dapat memantau pergerakan stok dan mengaudit perubahan inventaris.",
              study: "/" + locale + "/projects/" + project.slug,
              repo: project.repoUrl ?? undefined,
            },
          ]
        : [],
    ),
    {
      name: "AmbaToBuy",
      image: "/projects/ambatobuy.png",
      label: en ? "Food preorders" : "Prapesan makanan",
      repo: "https://github.com/DannyLurker/AmbaToBuy",
      description: en
        ? "A bazaar ordering site where visitors can browse food and drinks and place orders before the event."
        : "Pengunjung bazar dapat menjelajahi menu makanan dan minuman lalu memesan sebelum acara.",
    },
    {
      name: "Student Info App",
      image: "/projects/student.svg",
      label: en
        ? "School portal · Project cover"
        : "Portal sekolah · Sampul proyek",
      repo: "https://github.com/DannyLurker/student-info-app-NextJS",
      description: en
        ? "A school portal for attendance, grades and disciplinary records, with separate views for staff, students and parents. In development."
        : "Portal absensi, nilai, dan catatan kedisiplinan dengan tampilan khusus bagi staf, siswa, dan orang tua. Dalam pengembangan.",
    },
  ];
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
