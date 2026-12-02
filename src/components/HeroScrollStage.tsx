"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import CatalogImage from "@/components/CatalogImage";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export default function HeroScrollStage({ categoryCount }: { categoryCount: number }) {
  const runwayRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const runway = runwayRef.current;
    const copy = copyRef.current;
    const title = titleRef.current;
    const sub = subRef.current;
    const visual = visualRef.current;
    const cta = ctaRef.current;
    if (!runway || !copy || !title || !sub || !visual) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      copy.style.transform = "none";
      copy.style.opacity = "1";
      copy.style.visibility = "visible";
      title.style.transform = "none";
      sub.style.transform = "none";
      visual.style.transform = "none";
      visual.style.opacity = "1";
      visual.style.pointerEvents = "auto";
      if (cta) {
        cta.style.transform = "none";
        cta.style.opacity = "1";
      }
      return;
    }

    const getTargetProgress = () => {
      const rect = runway.getBoundingClientRect();
      const maxTravel = Math.max(1, runway.offsetHeight - window.innerHeight);
      return clamp(-rect.top / maxTravel, 0, 1);
    };

    // Lagged inertia channels for smooth, weighted "lazy" scroll feel
    let targetP = getTargetProgress();
    let pText = targetP;
    let pSub = targetP;
    let pImg = targetP;
    let pCta = targetP;
    let lastTime = performance.now();
    let rafId = 0;

    const render = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const topSafe = vw <= 720 ? 86 : 98;
      const titleH = title.offsetHeight;
      const subH = sub.offsetHeight;
      const copyTotalH = titleH + 20 + subH;
      const usableH = Math.max(300, vh - topSafe - 24);
      const startY = Math.max(8, (usableH - copyTotalH) * 0.44);

      const baseFontSize = parseFloat(window.getComputedStyle(title).fontSize) || 120;
      const settledFontSize = vw <= 560 ? 32 : vw <= 820 ? 44 : 60;
      const endScale = clamp(settledFontSize / baseFontSize, 0.34, 0.72);

      // Phase 1: Headline shrinks with weighted inertia
      const shrinkT = easeOutCubic(clamp(pText / 0.45, 0, 1));
      const scale = 1 - (1 - endScale) * shrinkT;
      const shrinkShift = titleH * (1 - scale);

      const copyExitT = smoothstep(0.22, 0.45, pText);
      const copyY = startY * (1 - shrinkT) - 40 * copyExitT;
      const copyOpacity = 1 - copyExitT;
      const copyHidden = copyOpacity <= 0.005;

      // Subheading softly trails with slight secondary lag
      const subExitT = smoothstep(0.18, 0.42, pSub);
      const subOffsetY = -shrinkShift + 10 * subExitT;

      // Phase 2: Hero image floats upward smoothly behind vanishing headline
      const imgT = smoothstep(0.24, 0.68, pImg);
      const imgY = 108 * (1 - imgT);
      const imgScale = 0.87 + 0.13 * imgT;
      const visualH = Math.max(260, Math.min(680, vh - topSafe - 26));

      copy.style.transform = `translate3d(0, ${copyY.toFixed(2)}px, 0)`;
      copy.style.opacity = copyHidden ? "0" : copyOpacity.toFixed(3);
      copy.style.visibility = copyHidden ? "hidden" : "visible";
      copy.style.pointerEvents = copyHidden ? "none" : "auto";
      title.style.transform = `scale(${scale.toFixed(4)})`;
      sub.style.transform = `translate3d(0, ${subOffsetY.toFixed(2)}px, 0)`;

      visual.style.height = `${Math.round(visualH)}px`;
      visual.style.transform = `translate3d(0, ${imgY.toFixed(2)}px, 0) scale(${imgScale.toFixed(4)})`;
      visual.style.opacity = imgT.toFixed(3);
      visual.style.pointerEvents = imgT > 0.35 ? "auto" : "none";

      if (cta) {
        const ctaT = smoothstep(0.42, 0.78, pCta);
        cta.style.transform = `translate3d(0, ${(20 * (1 - ctaT)).toFixed(2)}px, 0)`;
        cta.style.opacity = ctaT.toFixed(3);
      }
    };

    const tick = (now: number) => {
      const dt = clamp((now - lastTime) / 1000, 0.001, 0.05);
      lastTime = now;
      targetP = getTargetProgress();

      const step = (current: number, lambda: number) => current + (targetP - current) * (1 - Math.exp(-lambda * dt));
      pText = step(pText, 8.2);
      pSub = step(pSub, 6.4);
      pImg = step(pImg, 5.2);
      pCta = step(pCta, 4.4);

      const settled =
        Math.abs(targetP - pText) < 0.0004 &&
        Math.abs(targetP - pSub) < 0.0004 &&
        Math.abs(targetP - pImg) < 0.0004 &&
        Math.abs(targetP - pCta) < 0.0004;

      if (settled) {
        pText = targetP;
        pSub = targetP;
        pImg = targetP;
        pCta = targetP;
        render();
        rafId = 0;
        return;
      }

      render();
      rafId = window.requestAnimationFrame(tick);
    };

    const scheduleTick = () => {
      targetP = getTargetProgress();
      if (rafId) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const onResize = () => {
      targetP = getTargetProgress();
      render();
    };

    render();
    window.addEventListener("scroll", scheduleTick, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", scheduleTick);
      window.removeEventListener("resize", onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section ref={runwayRef} className="lm-hero-runway">
      <div className="lm-hero-sticky">
        <div className="lm-hero-inner">
          <div ref={copyRef} className="lm-hero-copy">
            <h1 ref={titleRef} className="lm-display-title">
              Safety starts with the right gear.
            </h1>
            <p ref={subRef} className="lm-hero-sub">
              Industrial personal protective equipment, verified standards, and real-time catalog stock in INR.
            </p>
          </div>

          <div ref={visualRef} className="lm-hero-visual">
            <CatalogImage
              src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1800&q=85"
              alt="Industrial construction worker wearing protective gear"
              loading="eager"
            />
            <div className="lm-hero-scrim" />
            <div ref={ctaRef} className="lm-hero-cta-bar">
              <Link href="/products" className="lm-hero-btn-white">
                Explore Products →
              </Link>
              <Link href="/categories" className="lm-hero-btn-glass">
                Browse {categoryCount} Departments
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
