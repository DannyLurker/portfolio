"use client";

import Image from "next/image";
import { ArrowDown, ArrowDownRight, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Profile } from "@/lib/content/types";
import type { Locale } from "@/lib/i18n/locales";
import { Button } from "@/components/ui/button";

function useLensSequence() {
  const reel = useRef<HTMLElement>(null);
  const film = useRef<HTMLCanvasElement>(null);
  const gallery = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const track = reel.current!;
    const canvas = film.current!;
    const strip = gallery.current!;
    const stage = canvas.parentElement!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let release: (() => void) | undefined;
    let version = 0;

    async function configure() {
      const current = ++version;
      release?.();
      release = undefined;
      setProgress(0);
      setEnabled(false);
      setLoading(false);
      if (motion.matches || !window.WebGL2RenderingContext) return;

      try {
        setLoading(true);
        const [{ createScene }, { gsap }, { ScrollTrigger }] = await Promise.all([
          import("./lens-scene"), import("gsap"), import("gsap/ScrollTrigger"),
        ]);
        if (version !== current) return;
        const scene = await createScene(canvas, strip);
        if (version !== current) {
          scene.dispose();
          return;
        }
        release = scene.dispose;
        gsap.registerPlugin(ScrollTrigger);
        const playhead = { time: 0 };
        function paint() {
          scene.draw(playhead.time);
          setProgress(playhead.time);
        }
        scene.resize();
        paint();
        setEnabled(true);
        const tween = gsap.to(playhead, {
          time: 1,
          ease: "none",
          onUpdate: paint,
          scrollTrigger: {
            trigger: track,
            start: () => "top top+=" + getComputedStyle(stage).top,
            end: () => "+=" + Math.max(1, track.offsetHeight - stage.offsetHeight),
            scrub: .32,
          },
        });
        const observer = new ResizeObserver(() => {
          scene.resize();
          tween.scrollTrigger?.refresh();
          paint();
        });
        observer.observe(stage);
        observer.observe(track);
        release = () => {
          observer.disconnect();
          tween.scrollTrigger?.kill();
          tween.kill();
          scene.dispose();
        };
      } catch {
        if (version === current) {
          release?.();
          release = undefined;
          setEnabled(false);
        }
      } finally {
        if (version === current) setLoading(false);
      }
    }

    function lost(event: Event) {
      event.preventDefault();
      version++;
      release?.();
      release = undefined;
      setProgress(0);
      setLoading(false);
      setEnabled(false);
    }
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", configure);
    motion.addEventListener("change", configure);
    void configure();
    return () => {
      version++;
      release?.();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", configure);
      motion.removeEventListener("change", configure);
    };
  }, []);
  return { reel, film, gallery, progress, loading, enabled };
}

export function Hero({ locale, profile, onPreview }: {
  locale: Locale;
  profile: Profile;
  onPreview: (index: number) => void;
}) {
  const { reel, film, gallery, progress, loading, enabled } = useLensSequence();
  const en = locale === "en";
  const intro = progress < .103;
  const dark = progress > .19 && progress < .86;
  const panels = progress >= .938;
  const screens = ["Bhinneka", "Breeze Resort", "Dokter Property"];
  return (
    <section ref={reel} aria-labelledby="hero-title" className="reel" data-enabled={enabled} data-loading={loading}>
      <div className="stage" data-dark={dark} data-drawing={enabled}>
        <canvas ref={gallery} aria-hidden="true" />
        <canvas ref={film} aria-hidden="true" />
        <Image
          src="/lens/studio.webp"
          alt=""
          className="camera-photo"
          width={960}
          height={800}
          preload
          unoptimized
        />
        <div className="film-gate">
          {panels && <div className="handoff">
            {screens.map((name,i) => (
              <button key={name} aria-haspopup="dialog" onClick={() => onPreview([1,0,2][i])}>
                <span>{name}</span>
                <small>{en ? "Prototype" : "Prototipe"}</small>
              </button>
            ))}
          </div>}
        </div>
        <div className="identity" inert={!intro} style={{ opacity: 1 - Math.min(1, Math.max(0, (progress - .05) / .053)) }}>
          <h1 id="hero-title">{profile.name}<span aria-hidden="true">.</span></h1>
          <p className="role">{profile.role}</p>
          <p className="pitch">{en ? "From vision to reality" : "Dari visi menjadi kenyataan"}</p>
          <Button asChild className="ts-button">
            <a href="#work">{en ? "View work" : "Lihat karya"} <ArrowDownRight aria-hidden /></a>
          </Button>
        </div>
        {progress > .301 && progress < .48 && (
          <ul className="architecture" style={{ opacity: Math.min(1, (progress - .301) / .029, (.48 - progress) / .03) }}>
            {["Frontend","Backend",en ? "Infrastructure" : "Infrastruktur"].map((label,i) =>
              <li key={label} data-active={i === (progress < .36 ? 0 : progress < .415 ? 1 : 2)}>{label}</li>
            )}
          </ul>
        )}
        <div
          className="reel-foot"
          hidden={progress > .72 && progress < .90}
        >
          {enabled && !panels ? <span><ArrowDown size={17} aria-hidden/>{en ? "Scroll to explore" : "Gulir untuk menjelajah"}</span> :
            <a href="#work">{en ? "All projects" : "Semua proyek"} ↓</a>}
          {intro ? <span><MapPin size={17} aria-hidden/>Batam, Indonesia</span> : panels ? null :
            <a href="#work">{en ? "Skip to work" : "Langsung ke karya"} ↓</a>}
        </div>
        {enabled && <div className="reel-progress" style={{transform:"scaleX("+progress+")"}} />}
      </div>
    </section>
  );
}
