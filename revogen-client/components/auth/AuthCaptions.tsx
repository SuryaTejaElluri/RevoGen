"use client";

import { useEffect, useState } from "react";
import { AuthIcon } from "./AuthIcon";

export interface AuthSlide {
  kicker?: string;
  title: React.ReactNode;
  sub: string;
  card: { icon: string; label: string; value: string };
}

// Rotating context over the photo: a small result card up top, the caption at the bottom.
export default function AuthCaptions({ slides, facts = [] }: { slides: AuthSlide[]; facts?: [string, string][] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setActive((i) => (i + 1) % slides.length), 6500);
    return () => clearInterval(t);
  }, [paused, slides.length]);

  return (
    <div className="cap" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="cap-cards" aria-hidden>
        {slides.map((s, i) => (
          <div key={i} className={`glass-card${i === active ? " on" : ""}`}>
            <span className="gc-ico"><AuthIcon name={s.card.icon} size={14} /></span>
            <span className="gc-txt"><small>{s.card.label}</small><b>{s.card.value}</b></span>
          </div>
        ))}
      </div>

      <div className="cap-foot">
        <div className="cap-slides" aria-live="polite">
          {slides.map((s, i) => (
            <div key={i} className={`cap-slide${i === active ? " on" : ""}`} aria-hidden={i !== active}>
              {s.kicker && <span className="cap-kicker">{s.kicker}</span>}
              <h1>{s.title}</h1>
              <p>{s.sub}</p>
            </div>
          ))}
        </div>
        {facts.length > 0 && (
          <div className="cap-facts">
            {facts.map(([v, l]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}
          </div>
        )}
        {slides.length > 1 && (
          <div className="cap-dots" role="tablist" aria-label="Highlights">
            {slides.map((_, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === active} aria-label={`Highlight ${i + 1}`}
                className={i === active ? "on" : ""} onClick={() => setActive(i)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
