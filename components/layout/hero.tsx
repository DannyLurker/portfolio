"use client";

import Image from "next/image";
import { ArrowDown, ArrowDownRight, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Profile } from "@/lib/content/types";
import type { Locale } from "@/lib/i18n/locales";
import { Button } from "@/components/ui/button";

const LAST = 359;
const FPS = 24;

function useLensSequence() {
  const reel = useRef<HTMLElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const [frame, setFrame] = useState(0);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const track = reel.current!;
    const video = film.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let tick = 0;
    let target = 0;
    let active = false;

    // Keep at most one seek in flight. A rapid reversal replaces the pending
    // destination instead of queueing obsolete frames behind the decoder.
    function seek() {
      if (!active || video.seeking || video.readyState < 1) return;
      const current = Math.floor(video.currentTime * FPS);
      if (current !== target) video.currentTime = (target + 0.25) / FPS;
      else setFrame(target);
    }
    function measure() {
      tick = 0;
      if (!active) return;
      const rect = track.getBoundingClientRect();
      const stage = track.firstElementChild as HTMLElement;
      const distance = rect.height - stage.offsetHeight;
      const start = parseFloat(getComputedStyle(stage).top);
      target = Math.max(0, Math.min(LAST, Math.round((start - rect.top) * LAST / Math.max(1, distance))));
      seek();
    }
    function schedule() {
      if (!tick && active) tick = requestAnimationFrame(measure);
    }
    function reset() {
      active = false;
      setEnabled(false);
      setFrame(0);
    }
    function ready() {
      if (motion.matches) return;
      active = true;
      setEnabled(true);
      schedule();
    }
    function configure() {
      if (motion.matches) {
        reset();
        video.removeAttribute("src");
        video.load();
      } else {
        // Reserve the scroll range before the download so links remain usable.
        setEnabled(true);
        video.src = "/lens/optics.mp4";
      }
    }
    video.addEventListener("loadeddata", ready);
    video.addEventListener("error", reset);
    video.addEventListener("seeked", seek);
    motion.addEventListener("change", configure);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    configure();
    return () => {
      cancelAnimationFrame(tick);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      video.removeEventListener("seeked", seek);
      video.removeEventListener("loadeddata", ready);
      video.removeEventListener("error", reset);
      motion.removeEventListener("change", configure);
    };
  }, []);
  return { reel, film, frame, enabled };
}

export function Hero({ locale, profile, onPreview }: {
  locale: Locale;
  profile: Profile;
  onPreview: (index: number) => void;
}) {
  const { reel, film, frame, enabled } = useLensSequence();
  const en = locale === "en";
  const intro = frame < 72;
  const dark = frame >= 72 && frame < 288;

  const panels = frame >= 335;
  const screens = ["Bhinneka", "Breeze Resort", "Dokter Property"];
  return (
    <section ref={reel} aria-labelledby="hero-title" className="reel" data-enabled={enabled}>
      <div className="stage" data-dark={dark} data-intro={intro} data-photo={frame < 36}>
        <div className="film-gate">
          <video ref={film} muted playsInline preload="auto" aria-hidden="true" width="1920" height="1080" />
          {panels && <div className="handoff">
            {screens.map((name,i) => (
              <button key={name} aria-haspopup="dialog" onClick={() => onPreview([1,0,2][i])}>
                <span>{name}</span>
                <small>{en ? "Prototype" : "Prototipe"}</small>
              </button>
            ))}
          </div>}
        </div>
        <Image src="/lens/opening.png" alt="" className="camera-photo" width={1536} height={1024} preload sizes="(max-width: 767px) 100vw, 56vw" />
        {frame > 0 && frame < 36 && (
          <div aria-hidden="true" className="light-sweep" style={{backgroundPosition: (110 - frame * 3.5) + "% 0"}} />
        )}

        <div className="identity" inert={!intro}>
          <h1 id="hero-title">{profile.name}<span aria-hidden="true">.</span></h1>
          <p className="role">{profile.role}</p>
          <p className="pitch">{en ? "From vision to reality" : "Dari visi menjadi kenyataan"}</p>
          <Button asChild className="ts-button">
            <a href="#work">{en ? "View work" : "Lihat karya"} <ArrowDownRight aria-hidden /></a>
          </Button>
        </div>
        {frame >= 132 && frame < 180 && (
          <ul className="architecture">
            {["Frontend","Backend",en ? "Infrastructure" : "Infrastruktur"].map((label,i) =>
              <li key={label} data-active={i === (frame < 156 ? 0 : frame < 169 ? 1 : 2)}>{label}</li>
            )}
          </ul>
        )}
        <div className="reel-foot" hidden={frame >= 267 && frame < 314}>
          {enabled && !panels ? <span><ArrowDown size={17} aria-hidden/>{en ? "Scroll to explore" : "Gulir untuk menjelajah"}</span> :
            <a href="#work">{en ? "All projects" : "Semua proyek"} ↓</a>}
          {intro ? <span><MapPin size={17} aria-hidden/>Batam, Indonesia</span> : panels ? null :
            <a href="#work">{en ? "Skip to work" : "Langsung ke karya"} ↓</a>}
        </div>
        {enabled && <div className="reel-progress" style={{transform:"scaleX("+frame/LAST+")"}} />}
      </div>
    </section>
  );
}
